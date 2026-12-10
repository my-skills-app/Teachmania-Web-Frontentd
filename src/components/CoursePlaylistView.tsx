import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  Folder,
  HelpCircle,
  Layers,
  Lock,
  PlayCircle,
  Search,
  Video,
  X,
} from 'lucide-react';
import {
  Course,
  MixedContentItem,
  PlaylistContentItem,
} from '../types/portal';
import {
  fetchCategoryMixedFromApi,
  getFallbackMixedItems,
} from '../services/playlistApi';
import { CourseImage } from './CourseImage';
import {
  CustomYouTubePlayer,
  extractYouTubeVideoId,
} from './YouTubePlayer';
import { SecurePdfViewer } from './SecurePdfViewer';

interface CoursePlaylistViewProps {
  course: Course;
  accessToken?: string;
  userId?: string;
  studentWatermark?: string;
  onWatchVideo: (course: Course, item: PlaylistContentItem) => void;
  onDownloadPdf: (course: Course, item: PlaylistContentItem) => void;
  onViewCourseDetails: (courseId: string) => void;
  onNotify?: (message: string) => void;
}

interface BreadcrumbNode {
  id: string;
  name: string;
}

type MixedFilter = 'all' | 'category' | 'video' | 'pdf' | 'other';

type VideoMixedItem = Extract<MixedContentItem, { type: 'video' }>;
type PdfMixedItem = Extract<MixedContentItem, { type: 'pdf' }>;
type OtherMixedItem = Extract<MixedContentItem, { type: 'other' }>;

