import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  fetchAllCoursesFromApi,
  fetchLiveClassesFromApi,
  fetchMyCoursesFromApi,
} from './services/coursesApi';
import { fetchProfileFromApi } from './services/profileApi';
import { fetchNotificationsFromApi } from './services/notificationsApi';
import {
  checkStreamFromApi,
  FALLBACK_SUPER_STREAMS,
  fetchSuperStreamsFromApi,
  findMatchingStreamInGroups,
  formatStreamTargetBoard,
  saveStreamToApi,
} from './services/streamsApi';
import {
  COURSES,
  INITIAL_ENROLLED_IDS,
  INITIAL_NOTIFICATIONS,
  INITIAL_NOTES,
  INITIAL_PROFILE,
  LIVE_SESSIONS,
  PRACTICE_QUESTIONS,
} from './data/portalData';
import {
  ActiveStreamInfo,
  AuthSession,
  Course,
  LiveSession,
  LoginApiUser,
  NavPage,
  NotificationItem,
  PlaylistContentItem,
  SavedNote,
  StreamItem,
  StudentProfile,
  SuperStreamGroup,
  SupportTicket,
} from './types/portal';
import { AppShell } from './components/AppShell';
import { DashboardView } from './components/DashboardView';
import { AllCoursesView } from './components/AllCoursesView';
import { MyCoursesView } from './components/MyCoursesView';
import { CourseDetailView } from './components/CourseDetailView';
import { CoursePlaylistView } from './components/CoursePlaylistView';
import { LiveClassesView } from './components/LiveClassesView';
import { StreamsView } from './components/StreamsView';
import { ProfileView } from './components/ProfileView';
import { SupportView } from './components/SupportView';
import { SavedNotesView } from './components/SavedNotesView';
import { AuthView } from './components/AuthView';
import { LandingView } from './components/LandingView';
import {
  BatchActionModal,
  EnrollModal,
  NoteReaderModal,
  PracticeTestModal,
  VideoPlayerModal,
} from './components/PortalModals';

function streamIdToTargetBoard(streamId: string, fallback: string): string {
  const clean = streamId.trim();
  if (clean === '10') return 'Bihar Board · Class 10';
  if (clean === '12') return 'Bihar Board · Class 12';
  if (clean === '9') return 'Bihar Board · Class 9';
  if (clean === '11') return 'Bihar Board · Class 11';
  if (clean) return `Bihar Board · Stream ${clean}`;
  return fallback;
}

const SESSION_STORAGE_KEY = 'ks_active_session_v1';

function extractSubFromJwt(token: string): string {
  try {
    const parts = token.split('.');
    if (parts.length < 2) return '';
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = atob(base64);
    const payload = JSON.parse(json) as { sub?: unknown };
    if (typeof payload.sub === 'string' && payload.sub.trim()) {
      return payload.sub.trim();
    }
    if (typeof payload.sub === 'number' && Number.isFinite(payload.sub)) {
      return String(Math.trunc(payload.sub));
    }
  } catch {
    // ignore invalid token format
  }
  return '';
}

function readStoredSession(): {
  session: AuthSession;
  profile?: Partial<StudentProfile>;
  activeStream?: ActiveStreamInfo | null;
} | null {
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      session?: Partial<AuthSession>;
      profile?: Partial<StudentProfile>;
      activeStream?: ActiveStreamInfo | null;
    };
    const token =
      typeof parsed?.session?.accessToken === 'string'
        ? parsed.session.accessToken.trim().replace(/^bearer\s+/i, '').trim()
        : '';
    const rawUid = parsed?.session?.userId ?? parsed?.profile?.userId;
    const uid =
      (typeof rawUid === 'string'
        ? rawUid.trim()
        : typeof rawUid === 'number' && Number.isFinite(rawUid)
          ? String(Math.trunc(rawUid))
          : '') || extractSubFromJwt(token);
    if (!token) return null;
    return {
      session: {
        accessToken: token,
        tokenType: parsed.session?.tokenType || 'bearer',
        expiresIn:
          typeof parsed.session?.expiresIn === 'number'
            ? parsed.session.expiresIn
            : 1296000,
        userId: uid,
      },
      profile: parsed.profile,
      activeStream: parsed.activeStream ?? null,
    };
  } catch {
    return null;
  }
}

