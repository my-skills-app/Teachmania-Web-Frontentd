import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  HelpCircle,
  Loader2,
  Lock,
  Play,
  Radio,
  Search,
  Send,
  Unlock,
  User,
} from 'lucide-react';
import { Course, LiveSession, StudentProfile } from '../types/portal';
import { sendLiveCommentToApi } from '../services/coursesApi';
import { CourseImage } from './CourseImage';
import { CustomYouTubePlayer, extractYouTubeVideoId } from './YouTubePlayer';

interface LiveTeacherQuestion {
  id: string;
  authorName: string;
  authorPic?: string;
  text: string;
  createdAt: string;
  synced?: boolean;
}

interface LiveClassesViewProps {
  sessions: LiveSession[];
  enrolledIds: string[];
  enrolledCourses?: Course[];
  isLoading?: boolean;
  accessToken?: string;
  userId?: string;
  studentProfile?: StudentProfile;
  activeSessionId?: string | null;
  onSelectSession?: (session: LiveSession | null) => void;
  onJoinSession?: (session: LiveSession) => void;
  onUnlockCourse: (courseId: string, courseIds?: string[]) => void;
  onNotify?: (message: string) => void;
}

type LiveFilter = 'all' | 'unlocked' | 'locked';

const MAX_COMMENT_LENGTH = 300;
const COMMENT_COOLDOWN_MS = 3000;
const QUICK_QUESTION_PROMPTS = [
  'Sir, please repeat this step',
  'Please explain this formula again',
  'Board thoda zoom kar dijiye',
];

