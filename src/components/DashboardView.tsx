import {
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  ClipboardList,
  FileDown,
  FileText,
  Play,
  PlayCircle,
  Radio,
  Sparkles,
  Video,
  Zap,
  Clock,
} from 'lucide-react';
import { Course, NavPage, StudentProfile } from '../types/portal';
import { CourseImage } from './CourseImage';

interface DashboardViewProps {
  profile: StudentProfile;
  enrolledCount: number;
  videosWatchedCount: number;
  pdfsOpenedCount: number;
  testsTakenCount: number;
  courses: Course[];
  onExploreCourse: (courseId: string) => void;
  onNavigate: (page: NavPage) => void;
  onResumeLecture: (courseId: string, lectureId: string) => void;
  onJoinLiveClass: () => void;
  onStartPracticeTest: () => void;
}

export function DashboardView({
  profile,
  enrolledCount,
  videosWatchedCount,
  pdfsOpenedCount,
  testsTakenCount,
  courses,
  onExploreCourse,
  onNavigate,
  onResumeLecture,
  onJoinLiveClass,
  onStartPracticeTest,
}: DashboardViewProps) {
  const firstName = profile.fullName.trim().split(' ')[0] || 'Student';
  const deledCourse = courses.find((c) => c.id === '93') ?? courses[1];
  const rankerCourse = courses.find((c) => c.id === '92') ?? courses[0];

  return (
    <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 flex flex-col gap-5 sm:gap-6">
      {/* 1. Hero Greeting & Resume Card */}
      <section
        aria-label="Learning hub"
        className="bg-surface-container-lowest border border-surface-container-highest rounded-xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div className="flex flex-col gap-1 min-w-0">
          <span className="inline-flex items-center gap-1.5 font-label text-[12px] font-medium text-primary">
            <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Learning hub</span>
          </span>
          <h2 className="font-headline text-[22px] sm:text-[24px] font-semibold text-on-surface tracking-tight">
            Namaste, {firstName}
          </h2>
          <p className="font-body text-[13.5px] sm:text-[14px] text-on-surface-variant">
            Resume where you left off: Polytechnic 2027 · मापन (Measurement) | Lec-02 (65% watched)
          </p>
        </div>

        <button
          type="button"
          onClick={() => onResumeLecture('77', 'setu-lec-02')}
          className="inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-2.5 sm:py-3 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold hover:opacity-95 transition-opacity duration-100 shrink-0 whitespace-nowrap w-full md:w-auto"
        >
          <span>Continue learning</span>
          <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </section>

      {/* 2. Featured Course Banners */}
      <section aria-label="Featured courses" className="relative">
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-stretch">
          {/* Course Banner 1: D.El.Ed */}
          {deledCourse && (
            <article className="bg-surface-container-lowest border border-surface-container-highest rounded-xl overflow-hidden flex flex-col justify-between h-full">
              <div className="p-4 flex flex-col sm:flex-row gap-3.5 sm:gap-4 sm:items-center">
                <CourseImage
                  src={deledCourse.image}
                  fallbackSrc={deledCourse.fallbackImage}
                  alt={deledCourse.imageAlt}
                  className="w-full sm:w-36 aspect-video sm:aspect-auto sm:h-24 object-cover rounded-lg shrink-0 border border-surface-container"
                />
                <div className="flex flex-col gap-1 min-w-0">
                  <span className="font-label text-[11px] font-semibold text-primary uppercase tracking-wider">
                    Special Offer · All 6 Subjects
                  </span>
                  <h3 className="font-headline text-[16px] font-semibold text-on-surface text-balance">
                    {deledCourse.title}
                  </h3>
                  <p className="font-body text-[12px] text-on-surface-variant">
                    {deledCourse.subtitle}
                  </p>
                </div>
              </div>
              <div className="px-4 py-3 bg-surface-container-low border-t border-surface-container flex items-center justify-between gap-3">
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-[16px] font-semibold text-on-surface tabular-nums">
                    ₹{deledCourse.price}
                  </span>
                  {deledCourse.originalPrice && (
                    <span className="font-mono text-[12px] text-on-surface-variant line-through tabular-nums">
                      ₹{deledCourse.originalPrice}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onExploreCourse(deledCourse.id)}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-md bg-primary text-on-primary font-label text-[13px] font-semibold hover:opacity-95 transition-opacity duration-100 whitespace-nowrap shrink-0"
                >
                  <span>Explore Course</span>
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </article>
          )}

          {/* Course Banner 2: Ranker Batch */}
          {rankerCourse && (
            <article className="bg-surface-container-lowest border border-surface-container-highest rounded-xl overflow-hidden flex flex-col justify-between h-full">
              <div className="p-4 flex flex-col sm:flex-row gap-3.5 sm:gap-4 sm:items-center">
                <CourseImage
                  src={rankerCourse.image}
                  fallbackSrc={rankerCourse.fallbackImage}
                  alt={rankerCourse.imageAlt}
                  className="w-full sm:w-36 aspect-video sm:aspect-auto sm:h-24 object-cover rounded-lg shrink-0 border border-surface-container"
                />
                <div className="flex flex-col gap-1 min-w-0">
                  <span className="font-label text-[11px] font-semibold text-tertiary uppercase tracking-wider">
                    Launching · Class 10th
                  </span>
                  <h3 className="font-headline text-[16px] font-semibold text-on-surface text-balance">
                    {rankerCourse.title}
                  </h3>
                  <p className="font-body text-[12px] text-on-surface-variant">
                    {rankerCourse.subtitle}
                  </p>
                </div>
              </div>
              <div className="px-4 py-3 bg-surface-container-low border-t border-surface-container flex items-center justify-between gap-3">
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-[16px] font-semibold text-on-surface tabular-nums">
                    ₹{rankerCourse.price}
                  </span>
                  {rankerCourse.originalPrice && (
                    <span className="font-mono text-[12px] text-on-surface-variant line-through tabular-nums">
                      ₹{rankerCourse.originalPrice}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onExploreCourse(rankerCourse.id)}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-md bg-primary text-on-primary font-label text-[13px] font-semibold hover:opacity-95 transition-opacity duration-100 whitespace-nowrap shrink-0"
                >
                  <span>Explore Course</span>
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </article>
          )}
        </div>
      </section>

      {/* 3. 4 Metric Cards */}
      <section aria-label="Study metrics" className="grid grid-cols-2 xl:grid-cols-4 gap-3.5 sm:gap-4 items-stretch">
        <article
          onClick={() => onNavigate('my-courses')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') onNavigate('my-courses');
          }}
          className="cursor-pointer bg-surface-container-lowest border border-surface-container-highest hover:border-outline-variant rounded-xl p-4 flex flex-col gap-3 h-full transition-colors"
        >
          <div className="w-10 h-10 rounded-lg bg-primary-tint text-on-primary-tint flex items-center justify-center">
            <BookOpen className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-1">
            <span className="font-body text-[12px] text-on-surface-variant">My Courses</span>
            <span className="font-mono text-[24px] font-semibold text-on-surface tabular-nums leading-8">
              {enrolledCount}
            </span>
            <span className="font-body text-[12px] text-on-surface-variant">Enrolled batches</span>
          </div>
        </article>

        <article className="bg-surface-container-lowest border border-surface-container-highest rounded-xl p-4 flex flex-col gap-3 h-full">
          <div className="w-10 h-10 rounded-lg bg-primary-tint text-on-primary-tint flex items-center justify-center">
            <Video className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-1">
            <span className="font-body text-[12px] text-on-surface-variant">Videos Watched</span>
            <span className="font-mono text-[24px] font-semibold text-on-surface tabular-nums leading-8">
              {videosWatchedCount}
            </span>
            <span className="font-body text-[12px] text-on-surface-variant">
              Lectures &amp; live sessions
            </span>
          </div>
        </article>

        <article className="bg-surface-container-lowest border border-surface-container-highest rounded-xl p-4 flex flex-col gap-3 h-full">
          <div className="w-10 h-10 rounded-lg bg-success-container text-on-success-container flex items-center justify-center">
            <FileText className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-1">
            <span className="font-body text-[12px] text-on-surface-variant">PDFs Opened</span>
            <span className="font-mono text-[24px] font-semibold text-on-surface tabular-nums leading-8">
              {pdfsOpenedCount}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('notes')}
              className="text-left font-label text-[12px] font-semibold text-primary hover:underline"
            >
              Open panel notes
            </button>
          </div>
        </article>

        <article className="bg-surface-container-lowest border border-surface-container-highest rounded-xl p-4 flex flex-col gap-3 h-full">
          <div className="w-10 h-10 rounded-lg bg-tertiary-tint text-on-tertiary-tint flex items-center justify-center">
            <ClipboardList className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-1">
            <span className="font-body text-[12px] text-on-surface-variant">Tests Taken</span>
            <span className="font-mono text-[24px] font-semibold text-on-surface tabular-nums leading-8">
              {testsTakenCount}
            </span>
            <button
              type="button"
              onClick={onStartPracticeTest}
              className="text-left font-label text-[12px] font-semibold text-primary hover:underline"
            >
              Start practice test
            </button>
          </div>
        </article>
      </section>

      {/* 4. Bottom Row: Recent Activity + Quick Actions */}
      <section aria-label="Activity and shortcuts" className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        {/* Recent Activity (8 cols) */}
        <div className="xl:col-span-8 bg-surface-container-lowest border border-surface-container-highest rounded-xl p-4 sm:p-5 flex flex-col gap-3 h-full">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary" aria-hidden="true" />
            <h2 className="font-headline text-[16px] font-semibold text-on-surface">
              Recent Activity
            </h2>
          </div>

          <div className="flex flex-col gap-2">
            {/* Live item */}
            <button
              type="button"
              onClick={onJoinLiveClass}
              className="w-full text-left p-3 rounded-lg bg-surface-container-low border border-surface-container hover:border-tertiary flex items-center justify-between gap-3 transition-colors duration-100"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-tertiary-tint text-on-tertiary-tint flex items-center justify-center shrink-0">
                  <Radio className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-title text-[14px] font-semibold text-on-surface truncate">
                      Physics Live: Units &amp; Measurement · Khan Sir
                    </h3>
                    <span
                      role="status"
                      className="inline-flex items-center px-2 py-0.5 rounded-sm bg-tertiary-tint text-on-tertiary-tint font-label text-[11px] font-semibold shrink-0"
                    >
                      LIVE
                    </span>
                  </div>
                  <p className="font-body text-[12px] text-on-surface-variant truncate">
                    Started 12m ago · Join active doubt session
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-on-surface-variant shrink-0" aria-hidden="true" />
            </button>

            {/* Lecture 1 */}
            <button
              type="button"
              onClick={() => onResumeLecture('77', 'setu-lec-01')}
              className="w-full text-left p-3 rounded-lg bg-surface-container-lowest border border-surface-container hover:border-primary flex items-center justify-between gap-3 transition-colors duration-100"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-primary-tint text-on-primary-tint flex items-center justify-center shrink-0">
                  <PlayCircle className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-title text-[14px] font-semibold text-on-surface truncate">
                    Polytechnic 2027 | मापन (Measurement | Lec-01)
                  </h3>
                  <p className="font-body text-[12px] text-on-surface-variant truncate">
                    Video · 17h ago · Completed
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-on-surface-variant shrink-0" aria-hidden="true" />
            </button>

            {/* Lecture 2 */}
            <button
              type="button"
              onClick={() => onResumeLecture('77', 'setu-lec-02')}
              className="w-full text-left p-3 rounded-lg bg-surface-container-lowest border border-surface-container hover:border-primary flex items-center justify-between gap-3 transition-colors duration-100"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-primary-tint text-on-primary-tint flex items-center justify-center shrink-0">
                  <PlayCircle className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-title text-[14px] font-semibold text-on-surface truncate">
                    Polytechnic 2027 | मापन (Measurement | Lec-02)
                  </h3>
                  <p className="font-body text-[12px] text-on-surface-variant truncate">
                    Video · 18h ago · 65% watched
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-on-surface-variant shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Quick Actions (4 cols) */}
        <div className="xl:col-span-4 bg-surface-container-lowest border border-surface-container-highest rounded-xl p-4 sm:p-5 flex flex-col gap-3 h-full">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-success" aria-hidden="true" />
            <h2 className="font-headline text-[16px] font-semibold text-on-surface">
              Quick Actions
            </h2>
          </div>

          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => onResumeLecture('77', 'setu-lec-02')}
              className="w-full px-3 py-3 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold flex items-center gap-3 hover:opacity-95 transition-opacity duration-100 whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
              <span>Resume Last Lecture</span>
            </button>

            <button
              type="button"
              onClick={onJoinLiveClass}
              className="w-full px-3 py-3 rounded-lg bg-surface-container-lowest border border-surface-container-highest text-on-surface font-label text-[13px] font-semibold flex items-center gap-3 hover:bg-surface-container-low transition-colors duration-100 whitespace-nowrap"
            >
              <Radio className="w-4 h-4 text-tertiary shrink-0" aria-hidden="true" />
              <span>Join Live Doubt Class</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('notes')}
              className="w-full px-3 py-3 rounded-lg bg-surface-container-lowest border border-surface-container-highest text-on-surface font-label text-[13px] font-semibold flex items-center gap-3 hover:bg-surface-container-low transition-colors duration-100 whitespace-nowrap"
            >
              <FileDown className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              <span>Download Panel PDFs</span>
            </button>

            <button
              type="button"
              onClick={onStartPracticeTest}
              className="w-full px-3 py-3 rounded-lg bg-surface-container-lowest border border-surface-container-highest text-on-surface font-label text-[13px] font-semibold flex items-center gap-3 hover:bg-surface-container-low transition-colors duration-100 whitespace-nowrap"
            >
              <ClipboardList className="w-4 h-4 text-success shrink-0" aria-hidden="true" />
              <span>Take Practice Test</span>
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
