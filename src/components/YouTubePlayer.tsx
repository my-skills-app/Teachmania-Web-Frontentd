import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Expand,
  Maximize,
  Minimize,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Settings,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CourseImage } from './CourseImage';

/* -------------------------------------------------------------------------- */
/* YouTube IFrame API Types & Singleton Loader                                */
/* -------------------------------------------------------------------------- */

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getVideoLoadedFraction: () => number;
  getPlayerState: () => number;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  setPlaybackRate: (rate: number) => void;
  getPlaybackRate: () => number;
  setPlaybackQuality: (quality: string) => void;
  getPlaybackQuality: () => string;
  getAvailableQualityLevels: () => string[];
  unloadModule?: (moduleName: string) => void;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    element: HTMLElement,
    options: {
      videoId: string;
      width?: string | number;
      height?: string | number;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (event: { target: YTPlayerInstance }) => void;
        onStateChange?: (event: {
          data: number;
          target: YTPlayerInstance;
        }) => void;
        onError?: (event: { data: number }) => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState: {
    UNSTARTED: -1;
    ENDED: 0;
    PLAYING: 1;
    PAUSED: 2;
    BUFFERING: 3;
    CUED: 5;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const YT_ID_RE = /^[a-zA-Z0-9_-]{11}$/;

export function extractYouTubeVideoId(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (YT_ID_RE.test(trimmed)) {
    return trimmed;
  }

  try {
    const normalized = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    const parsed = new URL(normalized);
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();

    if (host === 'youtu.be') {
      const seg = parsed.pathname.split('/').filter(Boolean)[0] || '';
      return YT_ID_RE.test(seg) ? seg : null;
    }

    if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      const vParam = parsed.searchParams.get('v') || '';
      if (YT_ID_RE.test(vParam)) return vParam;

      const segments = parsed.pathname.split('/').filter(Boolean);
      if (
        segments.length >= 2 &&
        ['embed', 'shorts', 'live', 'v'].includes(segments[0].toLowerCase()) &&
        YT_ID_RE.test(segments[1])
      ) {
        return segments[1];
      }
    }
  } catch {
    return null;
  }

  return null;
}

let ytApiPromise: Promise<YTNamespace> | null = null;

function loadYouTubeIframeApi(): Promise<YTNamespace> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('YouTube API requires browser environment'));
  }
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) {
    return ytApiPromise;
  }

  ytApiPromise = new Promise<YTNamespace>((resolve, reject) => {
    const timeoutId = window.setTimeout(() => {
      ytApiPromise = null;
      reject(new Error('Timed out loading YouTube player API'));
    }, 12000);

    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timeoutId);
      if (typeof prevReady === 'function') {
        try {
          prevReady();
        } catch {
          // ignore secondary callback failure
        }
      }
      if (window.YT?.Player) {
        resolve(window.YT);
      } else {
        ytApiPromise = null;
        reject(new Error('YouTube API initialized without Player constructor'));
      }
    };

    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        window.clearTimeout(timeoutId);
        ytApiPromise = null;
        reject(new Error('Failed to load YouTube IFrame API script'));
      };
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

/* -------------------------------------------------------------------------- */
/* Helpers & Constants                                                        */
/* -------------------------------------------------------------------------- */

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 1.75, 2] as const;

const QUALITY_LABELS: Record<string, string> = {
  auto: 'Auto',
  default: 'Auto',
  small: '240p',
  medium: '360p',
  large: '480p',
  hd720: '720p',
  hd1080: '1080p',
};

const DEFAULT_QUALITIES = ['auto', 'small', 'medium', 'large', 'hd720', 'hd1080'];

function formatPlayerTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/* -------------------------------------------------------------------------- */
/* Custom YouTube Player Component (lctplayer architecture in React/Tailwind) */
/* -------------------------------------------------------------------------- */

export interface CustomYouTubePlayerProps {
  videoId: string;
  title?: string;
  posterUrl?: string;
  fallbackPosterUrl?: string;
  durationLabel?: string;
  autoPlay?: boolean;
  onOpenTheater?: () => void;
  className?: string;
}

