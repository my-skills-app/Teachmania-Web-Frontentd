import { useMemo, useState } from 'react';
import {
  ExternalLink,
  GraduationCap,
  Info,
  PlayCircle,
  Search,
} from 'lucide-react';
import { Course } from '../types/portal';
import { CourseImage } from './CourseImage';

interface MyCoursesViewProps {
  enrolledCourses: Course[];
  isLoading?: boolean;
  onRefresh?: () => void;
  onViewDetails: (courseId: string) => void;
  onOpenPlaylist: (courseId: string) => void;
  onJoinWhatsApp: (course: Course) => void;
  onUpgradePlan: (course: Course) => void;
  onBrowseCourses: () => void;
}

export function MyCoursesView({
  enrolledCourses,
  isLoading = false,
  onViewDetails,
  onOpenPlaylist,
  onJoinWhatsApp,
  onUpgradePlan,
  onBrowseCourses,
}: MyCoursesViewProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return enrolledCourses;
    return enrolledCourses.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q)
    );
  }, [enrolledCourses, query]);

  return (
    <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 flex flex-col gap-5 sm:gap-6">
      {/* 1. My Courses Header Card + Search */}
      <section
        aria-label="Enrolled courses header"
        className="bg-surface-container-lowest border border-surface-container-highest rounded-xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div className="flex flex-col gap-1 min-w-0">
          <h2 className="font-headline text-[22px] sm:text-[24px] font-semibold text-on-surface tracking-tight">
            My Courses
          </h2>
          <p className="font-body text-[13.5px] sm:text-[14px] text-on-surface-variant tabular-nums">
            {enrolledCourses.length} enrolled {enrolledCourses.length === 1 ? 'course' : 'courses'} · Pick up where you left off
          </p>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <form
            role="search"
            className="relative flex items-center flex-1 md:w-72"
            onSubmit={(e) => e.preventDefault()}
          >
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search your courses"
              placeholder="Search your courses..."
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
        </div>
      </section>

      {/* 2. Enrolled Courses Grid */}
      {isLoading && enrolledCourses.length === 0 ? (
        <section
          aria-label="Loading enrolled courses"
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 animate-pulse"
        >
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="bg-surface-container-lowest border border-surface-container-highest rounded-xl overflow-hidden"
            >
              <div className="w-full aspect-video bg-surface-container" />
              <div className="p-4 flex flex-col gap-3">
                <div className="h-4 w-1/3 rounded bg-surface-container" />
                <div className="h-5 w-4/5 rounded bg-surface-container" />
                <div className="h-3.5 w-2/3 rounded bg-surface-container" />
              </div>
            </div>
          ))}
        </section>
      ) : filtered.length === 0 ? (
        <div className="bg-surface-container-lowest border border-surface-container-highest rounded-xl p-10 text-center flex flex-col items-center gap-3">
          <p className="font-headline text-[16px] font-semibold text-on-surface">
            {enrolledCourses.length === 0
              ? 'No enrolled courses yet'
              : 'No matching enrolled courses'}
          </p>
          <p className="font-body text-[14px] text-on-surface-variant">
            {enrolledCourses.length === 0
              ? 'Explore our batches to enroll in your first board or entrance preparation course.'
              : 'Try searching with a different batch name or subject keyword.'}
          </p>
          <button
            type="button"
            onClick={enrolledCourses.length === 0 ? onBrowseCourses : () => setQuery('')}
            className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold"
          >
            {enrolledCourses.length === 0 ? 'Browse All Courses' : 'Clear Search'}
          </button>
        </div>
      ) : (
        <section
          aria-label="Enrolled batches"
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 items-stretch"
        >
          {filtered.map((course) => (
            <article
              key={course.id}
              className="bg-surface-container-lowest border border-surface-container-highest rounded-xl overflow-hidden flex flex-col justify-between h-full"
            >
              <div>
                <CourseImage
                  src={course.image}
                  fallbackSrc={course.fallbackImage}
                  alt={course.imageAlt}
                  className="w-full aspect-video object-cover border-b border-surface-container bg-surface-container-low"
                />
                <div className="p-4 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      role="status"
                      className="inline-flex items-center px-2 py-0.5 rounded-sm bg-success-container text-on-success-container font-label text-[11px] font-semibold shrink-0"
                    >
                      Enrolled
                    </span>
                    <span className="font-label text-[11.5px] font-medium text-on-surface-variant tabular-nums truncate">
                      Valid till: {course.validTill}
                    </span>
                  </div>

                  <div className="flex flex-col gap-1">
                    <h3 className="font-headline text-[16px] font-semibold text-on-surface text-balance">
                      {course.title}
                    </h3>
                    <p className="font-body text-[12px] text-on-surface-variant">
                      {course.subtitle}
                    </p>
                  </div>
                </div>
              </div>

              {/* Aligned Footer Actions */}
              <div className="px-4 py-3 bg-surface-container-low border-t border-surface-container flex flex-col gap-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onViewDetails(course.id)}
                    className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface font-label text-[12px] font-semibold hover:bg-surface-container transition-colors duration-100 whitespace-nowrap"
                  >
                    <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>View Details</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenPlaylist(course.id)}
                    className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-success text-on-success font-label text-[12px] font-semibold hover:opacity-95 transition-opacity duration-100 whitespace-nowrap"
                  >
                    <PlayCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>View Playlist</span>
                  </button>
                </div>
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  {course.whatsappGroupJoin ? (
                    <button
                      type="button"
                      onClick={() => onJoinWhatsApp(course)}
                      className="inline-flex items-center gap-1 font-label text-[12px] font-medium text-primary hover:underline whitespace-nowrap"
                    >
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>WhatsApp Group</span>
                    </button>
                  ) : (
                    <span className="font-body text-[12px] text-on-surface-variant">
                      Active Enrollment
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => onUpgradePlan(course)}
                    className="inline-flex items-center gap-1 font-label text-[12px] font-medium text-on-surface-variant hover:text-on-surface whitespace-nowrap"
                  >
                    <GraduationCap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Upgrade Plan</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