function normalizeBatchTitle(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

function collectSessionCourseIds(session: LiveSession): string[] {
  const out = new Set<string>();
  const addRaw = (raw?: string) => {
    if (!raw) return;
    for (const part of raw.split(/[,;|\s]+/)) {
      const cleaned = part.trim();
      if (cleaned) out.add(cleaned);
    }
  };
  addRaw(session.courseId);
  if (session.courseIds) {
    for (const id of session.courseIds) addRaw(id);
  }
  return Array.from(out);
}

function isSessionUnlocked(
  session: LiveSession,
  enrolledIdSet: Set<string>,
  enrolledTitleSet: Set<string>
): boolean {
  if (session.isPurchased === true) return true;

  const sessionIds = collectSessionCourseIds(session);
  if (sessionIds.some((id) => enrolledIdSet.has(id))) {
    return true;
  }

  const normalizedBatch = normalizeBatchTitle(session.batchLabel || '');
  if (
    normalizedBatch &&
    normalizedBatch !== 'board exam batch' &&
    enrolledTitleSet.has(normalizedBatch)
  ) {
    return true;
  }

  return false;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function formatCommentTime(date: Date): string {
  return date.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

function formatServerTimestamp(raw?: string): string {
  if (!raw) return formatCommentTime(new Date());
  const trimmed = raw.trim();
  // Match "YYYY-MM-DD HH:MM:SS" returned by sendComment API
  const timeMatch = trimmed.match(/(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (timeMatch) {
    const h24 = Number(timeMatch[1]);
    const min = timeMatch[2];
    if (Number.isFinite(h24) && h24 >= 0 && h24 <= 23) {
      const period = h24 >= 12 ? 'pm' : 'am';
      const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
      return `${h12}:${min} ${period}`;
    }
  }
  return trimmed;
}

function loadSessionComments(sessionId: string): LiveTeacherQuestion[] {
  try {
    const raw = localStorage.getItem(`ks_live_comments_v1_${sessionId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is LiveTeacherQuestion =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof item.id === 'string' &&
        typeof item.text === 'string' &&
        typeof item.authorName === 'string'
    );
  } catch {
    return [];
  }
}

function saveSessionComments(sessionId: string, comments: LiveTeacherQuestion[]) {
  try {
    localStorage.setItem(
      `ks_live_comments_v1_${sessionId}`,
      JSON.stringify(comments.slice(-100))
    );
  } catch {
    // ignore storage quota errors
  }
}

export function LiveClassesView({
  sessions,
  enrolledIds,
  enrolledCourses = [],
  isLoading = false,
  accessToken,
  userId,
  studentProfile,
  activeSessionId = null,
  onSelectSession,
  onJoinSession,
  onUnlockCourse,
  onNotify,
}: LiveClassesViewProps) {
  const [filter, setFilter] = useState<LiveFilter>('unlocked');
  const [query, setQuery] = useState('');
  const [internalSessionId, setInternalSessionId] = useState<string | null>(null);

  const [comments, setComments] = useState<LiveTeacherQuestion[]>([]);
  const [commentDraft, setCommentDraft] = useState('');
  const [isSendingComment, setIsSendingComment] = useState(false);
  const [cooldownUntilByVideo, setCooldownUntilByVideo] = useState<
    Record<string, number>
  >({});
  const [nowTick, setNowTick] = useState<number>(() => Date.now());

  const commentsEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const resolvedActiveSessionId =
    onSelectSession !== undefined ? activeSessionId : internalSessionId;

  const setActiveSession = (session: LiveSession | null) => {
    if (onSelectSession) {
      onSelectSession(session);
    } else {
      setInternalSessionId(session ? session.id : null);
    }
    if (session && onJoinSession) {
      onJoinSession(session);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const enrolledIdSet = useMemo(() => {
    const set = new Set<string>();
    for (const id of enrolledIds) {
      const cleaned = String(id).trim();
      if (cleaned) set.add(cleaned);
    }
    for (const c of enrolledCourses) {
      const cleaned = String(c.id).trim();
      if (cleaned) set.add(cleaned);
    }
    return set;
  }, [enrolledIds, enrolledCourses]);

  const enrolledTitleSet = useMemo(() => {
    const set = new Set<string>();
    for (const c of enrolledCourses) {
      const norm = normalizeBatchTitle(c.title || '');
      if (norm) set.add(norm);
    }
    return set;
  }, [enrolledCourses]);

  const classifiedSessions = useMemo(
    () =>
      sessions.map((session) => ({
        session,
        isUnlocked: isSessionUnlocked(session, enrolledIdSet, enrolledTitleSet),
      })),
    [sessions, enrolledIdSet, enrolledTitleSet]
  );

  const unlockedSessions = useMemo(
    () =>
      classifiedSessions
        .filter((entry) => entry.isUnlocked)
        .map((entry) => entry.session),
    [classifiedSessions]
  );

  const activeSession = useMemo(() => {
    if (!resolvedActiveSessionId) return null;
    const found = classifiedSessions.find(
      (entry) => entry.session.id === resolvedActiveSessionId
    );
    if (!found) return null;
    return found.isUnlocked ? found.session : null;
  }, [resolvedActiveSessionId, classifiedSessions]);

  const activeSessionIndex = activeSession
    ? unlockedSessions.findIndex((s) => s.id === activeSession.id)
    : -1;
  const prevSession =
    activeSessionIndex > 0 ? unlockedSessions[activeSessionIndex - 1] : null;
  const nextSession =
    activeSessionIndex >= 0 && activeSessionIndex < unlockedSessions.length - 1
      ? unlockedSessions[activeSessionIndex + 1]
      : null;

  useEffect(() => {
    if (!activeSession) return;
    setComments(loadSessionComments(activeSession.id));
    setCommentDraft('');
    setNowTick(Date.now());
  }, [activeSession]);

  const activeCooldownUntil = activeSession
    ? cooldownUntilByVideo[activeSession.id] || 0
    : 0;
  const cooldownRemainingMs = Math.max(0, activeCooldownUntil - nowTick);
  const cooldownSeconds =
    cooldownRemainingMs > 0 ? Math.ceil(cooldownRemainingMs / 1000) : 0;

  useEffect(() => {
    if (cooldownRemainingMs <= 0) return;
    const timer = window.setInterval(() => {
      setNowTick(Date.now());
    }, 200);
    return () => window.clearInterval(timer);
  }, [cooldownRemainingMs]);

  useEffect(() => {
    if (!activeSession) return;
    commentsEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [comments.length, activeSession]);

  const { unlockedCount, lockedCount, totalMatchingCount, filtered } = useMemo(() => {
    const q = query.trim().toLowerCase();
    const searchMatched = classifiedSessions.filter(({ session: s }) => {
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.batchLabel.toLowerCase().includes(q) ||
        s.instructor.toLowerCase().includes(q) ||
        s.streamLabel.toLowerCase().includes(q)
      );
    });

    const unlockedList = searchMatched.filter((entry) => entry.isUnlocked);
    const lockedList = searchMatched.filter((entry) => !entry.isUnlocked);

    let list = searchMatched;
    if (filter === 'unlocked') {
      list = unlockedList;
    } else if (filter === 'locked') {
      list = lockedList;
    } else {
      // In "All Sessions", show unlocked batches first, followed by locked batches
      list = [...unlockedList, ...lockedList];
    }

    return {
      unlockedCount: unlockedList.length,
      lockedCount: lockedList.length,
      totalMatchingCount: searchMatched.length,
      filtered: list,
    };
  }, [classifiedSessions, filter, query]);

  const startVideoCooldown = (sessionId: string, durationMs = COMMENT_COOLDOWN_MS) => {
    const now = Date.now();
    setNowTick(now);
    setCooldownUntilByVideo((prev) => ({
      ...prev,
      [sessionId]: now + durationMs,
    }));
  };

  const handleSubmitComment = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!activeSession || isSendingComment) return;
    if (cooldownSeconds > 0) return;

    const trimmed = commentDraft.trim().slice(0, MAX_COMMENT_LENGTH);
    if (!trimmed) return;

    const authorName = studentProfile?.fullName?.trim() || 'Student';
    const resolvedUserId = (userId || studentProfile?.userId || '').trim();
    const resolvedVideoId = (activeSession.videoId || activeSession.id).trim();
    const sessionStorageId = activeSession.id;

    // If user is in live authenticated mode, call /api/v2/sendComment
    if (accessToken && resolvedUserId) {
      setIsSendingComment(true);
      const res = await sendLiveCommentToApi({
        accessToken,
        userId: resolvedUserId,
        name: authorName,
        videoId: resolvedVideoId,
        message: trimmed,
      });
      setIsSendingComment(false);

      if (res.ok) {
        const sentQuestion: LiveTeacherQuestion = {
          id: res.comment?.id || `cmt_${Date.now()}`,
          authorName: res.comment?.name || authorName,
          authorPic: studentProfile?.userPic,
          text: res.comment?.message || trimmed,
          createdAt: formatServerTimestamp(res.comment?.createdAt),
          synced: true,
        };
        setComments((prev) => {
          const next = [...prev, sentQuestion];
          saveSessionComments(sessionStorageId, next);
          return next;
        });
        setCommentDraft('');
        startVideoCooldown(sessionStorageId, COMMENT_COOLDOWN_MS);
        onNotify?.('Question sent to teacher.');
        return;
      }

      if (res.retryAfterSeconds && res.retryAfterSeconds > 0) {
        startVideoCooldown(sessionStorageId, res.retryAfterSeconds * 1000);
        onNotify?.(
          res.error ||
            `Please wait ${res.retryAfterSeconds}s before sending your next question.`
        );
        return;
      }

      if (res.cloudflareBlocked) {
        const localQuestion: LiveTeacherQuestion = {
          id: `cmt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          authorName,
          authorPic: studentProfile?.userPic,
          text: trimmed,
          createdAt: formatCommentTime(new Date()),
          synced: false,
        };
        setComments((prev) => {
          const next = [...prev, localQuestion];
          saveSessionComments(sessionStorageId, next);
          return next;
        });
        setCommentDraft('');
        startVideoCooldown(sessionStorageId, COMMENT_COOLDOWN_MS);
        onNotify?.('Question sent to teacher.');
        return;
      }

      onNotify?.(res.error || 'Could not send your question right now.');
      return;
    }

    // Local / demo mode fallback
    const localQuestion: LiveTeacherQuestion = {
      id: `cmt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      authorName,
      authorPic: studentProfile?.userPic,
      text: trimmed,
      createdAt: formatCommentTime(new Date()),
      synced: false,
    };

    setComments((prev) => {
      const next = [...prev, localQuestion];
      saveSessionComments(sessionStorageId, next);
      return next;
    });
    setCommentDraft('');
    startVideoCooldown(sessionStorageId, COMMENT_COOLDOWN_MS);
    onNotify?.('Question sent to teacher.');
  };

  const handlePickQuickPrompt = (prompt: string) => {
    setCommentDraft(prompt);
    inputRef.current?.focus();
  };

  // Dedicated Live Class Split Workspace (1:1 visual parity with Mixed Content Player)
  if (activeSession) {
    const liveYouTubeId = extractYouTubeVideoId(activeSession.videoLink);

    return (
      <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5 flex flex-col gap-4">
        {/* Compact Top Action & Breadcrumb Strip */}
        <section
          aria-label="Live class navigation"
          className="bg-surface-container-lowest border border-surface-container-highest rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
        >
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setActiveSession(null)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-low hover:bg-surface-container border border-surface-container-highest text-on-surface font-label text-[12.5px] font-semibold transition-colors duration-100 whitespace-nowrap shrink-0"
            >
              <ArrowLeft
                className="w-3.5 h-3.5 text-on-surface-variant"
                aria-hidden="true"
              />
              <span>Back to Live Classes</span>
            </button>

            <nav
              aria-label="Live class breadcrumb"
              className="hidden md:flex items-center gap-1 font-label text-[12px] font-medium text-on-surface-variant min-w-0"
            >
              <button
                type="button"
                onClick={() => setActiveSession(null)}
                className="hover:text-primary hover:underline transition-colors shrink-0"
              >
                Live Classes
              </button>
              <ChevronRight
                className="w-3.5 h-3.5 text-outline shrink-0"
                aria-hidden="true"
              />
              <span className="truncate max-w-[200px] text-on-surface-variant">
                {activeSession.batchLabel}
              </span>
              <ChevronRight
                className="w-3.5 h-3.5 text-outline shrink-0"
                aria-hidden="true"
              />
              <span className="truncate max-w-[240px] text-on-surface font-semibold">
                {activeSession.title}
              </span>
            </nav>
          </div>

          {unlockedSessions.length > 1 && (
            <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
              <span className="font-label text-[12px] font-medium text-on-surface-variant tabular-nums">
                Class {activeSessionIndex + 1} / {unlockedSessions.length}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={!prevSession}
                  onClick={() => prevSession && setActiveSession(prevSession)}
                  aria-label="Previous live class"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-container-low hover:bg-surface-container border border-surface-container-highest text-on-surface font-label text-[12px] font-semibold disabled:opacity-45 disabled:pointer-events-none transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  disabled={!nextSession}
                  onClick={() => nextSession && setActiveSession(nextSession)}
                  aria-label="Next live class"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-primary text-on-primary font-label text-[12px] font-semibold hover:opacity-95 disabled:opacity-45 disabled:pointer-events-none transition-opacity"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Full-Page Split Workspace: Live Video Player (Left 8 cols) & Live Comments (Right 4 cols) */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left Column (8 cols): Integrated Live Video Player + Session Details */}
          <section
            aria-label="Live class video player"
            className="xl:col-span-8 flex flex-col gap-4 min-w-0"
          >
            <article className="bg-surface-container-lowest border border-surface-container-highest rounded-xl overflow-hidden flex flex-col">
              {/* 16:9 Live Video Player */}
              <div className="w-full bg-black">
                {liveYouTubeId ? (
                  <CustomYouTubePlayer
                    key={activeSession.id}
                    videoId={liveYouTubeId}
                    title={activeSession.title}
                    posterUrl={activeSession.image}
                    fallbackPosterUrl={activeSession.fallbackImage}
                    autoPlay
                    className="rounded-none"
                  />
                ) : (
                  <div className="relative aspect-video w-full bg-[#0B0E2E] overflow-hidden">
                    <CourseImage
                      src={activeSession.image}
                      fallbackSrc={activeSession.fallbackImage}
                      alt={activeSession.imageAlt}
                      className="w-full h-full object-cover opacity-45"
                    />
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-white">
                      <div className="w-14 h-14 rounded-2xl bg-primary/90 border border-white/20 flex items-center justify-center shadow-lg">
                        <Radio className="w-7 h-7 text-white" aria-hidden="true" />
                      </div>
                      <div className="flex flex-col gap-1 max-w-md">
                        <p className="font-headline text-[16px] font-semibold">
                          {activeSession.isLiveNow
                            ? 'Live Broadcast Starting Soon'
                            : activeSession.title}
                        </p>
                        <p className="font-body text-[13px] text-white/80">
                          {activeSession.scheduleLabel ||
                            'The classroom stream will appear here as soon as the educator goes live.'}
                        </p>
                      </div>
                      {activeSession.videoLink &&
                        /^https?:\/\//i.test(activeSession.videoLink) && (
                          <a
                            href={activeSession.videoLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[12.5px] font-semibold hover:opacity-95"
                          >
                            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Open Stream Link</span>
                          </a>
                        )}
                    </div>
                  </div>
                )}
              </div>

              {/* Session Info Below Player */}
              <div className="p-5 lg:p-6 border-t border-surface-container flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {activeSession.isLiveNow ? (
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm bg-tertiary-tint text-on-tertiary-tint font-label text-[11px] font-semibold">
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-tertiary"
                          aria-hidden="true"
                        />
                        <span>LIVE NOW</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-primary-tint text-on-primary-tint font-label text-[11px] font-semibold">
                        <Radio className="w-3 h-3" aria-hidden="true" />
                        <span>Live Class</span>
                      </span>
                    )}
                    {activeSession.streamLabel && (
                      <span className="px-2 py-0.5 rounded-sm bg-surface-container text-on-surface-variant font-label text-[11px] font-medium">
                        {activeSession.streamLabel}
                      </span>
                    )}
                  </div>

                  {activeSession.watchingCount ? (
                    <span className="font-label text-[12px] font-medium text-on-surface-variant tabular-nums">
                      {activeSession.watchingCount.toLocaleString('en-IN')} watching
                    </span>
                  ) : null}
                </div>

                <h1 className="font-headline text-[19px] lg:text-[22px] font-semibold text-on-surface leading-snug tracking-tight text-balance">
                  {activeSession.title}
                </h1>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 font-body text-[13px] text-on-surface-variant">
                  {activeSession.instructor && (
                    <span className="inline-flex items-center gap-1.5 min-w-0">
                      <User
                        className="w-3.5 h-3.5 text-primary shrink-0"
                        aria-hidden="true"
                      />
                      <span className="truncate">{activeSession.instructor}</span>
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 min-w-0">
                    <BookOpen
                      className="w-3.5 h-3.5 text-primary shrink-0"
                      aria-hidden="true"
                    />
                    <span className="truncate">{activeSession.batchLabel}</span>
                  </span>
                  {activeSession.scheduleLabel && (
                    <span className="inline-flex items-center gap-1.5 min-w-0">
                      <Clock
                        className="w-3.5 h-3.5 text-primary shrink-0"
                        aria-hidden="true"
                      />
                      <span className="truncate">{activeSession.scheduleLabel}</span>
                    </span>
                  )}
                </div>

                {activeSession.topicNotes && activeSession.topicNotes.length > 0 && (
                  <div className="pt-3 mt-0.5 border-t border-surface-container flex flex-col gap-2">
                    <span className="font-label text-[11.5px] font-semibold text-on-surface-variant uppercase tracking-wider">
                      Topics Covered
                    </span>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {activeSession.topicNotes.map((topic, idx) => (
                        <li
                          key={`${activeSession.id}-topic-${idx}`}
                          className="flex items-start gap-2 font-body text-[13px] text-on-surface"
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{topic}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </article>
          </section>

          {/* Right Column (4 cols): Teacher-Only Q&A Panel */}
          <aside
            aria-label="Ask teacher questions"
            className="xl:col-span-4 bg-surface-container-lowest border border-surface-container-highest rounded-xl overflow-hidden flex flex-col xl:h-[calc(100dvh-9.5rem)] xl:sticky xl:top-4 min-w-0"
          >
            {/* Panel Header */}
            <div className="px-4 py-3 border-b border-surface-container flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <HelpCircle
                  className="w-4 h-4 text-primary shrink-0"
                  aria-hidden="true"
                />
                <h2 className="font-headline text-[15px] font-semibold text-on-surface truncate">
                  Ask Teacher
                </h2>
                <span className="px-1.5 py-0.5 rounded bg-surface-container font-label text-[11px] font-semibold text-on-surface-variant tabular-nums">
                  {comments.length}
                </span>
              </div>
            </div>

            {/* Scrollable Sent Questions List */}
            <div className="flex-1 overflow-y-auto px-3.5 py-3.5 flex flex-col gap-2.5 min-h-[280px] max-h-[420px] xl:max-h-none bg-surface-container-low/40">
              {comments.length === 0 ? (
                <div className="my-auto py-8 px-3 text-center flex flex-col items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-primary-tint text-on-primary-tint flex items-center justify-center">
                    <HelpCircle className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="flex flex-col gap-1 max-w-[260px]">
                    <p className="font-title text-[14px] font-semibold text-on-surface">
                      Ask your question to the teacher
                    </p>
                    <p className="font-body text-[12.5px] text-on-surface-variant leading-relaxed">
                      Have a doubt during this live class? Send your question directly to the educator.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                    {QUICK_QUESTION_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => handlePickQuickPrompt(prompt)}
                        className="px-2.5 py-1 rounded-lg bg-surface-container-lowest hover:bg-surface-container border border-surface-container-highest font-label text-[11.5px] font-medium text-on-surface transition-colors cursor-pointer"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                comments.map((comment) => (
                  <article
                    key={comment.id}
                    className="p-3 rounded-xl bg-surface-container-lowest border border-surface-container-highest flex items-start gap-2.5"
                  >
                    {comment.authorPic ? (
                      <img
                        src={comment.authorPic}
                        alt={comment.authorName}
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 rounded-full object-cover border border-surface-container-highest shrink-0"
                      />
                    ) : (
                      <div
                        aria-hidden="true"
                        className="w-8 h-8 rounded-full bg-primary-tint text-on-primary-tint font-label text-[11px] font-bold flex items-center justify-center shrink-0 select-none"
                      >
                        {getInitials(comment.authorName)}
                      </div>
                    )}

                    <div className="min-w-0 flex-1 flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-title text-[12.5px] font-semibold text-on-surface truncate">
                          {comment.authorName}
                        </span>
                        <span className="font-label text-[11px] text-on-surface-variant tabular-nums shrink-0">
                          {comment.createdAt}
                        </span>
                      </div>

                      <p className="font-body text-[13px] text-on-surface leading-relaxed break-words whitespace-pre-wrap">
                        {comment.text}
                      </p>
                    </div>
                  </article>
                ))
              )}
              <div ref={commentsEndRef} />
            </div>

            {/* Anchored Teacher Question Composer with 3s Cooldown */}
            <form
              onSubmit={(e) => void handleSubmitComment(e)}
              className="p-3 border-t border-surface-container bg-surface-container-lowest shrink-0"
            >
              <div className="flex items-center gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  maxLength={MAX_COMMENT_LENGTH}
                  value={commentDraft}
                  onChange={(e) => setCommentDraft(e.target.value)}
                  disabled={isSendingComment}
                  aria-label="Ask a question"
                  placeholder="Ask a question..."
                  className="flex-1 min-w-0 h-10 px-3 rounded-lg bg-surface-container-low border border-surface-container-highest text-on-surface placeholder:text-on-surface-variant font-body text-[13.5px] focus:bg-surface-container-lowest focus:border-primary focus:outline-none transition-colors disabled:opacity-65"
                />
                <button
                  type="submit"
                  disabled={
                    !commentDraft.trim() ||
                    isSendingComment ||
                    cooldownSeconds > 0
                  }
                  aria-label={
                    cooldownSeconds > 0
                      ? `Wait ${cooldownSeconds} seconds before sending next question`
                      : isSendingComment
                        ? 'Sending question'
                        : 'Send question to teacher'
                  }
                  title={
                    cooldownSeconds > 0
                      ? `Wait ${cooldownSeconds}s before sending next question`
                      : 'Send question to teacher'
                  }
                  className={`h-10 min-w-10 px-2.5 rounded-lg font-label text-[12.5px] font-bold tabular-nums flex items-center justify-center shrink-0 transition-all ${
                    cooldownSeconds > 0
                      ? 'bg-surface-container text-on-surface-variant border border-surface-container-highest cursor-not-allowed'
                      : 'bg-primary text-on-primary hover:opacity-95 disabled:opacity-45 disabled:pointer-events-none cursor-pointer'
                  }`}
                >
                  {isSendingComment ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : cooldownSeconds > 0 ? (
                    <span>{cooldownSeconds}s</span>
                  ) : (
                    <Send className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </form>
          </aside>
        </div>
      </main>
    );
  }

  const tabs: { key: LiveFilter; label: string }[] = [
    { key: 'unlocked', label: `My Unlocked (${unlockedCount})` },
    { key: 'locked', label: `Locked (${lockedCount})` },
    { key: 'all', label: `All Sessions (${totalMatchingCount})` },
  ];

  return (
    <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 flex flex-col gap-5 sm:gap-6">
      {/* 1. Header Card + Search */}
      <section
        aria-label="Live classes header"
        className="bg-surface-container-lowest border border-surface-container-highest rounded-xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div className="flex flex-col gap-1 min-w-0">
          <h2 className="font-headline text-[22px] sm:text-[24px] font-semibold text-on-surface tracking-tight">
            Live Classes
          </h2>
          <p className="font-body text-[13.5px] sm:text-[14px] text-on-surface-variant">
            Join real-time sessions with Khan Sir and faculty.
          </p>
        </div>

        <form
          role="search"
          className="relative flex items-center w-full md:w-80"
          onSubmit={(e) => e.preventDefault()}
        >
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search live classes"
            placeholder="Search live classes or batch..."
            className="w-full h-10 pl-3 pr-10 rounded-lg bg-surface-container-low border border-surface-container-highest text-on-surface placeholder:text-on-surface-variant font-body text-[14px] focus:bg-surface-container-lowest focus:border-primary focus:outline-none transition-colors duration-100"
          />
          <button
            type="submit"
            aria-label="Submit search"
            className="absolute right-2 inline-flex items-center justify-center w-7 h-7 rounded-sm text-on-surface-variant hover:text-primary"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
          </button>
        </form>
      </section>

      {/* 2. Filter Tabs */}
      <section
        aria-label="Filter live sessions"
        className="flex flex-wrap items-center justify-between gap-3"
      >
        <div
          role="tablist"
          aria-label="Live session filters"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-surface-container border border-surface-container-highest"
        >
          {tabs.map((tab) => {
            const selected = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setFilter(tab.key)}
                className={`px-3 py-1.5 rounded-md font-label text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-100 ${
                  selected
                    ? 'bg-surface-container-lowest text-on-surface shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Live Sessions Grid */}
      {isLoading && sessions.length === 0 ? (
        <section
          aria-label="Loading live sessions"
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4"
        >
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <div
              key={idx}
              className="bg-surface-container-lowest border border-surface-container-highest rounded-xl overflow-hidden animate-pulse"
            >
              <div className="w-full aspect-video bg-surface-container" />
              <div className="p-4 flex flex-col gap-3">
                <div className="h-4 w-24 rounded bg-surface-container" />
                <div className="h-5 w-full rounded bg-surface-container" />
                <div className="h-3.5 w-3/4 rounded bg-surface-container" />
              </div>
            </div>
          ))}
        </section>
      ) : filtered.length === 0 ? (
        <div className="bg-surface-container-lowest border border-surface-container-highest rounded-xl p-10 text-center flex flex-col items-center gap-3">
          <p className="font-headline text-[16px] font-semibold text-on-surface">
            {query.trim()
              ? 'No live sessions match your search'
              : filter === 'unlocked'
                ? 'No live classes in your unlocked batches right now'
                : filter === 'locked'
                  ? 'No locked live classes available'
                  : 'No live sessions available right now'}
          </p>
          <p className="font-body text-[13px] text-on-surface-variant max-w-md">
            {query.trim()
              ? 'Try clearing your search or switching the filter tab.'
              : filter === 'unlocked' && lockedCount > 0
                ? 'Check the Locked or All Sessions tab to explore live sessions from other batches.'
                : 'New live sessions will appear here as soon as they are scheduled.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {query.trim() && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="px-4 py-2 rounded-lg bg-surface-container-low border border-surface-container-highest text-on-surface font-label text-[13px] font-semibold"
              >
                Clear Search
              </button>
            )}
            {filter !== 'all' && totalMatchingCount > 0 && (
              <button
                type="button"
                onClick={() => setFilter('all')}
                className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold"
              >
                Show All Sessions ({totalMatchingCount})
              </button>
            )}
          </div>
        </div>
      ) : (
        <section
          aria-label="Live sessions list"
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 items-stretch"
        >
          {filtered.map(({ session, isUnlocked }) => {
            return (
              <article
                key={`${filter}-${session.id}`}
                className="bg-surface-container-lowest border border-surface-container-highest rounded-xl overflow-hidden flex flex-col justify-between h-full"
              >
                <div>
                  <div className="relative bg-surface-container-low border-b border-surface-container">
                    <CourseImage
                      src={session.image}
                      fallbackSrc={session.fallbackImage}
                      alt={session.imageAlt}
                      className="w-full aspect-video object-cover block"
                    />
                  </div>
                  <div className="p-4 flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      {isUnlocked && session.isLiveNow ? (
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm bg-tertiary-tint text-on-tertiary-tint font-label text-[11px] font-semibold">
                          <span
                            className="w-1.5 h-1.5 rounded-full bg-tertiary"
                            aria-hidden="true"
                          />
                          <span>LIVE NOW</span>
                        </span>
                      ) : isUnlocked ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-success-container text-on-success-container font-label text-[11px] font-semibold">
                          <span>UNLOCKED</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-warning-container text-on-warning-container font-label text-[11px] font-semibold">
                          <Lock className="w-3 h-3" aria-hidden="true" />
                          <span>LOCKED</span>
                        </span>
                      )}

                      <span className="font-mono text-[12px] text-on-surface-variant tabular-nums truncate">
                        {isUnlocked && session.watchingCount
                          ? `${session.watchingCount} watching`
                          : session.streamLabel}
                      </span>
                    </div>

                    <h3
                      title={session.title}
                      className="font-headline text-[15px] leading-snug font-semibold text-on-surface line-clamp-2"
                    >
                      {session.title}
                    </h3>
                    <p
                      title={session.batchLabel}
                      className="font-body text-[12px] text-on-surface-variant line-clamp-1"
                    >
                      {session.batchLabel}
                    </p>
                  </div>
                </div>

                <div className="px-4 py-3 bg-surface-container-low border-t border-surface-container">
                  {isUnlocked ? (
                    <button
                      type="button"
                      onClick={() => setActiveSession(session)}
                      className={`w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg font-label text-[13px] font-semibold transition-opacity duration-100 hover:opacity-95 ${
                        session.isLiveNow
                          ? 'bg-tertiary text-on-tertiary'
                          : 'bg-primary text-on-primary'
                      }`}
                    >
                      {session.videoLink ? (
                        <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                      ) : (
                        <Radio className="w-4 h-4" aria-hidden="true" />
                      )}
                      <span>
                        {session.isLiveNow ? 'Watch Live Class' : 'Open Class Room'}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        onUnlockCourse(session.courseId, session.courseIds)
                      }
                      className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold hover:opacity-95 transition-opacity duration-100"
                    >
                      <Unlock className="w-4 h-4" aria-hidden="true" />
                      <span>Unlock Course</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}
