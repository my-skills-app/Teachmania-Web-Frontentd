import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  FileText,
  GraduationCap,
  Link2,
  Mail,
  PlayCircle,
  Share2,
  ShieldCheck,
  Users,
  Video,
  X,
} from 'lucide-react';
import {
  Course,
  CourseDetailInfo,
  CoursePlan,
  CourseTeacher,
} from '../types/portal';
import {
  buildCdnStorageUrl,
  buildCourseImageUrl,
  buildTeacherImageUrl,
  fetchCourseInfoFromApi,
  getFallbackCourseInfo,
} from '../services/coursesApi';
import { CourseImage } from './CourseImage';
import {
  CustomYouTubePlayer,
  extractYouTubeVideoId,
} from './YouTubePlayer';

interface CourseDetailViewProps {
  course: Course;
  isEnrolled: boolean;
  accessToken?: string;
  userId?: string;
  onSyncPurchased?: (courseId: string) => void;
  onEnroll: (course: Course) => void;
  onOpenPlaylist: (courseId: string) => void;
  onWatchIntro: (course: Course, youtubeId?: string | null) => void;
  onNotify?: (message: string) => void;
}

type TeacherImgStage =
  | 'top-teacher-direct'
  | 'top-teacher-proxy'
  | 'course-direct'
  | 'teacher-direct'
  | 'course-proxy'
  | 'initials';

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((p) => !['sir', 'ma’am', "ma'am", 'mam'].includes(p.toLowerCase()));
  if (parts.length === 0) return 'KS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function TeacherAvatar({
  pic,
  name,
  size = 'md',
}: {
  pic: string;
  name: string;
  size?: 'md' | 'lg';
}) {
  const cleanFile = pic.trim();
  const extractedFile = cleanFile
    .replace(/^https?:\/\/[^/]+\/.*\//i, '')
    .replace(/^\/+/, '')
    .replace(/^public\//i, '')
    .replace(/^storage\/(top_teacher|course|teachers?)\//i, '')
    .replace(/^(top_teacher|course|teachers?)\//i, '')
    .split(/[?#]/)[0]
    .trim();
  const safeFile =
    extractedFile && !extractedFile.includes('/') && !extractedFile.includes('..')
      ? extractedFile
      : '';

  const [stage, setStage] = useState<TeacherImgStage>(
    cleanFile ? 'top-teacher-direct' : 'initials'
  );

  useEffect(() => {
    setStage(cleanFile ? 'top-teacher-direct' : 'initials');
  }, [cleanFile]);

  const sizeClasses =
    size === 'lg'
      ? 'w-20 h-20 text-[20px]'
      : 'w-16 h-16 text-[15px]';

  if (stage === 'initials' || !cleanFile) {
    return (
      <div
        aria-hidden="true"
        className={`${sizeClasses} rounded-full bg-primary-tint text-on-primary-tint border-2 border-primary/30 flex items-center justify-center font-headline font-semibold shrink-0 select-none`}
      >
        {getInitials(name)}
      </div>
    );
  }

  let src = '';
  if (stage === 'top-teacher-direct') {
    src = buildTeacherImageUrl(cleanFile);
  } else if (stage === 'top-teacher-proxy' && safeFile) {
    src = `/api/course-image?folder=top_teacher&id=${encodeURIComponent(safeFile)}`;
  } else if (stage === 'course-direct') {
    src = buildCdnStorageUrl(cleanFile, 'course');
  } else if (stage === 'teacher-direct') {
    src = buildCdnStorageUrl(cleanFile, 'teacher');
  } else if (stage === 'course-proxy' && safeFile) {
    src = `/api/course-image?folder=course&id=${encodeURIComponent(safeFile)}`;
  }

  const handleError = () => {
    if (stage === 'top-teacher-direct') {
      setStage(safeFile ? 'top-teacher-proxy' : 'course-direct');
    } else if (stage === 'top-teacher-proxy') {
      setStage('course-direct');
    } else if (stage === 'course-direct') {
      setStage('teacher-direct');
    } else if (stage === 'teacher-direct') {
      setStage(safeFile ? 'course-proxy' : 'initials');
    } else {
      setStage('initials');
    }
  };

  return (
    <div
      className={`${sizeClasses} rounded-full overflow-hidden border-2 border-primary/35 dark:border-primary/45 bg-surface-container shrink-0 shadow-xs`}
    >
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={handleError}
        className="w-full h-full object-cover object-center scale-[1.2] rounded-full"
      />
    </div>
  );
}

export function CourseDetailView({
  course,
  isEnrolled,
  accessToken,
  userId,
  onSyncPurchased,
  onEnroll,
  onOpenPlaylist,
  onWatchIntro,
  onNotify,
}: CourseDetailViewProps) {
  const fallbackInfo = useMemo(() => getFallbackCourseInfo(course), [course]);
  const [liveInfo, setLiveInfo] = useState<CourseDetailInfo | null>(null);
  const [isLoadingInfo, setIsLoadingInfo] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState<number | null>(null);
  const [selectedTeacherId, setSelectedTeacherId] = useState<string | null>(
    null
  );
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [copiedShareLink, setCopiedShareLink] = useState(false);

  useEffect(() => {
    setLiveInfo(null);
    setSelectedPlanId(null);
    setSelectedTeacherId(null);
    setIsShareModalOpen(false);
    setCopiedShareLink(false);

    if (!accessToken) return;

    let cancelled = false;
    setIsLoadingInfo(true);

    void fetchCourseInfoFromApi(accessToken, course.id, userId || '').then(
      (res) => {
        if (cancelled) return;
        setIsLoadingInfo(false);
        if (res.info) {
          setLiveInfo(res.info);
          if (res.info.isPurchased && onSyncPurchased) {
            onSyncPurchased(course.id);
          }
        }
      }
    );

    return () => {
      cancelled = true;
    };
  }, [accessToken, course.id, userId, onSyncPurchased]);

  const info = liveInfo ?? fallbackInfo;
  const displayTitle = info.courseName || course.title;
  const rawDisplayImage = info.courseImage || course.image;
  const displayImage =
    rawDisplayImage &&
    !/^https?:\/\//i.test(rawDisplayImage) &&
    !rawDisplayImage.startsWith('/')
      ? buildCourseImageUrl(rawDisplayImage)
      : rawDisplayImage;
  const displayDescription = info.courseDetail || course.description;
  const displayFeatures =
    info.features.length > 0 ? info.features : course.features;
  const displayPlans: CoursePlan[] =
    info.plans.length > 0 ? info.plans : fallbackInfo.plans;
  const displayTeachers: CourseTeacher[] =
    info.teachers.length > 0 ? info.teachers : fallbackInfo.teachers;

  const selectedTeacherIndex = selectedTeacherId
    ? displayTeachers.findIndex((t) => t.id === selectedTeacherId)
    : -1;
  const selectedTeacher =
    selectedTeacherIndex >= 0 ? displayTeachers[selectedTeacherIndex] : null;

  useEffect(() => {
    if (!selectedTeacher) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedTeacherId(null);
      } else if (event.key === 'ArrowRight' && displayTeachers.length > 1) {
        const nextIdx = (selectedTeacherIndex + 1) % displayTeachers.length;
        setSelectedTeacherId(displayTeachers[nextIdx].id);
      } else if (event.key === 'ArrowLeft' && displayTeachers.length > 1) {
        const prevIdx =
          (selectedTeacherIndex - 1 + displayTeachers.length) %
          displayTeachers.length;
        setSelectedTeacherId(displayTeachers[prevIdx].id);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedTeacher, selectedTeacherIndex, displayTeachers]);

  useEffect(() => {
    if (!isShareModalOpen) return;
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsShareModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isShareModalOpen]);

  const activePlan =
    displayPlans.find((p) => p.coursePackageId === selectedPlanId) ??
    displayPlans[0];

  const activePrice = activePlan
    ? activePlan.amount
    : (info.coursePrice ?? course.price);
  const activeStrikeout =
    activePlan?.strikeoutAmount ??
    info.strikeoutPrice ??
    course.originalPrice;
  const effectiveDiscount =
    activePrice === 0
      ? '100% Free'
      : activeStrikeout && activeStrikeout > activePrice
        ? `${Math.round(((activeStrikeout - activePrice) / activeStrikeout) * 100)}% OFF`
        : course.discountLabel;

  const enrolledEffective = isEnrolled || info.isPurchased;
  const shareUrl =
    info.shareLink ||
    course.shareLink ||
    (typeof window !== 'undefined' ? window.location.href : '');
  const introYouTubeId = extractYouTubeVideoId(
    info.introVideoId || course.introVideoId
  );

  const shareHeadline = `Check out "${displayTitle}" on Khan Sir Board Exams:`;
  const shareMessage = `${shareHeadline} ${shareUrl}`;

  const handleCopyShareLink = async () => {
    if (!shareUrl) return;
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied) {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = shareUrl;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        copied = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      setCopiedShareLink(true);
      onNotify?.('Course share link copied to clipboard.');
      window.setTimeout(() => {
        setCopiedShareLink(false);
      }, 2200);
    }
  };

  return (
    <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 grid grid-cols-1 xl:grid-cols-12 gap-5 sm:gap-6 items-start">
      {/* Left Column (7 cols): Overview, Features, Intro Video, Faculty */}
      <div className="order-2 xl:order-1 xl:col-span-7 flex flex-col gap-4 min-w-0">
        <article className="bg-surface-container-lowest border border-surface-container-highest rounded-xl p-5 sm:p-6 flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <div className="hidden xl:flex items-center justify-between gap-2">
              <span className="px-2 py-0.5 rounded-sm bg-primary-tint text-on-primary-tint font-label text-[11px] font-semibold">
                {course.badgeText}
              </span>
              {shareUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setCopiedShareLink(false);
                    setIsShareModalOpen(true);
                  }}
                  aria-label="Share this course"
                  title="Share course"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-surface-container-low hover:bg-primary-tint text-primary font-label text-[12px] font-semibold transition-colors duration-100"
                >
                  <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Share</span>
                </button>
              )}
            </div>

            <h1 className="hidden xl:block font-headline text-[24px] font-semibold text-on-surface text-balance">
              {displayTitle}
            </h1>

            <div className="flex flex-wrap items-center gap-4 font-body text-[12px] text-on-surface-variant">
              <span className="inline-flex items-center gap-1">
                <Video className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                <span>{course.modeLabel}</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                <span>
                  {activePlan
                    ? `${activePlan.packageDisplayName} (${activePlan.packageDay} Days)`
                    : course.durationLabel}
                </span>
              </span>
              <span className="inline-flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                <span>{displayTeachers.length} Faculty Members</span>
              </span>
            </div>
          </div>

          {/* Course Details */}
          <div className="pt-3 border-t border-surface-container flex flex-col gap-1.5">
            <h2 className="font-headline text-[16px] font-semibold text-on-surface flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-primary" aria-hidden="true" />
              <span>Course Details</span>
            </h2>
            <p className="font-body text-[14px] text-on-surface-variant leading-relaxed text-pretty">
              {displayDescription}
            </p>
          </div>

          {/* Features (parsed from courseFeatures JSON) */}
          <div className="pt-3 border-t border-surface-container flex flex-col gap-3">
            <h2 className="font-headline text-[16px] font-semibold text-on-surface flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-success" aria-hidden="true" />
              <span>Features</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {displayFeatures.map((feat) => (
                <div
                  key={feat}
                  className="flex items-center gap-2 font-body text-[14px] text-on-surface"
                >
                  <CheckCircle2 className="w-4 h-4 text-success shrink-0" aria-hidden="true" />
                  <span>{feat}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Introduction Video Player (YouTube ID via lctplayer architecture) */}
          <div className="pt-3 border-t border-surface-container flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-headline text-[16px] font-semibold text-on-surface flex items-center gap-1.5">
                <PlayCircle className="w-4 h-4 text-primary" aria-hidden="true" />
                <span>Introduction Video</span>
              </h2>
              <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">
                {introYouTubeId ? 'HD Player' : course.introVideoDuration}
              </span>
            </div>

            {isLoadingInfo && !liveInfo && !introYouTubeId ? (
              <div className="w-full aspect-video rounded-xl bg-surface-container-low border border-surface-container animate-pulse" />
            ) : introYouTubeId ? (
              <div className="rounded-xl overflow-hidden border border-surface-container-highest bg-black">
                <CustomYouTubePlayer
                  videoId={introYouTubeId}
                  title={course.introVideoTitle}
                  posterUrl={displayImage}
                  fallbackPosterUrl={course.fallbackImage}
                  durationLabel={course.introVideoDuration}
                  onOpenTheater={() => onWatchIntro(course, introYouTubeId)}
                />
              </div>
            ) : (
              <div className="rounded-xl overflow-hidden border border-surface-container-highest bg-surface-container-low">
                <div className="relative aspect-video">
                  <CourseImage
                    src={displayImage}
                    fallbackSrc={course.fallbackImage}
                    alt={`${displayTitle} Introduction Video preview`}
                    className="w-full h-full object-cover bg-surface-container-low"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent flex items-end p-4">
                    <span className="font-body text-[12px] text-white/90">
                      Orientation video will be available here once published for this batch.
                    </span>
                  </div>
                </div>
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-3 bg-surface-container-lowest border-t border-surface-container">
                  <span className="font-title text-[13px] font-semibold text-on-surface truncate">
                    {course.introVideoTitle}
                  </span>
                  <span className="font-body text-[12px] text-on-surface-variant whitespace-nowrap shrink-0">
                    Coming soon
                  </span>
                </div>
              </div>
            )}
          </div>
        </article>

        {/* Batch Faculty / Teachers Card */}
        <section
          aria-label="Batch Teachers"
          className="bg-surface-container-lowest border border-surface-container-highest rounded-xl p-5 sm:p-6 flex flex-col gap-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-headline text-[16px] font-semibold text-on-surface flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-primary" aria-hidden="true" />
              <span>Meet Your Faculty</span>
            </h2>
            <span className="font-body text-[12px] text-on-surface-variant tabular-nums">
              {displayTeachers.length} Educators
            </span>
          </div>

          {isLoadingInfo && !liveInfo ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 animate-pulse">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="p-4 rounded-xl bg-surface-container-low border border-surface-container flex items-center gap-3.5"
                >
                  <div className="w-14 h-14 rounded-full bg-surface-container shrink-0" />
                  <div className="flex-1 flex flex-col gap-2">
                    <div className="h-4 w-2/3 rounded-sm bg-surface-container" />
                    <div className="h-3 w-full rounded-sm bg-surface-container" />
                    <div className="h-3 w-1/2 rounded-sm bg-surface-container" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-stretch">
              {displayTeachers.map((teacher) => (
                <button
                  key={teacher.id}
                  type="button"
                  onClick={() => setSelectedTeacherId(teacher.id)}
                  className="group w-full h-full text-left p-4 rounded-xl bg-surface-container-low border border-surface-container hover:border-primary/40 hover:bg-surface-container-lowest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors duration-150 flex items-center gap-3.5"
                >
                  <TeacherAvatar
                    pic={teacher.teacherPic}
                    name={teacher.teacherName}
                    size="md"
                  />
                  <div className="min-w-0 flex-1 flex flex-col gap-1">
                    <h3 className="font-title text-[14px] font-semibold text-on-surface truncate leading-snug">
                      {teacher.teacherName}
                    </h3>
                    <p className="font-body text-[12px] text-on-surface-variant leading-[18px] line-clamp-2 min-h-[36px]">
                      {teacher.aboutUs || 'Dedicated faculty member for this batch.'}
                    </p>
                    <span className="mt-1 inline-flex items-center gap-1 font-label text-[12px] font-medium text-primary group-hover:underline whitespace-nowrap">
                      <span>More details</span>
                      <ChevronRight
                        className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Right Column (5 cols on desktop; Enroll Card first & Timetable last on mobile/tablet) */}
      <aside className="contents xl:flex xl:flex-col xl:gap-4 xl:col-span-5 xl:order-2 min-w-0 xl:sticky xl:top-6">
        {/* Enroll Card (rendered at the very top on mobile/tablet so users can Buy / Open Playlist immediately) */}
        <div className="order-1 xl:order-none min-w-0 bg-surface-container-lowest border border-surface-container-highest rounded-xl overflow-hidden">
          <CourseImage
            src={displayImage}
            fallbackSrc={course.fallbackImage}
            alt={displayTitle}
            className="w-full aspect-video object-cover border-b border-surface-container bg-surface-container-low"
          />
          <div className="p-4 sm:p-6 flex flex-col gap-4">
            {/* Mobile/Tablet Course Header inside Top Enroll Card */}
            <div className="flex flex-col gap-2 xl:hidden">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2 py-0.5 rounded-sm bg-primary-tint text-on-primary-tint font-label text-[11px] font-semibold">
                  {course.badgeText}
                </span>
                {shareUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setCopiedShareLink(false);
                      setIsShareModalOpen(true);
                    }}
                    aria-label="Share this course"
                    title="Share course"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-surface-container-low hover:bg-primary-tint text-primary font-label text-[12px] font-semibold transition-colors duration-100"
                  >
                    <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Share</span>
                  </button>
                )}
              </div>
              <h1 className="font-headline text-[20px] sm:text-[22px] font-semibold text-on-surface leading-snug text-balance">
                {displayTitle}
              </h1>
            </div>

            <div className="flex items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-2">
                <span
                  className={`font-mono text-[24px] font-semibold tabular-nums ${
                    activePrice === 0 ? 'text-success' : 'text-on-surface'
                  }`}
                >
                  ₹{activePrice}
                </span>
                {activeStrikeout && activeStrikeout > activePrice && (
                  <span className="font-mono text-[14px] text-on-surface-variant line-through tabular-nums">
                    ₹{activeStrikeout.toLocaleString('en-IN')}
                  </span>
                )}
              </div>
              {effectiveDiscount && (
                <span className="px-2 py-0.5 rounded-sm bg-success-container text-on-success-container font-label text-[11px] font-semibold">
                  {effectiveDiscount}
                </span>
              )}
            </div>

            {/* Batch Plans from courseInfo API */}
            {displayPlans.length > 0 && (
              <div className="flex flex-col gap-2">
                <span className="font-label text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">
                  Select Plan
                </span>
                <div className="flex flex-col gap-2">
                  {displayPlans.map((plan) => {
                    const selected =
                      activePlan?.coursePackageId === plan.coursePackageId;
                    return (
                      <button
                        key={plan.coursePackageId}
                        type="button"
                        onClick={() => setSelectedPlanId(plan.coursePackageId)}
                        className={`w-full text-left p-3 rounded-lg border flex items-center justify-between gap-3 transition-colors duration-100 ${
                          selected
                            ? 'bg-primary-tint/60 border-primary'
                            : 'bg-surface-container-low border-surface-container-highest hover:border-outline-variant'
                        }`}
                      >
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-label text-[12px] font-bold text-primary uppercase">
                              {plan.packagePlanName}
                            </span>
                            <span className="font-title text-[13px] font-semibold text-on-surface">
                              {plan.packageDisplayName}
                            </span>
                          </div>
                          <span className="inline-flex items-center gap-1 font-body text-[11px] text-on-surface-variant tabular-nums">
                            <Calendar className="w-3 h-3" aria-hidden="true" />
                            <span>
                              {plan.fixDate
                                ? `Valid till ${plan.fixDate}`
                                : `${plan.packageDay} days validity`}
                            </span>
                          </span>
                        </div>
                        <div className="flex items-baseline gap-1.5 shrink-0">
                          <span className="font-mono text-[15px] font-semibold text-on-surface tabular-nums">
                            ₹{plan.amount}
                          </span>
                          {plan.strikeoutAmount && plan.strikeoutAmount > plan.amount && (
                            <span className="font-mono text-[11px] text-on-surface-variant line-through tabular-nums">
                              ₹{plan.strikeoutAmount}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {enrolledEffective ? (
              <button
                type="button"
                onClick={() => onOpenPlaylist(course.id)}
                className="w-full py-3 rounded-lg bg-success text-on-success font-label text-[13px] font-semibold hover:opacity-95 transition-opacity duration-100 inline-flex items-center justify-center gap-2"
              >
                <PlayCircle className="w-4 h-4" aria-hidden="true" />
                <span>Open Batch Playlist</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  onEnroll({
                    ...course,
                    title: displayTitle,
                    price: activePrice,
                    originalPrice: activeStrikeout ?? course.originalPrice,
                  })
                }
                className="w-full py-3 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold hover:opacity-95 transition-opacity duration-100"
              >
                {activePrice === 0
                  ? 'Enroll Free Now'
                  : `Enroll Now · ₹${activePrice}`}
              </button>
            )}
          </div>
        </div>

        {/* Structured Timetable (or CDN Timetable Image when provided by API) */}
        <div className="order-3 xl:order-none min-w-0 bg-surface-container-lowest border border-surface-container-highest rounded-xl p-5 sm:p-6 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-headline text-[16px] font-semibold text-on-surface flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-primary" aria-hidden="true" />
              <span>Weekly Timetable</span>
            </h2>
            <span className="font-body text-[12px] text-on-surface-variant">
              Morning &amp; Evening
            </span>
          </div>

          {info.timeTableImg ? (
            <div className="rounded-lg overflow-hidden border border-surface-container">
              <CourseImage
                src={info.timeTableImg}
                alt={`${displayTitle} Timetable`}
                className="w-full h-auto object-cover"
              />
            </div>
          ) : (
            <div className="divide-y divide-surface-container border border-surface-container rounded-lg overflow-hidden">
              <div className="grid grid-cols-3 gap-2 px-3 py-2 bg-surface-container-low font-label text-[11px] font-semibold text-on-surface-variant">
                <span>DAY</span>
                <span>8:00 AM</span>
                <span>4:00 PM</span>
              </div>
              {course.timetable.map((row) => (
                <div
                  key={row.day}
                  className={`grid grid-cols-3 gap-2 px-3 py-2 font-body text-[12px] ${
                    row.isHighlight ? 'bg-primary-tint' : ''
                  }`}
                >
                  <span
                    className={`font-title font-semibold ${
                      row.isHighlight ? 'text-on-primary-tint' : 'text-on-surface'
                    }`}
                  >
                    {row.day}
                  </span>
                  {row.isHighlight ? (
                    <span className="col-span-2 text-on-primary-tint">{row.morning}</span>
                  ) : (
                    <>
                      <span className="text-primary">{row.morning}</span>
                      <span className="text-on-surface">{row.evening}</span>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>

      {/* Faculty More Details Modal */}
      {selectedTeacher && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="faculty-modal-title"
          onClick={() => setSelectedTeacherId(null)}
          className="fixed inset-0 z-50 bg-on-surface/40 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-surface-container-lowest border border-surface-container-highest rounded-2xl p-6 shadow-xl flex flex-col gap-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <TeacherAvatar
                  pic={selectedTeacher.teacherPic}
                  name={selectedTeacher.teacherName}
                  size="lg"
                />
                <div className="min-w-0 flex flex-col gap-1">
                  <h2
                    id="faculty-modal-title"
                    className="font-headline text-[18px] font-semibold text-on-surface leading-snug text-balance"
                  >
                    {selectedTeacher.teacherName}
                  </h2>
                  <p className="font-body text-[12px] text-on-surface-variant truncate">
                    Batch Faculty · {displayTitle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTeacherId(null)}
                aria-label="Close educator details"
                className="w-8 h-8 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low flex items-center justify-center shrink-0 transition-colors duration-100"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="pt-4 border-t border-surface-container flex flex-col gap-2">
              <span className="font-label text-[12px] font-semibold text-on-surface-variant">
                About Educator
              </span>
              <p className="font-body text-[14px] text-on-surface leading-relaxed text-pretty">
                {selectedTeacher.aboutUs ||
                  'Experienced educator teaching in this batch with structured board-focused lessons and study notes.'}
              </p>
            </div>

            <div className="pt-4 border-t border-surface-container flex items-center justify-between gap-3">
              {displayTeachers.length > 1 ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const prevIdx =
                        (selectedTeacherIndex - 1 + displayTeachers.length) %
                        displayTeachers.length;
                      setSelectedTeacherId(displayTeachers[prevIdx].id);
                    }}
                    aria-label="Previous educator"
                    className="w-9 h-9 rounded-lg border border-surface-container-highest bg-surface-container-low text-on-surface hover:border-outline-variant flex items-center justify-center transition-colors duration-100"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <span className="px-2 font-mono text-[12px] text-on-surface-variant tabular-nums">
                    {selectedTeacherIndex + 1} / {displayTeachers.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const nextIdx =
                        (selectedTeacherIndex + 1) % displayTeachers.length;
                      setSelectedTeacherId(displayTeachers[nextIdx].id);
                    }}
                    aria-label="Next educator"
                    className="w-9 h-9 rounded-lg border border-surface-container-highest bg-surface-container-low text-on-surface hover:border-outline-variant flex items-center justify-center transition-colors duration-100"
                  >
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <div />
              )}

              <button
                type="button"
                onClick={() => setSelectedTeacherId(null)}
                className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-medium hover:opacity-95 transition-opacity duration-100 whitespace-nowrap shrink-0"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Share Course Dialog */}
      {isShareModalOpen && shareUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-course-modal-title"
          onClick={() => setIsShareModalOpen(false)}
          className="fixed inset-0 z-50 bg-on-surface/45 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-surface-container-lowest border border-surface-container-highest rounded-2xl shadow-xl overflow-hidden flex flex-col"
          >
            {/* Dialog Header */}
            <div className="px-5 py-4 border-b border-surface-container flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-primary-tint text-on-primary-tint flex items-center justify-center shrink-0">
                  <Share2 className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2
                    id="share-course-modal-title"
                    className="font-headline text-[17px] font-semibold text-on-surface leading-tight"
                  >
                    Share Course
                  </h2>
                  <p className="font-body text-[12px] text-on-surface-variant truncate">
                    Invite classmates or copy the direct batch link
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsShareModalOpen(false)}
                aria-label="Close share dialog"
                className="w-8 h-8 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low flex items-center justify-center shrink-0 transition-colors duration-100"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Dialog Body */}
            <div className="p-5 flex flex-col gap-5">
              {/* Compact Course Preview */}
              <div className="p-2.5 rounded-xl bg-surface-container-low border border-surface-container flex items-center gap-3">
                <CourseImage
                  src={displayImage}
                  fallbackSrc={course.fallbackImage}
                  alt={displayTitle}
                  className="w-16 h-11 rounded-lg object-cover shrink-0 bg-surface-container"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-title text-[13px] font-semibold text-on-surface truncate">
                    {displayTitle}
                  </p>
                  <p className="font-label text-[12px] text-on-surface-variant tabular-nums">
                    {activePrice === 0 ? 'Free Batch' : `₹${activePrice}`} · {course.badgeText}
                  </p>
                </div>
              </div>

              {/* Share via Platforms */}
              <div className="flex flex-col gap-2.5">
                <span className="font-label text-[12px] font-semibold text-on-surface-variant">
                  Share on Platforms
                </span>
                <div className="grid grid-cols-3 gap-2.5">
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(shareMessage)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group p-3 rounded-xl bg-surface-container-low hover:bg-surface-container border border-surface-container-highest flex flex-col items-center justify-center gap-2 transition-colors duration-100"
                  >
                    <span className="w-10 h-10 rounded-full bg-[#25D366]/15 text-[#15803D] dark:text-[#4ADE80] flex items-center justify-center">
                      <svg
                        viewBox="0 0 24 24"
                        className="w-5 h-5 fill-current"
                        aria-hidden="true"
                      >
                        <path d="M20.52 3.48A11.86 11.86 0 0 0 12.05 0C5.5 0 .16 5.33.16 11.89c0 2.1.55 4.14 1.59 5.95L0 24l6.33-1.66a11.86 11.86 0 0 0 5.71 1.46h.01c6.55 0 11.89-5.33 11.89-11.89 0-3.17-1.24-6.16-3.42-8.43Zm-8.47 18.32h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.76.99 1-3.66-.24-.38a9.85 9.85 0 0 1-1.51-5.27c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.13 1.03 7 2.9a9.82 9.82 0 0 1 2.89 7c0 5.45-4.44 9.9-9.88 9.9Zm5.43-7.42c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.78-1.47-1.75-1.64-2.05-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.71.23 1.36.2 1.88.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35Z" />
                      </svg>
                    </span>
                    <span className="font-label text-[12px] font-medium text-on-surface">
                      WhatsApp
                    </span>
                  </a>

                  <a
                    href={`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareHeadline)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group p-3 rounded-xl bg-surface-container-low hover:bg-surface-container border border-surface-container-highest flex flex-col items-center justify-center gap-2 transition-colors duration-100"
                  >
                    <span className="w-10 h-10 rounded-full bg-[#229ED9]/15 text-[#0284C7] dark:text-[#38BDF8] flex items-center justify-center">
                      <svg
                        viewBox="0 0 24 24"
                        className="w-5 h-5 fill-current"
                        aria-hidden="true"
                      >
                        <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0Zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635Z" />
                      </svg>
                    </span>
                    <span className="font-label text-[12px] font-medium text-on-surface">
                      Telegram
                    </span>
                  </a>

                  <a
                    href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group p-3 rounded-xl bg-surface-container-low hover:bg-surface-container border border-surface-container-highest flex flex-col items-center justify-center gap-2 transition-colors duration-100"
                  >
                    <span className="w-10 h-10 rounded-full bg-[#1877F2]/15 text-[#1877F2] dark:text-[#60A5FA] flex items-center justify-center">
                      <svg
                        viewBox="0 0 24 24"
                        className="w-5 h-5 fill-current"
                        aria-hidden="true"
                      >
                        <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.971H15.83c-1.491 0-1.956.93-1.956 1.886v2.267h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073Z" />
                      </svg>
                    </span>
                    <span className="font-label text-[12px] font-medium text-on-surface">
                      Facebook
                    </span>
                  </a>

                  <a
                    href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareHeadline)}&url=${encodeURIComponent(shareUrl)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group p-3 rounded-xl bg-surface-container-low hover:bg-surface-container border border-surface-container-highest flex flex-col items-center justify-center gap-2 transition-colors duration-100"
                  >
                    <span className="w-10 h-10 rounded-full bg-on-surface/10 text-on-surface flex items-center justify-center">
                      <svg
                        viewBox="0 0 24 24"
                        className="w-4 h-4 fill-current"
                        aria-hidden="true"
                      >
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
                      </svg>
                    </span>
                    <span className="font-label text-[12px] font-medium text-on-surface">
                      X (Twitter)
                    </span>
                  </a>

                  <a
                    href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group p-3 rounded-xl bg-surface-container-low hover:bg-surface-container border border-surface-container-highest flex flex-col items-center justify-center gap-2 transition-colors duration-100"
                  >
                    <span className="w-10 h-10 rounded-full bg-[#0A66C2]/15 text-[#0A66C2] dark:text-[#60A5FA] flex items-center justify-center">
                      <svg
                        viewBox="0 0 24 24"
                        className="w-4.5 h-4.5 fill-current"
                        aria-hidden="true"
                      >
                        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286ZM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065Zm1.782 13.019H3.555V9h3.564v11.452ZM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003Z" />
                      </svg>
                    </span>
                    <span className="font-label text-[12px] font-medium text-on-surface">
                      LinkedIn
                    </span>
                  </a>

                  <a
                    href={`mailto:?subject=${encodeURIComponent(displayTitle)}&body=${encodeURIComponent(shareMessage)}`}
                    className="group p-3 rounded-xl bg-surface-container-low hover:bg-surface-container border border-surface-container-highest flex flex-col items-center justify-center gap-2 transition-colors duration-100"
                  >
                    <span className="w-10 h-10 rounded-full bg-primary-tint text-on-primary-tint flex items-center justify-center">
                      <Mail className="w-4.5 h-4.5" aria-hidden="true" />
                    </span>
                    <span className="font-label text-[12px] font-medium text-on-surface">
                      Email
                    </span>
                  </a>
                </div>
              </div>

              {/* Copy Direct Link */}
              <div className="flex flex-col gap-2">
                <label
                  htmlFor="course-share-link-input"
                  className="font-label text-[12px] font-semibold text-on-surface-variant"
                >
                  Course Share Link
                </label>
                <div className="flex items-center gap-2 p-1.5 pl-3 rounded-xl bg-surface-container-low border border-surface-container-highest focus-within:border-primary transition-colors">
                  <Link2
                    className="w-4 h-4 text-on-surface-variant shrink-0"
                    aria-hidden="true"
                  />
                  <input
                    id="course-share-link-input"
                    type="text"
                    readOnly
                    value={shareUrl}
                    onFocus={(e) => e.currentTarget.select()}
                    className="flex-1 min-w-0 bg-transparent font-body text-[13px] text-on-surface focus:outline-none truncate"
                  />
                  <button
                    type="button"
                    onClick={() => void handleCopyShareLink()}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg font-label text-[12px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ${
                      copiedShareLink
                        ? 'bg-success text-on-success'
                        : 'bg-primary text-on-primary hover:opacity-95'
                    }`}
                  >
                    {copiedShareLink ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copy Link</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