export function CustomYouTubePlayer({
  videoId,
  title,
  posterUrl,
  fallbackPosterUrl,
  durationLabel,
  autoPlay = false,
  onOpenTheater,
  className = '',
}: CustomYouTubePlayerProps) {
  const validVideoId = extractYouTubeVideoId(videoId);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mountSlotRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const isScrubbingRef = useRef(false);

  const [hasStarted, setHasStarted] = useState(autoPlay);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [loadedFraction, setLoadedFraction] = useState(0);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [settingsView, setSettingsView] = useState<
    'closed' | 'main' | 'speed' | 'quality'
  >('closed');
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [selectedQuality, setSelectedQuality] = useState<string>('auto');
  const [availableQualities, setAvailableQualities] =
    useState<string[]>(DEFAULT_QUALITIES);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [seekFeedback, setSeekFeedback] = useState<'-10s' | '+10s' | null>(null);

  // Reset state cleanly whenever videoId changes
  useEffect(() => {
    setHasStarted(autoPlay);
    setIsReady(false);
    setIsPlaying(false);
    setIsBuffering(false);
    setCurrentTime(0);
    setDuration(0);
    setLoadedFraction(0);
    setControlsVisible(true);
    setSettingsView('closed');
    setPlaybackRate(1);
    setSelectedQuality('auto');
    setErrorMessage(null);
  }, [validVideoId, autoPlay]);

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const scheduleHideControls = useCallback(() => {
    clearHideTimer();
    hideTimerRef.current = window.setTimeout(() => {
      setControlsVisible(false);
      setSettingsView('closed');
    }, 3500);
  }, [clearHideTimer]);

  const revealControls = useCallback(
    (keepOpen = false) => {
      setControlsVisible(true);
      if (keepOpen || !isPlaying || settingsView !== 'closed') {
        clearHideTimer();
      } else {
        scheduleHideControls();
      }
    },
    [isPlaying, settingsView, clearHideTimer, scheduleHideControls]
  );

  // Track fullscreen changes cleanly
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Mount & destroy YouTube IFrame Player
  useEffect(() => {
    if (!hasStarted || !validVideoId) return;

    let cancelled = false;
    let pollInterval: number | null = null;

    setIsReady(false);
    setIsBuffering(true);
    setErrorMessage(null);

    const mountHost = mountSlotRef.current;
    if (!mountHost) return;

    // Create a fresh child div for YT.Player so React's own ref node stays intact on destroy()
    while (mountHost.firstChild) {
      mountHost.removeChild(mountHost.firstChild);
    }
    const targetDiv = document.createElement('div');
    mountHost.appendChild(targetDiv);

    void loadYouTubeIframeApi()
      .then((YT) => {
        if (cancelled) return;

        const instance = new YT.Player(targetDiv, {
          videoId: validVideoId,
          width: '100%',
          height: '100%',
          playerVars: {
            autoplay: 1,
            controls: 0,
            modestbranding: 1,
            rel: 0,
            showinfo: 0,
            iv_load_policy: 3,
            fs: 0,
            disablekb: 1,
            playsinline: 1,
            cc_load_policy: 0,
            origin: window.location.origin,
          },
          events: {
            onReady: (event) => {
              if (cancelled) return;
              const ytPlayer = event.target;
              playerRef.current = ytPlayer;
              setIsReady(true);

              try {
                const dur = ytPlayer.getDuration();
                if (Number.isFinite(dur) && dur > 0) {
                  setDuration(dur);
                }
                setIsMuted(Boolean(ytPlayer.isMuted()));
                ytPlayer.playVideo();
              } catch {
                // ignore initial play error
              }

              pollInterval = window.setInterval(() => {
                if (cancelled || !playerRef.current) return;
                try {
                  if (!isScrubbingRef.current) {
                    const t = playerRef.current.getCurrentTime();
                    if (Number.isFinite(t)) setCurrentTime(t);
                  }
                  const d = playerRef.current.getDuration();
                  if (Number.isFinite(d) && d > 0) setDuration(d);
                  const frac = playerRef.current.getVideoLoadedFraction();
                  if (Number.isFinite(frac)) {
                    setLoadedFraction(Math.max(0, Math.min(1, frac)));
                  }
                } catch {
                  // player might be mid-transition
                }
              }, 250);
            },
            onStateChange: (event) => {
              if (cancelled) return;
              const ytPlayer = event.target;

              try {
                ytPlayer.unloadModule?.('captions');
                ytPlayer.unloadModule?.('cc');
              } catch {
                // optional module unload
              }

              if (event.data === YT.PlayerState.PLAYING) {
                setIsPlaying(true);
                setIsBuffering(false);
                setErrorMessage(null);
                try {
                  setIsMuted(Boolean(ytPlayer.isMuted()));
                  const levels = ytPlayer.getAvailableQualityLevels();
                  if (Array.isArray(levels) && levels.length > 0) {
                    const filtered = levels.filter((q) => q in QUALITY_LABELS);
                    if (filtered.length > 0) {
                      setAvailableQualities(['auto', ...filtered]);
                    }
                  }
                } catch {
                  // ignore
                }
                scheduleHideControls();
              } else if (event.data === YT.PlayerState.PAUSED) {
                setIsPlaying(false);
                setIsBuffering(false);
                clearHideTimer();
                setControlsVisible(true);
              } else if (event.data === YT.PlayerState.BUFFERING) {
                setIsBuffering(true);
              } else if (event.data === YT.PlayerState.ENDED) {
                setIsPlaying(false);
                setIsBuffering(false);
                clearHideTimer();
                setControlsVisible(true);
              }
            },
            onError: (event) => {
              if (cancelled) return;
              setIsPlaying(false);
              setIsBuffering(false);
              clearHideTimer();
              setControlsVisible(true);
              if (event.data === 101 || event.data === 150) {
                setErrorMessage(
                  'This video cannot be embedded right now. Please try again.'
                );
              } else {
                setErrorMessage('Unable to load the video stream right now.');
              }
            },
          },
        });

        playerRef.current = instance;
      })
      .catch(() => {
        if (cancelled) return;
        setIsBuffering(false);
        setErrorMessage('Could not connect to the video player.');
      });

    return () => {
      cancelled = true;
      clearHideTimer();
      if (pollInterval !== null) {
        window.clearInterval(pollInterval);
      }
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // ignore destroy errors
        }
        playerRef.current = null;
      }
      while (mountHost.firstChild) {
        mountHost.removeChild(mountHost.firstChild);
      }
    };
  }, [hasStarted, validVideoId, reloadNonce, clearHideTimer, scheduleHideControls]);

  const handleTogglePlay = useCallback(() => {
    const player = playerRef.current;
    if (!player) return;
    try {
      if (isPlaying) {
        player.pauseVideo();
      } else {
        player.playVideo();
      }
    } catch {
      // ignore
    }
  }, [isPlaying]);

  const handleSeekBy = useCallback(
    (delta: number) => {
      const player = playerRef.current;
      if (!player) return;
      try {
        const current = player.getCurrentTime();
        const total = player.getDuration() || duration;
        const next = Math.max(
          0,
          Math.min(total > 0 ? total : current + Math.max(0, delta), current + delta)
        );
        player.seekTo(next, true);
        setCurrentTime(next);
        setSeekFeedback(delta < 0 ? '-10s' : '+10s');
        window.setTimeout(() => {
          setSeekFeedback((curr) =>
            curr === (delta < 0 ? '-10s' : '+10s') ? null : curr
          );
        }, 650);
        revealControls();
      } catch {
        // ignore
      }
    },
    [duration, revealControls]
  );

  const handleScrubChange = (nextSeconds: number) => {
    isScrubbingRef.current = true;
    setCurrentTime(nextSeconds);
    if (playerRef.current) {
      try {
        playerRef.current.seekTo(nextSeconds, true);
      } catch {
        // ignore
      }
    }
  };

  const handleScrubCommit = () => {
    isScrubbingRef.current = false;
    revealControls();
  };

  const handleToggleMute = useCallback(() => {
    const player = playerRef.current;
    if (!player) return;
    try {
      if (isMuted) {
        player.unMute();
        setIsMuted(false);
      } else {
        player.mute();
        setIsMuted(true);
      }
      revealControls();
    } catch {
      // ignore
    }
  }, [isMuted, revealControls]);

  const handleSelectSpeed = (rate: number) => {
    setPlaybackRate(rate);
    try {
      playerRef.current?.setPlaybackRate(rate);
    } catch {
      // ignore
    }
    setSettingsView('main');
    revealControls(true);
  };

  const handleSelectQuality = (quality: string) => {
    setSelectedQuality(quality);
    try {
      playerRef.current?.setPlaybackQuality(
        quality === 'auto' ? 'default' : quality
      );
    } catch {
      // ignore
    }
    setSettingsView('main');
    revealControls(true);
  };

  const handleToggleFullscreen = useCallback(async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be restricted in sandboxed frames
    }
  }, []);

  const handleRetry = () => {
    setErrorMessage(null);
    setReloadNonce((n) => n + 1);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!hasStarted || !isReady) return;
    if (event.key === ' ' || event.key.toLowerCase() === 'k') {
      event.preventDefault();
      handleTogglePlay();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      handleSeekBy(10);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      handleSeekBy(-10);
    } else if (event.key.toLowerCase() === 'm') {
      event.preventDefault();
      handleToggleMute();
    } else if (event.key.toLowerCase() === 'f') {
      event.preventDefault();
      void handleToggleFullscreen();
    }
  };

  if (!validVideoId) {
    return null;
  }

  const youtubePoster = `https://i.ytimg.com/vi/${validVideoId}/hqdefault.jpg`;
  const effectivePoster = posterUrl || youtubePoster;
  const progressPct =
    duration > 0 ? Math.max(0, Math.min(100, (currentTime / duration) * 100)) : 0;
  const bufferedPct = Math.max(progressPct, Math.min(100, loadedFraction * 100));
  const showOverlay =
    controlsVisible || !isPlaying || settingsView !== 'closed' || isBuffering;

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseMove={() => {
        if (hasStarted) revealControls();
      }}
      onMouseLeave={() => {
        if (hasStarted && isPlaying && settingsView === 'closed') {
          setControlsVisible(false);
        }
      }}
      aria-label={title ? `Video player: ${title}` : 'Course video player'}
      className={`relative w-full bg-black overflow-hidden select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
        isFullscreen
          ? 'h-full flex items-center justify-center rounded-none'
          : 'aspect-video rounded-lg'
      } ${className}`}
    >
      <div
        className={`relative w-full overflow-hidden bg-black ${
          isFullscreen ? 'max-h-full aspect-video' : 'h-full'
        }`}
      >
        {/* Poster Cover before playback starts */}
        {!hasStarted && (
          <div className="absolute inset-0 z-20 flex flex-col justify-between">
            <CourseImage
              src={effectivePoster}
              fallbackSrc={fallbackPosterUrl || youtubePoster}
              alt={title || 'Introduction Video preview'}
              className="absolute inset-0 w-full h-full object-cover"
            />

            <div className="relative z-10 flex items-center justify-end p-3">
              {durationLabel && (
                <span className="px-2 py-0.5 rounded font-label text-[11px] font-semibold text-white tabular-nums drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                  {durationLabel}
                </span>
              )}
            </div>

            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 flex items-center justify-center">
              <button
                type="button"
                onClick={() => setHasStarted(true)}
                aria-label="Play introduction video"
                className="w-[72px] h-[72px] sm:w-[76px] sm:h-[76px] rounded-full bg-[#06095B] text-white shadow-lg ring-4 ring-white/35 hover:scale-105 active:scale-95 transition-transform duration-150 flex items-center justify-center"
              >
                <Play className="w-7 h-7 fill-current ml-1" aria-hidden="true" />
              </button>
            </div>

            <div className="relative z-10 px-4 py-3 bg-transparent flex items-center justify-between gap-3">
              <span className="font-title text-[13px] font-semibold text-white truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]">
                {title || 'Batch Orientation Video'}
              </span>
              <button
                type="button"
                onClick={() => setHasStarted(true)}
                className="px-3 py-1.5 rounded-md bg-primary text-on-primary hover:opacity-95 shadow-sm font-label text-[12px] font-medium whitespace-nowrap shrink-0 transition-opacity duration-100"
              >
                Watch Now
              </button>
            </div>
          </div>
        )}

        {/* Distraction-free framed YouTube iframe mount (lctplayer 2400% centering mask) */}
        {hasStarted && (
          <div
            ref={mountSlotRef}
            className="absolute inset-0 overflow-hidden pointer-events-none [&_iframe]:absolute [&_iframe]:top-0 [&_iframe]:-left-[1150%] [&_iframe]:w-[2400%] [&_iframe]:h-full [&_iframe]:border-0 [&_iframe]:pointer-events-none"
          />
        )}

        {/* Error & Retry Overlay */}
        {hasStarted && errorMessage && (
          <div className="absolute inset-0 z-30 bg-black/80 flex flex-col items-center justify-center gap-3 p-6 text-center">
            <p className="font-body text-[13px] text-white/90 max-w-xs">
              {errorMessage}
            </p>
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[12px] font-semibold hover:opacity-95 transition-opacity duration-100"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Retry Video</span>
            </button>
          </div>
        )}

        {/* Interactive Custom Controls Layer (no black shadow overlay) */}
        {hasStarted && !errorMessage && (
          <div
            onClick={(e) => {
              if (e.target !== e.currentTarget) return;
              if (settingsView !== 'closed') {
                setSettingsView('closed');
                return;
              }
              if (controlsVisible && isPlaying) {
                setControlsVisible(false);
                clearHideTimer();
              } else {
                revealControls();
              }
            }}
            className={`absolute inset-0 z-20 flex flex-col justify-between transition-opacity duration-200 ${
              showOverlay ? 'opacity-100' : 'opacity-0 cursor-pointer'
            }`}
          >
            {/* Top Bar */}
            <div className="px-3.5 pt-3 flex items-center justify-end gap-2 pointer-events-auto">
              {onOpenTheater && !isFullscreen && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    try {
                      playerRef.current?.pauseVideo();
                    } catch {
                      // ignore
                    }
                    onOpenTheater();
                  }}
                  aria-label="Open in theater view"
                  title="Theater view"
                  className="w-8 h-8 rounded-md hover:bg-white/15 text-white [filter:drop-shadow(0_1px_2px_rgba(0,0,0,0.8))] flex items-center justify-center shrink-0 transition-colors duration-100"
                >
                  <Expand className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Center Transport Controls (-10s | Play/Pause or Spinner | +10s) locked to exact 50%/50% center to cleanly mask YouTube's official play button */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center gap-7 sm:gap-10 pointer-events-none">
              {isReady && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSeekBy(-10);
                  }}
                  aria-label="Rewind 10 seconds"
                  className="pointer-events-auto relative w-11 h-11 rounded-full hover:bg-white/15 text-white [filter:drop-shadow(0_1px_3px_rgba(0,0,0,0.85))] flex items-center justify-center transition-colors duration-100"
                >
                  <RotateCcw className="w-5 h-5" aria-hidden="true" />
                  <span className="absolute -bottom-4 font-label text-[10.5px] font-medium text-white tabular-nums">
                    -10s
                  </span>
                </button>
              )}

              {isBuffering || !isReady ? (
                <div
                  role="status"
                  aria-label="Loading video"
                  className="pointer-events-auto w-12 h-12 flex items-center justify-center [filter:drop-shadow(0_1px_3px_rgba(0,0,0,0.75))]"
                >
                  <span className="w-9 h-9 rounded-full border-[3px] border-white/30 border-t-white animate-spin" />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleTogglePlay();
                  }}
                  aria-label={isPlaying ? 'Pause video' : 'Play video'}
                  className="pointer-events-auto w-[58px] h-[58px] rounded-full bg-transparent hover:bg-white/15 border-2 border-white/95 text-white shadow-[0_2px_10px_rgba(0,0,0,0.45)] flex items-center justify-center transition-transform duration-100 active:scale-95"
                >
                  {isPlaying ? (
                    <svg
                      viewBox="0 0 32 32"
                      className="w-[32px] h-[32px]"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <rect x="6" y="3" width="8.2" height="26" rx="2.2" />
                      <rect x="17.8" y="3" width="8.2" height="26" rx="2.2" />
                    </svg>
                  ) : (
                    <svg
                      viewBox="0 0 32 32"
                      className="w-[32px] h-[32px] translate-x-[1.5px]"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path
                        d="M5 2.2 L29.5 16 L5 29.8 Z"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </button>
              )}

              {isReady && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSeekBy(10);
                  }}
                  aria-label="Forward 10 seconds"
                  className="pointer-events-auto relative w-11 h-11 rounded-full hover:bg-white/15 text-white [filter:drop-shadow(0_1px_3px_rgba(0,0,0,0.85))] flex items-center justify-center transition-colors duration-100"
                >
                  <RotateCw className="w-5 h-5" aria-hidden="true" />
                  <span className="absolute -bottom-4 font-label text-[10.5px] font-medium text-white tabular-nums">
                    +10s
                  </span>
                </button>
              )}
            </div>

            {/* Subtle seek feedback toast */}
            {seekFeedback && (
              <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-20 px-2.5 py-1 rounded-md bg-black/60 text-white font-label text-[12px] font-semibold tabular-nums">
                {seekFeedback}
              </div>
            )}

            {/* Bottom Controls Bar (transparent background behind seekbar) */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative px-3.5 pb-2.5 pt-2 bg-transparent flex flex-col gap-1.5 pointer-events-auto"
            >
              {/* Settings Popover (Speed & Quality) */}
              {settingsView !== 'closed' && (
                <div
                  role="menu"
                  aria-label="Player settings"
                  className="absolute bottom-14 right-3 w-52 rounded-xl bg-surface-container-lowest border border-surface-container-highest text-on-surface shadow-xl overflow-hidden z-30 font-body"
                >
                  {settingsView === 'main' && (
                    <div className="py-1.5 flex flex-col">
                      <button
                        type="button"
                        onClick={() => setSettingsView('speed')}
                        className="w-full px-3.5 py-2 text-left text-[13px] hover:bg-surface-container flex items-center justify-between gap-2 transition-colors"
                      >
                        <span className="font-body text-on-surface">Speed</span>
                        <span className="inline-flex items-center gap-1 font-label text-[12px] font-medium text-primary tabular-nums">
                          {playbackRate}x
                          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSettingsView('quality')}
                        className="w-full px-3.5 py-2 text-left text-[13px] hover:bg-surface-container flex items-center justify-between gap-2 transition-colors"
                      >
                        <span className="font-body text-on-surface">Quality</span>
                        <span className="inline-flex items-center gap-1 font-label text-[12px] font-medium text-primary tabular-nums">
                          {QUALITY_LABELS[selectedQuality] || 'Auto'}
                          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      </button>
                    </div>
                  )}

                  {settingsView === 'speed' && (
                    <div className="py-1.5 flex flex-col max-h-52 overflow-y-auto">
                      <button
                        type="button"
                        onClick={() => setSettingsView('main')}
                        className="w-full px-3 py-1.5 text-left font-label text-[12px] font-semibold text-primary border-b border-surface-container-highest hover:bg-surface-container flex items-center gap-1.5"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Playback Speed</span>
                      </button>
                      {SPEED_OPTIONS.map((rate) => {
                        const active = playbackRate === rate;
                        return (
                          <button
                            key={rate}
                            type="button"
                            onClick={() => handleSelectSpeed(rate)}
                            className="w-full px-3.5 py-1.5 text-left text-[13px] hover:bg-surface-container flex items-center justify-between"
                          >
                            <span className="font-label font-medium text-on-surface tabular-nums">
                              {rate === 1 ? '1x (Normal)' : `${rate}x`}
                            </span>
                            {active && (
                              <Check className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {settingsView === 'quality' && (
                    <div className="py-1.5 flex flex-col max-h-52 overflow-y-auto">
                      <button
                        type="button"
                        onClick={() => setSettingsView('main')}
                        className="w-full px-3 py-1.5 text-left font-label text-[12px] font-semibold text-primary border-b border-surface-container-highest hover:bg-surface-container flex items-center gap-1.5"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Video Quality</span>
                      </button>
                      {availableQualities.map((q) => {
                        const active = selectedQuality === q;
                        return (
                          <button
                            key={q}
                            type="button"
                            onClick={() => handleSelectQuality(q)}
                            className="w-full px-3.5 py-1.5 text-left text-[13px] hover:bg-surface-container flex items-center justify-between"
                          >
                            <span className="font-label font-medium text-on-surface tabular-nums">
                              {QUALITY_LABELS[q] || q}
                            </span>
                            {active && (
                              <Check className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Seekbar Track with Buffered & Played Progress */}
              <div className="relative h-4 flex items-center group/seek">
                <div className="w-full h-1.5 group-hover/seek:h-2 transition-all rounded-full bg-white/35 relative overflow-hidden shadow-sm">
                  <div
                    className="absolute inset-y-0 left-0 bg-white/60 rounded-full"
                    style={{ width: `${bufferedPct}%` }}
                  />
                  <div
                    className="absolute inset-y-0 left-0 bg-primary rounded-full"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <div
                  className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-primary border-2 border-white shadow-sm"
                  style={{ left: `${progressPct}%` }}
                />
                <input
                  type="range"
                  aria-label="Seek video timeline"
                  min={0}
                  max={duration > 0 ? duration : 100}
                  step={0.5}
                  value={Math.min(currentTime, duration > 0 ? duration : 100)}
                  onChange={(e) => handleScrubChange(Number(e.target.value))}
                  onMouseUp={handleScrubCommit}
                  onTouchEnd={handleScrubCommit}
                  onKeyUp={handleScrubCommit}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </div>

              {/* Control Icons & Time Row */}
              <div className="flex items-center justify-between gap-2 text-white [filter:drop-shadow(0_1px_2px_rgba(0,0,0,0.75))]">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    aria-label={isPlaying ? 'Pause' : 'Play'}
                    className="w-8 h-8 rounded-md hover:bg-white/15 flex items-center justify-center shrink-0 transition-colors"
                  >
                    {isPlaying ? (
                      <Pause className="w-4 h-4 fill-current" aria-hidden="true" />
                    ) : (
                      <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleMute}
                    aria-label={isMuted ? 'Unmute' : 'Mute'}
                    className="w-8 h-8 rounded-md hover:bg-white/15 flex items-center justify-center shrink-0 transition-colors"
                  >
                    {isMuted ? (
                      <VolumeX className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Volume2 className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>

                  <span className="font-label text-[12.5px] font-medium text-white tabular-nums whitespace-nowrap">
                    {formatPlayerTime(currentTime)}
                    <span className="text-white/75"> / </span>
                    {formatPlayerTime(duration)}
                  </span>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {playbackRate !== 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setSettingsView((v) => (v === 'speed' ? 'closed' : 'speed'))
                      }
                      className="px-2 py-1 rounded-md bg-white/20 hover:bg-white/30 text-white font-label text-[11px] font-semibold tabular-nums whitespace-nowrap"
                    >
                      {playbackRate}x
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setSettingsView((v) => (v === 'closed' ? 'main' : 'closed'));
                      clearHideTimer();
                    }}
                    aria-label="Video settings"
                    aria-expanded={settingsView !== 'closed'}
                    className={`w-8 h-8 rounded-md hover:bg-white/15 flex items-center justify-center transition-colors ${
                      settingsView !== 'closed' ? 'bg-white/25 text-white' : ''
                    }`}
                  >
                    <Settings className="w-4 h-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleToggleFullscreen()}
                    aria-label={
                      isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'
                    }
                    className="w-8 h-8 rounded-md hover:bg-white/15 flex items-center justify-center transition-colors"
                  >
                    {isFullscreen ? (
                      <Minimize className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Maximize className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
