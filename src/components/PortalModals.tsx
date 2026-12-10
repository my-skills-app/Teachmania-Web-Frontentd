import { useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
  Pause,
  Play,
  PlayCircle,
  Radio,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  Course,
  LiveSession,
  PracticeQuestion,
  SavedNote,
} from '../types/portal';
import { CourseImage } from './CourseImage';
import {
  CustomYouTubePlayer,
  extractYouTubeVideoId,
} from './YouTubePlayer';

/* -------------------------------------------------------------------------- */
/* 1. Lecture / Live Class / Intro Video Player Modal                         */
/* -------------------------------------------------------------------------- */
interface VideoPlayerModalProps {
  course?: Course;
  initialLectureId?: string;
  liveSession?: LiveSession;
  introMode?: boolean;
  youtubeId?: string | null;
  onClose: () => void;
  onCompleteLecture: (courseId: string, lectureId: string) => void;
  onOpenNoteByTitle: (courseTitle: string) => void;
}

export function VideoPlayerModal({
  course,
  initialLectureId,
  liveSession,
  introMode,
  youtubeId,
  onClose,
  onCompleteLecture,
  onOpenNoteByTitle,
}: VideoPlayerModalProps) {
  const lectures = course?.lectures ?? [];
  const [selectedLectureId, setSelectedLectureId] = useState(
    initialLectureId || lectures[0]?.id || ''
  );
  const [isPlaying, setIsPlaying] = useState(true);
  const [quality, setQuality] = useState<'360p' | '720p' | '1080p'>('720p');
  const [speed, setSpeed] = useState<'1x' | '1.25x' | '1.5x'>('1x');
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState([
    { id: '1', author: 'Khan Sir', text: 'Welcome students! Ask your doubts in the live chat below.' },
    { id: '2', author: 'Priya Kumari', text: 'Sir dimensional formula of impulse clear ho gaya!' },
  ]);

  const activeLecture = lectures.find((l) => l.id === selectedLectureId) ?? lectures[0];
  const title = liveSession
    ? liveSession.title
    : introMode && course
    ? course.introVideoTitle
    : activeLecture?.title || course?.title || 'Lecture Player';

  const subtitle = liveSession
    ? `${liveSession.batchLabel} · ${liveSession.instructor} · ${liveSession.scheduleLabel}`
    : course
    ? `${course.title}${activeLecture ? ` · ${activeLecture.subject}` : ''}`
    : '';

  const resolvedYouTubeId = extractYouTubeVideoId(
    youtubeId ||
      liveSession?.videoLink ||
      (introMode ? course?.introVideoId : activeLecture?.youtubeId) ||
      course?.introVideoId
  );

  const handleSendChat = () => {
    if (!chatInput.trim()) return;
    setChatMessages((prev) => [
      ...prev,
      { id: String(Date.now()), author: 'Aryan Dev', text: chatInput.trim() },
    ]);
    setChatInput('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-5xl max-h-[92dvh] bg-surface-container-lowest border border-surface-container-highest rounded-xl overflow-hidden flex flex-col">
        <div className="px-5 py-3 border-b border-surface-container flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              {liveSession?.isLiveNow && (
                <span className="px-2 py-0.5 rounded-sm bg-tertiary-tint text-on-tertiary-tint font-label text-[11px] font-semibold">
                  LIVE
                </span>
              )}
              <h2 className="font-headline text-[16px] font-semibold text-on-surface truncate">
                {title}
              </h2>
            </div>
            <p className="font-body text-[12px] text-on-surface-variant truncate">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close player"
            className="w-8 h-8 rounded-md inline-flex items-center justify-center text-on-surface-variant hover:bg-surface-container-low shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
          {/* Video Stage */}
          <div className="lg:col-span-8 p-4 flex flex-col gap-4 border-b lg:border-b-0 lg:border-r border-surface-container">
            {resolvedYouTubeId ? (
              <div className="rounded-xl overflow-hidden border border-surface-container-highest bg-black">
                <CustomYouTubePlayer
                  videoId={resolvedYouTubeId}
                  title={title}
                  posterUrl={liveSession?.image || course?.image || ''}
                  fallbackPosterUrl={liveSession?.fallbackImage || course?.fallbackImage}
                  durationLabel={
                    liveSession
                      ? 'LIVE'
                      : introMode
                      ? course?.introVideoDuration
                      : activeLecture?.duration || '45:00'
                  }
                  autoPlay
                />
              </div>
            ) : (
              <div className="relative rounded-xl overflow-hidden bg-[#0B0E2E] aspect-video flex flex-col justify-between p-5 text-white">
                <CourseImage
                  src={liveSession?.image || course?.image || ''}
                  fallbackSrc={liveSession?.fallbackImage || course?.fallbackImage}
                  alt={title}
                  className="absolute inset-0 w-full h-full object-cover opacity-25"
                />
                <div className="relative z-10 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-black/50 font-label text-[12px] font-medium tabular-nums">
                    {liveSession ? (
                      <>
                        <Radio className="w-3.5 h-3.5 text-[#FFB3B6]" aria-hidden="true" />
                        <span>{liveSession.watchingCount ? `${liveSession.watchingCount} watching` : 'Class Room'}</span>
                      </>
                    ) : (
                      <span>{introMode ? course?.introVideoDuration : activeLecture?.duration || '45:00'}</span>
                    )}
                  </span>
                  <div className="flex items-center gap-2">
                    {(['360p', '720p', '1080p'] as const).map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => setQuality(q)}
                        className={`px-2 py-0.5 rounded font-label text-[11px] font-medium tabular-nums ${
                          quality === q ? 'bg-white text-[#06095B] font-semibold' : 'bg-black/40 text-white/80'
                        }`}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="relative z-10 flex flex-col items-center justify-center gap-3 text-center my-auto">
                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    aria-label={isPlaying ? 'Pause video' : 'Play video'}
                    className="w-16 h-16 rounded-full bg-white text-[#06095B] flex items-center justify-center shadow-lg hover:scale-105 transition-transform"
                  >
                    {isPlaying ? (
                      <Pause className="w-7 h-7 fill-current" aria-hidden="true" />
                    ) : (
                      <Play className="w-7 h-7 fill-current ml-0.5" aria-hidden="true" />
                    )}
                  </button>
                  <p className="font-headline text-[16px] font-semibold max-w-md text-balance">
                    {isPlaying ? `Streaming at ${quality} (${speed})` : 'Playback paused'}
                  </p>
                </div>

                <div className="relative z-10 flex items-center justify-between gap-3">
                  <div className="flex-1 h-1.5 rounded-full bg-white/35 overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full"
                      style={{
                        width: liveSession
                          ? '85%'
                          : `${activeLecture?.progressPercent || 65}%`,
                      }}
                    />
                  </div>
                  {!liveSession && (
                    <button
                      type="button"
                      onClick={() =>
                        setSpeed((s) => (s === '1x' ? '1.25x' : s === '1.25x' ? '1.5x' : '1x'))
                      }
                      className="px-2 py-0.5 rounded bg-black/40 font-label text-[11px] font-medium tabular-nums"
                    >
                      {speed}
                    </button>
                  )}
                </div>
              </div>
            )}

            {activeLecture && !liveSession && !introMode && course && (
              <div className="p-4 rounded-xl bg-surface-container-low border border-surface-container flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <p className="font-title text-[14px] font-semibold text-on-surface">
                    Lesson Summary
                  </p>
                  <p className="font-body text-[13px] text-on-surface-variant">
                    {activeLecture.summary}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {activeLecture.hasPanelPdf && (
                    <button
                      type="button"
                      onClick={() => onOpenNoteByTitle(course.title)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface font-label text-[12px] font-semibold hover:bg-surface-container whitespace-nowrap"
                    >
                      <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Panel PDF</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onCompleteLecture(course.id, activeLecture.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg font-label text-[12px] font-semibold whitespace-nowrap ${
                      activeLecture.completed
                        ? 'bg-success-container text-on-success-container'
                        : 'bg-primary text-on-primary'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{activeLecture.completed ? 'Completed' : 'Mark Complete'}</span>
                  </button>
                </div>
              </div>
            )}

            {liveSession && (
              <div className="p-4 rounded-xl bg-surface-container-low border border-surface-container flex flex-col gap-2">
                <h3 className="font-title text-[14px] font-semibold text-on-surface">
                  Live Board Key Points
                </h3>
                <ul className="list-disc pl-5 flex flex-col gap-1 font-body text-[13px] text-on-surface-variant">
                  {liveSession.topicNotes.map((pt) => (
                    <li key={pt}>{pt}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Right Sidebar: Playlist or Live Doubt Chat */}
          <div className="lg:col-span-4 p-4 flex flex-col gap-3 bg-surface-container-low/50">
            {liveSession ? (
              <>
                <h3 className="font-headline text-[14px] font-semibold text-on-surface">
                  Live Doubt Chat
                </h3>
                <div className="flex-1 min-h-56 max-h-80 overflow-y-auto flex flex-col gap-2">
                  {chatMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className="p-2.5 rounded-lg bg-surface-container-lowest border border-surface-container text-[12px]"
                    >
                      <span className="font-label font-semibold text-primary">{msg.author}: </span>
                      <span className="font-body text-on-surface">{msg.text}</span>
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-2 pt-2 border-t border-surface-container">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSendChat();
                    }}
                    placeholder="Ask a doubt..."
                    className="flex-1 h-9 px-3 rounded-lg bg-surface-container-lowest border border-surface-container-highest text-on-surface text-[13px] focus:border-primary focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleSendChat}
                    aria-label="Send chat message"
                    className="h-9 px-3 rounded-lg bg-primary text-on-primary inline-flex items-center justify-center"
                  >
                    <Send className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </>
            ) : (
              <>
                <h3 className="font-headline text-[14px] font-semibold text-on-surface">
                  Batch Playlist ({lectures.length})
                </h3>
                <div className="flex flex-col gap-2">
                  {lectures.map((lec, idx) => {
                    const selected = lec.id === activeLecture?.id && !introMode;
                    return (
                      <button
                        key={lec.id}
                        type="button"
                        onClick={() => setSelectedLectureId(lec.id)}
                        className={`w-full text-left p-3 rounded-lg border transition-colors flex items-start gap-2.5 ${
                          selected
                            ? 'bg-primary-tint border-primary/40 text-on-primary-tint'
                            : 'bg-surface-container-lowest border-surface-container hover:border-outline-variant'
                        }`}
                      >
                        <PlayCircle className="w-4 h-4 mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                          <p className="font-title text-[13px] font-semibold text-on-surface truncate">
                            {idx + 1}. {lec.title}
                          </p>
                          <p className="font-body text-[11.5px] text-on-surface-variant tabular-nums">
                            {lec.duration} · {lec.completed ? 'Completed' : `${lec.progressPercent}% watched`}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Checkout / Enrollment Confirmation Modal                                */
/* -------------------------------------------------------------------------- */
interface EnrollModalProps {
  course: Course;
  onClose: () => void;
  onConfirmEnroll: (course: Course) => void;
}

export function EnrollModal({ course, onClose, onConfirmEnroll }: EnrollModalProps) {
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card'>('upi');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="enroll-modal-title"
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md bg-surface-container-lowest border border-surface-container-highest rounded-xl overflow-hidden flex flex-col">
        <div className="px-6 py-4 border-b border-surface-container flex items-center justify-between">
          <h2 id="enroll-modal-title" className="font-headline text-[18px] font-semibold text-on-surface">
            {course.price === 0 ? 'Confirm Free Enrollment' : 'Complete Batch Enrollment'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close enrollment dialog"
            className="w-8 h-8 rounded-md inline-flex items-center justify-center text-on-surface-variant hover:bg-surface-container-low"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 flex flex-col gap-4">
          <div className="p-3 rounded-lg bg-surface-container-low border border-surface-container flex items-center gap-3">
            <CourseImage
              src={course.image}
              alt={course.imageAlt}
              className="w-16 h-12 rounded object-cover shrink-0"
            />
            <div className="min-w-0">
              <p className="font-title text-[14px] font-semibold text-on-surface truncate">
                {course.title}
              </p>
              <p className="font-mono text-[12px] text-primary font-semibold tabular-nums">
                {course.price === 0 ? '₹0 · Free Access' : `₹${course.price} · Valid till ${course.validTill}`}
              </p>
            </div>
          </div>

          {course.price > 0 && (
            <div className="flex flex-col gap-2">
              <span className="font-label text-[12px] font-semibold text-on-surface-variant">
                Select Payment Method
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('upi')}
                  className={`py-2.5 px-3 rounded-lg border font-label text-[13px] font-semibold ${
                    paymentMethod === 'upi'
                      ? 'bg-primary-tint border-primary text-on-primary-tint'
                      : 'bg-surface-container-low border-surface-container-highest text-on-surface'
                  }`}
                >
                  UPI / PhonePe / GPay
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('card')}
                  className={`py-2.5 px-3 rounded-lg border font-label text-[13px] font-semibold ${
                    paymentMethod === 'card'
                      ? 'bg-primary-tint border-primary text-on-primary-tint'
                      : 'bg-surface-container-low border-surface-container-highest text-on-surface'
                  }`}
                >
                  Debit / Credit Card
                </button>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => onConfirmEnroll(course)}
            className="w-full py-3 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95"
          >
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>
              {course.price === 0
                ? 'Enroll & Start Learning'
                : `Pay ₹${course.price} & Unlock Batch`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Panel PDF Note Reader Modal                                             */
/* -------------------------------------------------------------------------- */
interface NoteReaderModalProps {
  note: SavedNote;
  onClose: () => void;
  onDownload: (note: SavedNote) => void;
}

export function NoteReaderModal({ note, onClose, onDownload }: NoteReaderModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="note-reader-title"
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[90dvh] bg-surface-container-lowest border border-surface-container-highest rounded-xl overflow-hidden flex flex-col">
        <div className="px-6 py-4 border-b border-surface-container flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 id="note-reader-title" className="font-headline text-[18px] font-semibold text-on-surface truncate">
              {note.title}
            </h2>
            <p className="font-body text-[12px] text-on-surface-variant">
              {note.courseTitle} · {note.pages} pages
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close note reader"
            className="w-8 h-8 rounded-md inline-flex items-center justify-center text-on-surface-variant hover:bg-surface-container-low"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <h3 className="font-headline text-[14px] font-semibold text-on-surface">
              Key Board Highlights
            </h3>
            <ul className="list-disc pl-5 flex flex-col gap-2 font-body text-[14px] text-on-surface-variant">
              {note.highlights.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col gap-2">
            <h3 className="font-headline text-[14px] font-semibold text-on-surface">
              Important Formulas
            </h3>
            <div className="flex flex-col gap-2">
              {note.formulas.map((f) => (
                <div
                  key={f}
                  className="px-3 py-2 rounded-lg bg-surface-container-low border border-surface-container font-mono text-[13px] text-on-surface"
                >
                  {f}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="px-6 py-3 border-t border-surface-container bg-surface-container-low flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[13px] font-semibold"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => onDownload(note)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Download Study Sheet</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Interactive Practice Test Modal                                         */
/* -------------------------------------------------------------------------- */
interface PracticeTestModalProps {
  questions: PracticeQuestion[];
  onClose: () => void;
  onCompleteTest: (score: number, total: number) => void;
}

export function PracticeTestModal({
  questions,
  onClose,
  onCompleteTest,
}: PracticeTestModalProps) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const score = questions.reduce(
    (acc, q) => (answers[q.id] === q.correctIndex ? acc + 1 : acc),
    0
  );

  const handleSubmit = () => {
    setSubmitted(true);
    onCompleteTest(score, questions.length);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="practice-test-title"
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[90dvh] bg-surface-container-lowest border border-surface-container-highest rounded-xl overflow-hidden flex flex-col">
        <div className="px-6 py-4 border-b border-surface-container flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-primary" aria-hidden="true" />
            <div>
              <h2 id="practice-test-title" className="font-headline text-[18px] font-semibold text-on-surface">
                Daily Practice Test — Bihar Board &amp; Polytechnic
              </h2>
              <p className="font-body text-[12px] text-on-surface-variant tabular-nums">
                {questions.length} Objective MCQs · Instant Solutions
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close practice test"
            className="w-8 h-8 rounded-md inline-flex items-center justify-center text-on-surface-variant hover:bg-surface-container-low"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex flex-col gap-5">
          {submitted && (
            <div className="p-4 rounded-xl bg-success-container text-on-success-container flex items-center justify-between gap-3">
              <div>
                <p className="font-headline text-[16px] font-semibold">
                  Test Submitted! Score: {score} / {questions.length}
                </p>
                <p className="font-body text-[13px]">
                  Review detailed explanations below to strengthen weak topics.
                </p>
              </div>
              <span className="font-mono text-[20px] font-bold tabular-nums">
                {Math.round((score / questions.length) * 100)}%
              </span>
            </div>
          )}

          {questions.map((q, qIdx) => {
            const selectedOpt = answers[q.id];
            return (
              <div
                key={q.id}
                className="p-4 rounded-xl bg-surface-container-low border border-surface-container flex flex-col gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-[11px] font-semibold text-primary uppercase">
                    Q{qIdx + 1} · {q.subject}
                  </span>
                </div>
                <p className="font-title text-[14px] font-semibold text-on-surface">
                  {q.question}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt, oIdx) => {
                    const isPicked = selectedOpt === oIdx;
                    const isCorrect = q.correctIndex === oIdx;
                    let cls =
                      'bg-surface-container-lowest border-surface-container-highest text-on-surface hover:border-primary';
                    if (submitted) {
                      if (isCorrect) {
                        cls = 'bg-success-container border-success text-on-success-container';
                      } else if (isPicked && !isCorrect) {
                        cls = 'bg-tertiary-tint border-tertiary text-on-tertiary-tint';
                      }
                    } else if (isPicked) {
                      cls = 'bg-primary-tint border-primary text-on-primary-tint';
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={submitted}
                        onClick={() =>
                          setAnswers((prev) => ({ ...prev, [q.id]: oIdx }))
                        }
                        className={`text-left px-3 py-2 rounded-lg border font-body text-[13px] transition-colors ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {submitted && (
                  <p className="font-body text-[12px] text-on-surface-variant pt-1">
                    Explanation: {q.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="px-6 py-3 border-t border-surface-container bg-surface-container-low flex items-center justify-between">
          <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">
            Answered {Object.keys(answers).length} of {questions.length}
          </span>
          {submitted ? (
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold"
            >
              Done
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              className="px-5 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold"
            >
              Submit Test
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Batch Action Modal (WhatsApp Group / Upgrade Plan)                      */
/* -------------------------------------------------------------------------- */
interface BatchActionModalProps {
  mode: 'whatsapp' | 'upgrade';
  course: Course;
  onClose: () => void;
  onConfirm: (message: string) => void;
}

export function BatchActionModal({
  mode,
  course,
  onClose,
  onConfirm,
}: BatchActionModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md bg-surface-container-lowest border border-surface-container-highest rounded-xl overflow-hidden flex flex-col">
        <div className="px-6 py-4 border-b border-surface-container flex items-center justify-between">
          <h2 className="font-headline text-[18px] font-semibold text-on-surface flex items-center gap-2">
            {mode === 'whatsapp' ? (
              <ExternalLink className="w-4 h-4 text-success" aria-hidden="true" />
            ) : (
              <GraduationCap className="w-4 h-4 text-primary" aria-hidden="true" />
            )}
            <span>
              {mode === 'whatsapp' ? 'Batch WhatsApp Community' : 'Upgrade Batch Plan'}
            </span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-md inline-flex items-center justify-center text-on-surface-variant hover:bg-surface-container-low"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 flex flex-col gap-4">
          <p className="font-title text-[14px] font-semibold text-on-surface">
            {course.title}
          </p>
          {mode === 'whatsapp' ? (
            <>
              <p className="font-body text-[13px] text-on-surface-variant">
                Receive daily class reminders, panel PDF alerts, and doubt-clearing schedules directly on your verified student WhatsApp group.
              </p>
              <button
                type="button"
                onClick={() =>
                  onConfirm(`WhatsApp invite link copied for ${course.title}.`)
                }
                className="w-full py-2.5 rounded-lg bg-success text-on-success font-label text-[13px] font-semibold inline-flex items-center justify-center gap-2"
              >
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
                <span>Copy Batch Invite Link</span>
              </button>
            </>
          ) : (
            <>
              <div className="p-4 rounded-lg bg-primary-tint text-on-primary-tint flex flex-col gap-1">
                <span className="inline-flex items-center gap-1 font-label text-[12px] font-semibold">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Ranker Test Series + Printed Booklets Add-on</span>
                </span>
                <p className="font-body text-[13px]">
                  Add 30 OMR mock tests and 1-on-1 mentor doubt sessions for ₹99 extra.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onConfirm(`Plan upgrade request noted for ${course.title}.`)
                }
                className="w-full py-2.5 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold"
              >
                Upgrade for ₹99
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