function PlaylistVideoThumb({
  variant = 'card',
  isActive = false,
}: {
  variant?: 'card' | 'sidebar';
  isActive?: boolean;
}) {
  if (variant === 'sidebar') {
    return (
      <div
        className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
          isActive
            ? 'bg-primary text-on-primary'
            : 'bg-primary-tint text-on-primary-tint'
        }`}
      >
        <Video className="w-4 h-4" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className="w-11 h-11 rounded-lg bg-primary-tint text-on-primary-tint flex items-center justify-center shrink-0">
      <Video className="w-5 h-5" aria-hidden="true" />
    </div>
  );
}

export function CoursePlaylistView({
  course,
  accessToken,
  userId,
  studentWatermark,
  onDownloadPdf,
  onViewCourseDetails,
  onNotify,
}: CoursePlaylistViewProps) {
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbNode[]>([]);
  const [items, setItems] = useState<MixedContentItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filter, setFilter] = useState<MixedFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeVideo, setActiveVideo] = useState<VideoMixedItem | null>(null);
  const [activePdf, setActivePdf] = useState<PdfMixedItem | null>(null);
  const [sidebarFilter, setSidebarFilter] = useState<MixedFilter>('all');
  const [selectedOtherItem, setSelectedOtherItem] =
    useState<OtherMixedItem | null>(null);

  const watchTopRef = useRef<HTMLDivElement | null>(null);

  const cacheRef = useRef<Map<string, MixedContentItem[]>>(new Map());
  const requestIdRef = useRef(0);
  const courseRef = useRef(course);
  courseRef.current = course;

  const activeCategoryId =
    breadcrumbs.length > 0 ? breadcrumbs[breadcrumbs.length - 1].id : '';
  const activeCrumb =
    breadcrumbs.length > 0 ? breadcrumbs[breadcrumbs.length - 1] : null;

  // Clear cached folders whenever auth session changes so fresh live API data loads
  useEffect(() => {
    cacheRef.current.clear();
  }, [accessToken, userId]);

  const loadFolder = useCallback(
    async (
      targetCourse: Course,
      categoryId: string,
      options?: { forceRefresh?: boolean; notifyOnRefresh?: boolean }
    ) => {
      const cacheKey = `${targetCourse.id}:${categoryId}`;
      const force = Boolean(options?.forceRefresh);

      if (!force && cacheRef.current.has(cacheKey)) {
        setItems(cacheRef.current.get(cacheKey) || []);
        setLoadError(null);
        setIsLoading(false);
        return;
      }

      const reqToken = ++requestIdRef.current;

      if (!accessToken || !userId) {
        const fallback = getFallbackMixedItems(targetCourse, categoryId);
        if (requestIdRef.current === reqToken) {
          setItems(fallback);
          setLoadError(null);
          setIsLoading(false);
        }
        return;
      }

      setItems([]);
      setLoadError(null);
      setIsLoading(true);

      const result = await fetchCategoryMixedFromApi(
        accessToken,
        targetCourse.id,
        userId,
        categoryId
      );

      if (requestIdRef.current !== reqToken) return;
      setIsLoading(false);

      if (result.items.length > 0) {
        cacheRef.current.set(cacheKey, result.items);
        setItems(result.items);
        setLoadError(null);
        if (options?.notifyOnRefresh && onNotify) {
          onNotify(`Loaded ${result.items.length} playlist items.`);
        }
        return;
      }

      // If API returned an error, do NOT cache the failure so retrying fetches live data.
      // Show seeded fallback when available, plus a clear retry notice if empty or errored.
      if (result.error) {
        const fallback = getFallbackMixedItems(targetCourse, categoryId);
        setItems(fallback);
        setLoadError(result.error);
        if (options?.notifyOnRefresh && onNotify) {
          onNotify(result.error);
        }
      } else {
        cacheRef.current.set(cacheKey, []);
        setItems([]);
        setLoadError(null);
      }
    },
    [accessToken, userId, onNotify]
  );

  // Reset breadcrumbs and active watch/reader view when switching courses
  useEffect(() => {
    setBreadcrumbs([]);
    setFilter('all');
    setSearchQuery('');
    setLoadError(null);
    setActiveVideo(null);
    setActivePdf(null);
    setSidebarFilter('all');
    setSelectedOtherItem(null);
  }, [course.id]);

  // Load current category folder whenever course ID, activeCategoryId, or auth changes
  useEffect(() => {
    setFilter('all');
    setSearchQuery('');
    setActiveVideo(null);
    setActivePdf(null);
    setSidebarFilter('all');
    void loadFolder(courseRef.current, activeCategoryId);
  }, [course.id, activeCategoryId, loadFolder]);

  const counts = useMemo(() => {
    let folders = 0;
    let videos = 0;
    let pdfs = 0;
    let other = 0;
    for (const item of items) {
      if (item.type === 'category') folders += 1;
      else if (item.type === 'video') videos += 1;
      else if (item.type === 'pdf') pdfs += 1;
      else other += 1;
    }
    return { folders, videos, pdfs, other };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (filter !== 'all' && item.type !== filter) return false;
      if (!q) return true;
      if (item.type === 'category') {
        return item.name.toLowerCase().includes(q);
      }
      if (item.type === 'other') {
        const haystack = `${item.title} ${item.subtitle || ''} ${item.rawType} unidentified`.toLowerCase();
        return haystack.includes(q);
      }
      return item.title.toLowerCase().includes(q);
    });
  }, [items, filter, searchQuery]);

  const folderItems = useMemo(
    () =>
      filteredItems.filter(
        (item): item is Extract<MixedContentItem, { type: 'category' }> =>
          item.type === 'category'
      ),
    [filteredItems]
  );

  const mediaItems = useMemo(
    () =>
      filteredItems.filter(
        (
          item
        ): item is Extract<MixedContentItem, { type: 'video' | 'pdf' | 'other' }> =>
          item.type === 'video' || item.type === 'pdf' || item.type === 'other'
      ),
    [filteredItems]
  );

  const videoItems = useMemo(
    () =>
      items.filter(
        (item): item is VideoMixedItem => item.type === 'video'
      ),
    [items]
  );

  const pdfItems = useMemo(
    () =>
      items.filter(
        (item): item is PdfMixedItem => item.type === 'pdf'
      ),
    [items]
  );

  const sidebarItems = useMemo(() => {
    if (sidebarFilter === 'all') return items;
    return items.filter((item) => item.type === sidebarFilter);
  }, [items, sidebarFilter]);

  const activeVideoIndex = useMemo(() => {
    if (!activeVideo) return -1;
    return videoItems.findIndex((v) => v.id === activeVideo.id);
  }, [activeVideo, videoItems]);

  const activePdfIndex = useMemo(() => {
    if (!activePdf) return -1;
    return pdfItems.findIndex((p) => p.id === activePdf.id);
  }, [activePdf, pdfItems]);

  const handleOpenFolder = (folder: Extract<MixedContentItem, { type: 'category' }>) => {
    setActiveVideo(null);
    setActivePdf(null);
    setBreadcrumbs((prev) => [...prev, { id: folder.id, name: folder.name }]);
  };

  const handleBreadcrumbClick = (index: number) => {
    setActiveVideo(null);
    setActivePdf(null);
    if (index < 0) {
      setBreadcrumbs([]);
    } else {
      setBreadcrumbs((prev) => prev.slice(0, index + 1));
    }
  };

  const handleBack = () => {
    if (activeVideo || activePdf) {
      setActiveVideo(null);
      setActivePdf(null);
      return;
    }
    if (breadcrumbs.length > 0) {
      setBreadcrumbs((prev) => prev.slice(0, -1));
    } else {
      onViewCourseDetails(course.id);
    }
  };

  const handleWatchVideoItem = (item: VideoMixedItem) => {
    setActivePdf(null);
    setActiveVideo(item);
    window.requestAnimationFrame(() => {
      watchTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const handleOpenPdfItem = (item: PdfMixedItem) => {
    const mapped: PlaylistContentItem = {
      id: item.id,
      kind: 'pdf',
      title: item.title,
      pdfFile: item.pdfFile,
      pdfUrl: item.pdfUrl,
      summary: `${course.title} — ${activeCrumb ? activeCrumb.name : 'Panel Notes'}`,
    };
    setActiveVideo(null);
    setActivePdf(item);
    onDownloadPdf(course, mapped);
    window.requestAnimationFrame(() => {
      watchTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const bannerTitle = activeCrumb ? activeCrumb.name : 'Course Playlist';

  const summaryParts: string[] = [course.title];
  if (counts.folders > 0) {
    summaryParts.push(
      `${counts.folders} ${counts.folders === 1 ? 'Folder' : 'Folders'}`
    );
  }
  if (counts.videos > 0) {
    summaryParts.push(
      `${counts.videos} ${counts.videos === 1 ? 'Video' : 'Videos'}`
    );
  }
  if (counts.pdfs > 0) {
    summaryParts.push(`${counts.pdfs} ${counts.pdfs === 1 ? 'PDF' : 'PDFs'}`);
  }
  if (counts.other > 0) {
    summaryParts.push(`${counts.other} Unidentified`);
  }
  const bannerSubtitle = summaryParts.join(' · ');

  const backButtonLabel =
    breadcrumbs.length === 0
      ? 'Course Details'
      : breadcrumbs.length === 1
        ? 'All Subjects'
        : breadcrumbs[breadcrumbs.length - 2].name;

  const hasMultipleTypes =
    [
      counts.folders > 0,
      counts.videos > 0,
      counts.pdfs > 0,
      counts.other > 0,
    ].filter(Boolean).length > 1;

  const filterTabs: { key: MixedFilter; label: string }[] = [
    { key: 'all', label: `All (${items.length})` },
    ...(counts.folders > 0
      ? [{ key: 'category' as const, label: `Folders (${counts.folders})` }]
      : []),
    ...(counts.videos > 0
      ? [{ key: 'video' as const, label: `Videos (${counts.videos})` }]
      : []),
    ...(counts.pdfs > 0
      ? [{ key: 'pdf' as const, label: `PDFs (${counts.pdfs})` }]
      : []),
    ...(counts.other > 0
      ? [{ key: 'other' as const, label: `Unidentified (${counts.other})` }]
      : []),
  ];

  const activeVideoYouTubeId = activeVideo
    ? extractYouTubeVideoId(activeVideo.videoLink)
    : null;

  const prevVideo =
    activeVideoIndex > 0 ? videoItems[activeVideoIndex - 1] : null;
  const nextVideo =
    activeVideoIndex >= 0 && activeVideoIndex < videoItems.length - 1
      ? videoItems[activeVideoIndex + 1]
      : null;

  // Try to pair the currently watching lecture with a matching Panel PDF in the same folder
  const relatedPdf = useMemo(() => {
    if (!activeVideo || pdfItems.length === 0) return null;
    const activePos = activeVideo.position;
    const nextItem = items.find(
      (it): it is PdfMixedItem =>
        it.type === 'pdf' && it.position === activePos + 1
    );
    if (nextItem) return nextItem;

    const lecMatch = activeVideo.title.match(/(?:lec|lecture|class|part)[-\s_#]*0*(\d+)/i);
    if (lecMatch) {
      const lecNum = lecMatch[1];
      const byNum = pdfItems.find((p) => {
        const m = p.title.match(/(?:lec|lecture|class|part)[-\s_#]*0*(\d+)/i);
        return m && m[1] === lecNum;
      });
      if (byNum) return byNum;
    }

    return pdfItems[0];
  }, [activeVideo, items, pdfItems]);

  const prevPdf = activePdfIndex > 0 ? pdfItems[activePdfIndex - 1] : null;
  const nextPdf =
    activePdfIndex >= 0 && activePdfIndex < pdfItems.length - 1
      ? pdfItems[activePdfIndex + 1]
      : null;

  // Pair the currently reading PDF with a matching video lecture in the same folder
  const relatedVideo = useMemo(() => {
    if (!activePdf || videoItems.length === 0) return null;
    const activePos = activePdf.position;
    const prevItem = items.find(
      (it): it is VideoMixedItem =>
        it.type === 'video' && it.position === activePos - 1
    );
    if (prevItem) return prevItem;

    const lecMatch = activePdf.title.match(/(?:lec|lecture|class|part)[-\s_#]*0*(\d+)/i);
    if (lecMatch) {
      const lecNum = lecMatch[1];
      const byNum = videoItems.find((v) => {
        const m = v.title.match(/(?:lec|lecture|class|part)[-\s_#]*0*(\d+)/i);
        return m && m[1] === lecNum;
      });
      if (byNum) return byNum;
    }

    return videoItems[0];
  }, [activePdf, items, videoItems]);

  const isSplitWorkspaceOpen = Boolean(activeVideo || activePdf);

  return (
    <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 flex flex-col gap-5">
      {isSplitWorkspaceOpen ? (
        <div ref={watchTopRef} className="flex flex-col gap-5">
          {/* Full-Page Split Workspace Header & Breadcrumb Navigation */}
          <section
            aria-label={activeVideo ? 'Lecture watch navigation' : 'Notes reader navigation'}
            className="bg-surface-container-lowest border border-surface-container-highest rounded-xl px-4 lg:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex flex-wrap items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => {
                  setActiveVideo(null);
                  setActivePdf(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-low hover:bg-surface-container border border-surface-container-highest text-on-surface font-label text-[12.5px] font-semibold transition-colors duration-100 whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-on-surface-variant" aria-hidden="true" />
                <span>Back to {activeCrumb ? activeCrumb.name : 'Playlist'}</span>
              </button>

              <nav
                aria-label="Content breadcrumb"
                className="hidden md:flex flex-wrap items-center gap-1 font-label text-[12px] font-medium text-on-surface-variant min-w-0"
              >
                <button
                  type="button"
                  onClick={() => handleBreadcrumbClick(-1)}
                  className="hover:text-primary hover:underline transition-colors shrink-0"
                >
                  Course Playlist
                </button>
                {breadcrumbs.map((crumb, idx) => (
                  <span key={crumb.id} className="inline-flex items-center gap-1 min-w-0">
                    <ChevronRight className="w-3.5 h-3.5 text-outline shrink-0" aria-hidden="true" />
                    <button
                      type="button"
                      onClick={() => handleBreadcrumbClick(idx)}
                      className="hover:text-primary hover:underline transition-colors truncate max-w-[160px]"
                    >
                      {crumb.name}
                    </button>
                  </span>
                ))}
              </nav>
            </div>

            {activeVideo && videoItems.length > 1 && (
              <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                <span className="font-label text-[12px] font-medium text-on-surface-variant tabular-nums">
                  Lecture {activeVideoIndex + 1} / {videoItems.length}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={!prevVideo}
                    onClick={() => prevVideo && handleWatchVideoItem(prevVideo)}
                    aria-label="Previous lecture"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-container-low hover:bg-surface-container border border-surface-container-highest text-on-surface font-label text-[12px] font-semibold disabled:opacity-45 disabled:pointer-events-none transition-colors"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    disabled={!nextVideo}
                    onClick={() => nextVideo && handleWatchVideoItem(nextVideo)}
                    aria-label="Next lecture"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-primary text-on-primary font-label text-[12px] font-semibold hover:opacity-95 disabled:opacity-45 disabled:pointer-events-none transition-opacity"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {activePdf && pdfItems.length > 1 && (
              <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                <span className="font-label text-[12px] font-medium text-on-surface-variant tabular-nums">
                  Notes {activePdfIndex + 1} / {pdfItems.length}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={!prevPdf}
                    onClick={() => prevPdf && handleOpenPdfItem(prevPdf)}
                    aria-label="Previous notes document"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-container-low hover:bg-surface-container border border-surface-container-highest text-on-surface font-label text-[12px] font-semibold disabled:opacity-45 disabled:pointer-events-none transition-colors"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    disabled={!nextPdf}
                    onClick={() => nextPdf && handleOpenPdfItem(nextPdf)}
                    aria-label="Next notes document"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-primary text-on-primary font-label text-[12px] font-semibold hover:opacity-95 disabled:opacity-45 disabled:pointer-events-none transition-opacity"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Full-Page Split Workspace: Active Stage (Left 8 cols) & Folder Content (Right 4 cols) */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* Left Column (8 cols): Video Player OR Secure PDF Viewer + Info Card */}
            <section
              aria-label={activeVideo ? 'Video lecture player' : 'Protected notes reader'}
              className="xl:col-span-8 flex flex-col gap-4 min-w-0"
            >
              {activeVideo ? (
                <article className="bg-surface-container-lowest border border-surface-container-highest rounded-xl overflow-hidden flex flex-col">
                  {/* 16:9 Integrated Video Player */}
                  <div className="w-full bg-black">
                    {activeVideoYouTubeId ? (
                      <CustomYouTubePlayer
                        key={activeVideo.id}
                        videoId={activeVideoYouTubeId}
                        title={activeVideo.title}
                        posterUrl={activeVideo.image || undefined}
                        autoPlay
                        className="rounded-none"
                      />
                    ) : (
                      <div className="aspect-video w-full bg-[#0B0E2E] text-white flex flex-col items-center justify-center gap-3 p-6 text-center">
                        <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center">
                          <Video className="w-7 h-7 text-white" aria-hidden="true" />
                        </div>
                        <div className="flex flex-col gap-1 max-w-md">
                          <p className="font-headline text-[16px] font-semibold">
                            {activeVideo.title}
                          </p>
                          <p className="font-body text-[13px] text-white/75">
                            This lecture stream is not available in the embedded player right now.
                          </p>
                        </div>
                        {activeVideo.videoLink && /^https?:\/\//i.test(activeVideo.videoLink) && (
                          <a
                            href={activeVideo.videoLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[12.5px] font-semibold hover:opacity-95"
                          >
                            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Open Video Link</span>
                          </a>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Lecture Name & Details Below Player */}
                  <div className="p-5 lg:p-6 border-t border-surface-container flex flex-col gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-primary-tint text-on-primary-tint font-label text-[11px] font-semibold">
                          <PlayCircle className="w-3 h-3" aria-hidden="true" />
                          <span>Video Lecture</span>
                        </span>
                        {activeCrumb && (
                          <span className="px-2 py-0.5 rounded-sm bg-surface-container text-on-surface-variant font-label text-[11px] font-medium">
                            {activeCrumb.name}
                          </span>
                        )}
                      </div>
                      {activeVideoIndex >= 0 && (
                        <span className="font-label text-[12px] font-medium text-on-surface-variant tabular-nums">
                          Lecture {activeVideoIndex + 1} of {videoItems.length}
                        </span>
                      )}
                    </div>

                    <h1 className="font-headline text-[19px] lg:text-[22px] font-semibold text-on-surface leading-snug tracking-tight text-balance">
                      {activeVideo.title}
                    </h1>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 font-body text-[13px] text-on-surface-variant">
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        <BookOpen className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
                        <span className="truncate">{course.title}</span>
                      </span>
                      {breadcrumbs.length > 0 && (
                        <span className="inline-flex items-center gap-1.5 min-w-0">
                          <Folder className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
                          <span className="truncate">
                            {breadcrumbs.map((b) => b.name).join(' / ')}
                          </span>
                        </span>
                      )}
                    </div>

                    {/* Quick Related Actions (hidden on desktop, visible on mobile/tablet) */}
                    <div className="pt-3.5 mt-1 border-t border-surface-container flex lg:hidden flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        {relatedPdf && (
                          <button
                            type="button"
                            onClick={() => handleOpenPdfItem(relatedPdf)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary-tint hover:bg-primary/15 text-on-primary-tint font-label text-[12.5px] font-semibold transition-colors duration-100"
                          >
                            <span className="truncate max-w-[240px]">
                              Read Panel Notes
                            </span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onViewCourseDetails(course.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-surface-container-low hover:bg-surface-container border border-surface-container-highest text-on-surface font-label text-[12.5px] font-semibold transition-colors duration-100"
                        >
                          <span>Course Details</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setActiveVideo(null);
                          setActivePdf(null);
                        }}
                        className="font-label text-[12.5px] font-semibold text-primary hover:underline whitespace-nowrap"
                      >
                        View All Folder Items
                      </button>
                    </div>
                  </div>
                </article>
              ) : activePdf ? (
                <article className="bg-surface-container-lowest border border-surface-container-highest rounded-xl overflow-hidden flex flex-col">
                  {/* Integrated Protected Canvas PDF Viewer (Inline + Fullscreen) */}
                  <SecurePdfViewer
                    key={activePdf.id}
                    title={activePdf.title}
                    pdfUrl={activePdf.pdfUrl}
                    pdfFile={activePdf.pdfFile}
                    watermarkText={
                      studentWatermark || 'Khan Sir Board Exams'
                    }
                    fallbackSummary={`${course.title}${activeCrumb ? ` · ${activeCrumb.name}` : ''} — Class study notes for this chapter.`}
                    onProtectedAction={onNotify}
                  />

                  {/* Notes Name & Details Below Reader (Visible on mobile/tablet; hidden on desktop for full PDF viewing area) */}
                  <div className="p-5 border-t border-surface-container flex lg:hidden flex-col gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-primary-tint text-on-primary-tint font-label text-[11px] font-semibold">
                          <Lock className="w-3 h-3" aria-hidden="true" />
                          <span>Panel Notes</span>
                        </span>
                        {activeCrumb && (
                          <span className="px-2 py-0.5 rounded-sm bg-surface-container text-on-surface-variant font-label text-[11px] font-medium">
                            {activeCrumb.name}
                          </span>
                        )}
                      </div>
                      {activePdfIndex >= 0 && (
                        <span className="font-label text-[12px] font-medium text-on-surface-variant tabular-nums">
                          Notes {activePdfIndex + 1} of {pdfItems.length}
                        </span>
                      )}
                    </div>

                    <h1 className="font-headline text-[19px] lg:text-[22px] font-semibold text-on-surface leading-snug tracking-tight text-balance">
                      {activePdf.title}
                    </h1>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 font-body text-[13px] text-on-surface-variant">
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        <BookOpen className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
                        <span className="truncate">{course.title}</span>
                      </span>
                      {breadcrumbs.length > 0 && (
                        <span className="inline-flex items-center gap-1.5 min-w-0">
                          <Folder className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
                          <span className="truncate">
                            {breadcrumbs.map((b) => b.name).join(' / ')}
                          </span>
                        </span>
                      )}
                    </div>

                    {/* Quick Related Actions */}
                    <div className="pt-3.5 mt-1 border-t border-surface-container flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        {relatedVideo && (
                          <button
                            type="button"
                            onClick={() => handleWatchVideoItem(relatedVideo)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-on-primary font-label text-[12.5px] font-semibold hover:opacity-95 transition-opacity duration-100"
                          >
                            <PlayCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Watch Related Lecture</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onViewCourseDetails(course.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-surface-container-low hover:bg-surface-container border border-surface-container-highest text-on-surface font-label text-[12.5px] font-semibold transition-colors duration-100"
                        >
                          <span>Course Details</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setActiveVideo(null);
                          setActivePdf(null);
                        }}
                        className="font-label text-[12.5px] font-semibold text-primary hover:underline whitespace-nowrap"
                      >
                        View All Folder Items
                      </button>
                    </div>
                  </div>
                </article>
              ) : null}
            </section>

            {/* Right Column (4 cols): Side Content Panel (Videos, Panel Notes, Folders) */}
            <aside
              aria-label="Folder content list"
              className="xl:col-span-4 bg-surface-container-lowest border border-surface-container-highest rounded-xl overflow-hidden flex flex-col xl:max-h-[calc(100dvh-9.5rem)] xl:sticky xl:top-4 min-w-0"
            >
              <div className="px-4 py-3.5 border-b border-surface-container flex items-center justify-between gap-2 shrink-0">
                <div className="min-w-0">
                  <h2 className="font-headline text-[15px] font-semibold text-on-surface truncate">
                    {activeCrumb ? activeCrumb.name : 'Course Content'}
                  </h2>
                  <p className="font-body text-[12px] text-on-surface-variant tabular-nums">
                    {counts.videos > 0 ? `${counts.videos} ${counts.videos === 1 ? 'Video' : 'Videos'}` : ''}
                    {counts.videos > 0 && counts.pdfs > 0 ? ' · ' : ''}
                    {counts.pdfs > 0 ? `${counts.pdfs} ${counts.pdfs === 1 ? 'PDF' : 'PDFs'}` : ''}
                    {counts.folders > 0 ? `${counts.videos > 0 || counts.pdfs > 0 ? ' · ' : ''}${counts.folders} ${counts.folders === 1 ? 'Folder' : 'Folders'}` : ''}
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-surface-container text-on-surface-variant font-label text-[11px] font-semibold tabular-nums shrink-0">
                  {items.length} items
                </span>
              </div>

              {hasMultipleTypes && (
                <div className="px-3 py-2 border-b border-surface-container bg-surface-container-low/60 flex items-center gap-1 overflow-x-auto shrink-0">
                  {filterTabs.map((tab) => {
                    const selected = sidebarFilter === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => setSidebarFilter(tab.key)}
                        className={`px-2.5 py-1 rounded-md font-label text-[11.5px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-100 ${
                          selected
                            ? 'bg-primary text-on-primary'
                            : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2 max-h-[520px] xl:max-h-none">
                {sidebarItems.map((item) => {
                  if (item.type === 'video') {
                    const isCurrent = activeVideo?.id === item.id;
                    return (
                      <button
                        key={`side-vid-${item.id}`}
                        type="button"
                        onClick={() => handleWatchVideoItem(item)}
                        aria-current={isCurrent ? 'true' : undefined}
                        className={`w-full text-left p-2.5 rounded-xl border flex items-center gap-3 transition-colors duration-100 ${
                          isCurrent
                            ? 'bg-primary-tint/70 border-primary'
                            : 'bg-surface-container-low border-surface-container hover:border-outline-variant hover:bg-surface-container-lowest'
                        }`}
                      >
                        <PlaylistVideoThumb
                          variant="sidebar"
                          isActive={isCurrent}
                        />
                        <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                          <span
                            className={`font-label text-[11px] font-semibold ${
                              isCurrent ? 'text-primary' : 'text-on-surface-variant'
                            }`}
                          >
                            {isCurrent ? 'Now Playing' : 'Video Lecture'}
                          </span>
                          <p className="font-title text-[13px] font-semibold text-on-surface leading-snug line-clamp-2">
                            {item.title}
                          </p>
                        </div>
                      </button>
                    );
                  }

                  if (item.type === 'pdf') {
                    const isCurrent = activePdf?.id === item.id;
                    return (
                      <button
                        key={`side-pdf-${item.id}`}
                        type="button"
                        onClick={() => handleOpenPdfItem(item)}
                        aria-current={isCurrent ? 'true' : undefined}
                        className={`w-full text-left p-2.5 rounded-xl border flex items-center gap-3 transition-colors duration-100 ${
                          isCurrent
                            ? 'bg-primary-tint/70 border-primary'
                            : 'bg-surface-container-low border-surface-container hover:border-outline-variant hover:bg-surface-container-lowest'
                        }`}
                      >
                        <div
                          className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                            isCurrent
                              ? 'bg-primary text-on-primary'
                              : 'bg-warning-container text-on-warning-container'
                          }`}
                        >
                          <FileText className="w-4 h-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                          <span
                            className={`font-label text-[11px] font-semibold ${
                              isCurrent ? 'text-primary' : 'text-on-warning-container'
                            }`}
                          >
                            {isCurrent ? 'Now Reading' : 'Panel PDF Notes'}
                          </span>
                          <p className="font-title text-[13px] font-semibold text-on-surface leading-snug line-clamp-2">
                            {item.title}
                          </p>
                        </div>
                      </button>
                    );
                  }

                  if (item.type === 'category') {
                    return (
                      <button
                        key={`side-cat-${item.id}`}
                        type="button"
                        onClick={() => handleOpenFolder(item)}
                        className="w-full text-left p-2.5 rounded-xl bg-surface-container-low border border-surface-container hover:border-primary hover:bg-surface-container-lowest flex items-center gap-3 transition-colors duration-100 group"
                      >
                        <div className="w-10 h-10 rounded-lg bg-primary-tint text-on-primary-tint flex items-center justify-center shrink-0">
                          <Folder className="w-4 h-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                          <span className="font-label text-[11px] font-semibold text-primary">
                            Folder
                          </span>
                          <p className="font-title text-[13px] font-semibold text-on-surface leading-snug line-clamp-2">
                            {item.name}
                          </p>
                        </div>
                        <ChevronRight
                          className="w-4 h-4 text-on-surface-variant group-hover:text-primary shrink-0"
                          aria-hidden="true"
                        />
                      </button>
                    );
                  }

                  return (
                    <button
                      key={`side-other-${item.rawType}-${item.id}`}
                      type="button"
                      onClick={() => setSelectedOtherItem(item)}
                      className="w-full text-left p-2.5 rounded-xl bg-surface-container-low border border-surface-container hover:border-primary hover:bg-surface-container-lowest flex items-center gap-3 transition-colors duration-100"
                    >
                      <div className="w-10 h-10 rounded-lg bg-surface-container text-on-surface-variant flex items-center justify-center shrink-0">
                        <HelpCircle className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                        <span className="font-label text-[11px] font-semibold text-on-surface-variant capitalize">
                          {item.rawType || 'Unidentified'}
                        </span>
                        <p className="font-title text-[13px] font-semibold text-on-surface leading-snug line-clamp-2">
                          {item.title}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </aside>
          </div>
        </div>
      ) : (
        <>
      {/* 1. Playlist Header Card with Arbitrary-Depth Composite Breadcrumbs */}
      <section
        aria-label="Course playlist header"
        className="bg-surface-container-lowest border border-surface-container-highest rounded-xl p-5 lg:p-6 flex flex-col gap-4"
      >
        <nav
          aria-label="Playlist breadcrumb"
          className="flex flex-wrap items-center gap-1 font-label text-[12px] font-medium text-on-surface-variant"
        >
          {breadcrumbs.length === 0 ? (
            <span className="text-on-surface font-semibold">Course Playlist</span>
          ) : (
            <button
              type="button"
              onClick={() => handleBreadcrumbClick(-1)}
              className="hover:text-primary hover:underline transition-colors"
            >
              Course Playlist
            </button>
          )}

          {breadcrumbs.map((crumb, idx) => {
            const isLast = idx === breadcrumbs.length - 1;
            return (
              <span key={crumb.id} className="inline-flex items-center gap-1">
                <ChevronRight
                  className="w-3.5 h-3.5 text-outline shrink-0"
                  aria-hidden="true"
                />
                {isLast ? (
                  <span className="text-on-surface font-semibold">
                    {crumb.name}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleBreadcrumbClick(idx)}
                    className="hover:text-primary hover:underline transition-colors"
                  >
                    {crumb.name}
                  </button>
                )}
              </span>
            );
          })}
        </nav>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-primary-tint text-on-primary-tint border border-surface-container-highest flex items-center justify-center shrink-0">
              {breadcrumbs.length === 0 ? (
                <Layers className="w-5 h-5" aria-hidden="true" />
              ) : counts.folders > 0 && counts.videos === 0 ? (
                <Folder className="w-5 h-5" aria-hidden="true" />
              ) : (
                <BookOpen className="w-5 h-5" aria-hidden="true" />
              )}
            </div>

            <div className="flex flex-col gap-1 min-w-0">
              <h1 className="font-headline text-[22px] lg:text-[24px] font-semibold text-on-surface leading-tight tracking-tight text-balance">
                {bannerTitle}
              </h1>
              <p className="font-body text-[13px] text-on-surface-variant">
                {bannerSubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-surface-container-low hover:bg-surface-container border border-surface-container-highest text-on-surface font-label text-[13px] font-semibold transition-colors duration-100 whitespace-nowrap max-w-[200px]"
            >
              <ArrowLeft
                className="w-4 h-4 text-on-surface-variant shrink-0"
                aria-hidden="true"
              />
              <span className="truncate">{backButtonLabel}</span>
            </button>
          </div>
        </div>
      </section>

      {/* 2. Composite Mixed Content Panel */}
      <section
        aria-label="Playlist content"
        className="bg-surface-container-lowest border border-surface-container-highest rounded-xl p-5 lg:p-6 flex flex-col gap-5"
      >
        {/* Filter Tabs + Search Row (shown when mixed content or >4 items) */}
        {!isLoading && (hasMultipleTypes || items.length > 4) && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-surface-container">
            {hasMultipleTypes ? (
              <div
                role="tablist"
                aria-label="Filter playlist content"
                className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-surface-container border border-surface-container-highest"
              >
                {filterTabs.map((tab) => {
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
            ) : (
              <span className="font-body text-[13px] text-on-surface-variant">
                Select a folder to explore lectures and panel PDFs
              </span>
            )}

            {items.length > 4 && (
              <div className="relative flex items-center w-full sm:w-64">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Search inside folder"
                  placeholder="Search chapters, lectures..."
                  className="w-full h-9 pl-3 pr-9 rounded-lg bg-surface-container-low border border-surface-container-highest text-on-surface placeholder:text-on-surface-variant font-body text-[13px] focus:bg-surface-container-lowest focus:border-primary focus:outline-none transition-colors"
                />
                <Search
                  className="w-4 h-4 text-on-surface-variant absolute right-2.5 pointer-events-none"
                  aria-hidden="true"
                />
              </div>
            )}
          </div>
        )}

        {/* API Error / Retry Notice */}
        {!isLoading && loadError && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-lg bg-surface-container-low border border-surface-container-highest">
            <div className="flex items-start sm:items-center gap-2.5 min-w-0">
              <AlertCircle
                className="w-4 h-4 text-on-warning-container shrink-0 mt-0.5 sm:mt-0"
                aria-hidden="true"
              />
              <p className="font-body text-[12.5px] text-on-surface-variant">
                {loadError}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                void loadFolder(course, activeCategoryId, {
                  forceRefresh: true,
                  notifyOnRefresh: true,
                })
              }
              className="px-3 py-1.5 rounded-lg bg-surface-container-lowest hover:bg-surface-container border border-outline-variant text-on-surface font-label text-[12px] font-semibold shrink-0 self-start sm:self-auto"
            >
              Retry
            </button>
          </div>
        )}

        {/* Loading State */}
        {isLoading ? (
          <div
            aria-label="Loading playlist items"
            className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3.5 animate-pulse"
          >
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-surface-container-low border border-surface-container flex items-center gap-3"
              >
                <div className="w-11 h-11 rounded-lg bg-surface-container shrink-0" />
                <div className="flex-1 flex flex-col gap-2">
                  <div className="h-4 w-3/4 rounded bg-surface-container" />
                  <div className="h-3 w-1/2 rounded bg-surface-container" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="py-12 text-center flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-surface-container flex items-center justify-center text-on-surface-variant">
              <Folder className="w-6 h-6" aria-hidden="true" />
            </div>
            <p className="font-headline text-[16px] font-semibold text-on-surface">
              {searchQuery || filter !== 'all'
                ? 'No items match your filter'
                : 'No content available in this folder yet'}
            </p>
            {(searchQuery || filter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setFilter('all');
                  setSearchQuery('');
                }}
                className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold"
              >
                Reset Filter
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {/* Composite Folders (type === 'category') */}
            {folderItems.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3 items-stretch">
                {folderItems.map((folder) => (
                  <button
                    key={`cat-${folder.id}`}
                    type="button"
                    onClick={() => handleOpenFolder(folder)}
                    className="text-left p-4 rounded-xl bg-surface-container-low border border-surface-container-highest hover:border-primary hover:bg-surface-container-lowest flex items-center justify-between gap-3 transition-colors duration-100 h-full group"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      {folder.image ? (
                        <CourseImage
                          src={folder.image}
                          alt={folder.name}
                          className="w-11 h-11 rounded-lg object-cover border border-surface-container shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-lg bg-primary-tint text-on-primary-tint flex items-center justify-center shrink-0">
                          <Folder className="w-5 h-5" aria-hidden="true" />
                        </div>
                      )}
                      <div className="min-w-0 flex flex-col gap-0.5">
                        <h2 className="font-title text-[14px] font-semibold text-on-surface leading-snug line-clamp-2 group-hover:text-primary transition-colors">
                          {folder.name}
                        </h2>
                        <p className="font-body text-[12px] text-on-surface-variant">
                          {folder.itemsCount > 0
                            ? `${folder.itemsCount} ${folder.itemsCount === 1 ? 'item' : 'items'}`
                            : 'Open chapter'}
                        </p>
                      </div>
                    </div>
                    <ChevronRight
                      className="w-4 h-4 text-on-surface-variant group-hover:text-primary shrink-0 transition-colors"
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Composite Media Items (type === 'video' | 'pdf') in exact unifiedPosition order */}
            {mediaItems.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-3 items-stretch">
                {mediaItems.map((item) => {
                  if (item.type === 'video') {
                    return (
                      <article
                        key={`vid-${item.id}`}
                        className="p-3.5 rounded-xl bg-surface-container-low border border-surface-container-highest hover:border-primary flex items-center justify-between gap-3 transition-colors duration-100 h-full group"
                      >
                        <button
                          type="button"
                          onClick={() => handleWatchVideoItem(item)}
                          aria-label={`Play ${item.title}`}
                          className="flex items-center gap-3 min-w-0 flex-1 text-left"
                        >
                          <PlaylistVideoThumb variant="card" />

                          <div className="min-w-0 flex flex-col gap-1">
                            <span className="inline-flex items-center gap-1 font-label text-[11px] font-semibold text-primary">
                              Video Lecture
                            </span>
                            <h2
                              title={item.title}
                              className="font-title text-[14px] font-semibold text-on-surface group-hover:text-primary leading-snug line-clamp-2 transition-colors"
                            >
                              {item.title}
                            </h2>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleWatchVideoItem(item)}
                          className="px-3.5 py-2 rounded-lg bg-primary text-on-primary font-label text-[12px] font-semibold hover:opacity-95 transition-opacity duration-100 shrink-0 whitespace-nowrap"
                        >
                          Watch
                        </button>
                      </article>
                    );
                  }

                  if (item.type === 'pdf') {
                    return (
                      <article
                        key={`pdf-${item.id}`}
                        className="p-3.5 rounded-xl bg-surface-container-low border border-surface-container-highest hover:border-primary flex items-center justify-between gap-3 transition-colors duration-100 h-full group"
                      >
                        <button
                          type="button"
                          onClick={() => handleOpenPdfItem(item)}
                          aria-label={`Read ${item.title}`}
                          className="flex items-center gap-3 min-w-0 flex-1 text-left"
                        >
                          <div className="w-11 h-11 rounded-lg bg-warning-container text-on-warning-container flex items-center justify-center shrink-0">
                            <FileText className="w-5 h-5" aria-hidden="true" />
                          </div>

                          <div className="min-w-0 flex flex-col gap-1">
                            <span className="inline-flex items-center gap-1 font-label text-[11px] font-semibold text-on-warning-container">
                              Panel PDF Notes
                            </span>
                            <h2
                              title={item.title}
                              className="font-title text-[14px] font-semibold text-on-surface group-hover:text-primary leading-snug line-clamp-2 transition-colors"
                            >
                              {item.title}
                            </h2>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenPdfItem(item)}
                          className="px-3.5 py-2 rounded-lg bg-primary text-on-primary font-label text-[12px] font-semibold hover:opacity-95 transition-opacity duration-100 shrink-0 whitespace-nowrap"
                        >
                          Read
                        </button>
                      </article>
                    );
                  }

                  const typeBadge =
                    item.rawType && item.rawType.toLowerCase() !== 'unidentified'
                      ? `Unidentified · ${item.rawType}`
                      : 'Unidentified';

                  return (
                    <article
                      key={`other-${item.rawType}-${item.id}`}
                      className="p-3.5 rounded-xl bg-surface-container-low border border-surface-container-highest hover:border-primary flex items-center justify-between gap-3 transition-colors duration-100 h-full"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {item.image ? (
                          <CourseImage
                            src={item.image}
                            alt={item.title}
                            className="w-11 h-11 rounded-lg object-cover border border-surface-container shrink-0"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-lg bg-surface-container text-on-surface-variant flex items-center justify-center shrink-0">
                            <HelpCircle className="w-5 h-5" aria-hidden="true" />
                          </div>
                        )}

                        <div className="min-w-0 flex flex-col gap-1">
                          <span className="inline-flex items-center gap-1 font-label text-[11px] font-semibold text-on-surface-variant capitalize">
                            {typeBadge}
                          </span>
                          <h2
                            title={item.title}
                            className="font-title text-[14px] font-semibold text-on-surface leading-snug line-clamp-2"
                          >
                            {item.title}
                          </h2>
                          {item.subtitle && (
                            <p className="font-body text-[12px] text-on-surface-variant line-clamp-1">
                              {item.subtitle}
                            </p>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedOtherItem(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface font-label text-[12px] font-semibold hover:bg-surface-container transition-colors duration-100 shrink-0 whitespace-nowrap"
                      >
                        <span>{item.actionUrl ? 'Open' : 'Details'}</span>
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>
        </>
      )}

      {/* 3. Unidentified / New Category Item Details Modal */}
      {selectedOtherItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedOtherItem.title}
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedOtherItem(null);
          }}
        >
          <div className="w-full max-w-lg bg-surface-container-lowest border border-surface-container-highest rounded-xl overflow-hidden flex flex-col max-h-[82vh]">
            <div className="px-5 py-3.5 border-b border-surface-container flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-surface-container text-on-surface-variant flex items-center justify-center shrink-0">
                  <HelpCircle className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="font-label text-[11px] font-semibold text-on-surface-variant capitalize">
                    {selectedOtherItem.rawType &&
                    selectedOtherItem.rawType.toLowerCase() !== 'unidentified'
                      ? `Unidentified · ${selectedOtherItem.rawType}`
                      : 'Unidentified'}
                  </p>
                  <h2 className="font-headline text-[15px] font-semibold text-on-surface truncate">
                    {selectedOtherItem.title}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOtherItem(null)}
                aria-label="Close item details"
                className="w-8 h-8 rounded-md inline-flex items-center justify-center text-on-surface-variant hover:bg-surface-container-low shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex flex-col gap-4">
              {selectedOtherItem.subtitle && (
                <p className="font-body text-[13px] text-on-surface-variant">
                  {selectedOtherItem.subtitle}
                </p>
              )}

              {selectedOtherItem.rawFields &&
              Object.keys(selectedOtherItem.rawFields).length > 0 ? (
                <dl className="grid grid-cols-1 gap-2.5">
                  {Object.entries(selectedOtherItem.rawFields).map(([k, v]) => (
                    <div
                      key={k}
                      className="p-3 rounded-lg bg-surface-container-low border border-surface-container flex flex-col gap-0.5"
                    >
                      <dt className="font-label text-[11px] font-semibold text-on-surface-variant uppercase tracking-wide">
                        {k}
                      </dt>
                      <dd className="font-body text-[13px] text-on-surface break-words">
                        {v}
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="font-body text-[13px] text-on-surface-variant">
                  No additional metadata was returned for this item.
                </p>
              )}
            </div>

            <div className="px-5 py-3.5 border-t border-surface-container flex items-center justify-end gap-2">
              {selectedOtherItem.actionUrl &&
                (/\.pdf(?:$|\?)/i.test(selectedOtherItem.actionUrl) ? (
                  <button
                    type="button"
                    onClick={() => {
                      const pdfUrl = selectedOtherItem.actionUrl || '';
                      const pdfFile = pdfUrl.split('?')[0].split('/').pop() || '';
                      const mapped: PdfMixedItem = {
                        type: 'pdf',
                        id: selectedOtherItem.id,
                        courseId: selectedOtherItem.courseId,
                        title: selectedOtherItem.title,
                        pdfFile,
                        pdfUrl,
                        access: 1,
                        position: selectedOtherItem.position,
                        isPurchased: selectedOtherItem.isPurchased,
                      };
                      setSelectedOtherItem(null);
                      handleOpenPdfItem(mapped);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-on-primary font-label text-[12px] font-semibold hover:opacity-95"
                  >
                    <span>Read in Viewer</span>
                  </button>
                ) : (
                  <a
                    href={selectedOtherItem.actionUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    referrerPolicy="no-referrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-on-primary font-label text-[12px] font-semibold hover:opacity-95"
                  >
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Open Resource</span>
                  </a>
                ))}
              <button
                type="button"
                onClick={() => setSelectedOtherItem(null)}
                className="px-3.5 py-2 rounded-lg bg-surface-container-low hover:bg-surface-container border border-surface-container-highest text-on-surface font-label text-[12px] font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
