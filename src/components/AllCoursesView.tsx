import { useMemo, useState } from 'react';
import { Check, Search } from 'lucide-react';
import { Course, CourseCategory } from '../types/portal';
import { CourseImage } from './CourseImage';

interface AllCoursesViewProps {
  courses: Course[];
  enrolledIds: string[];
  isLoading?: boolean;
  onRefresh?: () => void;
  onViewDetails: (courseId: string) => void;
  onBuyOrEnroll: (course: Course) => void;
  onOpenPlaylist: (courseId: string) => void;
}

type FilterKey = 'all' | CourseCategory;

export function AllCoursesView({
  courses,
  enrolledIds,
  isLoading = false,
  onViewDetails,
  onBuyOrEnroll,
  onOpenPlaylist,
}: AllCoursesViewProps) {
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all');
  const [query, setQuery] = useState('');

  const catalogCourses = useMemo(
    () => courses.filter((c) => c.showInCatalog),
    [courses]
  );

  const filteredCourses = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalogCourses.filter((c) => {
      const matchesCat = activeFilter === 'all' || c.category === activeFilter;
      const matchesQuery =
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q) ||
        c.badgeText.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [catalogCourses, activeFilter, query]);

  return (
    <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 flex flex-col gap-5 sm:gap-6">
      {/* 1. Courses Header Card + Search */}
      <section
        aria-label="Courses directory header"
        className="bg-surface-container-lowest border border-surface-container-highest rounded-xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div className="flex flex-col gap-1 min-w-0">
          <h2 className="font-headline text-[22px] sm:text-[24px] font-semibold text-on-surface tracking-tight">
            Courses
          </h2>
          <p className="font-body text-[13.5px] sm:text-[14px] text-on-surface-variant">
            Explore batches, compare plans, and start learning with Khan Sir.
          </p>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <form
            role="search"
            className="relative flex items-center flex-1 md:w-80"
            onSubmit={(e) => e.preventDefault()}
          >
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search courses"
              placeholder="Search courses or batches..."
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

      {/* 2. Category Filter Tabs */}
      <section
        aria-label="Filter courses by category"
        className="flex flex-wrap items-center justify-between gap-3"
      >
        <div
          role="tablist"
          aria-label="Course categories"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-surface-container border border-surface-container-highest"
        >
          {(
            [
              { key: 'all', label: `All Batches (${catalogCourses.length})` },
              { key: 'board', label: 'Board Exams' },
              { key: 'polytechnic', label: 'Polytechnic' },
              { key: 'paramedical', label: 'Paramedical' },
              { key: 'english', label: 'Spoken English' },
            ] as { key: FilterKey; label: string }[]
          ).map((tab) => {
            const selected = activeFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveFilter(tab.key)}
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
        <span className="font-body text-[12px] text-on-surface-variant tabular-nums">
          {isLoading
            ? 'Loading batches...'
            : `Showing ${filteredCourses.length} of ${catalogCourses.length} batches`}
        </span>
      </section>

      {/* 3. Responsive Course Grid */}
      {isLoading ? (
        <section
          aria-label="Loading courses"
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 items-stretch"
        >
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <div
              key={idx}
              className="bg-surface-container-lowest border border-surface-container-highest rounded-xl overflow-hidden flex flex-col justify-between animate-pulse"
            >
              <div>
                <div className="w-full h-40 bg-surface-container" />
                <div className="p-4 flex flex-col gap-3">
                  <div className="flex items-center">
                    <div className="h-5 w-24 rounded-sm bg-surface-container" />
                  </div>
                  <div className="h-5 w-4/5 rounded-sm bg-surface-container" />
                  <div className="h-4 w-2/3 rounded-sm bg-surface-container" />
                </div>
              </div>
              <div className="px-4 py-3 bg-surface-container-low border-t border-surface-container flex flex-col gap-3">
                <div className="h-6 w-24 rounded-sm bg-surface-container" />
                <div className="grid grid-cols-2 gap-2">
                  <div className="h-9 rounded-lg bg-surface-container" />
                  <div className="h-9 rounded-lg bg-surface-container" />
                </div>
              </div>
            </div>
          ))}
        </section>
      ) : filteredCourses.length === 0 ? (
        <div className="bg-surface-container-lowest border border-surface-container-highest rounded-xl p-10 text-center flex flex-col items-center gap-3">
          <p className="font-headline text-[16px] font-semibold text-on-surface">
            No matching batches found
          </p>
          <p className="font-body text-[14px] text-on-surface-variant">
            Try clearing your search query or switching to All Batches.
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveFilter('all');
              setQuery('');
            }}
            className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <section
          aria-label="Course catalog"
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 items-stretch"
        >
          {filteredCourses.map((course) => {
            const isEnrolled = enrolledIds.includes(course.id);
            const badgeClass =
              course.badgeVariant === 'success'
                ? 'bg-success-container text-on-success-container'
                : course.badgeVariant === 'tertiary'
                ? 'bg-tertiary-tint text-on-tertiary-tint'
                : 'bg-primary-tint text-on-primary-tint';

            return (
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
                  <div className="p-4 flex flex-col gap-2">
                    <div className="flex items-center">
                      <span
                        className={`px-2 py-0.5 rounded-sm font-label text-[11px] font-semibold ${badgeClass}`}
                      >
                        {course.badgeText}
                      </span>
                    </div>
                    <h3 className="font-headline text-[16px] font-semibold text-on-surface text-balance">
                      {course.title}
                    </h3>
                    <p className="font-body text-[12px] text-on-surface-variant">
                      {course.subtitle}
                    </p>
                  </div>
                </div>

                <div className="px-4 py-3 bg-surface-container-low border-t border-surface-container flex flex-col gap-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-2">
                      <span
                        className={`font-mono text-[20px] font-semibold tabular-nums ${
                          course.price === 0 ? 'text-success' : 'text-on-surface'
                        }`}
                      >
                        ₹{course.price}
                      </span>
                      {course.originalPrice && (
                        <span className="font-mono text-[12px] text-on-surface-variant line-through tabular-nums">
                          ₹{course.originalPrice.toLocaleString('en-IN')}
                        </span>
                      )}
                    </div>
                    {course.discountLabel && (
                      <span
                        className={`${
                          course.price === 0
                            ? 'font-body text-[12px] text-on-surface-variant'
                            : 'font-label text-[11px] font-semibold text-success'
                        }`}
                      >
                        {course.discountLabel}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onViewDetails(course.id)}
                      className="px-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface font-label text-[13px] font-semibold hover:bg-surface-container transition-colors duration-100 whitespace-nowrap"
                    >
                      View Details
                    </button>
                    {isEnrolled ? (
                      <button
                        type="button"
                        onClick={() => onOpenPlaylist(course.id)}
                        className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-success text-on-success font-label text-[13px] font-semibold hover:opacity-95 transition-opacity duration-100 whitespace-nowrap"
                      >
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Open Batch</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onBuyOrEnroll(course)}
                        className="px-3 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold hover:opacity-95 transition-opacity duration-100 whitespace-nowrap"
                      >
                        {course.price === 0 ? 'Enroll Free' : 'Buy Now'}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}