export default function App() {
  const [initialStored] = useState(() => readStoredSession());
  const [authSession, setAuthSession] = useState<AuthSession | null>(
    () => initialStored?.session ?? null
  );
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(
    () => Boolean(initialStored?.session?.accessToken)
  );
  const [unauthView, setUnauthView] = useState<'landing' | 'login' | 'signup'>('landing');
  const [preselectedBoard, setPreselectedBoard] = useState<string>('');
  const [rememberedMobile, setRememberedMobile] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('ks_saved_mobile') || '';
      return /^\d{10}$/.test(saved) ? saved : '';
    } catch {
      return '';
    }
  });
  const [activePage, setActivePage] = useState<NavPage>('dashboard');
  const [previousPage, setPreviousPage] = useState<NavPage>('all-courses');
  const [selectedCourseId, setSelectedCourseId] = useState<string>('84');

  const [isDark, setIsDark] = useState(false);
  const [profile, setProfile] = useState<StudentProfile>(() =>
    initialStored?.profile
      ? { ...INITIAL_PROFILE, ...initialStored.profile }
      : INITIAL_PROFILE
  );
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const hasStoredApiSession = Boolean(initialStored?.session?.accessToken);
  const [courses, setCourses] = useState<Course[]>(COURSES);
  const [isLoadingCourses, setIsLoadingCourses] = useState(false);
  const [myCourses, setMyCourses] = useState<Course[]>(() =>
    hasStoredApiSession
      ? []
      : COURSES.filter((c) => INITIAL_ENROLLED_IDS.includes(c.id))
  );
  const [isLoadingMyCourses, setIsLoadingMyCourses] = useState(false);
  const [liveSessions, setLiveSessions] = useState<LiveSession[]>(() =>
    hasStoredApiSession
      ? []
      : LIVE_SESSIONS.map((s) => ({ ...s, isPurchased: undefined }))
  );
  const [activeLiveSessionId, setActiveLiveSessionId] = useState<string | null>(null);
  const [isLoadingLiveClasses, setIsLoadingLiveClasses] = useState(false);
  const [manualEnrolledIds, setManualEnrolledIds] = useState<string[]>(() =>
    hasStoredApiSession ? [] : INITIAL_ENROLLED_IDS
  );
  const [catalogPurchasedIds, setCatalogPurchasedIds] = useState<string[]>([]);
  const [livePurchasedIds, setLivePurchasedIds] = useState<string[]>([]);
  const enrolledIds = useMemo(() => {
    const merged = new Set<string>();
    for (const c of myCourses) {
      if (c.id) merged.add(String(c.id).trim());
    }
    for (const id of manualEnrolledIds) {
      if (id) merged.add(String(id).trim());
    }
    for (const id of catalogPurchasedIds) {
      if (id) merged.add(String(id).trim());
    }
    for (const id of livePurchasedIds) {
      if (id) merged.add(String(id).trim());
    }
    return Array.from(merged);
  }, [myCourses, manualEnrolledIds, catalogPurchasedIds, livePurchasedIds]);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [isLoadingNotifications, setIsLoadingNotifications] = useState(false);
  const [superStreams, setSuperStreams] = useState<SuperStreamGroup[]>(
    FALLBACK_SUPER_STREAMS
  );
  const superStreamsRef = useRef<SuperStreamGroup[]>(FALLBACK_SUPER_STREAMS);
  superStreamsRef.current = superStreams;
  const [activeStream, setActiveStream] = useState<ActiveStreamInfo | null>(
    () => initialStored?.activeStream ?? null
  );
  const [streamMedium, setStreamMedium] = useState<'Hindi' | 'English'>(
    () => initialStored?.activeStream?.medium ?? 'Hindi'
  );
  const [savingStreamId, setSavingStreamId] = useState<string | null>(null);
  const [isLoadingStreams, setIsLoadingStreams] = useState(false);
  const hasManualStreamSelectionRef = useRef(false);
  const resolvedActiveStream = useMemo<ActiveStreamInfo | null>(() => {
    if (activeStream) {
      if (activeStream.imageUrl) return activeStream;
      const matched = findMatchingStreamInGroups(superStreams, {
        streamId: activeStream.streamId || profile.streamId,
        superStreamName: activeStream.superStreamName,
        streamName: activeStream.streamName,
      });
      if (matched) {
        return {
          ...activeStream,
          streamId: activeStream.streamId || matched.stream.id,
          streamImage: activeStream.streamImage || matched.stream.streamImage,
          imageUrl: matched.stream.imageUrl,
        };
      }
      return activeStream;
    }

    const matchedById = findMatchingStreamInGroups(superStreams, {
      streamId: profile.streamId || '10',
    });
    if (matchedById) {
      return {
        streamId: matchedById.stream.id,
        superStreamName: matchedById.group.superStreamName,
        streamName: matchedById.stream.streamName,
        streamImage: matchedById.stream.streamImage,
        imageUrl: matchedById.stream.imageUrl,
        medium: streamMedium,
      };
    }

    return null;
  }, [activeStream, superStreams, profile.streamId, streamMedium]);
  const [notes, setNotes] = useState<SavedNote[]>(INITIAL_NOTES);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);

  const [videosWatchedCount, setVideosWatchedCount] = useState(9);
  const [pdfsOpenedCount, setPdfsOpenedCount] = useState(0);
  const [testsTakenCount, setTestsTakenCount] = useState(0);

  // Modals & toast state
  const [playerState, setPlayerState] = useState<{
    course?: Course;
    lectureId?: string;
    liveSession?: LiveSession;
    introMode?: boolean;
    youtubeId?: string | null;
  } | null>(null);
  const [enrollTarget, setEnrollTarget] = useState<Course | null>(null);
  const [readingNote, setReadingNote] = useState<SavedNote | null>(null);
  const [practiceTestOpen, setPracticeTestOpen] = useState(false);
  const [batchAction, setBatchAction] = useState<{
    mode: 'whatsapp' | 'upgrade';
    course: Course;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showingLanding = !isAuthenticated && unauthView === 'landing';

  useEffect(() => {
    const root = document.documentElement;
    if (isDark && !showingLanding) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark, showingLanding]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  }, []);

  const loadLiveCourses = useCallback(
    async (accessToken: string, streamId: string, notifyOnSuccess = false) => {
      setIsLoadingCourses(true);
      const result = await fetchAllCoursesFromApi(accessToken, streamId, false);
      setIsLoadingCourses(false);

      if (result.courses.length > 0) {
        setCourses((prev) => {
          const liveIds = new Set(result.courses.map((c) => c.id));
          const preservedNonCatalog = prev.filter(
            (c) => !c.showInCatalog && !liveIds.has(c.id)
          );
          return [...result.courses, ...preservedNonCatalog];
        });

        setCatalogPurchasedIds(result.purchasedIds);

        if (notifyOnSuccess) {
          showToast(`Loaded ${result.courses.length} live courses.`);
        }
      } else if (notifyOnSuccess && result.error) {
        showToast(result.error);
      }
    },
    [showToast]
  );

  const loadMyCourses = useCallback(
    async (accessToken: string, userId: string, notifyOnSuccess = false) => {
      if (!accessToken || !userId) return;
      setIsLoadingMyCourses(true);
      const result = await fetchMyCoursesFromApi(accessToken, userId, false);
      setIsLoadingMyCourses(false);

      if (result.courses.length > 0) {
        setMyCourses(result.courses);
        if (notifyOnSuccess) {
          showToast(`Loaded ${result.courses.length} purchased courses.`);
        }
      } else if (!result.error) {
        // Live API succeeded and returned 0 purchased courses
        setMyCourses([]);
      } else if (result.cloudflareBlocked) {
        setMyCourses((prev) =>
          prev.length > 0
            ? prev
            : COURSES.filter((c) => INITIAL_ENROLLED_IDS.includes(c.id))
        );
      } else if (notifyOnSuccess && result.error) {
        showToast(result.error);
      }
    },
    [showToast]
  );

  const loadLiveClasses = useCallback(
    async (accessToken: string, userId: string, notifyOnSuccess = false) => {
      if (!accessToken || !userId) return;
      setIsLoadingLiveClasses(true);
      const result = await fetchLiveClassesFromApi(accessToken, userId);
      setIsLoadingLiveClasses(false);

      if (result.sessions.length > 0) {
        setLiveSessions(result.sessions);
        setLivePurchasedIds(result.purchasedCourseIds);

        if (notifyOnSuccess) {
          showToast(`Loaded ${result.sessions.length} live classes.`);
        }
      } else if (!result.error) {
        setLiveSessions([]);
        setLivePurchasedIds([]);
      } else if (result.cloudflareBlocked) {
        setLiveSessions((prev) =>
          prev.length > 0
            ? prev
            : LIVE_SESSIONS.map((s) => ({ ...s, isPurchased: undefined }))
        );
      } else if (notifyOnSuccess && result.error) {
        showToast(result.error);
      }
    },
    [showToast]
  );

  const loadStudentProfile = useCallback(
    async (accessToken: string, userId: string, notifyOnSuccess = false) => {
      if (!accessToken || !userId) return;
      setIsLoadingProfile(true);
      const result = await fetchProfileFromApi(accessToken, userId);
      setIsLoadingProfile(false);

      if (result.user) {
        const apiUser = result.user;
        setProfile((prev) => ({
          ...prev,
          userId: apiUser.userId || prev.userId,
          fullName: apiUser.name || prev.fullName,
          email: apiUser.email || prev.email,
          mobile: apiUser.mobile || prev.mobile,
          city: apiUser.city || prev.city,
          state: apiUser.state || prev.state,
          userPic: apiUser.userPic || prev.userPic || '',
          lastUpdated: 'Just now',
        }));

        if (notifyOnSuccess) {
          showToast('Profile synced successfully.');
        }
      } else if (notifyOnSuccess && result.error) {
        showToast(result.error);
      }
    },
    [showToast]
  );

  const loadNotifications = useCallback(
    async (accessToken: string, userId: string, notifyOnSuccess = false) => {
      if (!accessToken || !userId) return;
      setIsLoadingNotifications(true);
      const result = await fetchNotificationsFromApi(accessToken, userId);
      setIsLoadingNotifications(false);

      if (result.notifications.length > 0) {
        setNotifications((prev) => {
          const readIds = new Set(prev.filter((n) => !n.unread).map((n) => n.id));
          return result.notifications.map((item) => ({
            ...item,
            unread: readIds.has(item.id) ? false : item.unread,
          }));
        });

        if (notifyOnSuccess) {
          showToast(`Loaded ${result.notifications.length} notifications.`);
        }
      } else if (notifyOnSuccess && result.error) {
        showToast(result.error);
      }
    },
    [showToast]
  );

  const loadSuperStreams = useCallback(async (accessToken: string, userId: string) => {
    if (!accessToken || !userId) return;
    setIsLoadingStreams(true);
    const result = await fetchSuperStreamsFromApi(accessToken, userId);
    setIsLoadingStreams(false);

    if (result.superStreams.length > 0) {
      setSuperStreams(result.superStreams);

      if (!hasManualStreamSelectionRef.current && result.selectedStreamId) {
        const matched = findMatchingStreamInGroups(result.superStreams, {
          streamId: result.selectedStreamId,
        });
        if (matched) {
          const nextBoard = formatStreamTargetBoard(
            matched.group.superStreamName,
            matched.stream.streamName
          );
          setActiveStream((prev) =>
            prev
              ? prev
              : {
                  streamId: matched.stream.id,
                  superStreamName: matched.group.superStreamName,
                  streamName: matched.stream.streamName,
                  streamImage: matched.stream.streamImage,
                  imageUrl: matched.stream.imageUrl,
                }
          );
          setProfile((prev) =>
            prev.streamId === matched.stream.id && prev.targetBoard === nextBoard
              ? prev
              : {
                  ...prev,
                  streamId: matched.stream.id,
                  targetBoard: nextBoard,
                }
          );
        }
      }
    }
  }, []);

  const loadCheckStream = useCallback(async (accessToken: string, userId: string) => {
    if (!accessToken || !userId) return;
    const result = await checkStreamFromApi(accessToken, userId);

    if (result.stream) {
      const matched = findMatchingStreamInGroups(superStreamsRef.current, {
        streamId: result.stream.streamId,
        superStreamName: result.stream.superStreamName,
        streamName: result.stream.streamName,
      });

      const resolvedId = result.stream.streamId || matched?.stream.id;
      const resolvedSuper =
        result.stream.superStreamName || matched?.group.superStreamName || '';
      const resolvedName =
        result.stream.streamName || matched?.stream.streamName || '';
      const resolvedImage =
        result.stream.streamImage || matched?.stream.streamImage || '';
      const resolvedImageUrl =
        result.stream.imageUrl || matched?.stream.imageUrl || '';

      setActiveStream({
        streamId: resolvedId,
        superStreamName: resolvedSuper,
        streamName: resolvedName,
        streamImage: resolvedImage,
        imageUrl: resolvedImageUrl,
        medium: result.stream.medium,
      });

      if (result.stream.medium) {
        setStreamMedium(result.stream.medium);
      }

      if (!hasManualStreamSelectionRef.current) {
        const nextBoard = formatStreamTargetBoard(resolvedSuper, resolvedName);
        setProfile((prev) => {
          const nextStreamId = resolvedId || prev.streamId;
          const nextTargetBoard = nextBoard || prev.targetBoard;
          if (
            prev.streamId === nextStreamId &&
            prev.targetBoard === nextTargetBoard
          ) {
            return prev;
          }
          return {
            ...prev,
            streamId: nextStreamId,
            targetBoard: nextTargetBoard,
          };
        });
      }
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !authSession?.accessToken) return;
    void loadLiveCourses(authSession.accessToken, profile.streamId || '10', false);
  }, [isAuthenticated, authSession?.accessToken, profile.streamId, loadLiveCourses]);

  useEffect(() => {
    if (!isAuthenticated || !authSession?.accessToken) return;
    const uid = authSession.userId || profile.userId || '';
    if (uid) {
      void loadLiveClasses(authSession.accessToken, uid, false);
    }
  }, [
    isAuthenticated,
    authSession?.accessToken,
    authSession?.userId,
    profile.userId,
    loadLiveClasses,
  ]);

  useEffect(() => {
    if (!isAuthenticated || !authSession?.accessToken) return;
    const uid = authSession.userId || profile.userId || '';
    if (uid) {
      void loadMyCourses(authSession.accessToken, uid, false);
      void loadStudentProfile(authSession.accessToken, uid, false);
      void loadNotifications(authSession.accessToken, uid, false);
      void loadSuperStreams(authSession.accessToken, uid);
      void loadCheckStream(authSession.accessToken, uid);
    }
  }, [
    isAuthenticated,
    authSession?.accessToken,
    authSession?.userId,
    profile.userId,
    loadMyCourses,
    loadStudentProfile,
    loadNotifications,
    loadSuperStreams,
    loadCheckStream,
  ]);

  useEffect(() => {
    if (activePage !== 'my-courses' || !isAuthenticated || !authSession?.accessToken) {
      return;
    }
    const uid = authSession.userId || profile.userId || '';
    if (uid) {
      void loadMyCourses(authSession.accessToken, uid, false);
    }
  }, [
    activePage,
    isAuthenticated,
    authSession?.accessToken,
    authSession?.userId,
    profile.userId,
    loadMyCourses,
  ]);

  useEffect(() => {
    if (activePage !== 'live-classes' || !isAuthenticated || !authSession?.accessToken) {
      return;
    }
    const uid = authSession.userId || profile.userId || '';
    if (uid) {
      void loadLiveClasses(authSession.accessToken, uid, false);
      void loadMyCourses(authSession.accessToken, uid, false);
    }
  }, [
    activePage,
    isAuthenticated,
    authSession?.accessToken,
    authSession?.userId,
    profile.userId,
    loadLiveClasses,
    loadMyCourses,
  ]);

  useEffect(() => {
    if (activePage !== 'profile' || !isAuthenticated || !authSession?.accessToken) {
      return;
    }
    const uid = authSession.userId || profile.userId || '';
    if (uid) {
      void loadStudentProfile(authSession.accessToken, uid, false);
    }
  }, [
    activePage,
    isAuthenticated,
    authSession?.accessToken,
    authSession?.userId,
    profile.userId,
    loadStudentProfile,
  ]);

  useEffect(() => {
    if (activePage !== 'streams' || !isAuthenticated || !authSession?.accessToken) {
      return;
    }
    const uid = authSession.userId || profile.userId || '';
    if (uid) {
      void loadSuperStreams(authSession.accessToken, uid);
      void loadCheckStream(authSession.accessToken, uid);
    }
  }, [
    activePage,
    isAuthenticated,
    authSession?.accessToken,
    authSession?.userId,
    profile.userId,
    loadSuperStreams,
    loadCheckStream,
  ]);

  const applySelectedStreamLocally = useCallback(
    (
      group: SuperStreamGroup,
      stream: StreamItem,
      medium: 'Hindi' | 'English'
    ) => {
      const nextBoard = formatStreamTargetBoard(
        group.superStreamName,
        stream.streamName
      );
      const nextActiveStream: ActiveStreamInfo = {
        streamId: stream.id,
        superStreamName: group.superStreamName,
        streamName: stream.streamName,
        streamImage: stream.streamImage,
        imageUrl: stream.imageUrl,
        medium,
      };
      setActiveStream(nextActiveStream);
      setProfile((prev) => {
        const updated: StudentProfile = {
          ...prev,
          streamId: stream.id,
          targetBoard: nextBoard,
          lastUpdated: 'Just now',
        };
        if (authSession) {
          try {
            sessionStorage.setItem(
              SESSION_STORAGE_KEY,
              JSON.stringify({
                session: authSession,
                profile: updated,
                activeStream: nextActiveStream,
              })
            );
          } catch {
            // ignore storage errors
          }
        }
        return updated;
      });
      return nextBoard;
    },
    [authSession]
  );

  const handleSelectStream = useCallback(
    async (group: SuperStreamGroup, stream: StreamItem) => {
      hasManualStreamSelectionRef.current = true;
      const uid = authSession?.userId || profile.userId || '';

      if (!authSession?.accessToken || !uid) {
        const nextBoard = applySelectedStreamLocally(group, stream, streamMedium);
        showToast(`Stream switched to ${nextBoard} (${streamMedium}).`);
        return;
      }

      setSavingStreamId(stream.id);
      const saveRes = await saveStreamToApi(
        authSession.accessToken,
        uid,
        stream.id,
        streamMedium
      );
      setSavingStreamId(null);

      if (saveRes.ok) {
        const confirmedMedium = saveRes.medium || streamMedium;
        const nextBoard = applySelectedStreamLocally(
          group,
          stream,
          confirmedMedium
        );
        showToast(`Stream saved: ${nextBoard} (${confirmedMedium}).`);
        void loadCheckStream(authSession.accessToken, uid);
      } else if (saveRes.cloudflareBlocked) {
        const nextBoard = applySelectedStreamLocally(group, stream, streamMedium);
        showToast(`Switched to ${nextBoard} (${streamMedium}).`);
      } else {
        showToast(saveRes.error || 'Could not save stream right now.');
      }
    },
    [
      authSession?.accessToken,
      authSession?.userId,
      profile.userId,
      streamMedium,
      applySelectedStreamLocally,
      loadCheckStream,
      showToast,
    ]
  );

  const handleMediumChange = useCallback(
    async (nextMedium: 'Hindi' | 'English') => {
      setStreamMedium(nextMedium);
      const activeId = resolvedActiveStream?.streamId || profile.streamId || '';
      const uid = authSession?.userId || profile.userId || '';
      if (!authSession?.accessToken || !uid || !activeId) {
        showToast(`Medium set to ${nextMedium}.`);
        return;
      }

      setSavingStreamId(activeId);
      const saveRes = await saveStreamToApi(
        authSession.accessToken,
        uid,
        activeId,
        nextMedium
      );
      setSavingStreamId(null);

      if (saveRes.ok) {
        setActiveStream((prev) => (prev ? { ...prev, medium: nextMedium } : prev));
        showToast(`Medium saved: ${nextMedium}.`);
      } else if (saveRes.cloudflareBlocked) {
        setActiveStream((prev) => (prev ? { ...prev, medium: nextMedium } : prev));
        showToast(`Medium switched to ${nextMedium}.`);
      } else {
        showToast(saveRes.error || 'Could not update medium.');
      }
    },
    [
      resolvedActiveStream?.streamId,
      profile.streamId,
      profile.userId,
      authSession?.accessToken,
      authSession?.userId,
      showToast,
    ]
  );

  const navigateTo = (page: NavPage) => {
    if (page !== 'course-detail' && page !== 'course-playlist') {
      setPreviousPage(page);
    }
    setActiveLiveSessionId(null);
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openLiveSession = (session: LiveSession) => {
    setActiveLiveSessionId(session.id);
    setPreviousPage('live-classes');
    setActivePage('live-classes');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openCourseDetail = (courseId: string) => {
    if (activePage !== 'course-detail' && activePage !== 'course-playlist') {
      setPreviousPage(activePage);
    }
    setSelectedCourseId(courseId);
    setActivePage('course-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openCoursePlaylist = (courseId: string) => {
    if (activePage !== 'course-playlist' && activePage !== 'course-detail') {
      setPreviousPage(activePage);
    }
    setSelectedCourseId(courseId);
    setActivePage('course-playlist');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleWatchPlaylistVideo = (course: Course, item: PlaylistContentItem) => {
    const existing = item.lectureId
      ? course.lectures.find((l) => l.id === item.lectureId)
      : undefined;
    if (existing) {
      setPlayerState({
        course,
        lectureId: existing.id,
        youtubeId: item.youtubeId || existing.youtubeId || course.introVideoId,
      });
      return;
    }

    const virtualCourse: Course = {
      ...course,
      lectures: [
        {
          id: item.id,
          title: item.title,
          subject: course.title,
          duration: item.duration || '42:00',
          completed: Boolean(item.completed),
          progressPercent: item.progressPercent ?? 0,
          summary:
            item.summary ||
            `${item.title} — Recorded batch lecture with downloadable panel PDF.`,
          hasPanelPdf: true,
          youtubeId: item.youtubeId || course.introVideoId,
        },
        ...course.lectures,
      ],
    };

    setPlayerState({
      course: virtualCourse,
      lectureId: item.id,
      youtubeId: item.youtubeId || course.introVideoId,
    });
  };

  const handleOpenPlaylistPdf = (_course: Course, _item: PlaylistContentItem) => {
    setPdfsOpenedCount((n) => n + 1);
  };

  const handleConfirmEnroll = (course: Course) => {
    setManualEnrolledIds((prev) =>
      prev.includes(course.id) ? prev : [...prev, course.id]
    );
    setMyCourses((prev) =>
      prev.some((c) => c.id === course.id) ? prev : [...prev, course]
    );
    setEnrollTarget(null);
    showToast(`Enrolled in ${course.title}!`);
  };

  const handleSyncPurchased = useCallback(
    (courseId: string) => {
      setManualEnrolledIds((prev) =>
        prev.includes(courseId) ? prev : [...prev, courseId]
      );
      setMyCourses((prev) => {
        if (prev.some((c) => c.id === courseId)) return prev;
        const found = courses.find((c) => c.id === courseId);
        return found ? [...prev, found] : prev;
      });
    },
    [courses]
  );

  const handleCompleteLecture = (courseId: string, lectureId: string) => {
    let newlyCompleted = false;
    setCourses((prev) =>
      prev.map((c) => {
        if (c.id !== courseId) return c;
        const updatedLectures = c.lectures.map((lec) => {
          if (lec.id !== lectureId) return lec;
          if (!lec.completed) newlyCompleted = true;
          return { ...lec, completed: true, progressPercent: 100 };
        });
        const completedCount = newlyCompleted
          ? Math.min(c.totalLectures, c.completedLectures + 1)
          : c.completedLectures;
        const progressPercent = Math.round((completedCount / c.totalLectures) * 100);
        return {
          ...c,
          lectures: updatedLectures,
          completedLectures: completedCount,
          progressPercent,
        };
      })
    );
    if (newlyCompleted) {
      setVideosWatchedCount((n) => n + 1);
      showToast('Lecture marked as completed.');
    }
  };

  const handleOpenNote = (note: SavedNote) => {
    setReadingNote(note);
    setPdfsOpenedCount((n) => n + 1);
  };

  const handleDownloadNote = (note: SavedNote) => {
    setPdfsOpenedCount((n) => n + 1);
    const content = [
      `${note.title}`,
      `${note.courseTitle} — ${note.subject}`,
      `Updated: ${note.updatedAt}`,
      '',
      'KEY HIGHLIGHTS:',
      ...note.highlights.map((h, i) => `${i + 1}. ${h}`),
      '',
      'IMPORTANT FORMULAS:',
      ...note.formulas.map((f) => `- ${f}`),
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${note.id}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Downloaded study notes: ${note.title}`);
  };

  const handleToggleBookmark = (noteId: string) => {
    setNotes((prev) =>
      prev.map((n) => (n.id === noteId ? { ...n, bookmarked: !n.bookmarked } : n))
    );
  };

  const handleCreateTicket = (
    payload: Omit<SupportTicket, 'id' | 'createdAt' | 'status'>
  ) => {
    const newTicket: SupportTicket = {
      ...payload,
      id: `TKT-${1042 + tickets.length}`,
      createdAt: 'Just now',
      status: 'Open',
    };
    setTickets((prev) => [newTicket, ...prev]);
  };

  const handleResolveTicket = (ticketId: string) => {
    setTickets((prev) =>
      prev.map((t) => (t.id === ticketId ? { ...t, status: 'Resolved' } : t))
    );
    showToast(`Ticket #${ticketId} marked as resolved.`);
  };

  const enrolledCourses = myCourses;
  const selectedCourse =
    myCourses.find((c) => c.id === selectedCourseId) ??
    courses.find((c) => c.id === selectedCourseId) ??
    myCourses[0] ??
    courses[0];

  const handleLoginSuccess = (
    apiUser: LoginApiUser,
    session: AuthSession,
    rememberMe: boolean
  ) => {
    const mappedBoard = streamIdToTargetBoard(
      apiUser.streamId,
      profile.targetBoard
    );
    const updatedProfile: StudentProfile = {
      ...profile,
      userId: apiUser.userId || profile.userId,
      fullName: apiUser.name || profile.fullName,
      email: apiUser.email || profile.email,
      mobile: apiUser.mobile || profile.mobile,
      userPic: apiUser.userPic || '',
      streamId: apiUser.streamId || profile.streamId,
      targetBoard: mappedBoard,
      lastUpdated: 'Just now',
    };

    hasManualStreamSelectionRef.current = false;
    setSuperStreams(FALLBACK_SUPER_STREAMS);
    setActiveStream(null);
    setStreamMedium('Hindi');
    setProfile(updatedProfile);
    setMyCourses([]);
    setManualEnrolledIds([]);
    setCatalogPurchasedIds([]);
    setLivePurchasedIds([]);
    setLiveSessions([]);
    setAuthSession(session);
    setIsAuthenticated(true);
    setActivePage('dashboard');
    try {
      sessionStorage.setItem(
        SESSION_STORAGE_KEY,
        JSON.stringify({ session, profile: updatedProfile })
      );
      if (rememberMe && updatedProfile.mobile) {
        localStorage.setItem('ks_saved_mobile', updatedProfile.mobile);
        setRememberedMobile(updatedProfile.mobile);
      } else {
        localStorage.removeItem('ks_saved_mobile');
        setRememberedMobile('');
      }
      // Ensure no legacy auth flag remains in localStorage
      localStorage.removeItem('ks_student_auth');
    } catch {
      // ignore storage errors
    }
    showToast(`Welcome back, ${updatedProfile.fullName}!`);
  };

  const handleSignUpSuccess = (newProfile: StudentProfile) => {
    setProfile(newProfile);
    setAuthSession(null);
    setMyCourses(COURSES.filter((c) => INITIAL_ENROLLED_IDS.includes(c.id)));
    setManualEnrolledIds(INITIAL_ENROLLED_IDS);
    setCatalogPurchasedIds([]);
    setLivePurchasedIds([]);
    setLiveSessions(LIVE_SESSIONS.map((s) => ({ ...s, isPurchased: undefined })));
    setIsAuthenticated(true);
    setActivePage('dashboard');
    showToast(`Account created! Welcome, ${newProfile.fullName}.`);
  };

  const handleSignOut = () => {
    setAuthSession(null);
    setIsAuthenticated(false);
    setUnauthView('landing');
    setCourses(COURSES);
    setMyCourses(COURSES.filter((c) => INITIAL_ENROLLED_IDS.includes(c.id)));
    setManualEnrolledIds(INITIAL_ENROLLED_IDS);
    setCatalogPurchasedIds([]);
    setLivePurchasedIds([]);
    setLiveSessions(LIVE_SESSIONS.map((s) => ({ ...s, isPurchased: undefined })));
    hasManualStreamSelectionRef.current = false;
    setSuperStreams(FALLBACK_SUPER_STREAMS);
    setActiveStream(null);
    setStreamMedium('Hindi');
    setNotifications(INITIAL_NOTIFICATIONS);
    setActivePage('dashboard');
    try {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
      localStorage.removeItem('ks_student_auth');
    } catch {
      // ignore storage errors
    }
    showToast('Logged out successfully.');
  };

  if (!isAuthenticated) {
    return (
      <>
        {unauthView === 'landing' ? (
          <LandingView
            onOpenLogin={() => setUnauthView('login')}
            onOpenSignUp={(board) => {
              setPreselectedBoard(board || '');
              setUnauthView('signup');
            }}
            onNotify={showToast}
          />
        ) : (
          <AuthView
            isDark={isDark}
            onToggleTheme={() => setIsDark((d) => !d)}
            initialMobile={rememberedMobile}
            initialMode={unauthView === 'signup' ? 'signup' : 'login'}
            initialBoard={preselectedBoard}
            onBackToLanding={() => setUnauthView('landing')}
            onLoginSuccess={handleLoginSuccess}
            onSignUpSuccess={handleSignUpSuccess}
            onNotify={showToast}
          />
        )}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:bottom-5 sm:right-5 z-50 px-4 py-3 rounded-xl bg-primary text-on-primary shadow-lg font-label text-[13px] font-semibold flex items-center gap-2 sm:max-w-sm"
          >
            <span>{toast}</span>
          </div>
        )}
      </>
    );
  }

  return (
    <AppShell
      activePage={activePage}
      onNavigate={navigateTo}
      onBackFromDetail={() => navigateTo(previousPage)}
      profile={profile}
      activeStream={resolvedActiveStream}
      isDark={isDark}
      onToggleTheme={() => setIsDark((d) => !d)}
      notifications={notifications}
      isLoadingNotifications={isLoadingNotifications}
      onRefreshNotifications={
        authSession?.accessToken && (authSession.userId || profile.userId)
          ? () =>
              void loadNotifications(
                authSession.accessToken,
                authSession.userId || profile.userId || '',
                true
              )
          : undefined
      }
      onMarkAllRead={() =>
        setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))
      }
      onNotificationClick={(notif) => {
        setNotifications((prev) =>
          prev.map((n) => (n.id === notif.id ? { ...n, unread: false } : n))
        );
        if (notif.actionUrl?.startsWith('live_event:')) {
          const eventId = notif.actionUrl.split(':')[1]?.trim();
          const matchedSession = eventId
            ? liveSessions.find((s) => s.id === eventId)
            : undefined;
          if (matchedSession) {
            const isUnlocked =
              Boolean(matchedSession.isPurchased) ||
              (matchedSession.courseIds ?? [matchedSession.courseId]).some((id) =>
                enrolledIds.includes(id)
              );
            if (isUnlocked) {
              openLiveSession(matchedSession);
              return;
            }
          }
          navigateTo('live-classes');
          return;
        }
        navigateTo(notif.targetPage);
      }}
      onSignOut={handleSignOut}
    >
      {activePage === 'dashboard' && (
        <DashboardView
          profile={profile}
          enrolledCount={enrolledCourses.length}
          videosWatchedCount={videosWatchedCount}
          pdfsOpenedCount={pdfsOpenedCount}
          testsTakenCount={testsTakenCount}
          courses={courses}
          onExploreCourse={openCourseDetail}
          onNavigate={navigateTo}
          onResumeLecture={(courseId, lectureId) => {
            const c = courses.find((item) => item.id === courseId);
            if (c) {
              setPlayerState({ course: c, lectureId });
            }
          }}
          onJoinLiveClass={() => {
            const activeLive =
              liveSessions.find(
                (s) =>
                  s.isPurchased ||
                  (s.courseIds ?? [s.courseId]).some((id) => enrolledIds.includes(id))
              ) ?? liveSessions[0];
            if (activeLive) {
              openLiveSession(activeLive);
            }
          }}
          onStartPracticeTest={() => setPracticeTestOpen(true)}
        />
      )}

      {activePage === 'all-courses' && (
        <AllCoursesView
          courses={courses}
          enrolledIds={enrolledIds}
          isLoading={isLoadingCourses}
          onRefresh={
            authSession?.accessToken
              ? () =>
                  void loadLiveCourses(
                    authSession.accessToken,
                    profile.streamId || '10',
                    true
                  )
              : undefined
          }
          onViewDetails={openCourseDetail}
          onBuyOrEnroll={(course) => setEnrollTarget(course)}
          onOpenPlaylist={openCoursePlaylist}
        />
      )}

      {activePage === 'my-courses' && (
        <MyCoursesView
          enrolledCourses={enrolledCourses}
          isLoading={isLoadingMyCourses}
          onRefresh={
            authSession?.accessToken && (authSession.userId || profile.userId)
              ? () =>
                  void loadMyCourses(
                    authSession.accessToken,
                    authSession.userId || profile.userId || '',
                    true
                  )
              : undefined
          }
          onViewDetails={openCourseDetail}
          onOpenPlaylist={openCoursePlaylist}
          onJoinWhatsApp={(course) => setBatchAction({ mode: 'whatsapp', course })}
          onUpgradePlan={(course) => setBatchAction({ mode: 'upgrade', course })}
          onBrowseCourses={() => navigateTo('all-courses')}
        />
      )}

      {activePage === 'course-detail' && selectedCourse && (
        <CourseDetailView
          key={selectedCourse.id}
          course={selectedCourse}
          isEnrolled={enrolledIds.includes(selectedCourse.id)}
          accessToken={authSession?.accessToken}
          userId={authSession?.userId || profile.userId}
          onSyncPurchased={handleSyncPurchased}
          onEnroll={(course) => setEnrollTarget(course)}
          onOpenPlaylist={openCoursePlaylist}
          onWatchIntro={(course, youtubeId) =>
            setPlayerState({ course, introMode: true, youtubeId })
          }
          onNotify={showToast}
        />
      )}

      {activePage === 'course-playlist' && selectedCourse && (
        <CoursePlaylistView
          key={selectedCourse.id}
          course={selectedCourse}
          accessToken={authSession?.accessToken}
          userId={authSession?.userId || profile.userId}
          studentWatermark={
            profile.mobile?.trim() ? profile.mobile.trim() : undefined
          }
          onWatchVideo={handleWatchPlaylistVideo}
          onDownloadPdf={handleOpenPlaylistPdf}
          onViewCourseDetails={openCourseDetail}
          onNotify={showToast}
        />
      )}

      {activePage === 'live-classes' && (
        <LiveClassesView
          sessions={liveSessions}
          enrolledIds={enrolledIds}
          enrolledCourses={myCourses}
          isLoading={isLoadingLiveClasses || isLoadingMyCourses}
          accessToken={authSession?.accessToken}
          userId={authSession?.userId || profile.userId}
          studentProfile={profile}
          activeSessionId={activeLiveSessionId}
          onSelectSession={(session) =>
            setActiveLiveSessionId(session ? session.id : null)
          }
          onUnlockCourse={(courseId, courseIds) => {
            const candidateIds =
              courseIds && courseIds.length > 0 ? courseIds : [courseId];
            const matched = candidateIds.find((id) =>
              courses.some((c) => c.id === id)
            );
            openCourseDetail(matched || courseId);
          }}
          onNotify={showToast}
        />
      )}

      {activePage === 'streams' && (
        <StreamsView
          superStreams={superStreams}
          selectedStreamId={resolvedActiveStream?.streamId || profile.streamId || '10'}
          activeStream={resolvedActiveStream}
          selectedMedium={streamMedium}
          savingStreamId={savingStreamId}
          isLoading={isLoadingStreams}
          onMediumChange={(med) => void handleMediumChange(med)}
          onSelectStream={(group, stream) => void handleSelectStream(group, stream)}
        />
      )}

      {activePage === 'profile' && (
        <ProfileView
          profile={profile}
          isLoading={isLoadingProfile}
          onRefresh={
            authSession?.accessToken && (authSession.userId || profile.userId)
              ? () =>
                  void loadStudentProfile(
                    authSession.accessToken,
                    authSession.userId || profile.userId || '',
                    true
                  )
              : undefined
          }
          onSaveProfile={setProfile}
          onNotify={showToast}
        />
      )}

      {activePage === 'support' && (
        <SupportView
          tickets={tickets}
          onCreateTicket={handleCreateTicket}
          onResolveTicket={handleResolveTicket}
          onNotify={showToast}
        />
      )}

      {activePage === 'notes' && (
        <SavedNotesView
          notes={notes}
          onOpenNote={handleOpenNote}
          onDownloadNote={handleDownloadNote}
          onToggleBookmark={handleToggleBookmark}
        />
      )}

      {/* Modals */}
      {playerState && (
        <VideoPlayerModal
          course={playerState.course}
          initialLectureId={playerState.lectureId}
          liveSession={playerState.liveSession}
          introMode={playerState.introMode}
          youtubeId={playerState.youtubeId}
          onClose={() => setPlayerState(null)}
          onCompleteLecture={handleCompleteLecture}
          onOpenNoteByTitle={(courseTitle) => {
            const found =
              notes.find((n) => n.courseTitle === courseTitle) ?? notes[0];
            setPlayerState(null);
            if (found) handleOpenNote(found);
          }}
        />
      )}

      {enrollTarget && (
        <EnrollModal
          course={enrollTarget}
          onClose={() => setEnrollTarget(null)}
          onConfirmEnroll={handleConfirmEnroll}
        />
      )}

      {readingNote && (
        <NoteReaderModal
          note={readingNote}
          onClose={() => setReadingNote(null)}
          onDownload={handleDownloadNote}
        />
      )}

      {practiceTestOpen && (
        <PracticeTestModal
          questions={PRACTICE_QUESTIONS}
          onClose={() => setPracticeTestOpen(false)}
          onCompleteTest={(score, total) => {
            setTestsTakenCount((n) => n + 1);
            showToast(`Practice test scored ${score}/${total}.`);
          }}
        />
      )}

      {batchAction && (
        <BatchActionModal
          mode={batchAction.mode}
          course={batchAction.course}
          onClose={() => setBatchAction(null)}
          onConfirm={(msg) => {
            setBatchAction(null);
            showToast(msg);
          }}
        />
      )}

      {/* Non-intrusive Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:bottom-5 sm:right-5 z-50 px-4 py-3 rounded-xl bg-primary text-on-primary shadow-lg font-label text-[13px] font-semibold flex items-center gap-2 sm:max-w-sm"
        >
          <span>{toast}</span>
        </div>
      )}
    </AppShell>
  );
}
