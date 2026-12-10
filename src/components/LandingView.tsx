import { useState } from 'react';
import {
  ArrowRight,
  Bell,
  BookOpenCheck,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Gauge,
  GraduationCap,
  HelpCircle,
  Languages,
  Library,
  Mail,
  MapPin,
  Menu,
  MessageSquareHeart,
  Play,
  PlayCircle,
  ShoppingBag,
  Smartphone,
  Users,
  WifiOff,
  X,
} from 'lucide-react';

export interface LandingViewProps {
  onOpenLogin: () => void;
  onOpenSignUp: (preselectedBoard?: string) => void;
  onNotify: (message: string) => void;
}

type TrackId = 'all' | '9-10' | '11-12' | 'polytechnic' | 'paramedical' | 'spoken';

interface BoardCardItem {
  id: string;
  code: string;
  name: string;
  subtitle: string;
  batches: string;
  tracks: TrackId[];
  emblemUrl: string;
  signupValue: string;
}

const TRACK_TABS: { id: TrackId; label: string }[] = [
  { id: 'all', label: 'All Boards' },
  { id: '9-10', label: 'Class 9–10' },
  { id: '11-12', label: 'Class 11–12' },
  { id: 'polytechnic', label: 'Polytechnic' },
  { id: 'paramedical', label: 'Paramedical' },
  { id: 'spoken', label: 'Spoken English' },
];

const BOARDS: BoardCardItem[] = [
  {
    id: 'bseb',
    code: 'BSEB',
    name: 'Bihar Board',
    subtitle: 'Class 9–12 · Hindi & English',
    batches: '18 Batches',
    tracks: ['all', '9-10', '11-12', 'polytechnic', 'paramedical', 'spoken'],
    emblemUrl: '/assets/boards/bseb.svg',
    signupValue: 'Bihar Board · Class 10',
  },
  {
    id: 'upmsp',
    code: 'UPMSP',
    name: 'UP Board',
    subtitle: 'Class 9–12 · Hindi Medium',
    batches: '14 Batches',
    tracks: ['all', '9-10', '11-12', 'polytechnic'],
    emblemUrl: '/assets/boards/upmsp.png',
    signupValue: 'UP Board · Class 10–12',
  },
  {
    id: 'jac',
    code: 'JAC',
    name: 'Jharkhand Board',
    subtitle: 'Class 9–12 · Science & Arts',
    batches: '10 Batches',
    tracks: ['all', '9-10', '11-12', 'polytechnic', 'paramedical'],
    emblemUrl: '/assets/boards/jac.png',
    signupValue: 'Jharkhand Board · Class 10–12',
  },
  {
    id: 'mpbse',
    code: 'MPBSE',
    name: 'MP Board',
    subtitle: 'Class 9–12 · Full Syllabus',
    batches: '9 Batches',
    tracks: ['all', '9-10', '11-12'],
    emblemUrl: '/assets/boards/mpbse.png',
    signupValue: 'MP Board · Class 10–12',
  },
  {
    id: 'rbse',
    code: 'RBSE',
    name: 'Rajasthan Board',
    subtitle: 'Class 9–12 · NCERT Syllabus',
    batches: '8 Batches',
    tracks: ['all', '9-10', '11-12', 'spoken'],
    emblemUrl: '/assets/boards/rbse.png',
    signupValue: 'Rajasthan Board · Class 10–12',
  },
  {
    id: 'hbse',
    code: 'HBSE',
    name: 'Haryana Board',
    subtitle: 'Class 9–12 · Board Batches',
    batches: '6 Batches',
    tracks: ['all', '9-10', '11-12'],
    emblemUrl: '/assets/boards/hbse.png',
    signupValue: 'Haryana Board · Class 10–12',
  },
  {
    id: 'ubse',
    code: 'UBSE',
    name: 'Uttarakhand Board',
    subtitle: 'Class 11–12 & Polytechnic',
    batches: '6 Batches',
    tracks: ['all', '11-12', 'polytechnic', 'paramedical'],
    emblemUrl: '/assets/boards/ubse.jpg',
    signupValue: 'Uttarakhand Board · Class 10–12',
  },
  {
    id: 'cgbse',
    code: 'CGBSE',
    name: 'Chhattisgarh Board',
    subtitle: 'Class 9–12 · Hindi Medium',
    batches: '5 Batches',
    tracks: ['all', '9-10', '11-12', 'spoken'],
    emblemUrl: '/assets/boards/cgbse.png',
    signupValue: 'Chhattisgarh Board · Class 10–12',
  },
];

const IMPACT_STATS = [
  { label: 'Free Video Lectures', value: '100K+', icon: PlayCircle },
  { label: 'Total Learning Views', value: '2B+', icon: Eye },
  { label: 'App Downloads', value: '10M+', icon: Download },
  { label: 'Registered Students', value: '5M+', icon: Users },
  { label: 'Active Courses', value: '250+', icon: Library },
];

const ECOSYSTEM_FEATURES = [
  {
    title: 'Expert-Led Live Batches',
    description:
      'Daily live interactive classes and structured recorded lectures taught from core basics to board ranker level.',
    icon: GraduationCap,
  },
  {
    title: 'Panel PDFs & Formula Notes',
    description:
      'Chapter-wise handwritten panel notes, formula sheets, and solved question banks synced after every lecture.',
    icon: FileText,
  },
  {
    title: 'Learn Anytime, Anywhere',
    description:
      'Watch HD classes across web and Android with adaptive 240p–1080p playback designed for low-data networks.',
    icon: Smartphone,
  },
  {
    title: 'Tests & Doubt Resolution',
    description:
      'Board-pattern weekly mock tests, previous year question sets, and dedicated faculty doubt clearing sessions.',
    icon: HelpCircle,
  },
];

const KGS_PILLARS = [
  {
    title: 'Learn in Simple Hindi & English',
    description:
      'Clear explanations tailored for state board students so tough science and math concepts feel intuitive.',
    icon: Languages,
  },
  {
    title: '100% State Syllabus Mapped',
    description:
      'Every chapter, blueprint, and objective practice set follows your exact Bihar, UP, and state board pattern.',
    icon: BookOpenCheck,
  },
  {
    title: 'Personal Doubt & Mentor Support',
    description:
      'Dedicated student helpdesk, live doubt sessions, and structured revision timetables until exam day.',
    icon: MessageSquareHeart,
  },
];

const YOUTUBE_CHANNELS = [
  { name: 'Board Exam by Khan Sir', subscribers: '5.17M Subscribers' },
  { name: 'Railways Exams KGS', subscribers: '815K Subscribers' },
  { name: 'Bihar Exam KGS', subscribers: '797K Subscribers' },
  { name: 'SSC Exams KGS', subscribers: '784K Subscribers' },
  { name: 'MP Exam KGS', subscribers: '318K Subscribers' },
  { name: 'IAS (Hindi) KGS', subscribers: '265K Subscribers' },
  { name: 'Banking Exams KGS', subscribers: '234K Subscribers' },
  { name: 'UP Exams KGS', subscribers: '230K Subscribers' },
];

const NAV_LINKS = [
  { id: 'boards', label: 'Boards' },
  { id: 'features', label: 'Features' },
  { id: 'why-board-exams', label: 'Why Board Exams' },
  { id: 'channels', label: 'Channels' },
  { id: 'contact', label: 'Contact' },
];

const CONTAINER = 'w-full max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8';

function BoardEmblem({ board }: { board: BoardCardItem }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        aria-hidden="true"
        className="w-12 h-12 rounded-full bg-primary-tint text-on-primary-tint border border-primary/15 flex flex-col items-center justify-center shrink-0"
      >
        <GraduationCap className="w-4 h-4 mb-0.5" />
        <span className="font-mono text-[9px] font-bold tracking-wider leading-none">
          {board.code}
        </span>
      </div>
    );
  }

  return (
    <div className="w-12 h-12 rounded-full bg-white border border-surface-container-highest p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
      <img
        src={board.emblemUrl}
        alt={`${board.name} official logo`}
        onError={() => setFailed(true)}
        className="w-full h-full object-contain"
      />
    </div>
  );
}

export function LandingView({
  onOpenLogin,
  onOpenSignUp,
  onNotify,
}: LandingViewProps) {
  const [activeTrack, setActiveTrack] = useState<TrackId>('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const [heroError, setHeroError] = useState(false);

  const filteredBoards = BOARDS.filter(
    (b) => activeTrack === 'all' || b.tracks.includes(activeTrack)
  );

  const scrollToSection = (sectionId: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleCopyEmail = (email: string, label: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(email)
        .then(() => onNotify(`${label} copied: ${email}`))
        .catch(() => onNotify(`${label}: ${email}`));
    } else {
      onNotify(`${label}: ${email}`);
    }
  };

  return (
    <div className="h-full overflow-y-auto overflow-x-hidden bg-surface text-on-surface scroll-smooth">
      {/* 1. Sticky Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-surface-container-lowest/95 backdrop-blur-md border-b border-surface-container-highest">
        <div className={`${CONTAINER} h-16 flex items-center justify-between gap-4`}>
          {/* Brand Lockup */}
          <button
            type="button"
            onClick={() => scrollToSection('hero')}
            className="flex items-center gap-2.5 min-w-0 text-left shrink-0 cursor-pointer"
          >
            <div className="w-9 h-9 rounded-full bg-surface-container-lowest border border-surface-container-highest flex items-center justify-center shrink-0 overflow-hidden">
              {logoError ? (
                <GraduationCap className="w-5 h-5 text-primary" aria-hidden="true" />
              ) : (
                <img
                  src="/assets/aistudio/images__2__dccf3a67.jpg"
                  alt="Board Exam by Khan Sir logo"
                  onError={() => setLogoError(true)}
                  className="w-full h-full object-cover scale-[1.03]"
                />
              )}
            </div>
            <span className="font-headline text-[16px] sm:text-[17px] font-bold text-on-surface tracking-tight whitespace-nowrap">
              Board Exam{' '}
              <span className="hidden sm:inline font-medium text-on-surface-variant">
                by Khan Sir
              </span>
            </span>
          </button>

          {/* Center Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7"
          >
            {NAV_LINKS.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => scrollToSection(link.id)}
                className="font-label text-[13.5px] font-medium text-on-surface-variant hover:text-primary transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {link.label}
              </button>
            ))}
          </nav>

          {/* Auth Actions */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenLogin}
              className="hidden sm:inline-flex items-center justify-center h-9 px-4 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface hover:border-primary font-label text-[13px] font-semibold transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Login
            </button>

            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex items-center justify-center h-9 px-3.5 sm:px-4 rounded-lg bg-primary text-on-primary hover:opacity-95 font-label text-[13px] font-semibold transition-opacity duration-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>
                Start <span className="hidden sm:inline">Learning </span>Free
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-surface-container-highest text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors duration-100 shrink-0 cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Menu className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-surface-container-highest bg-surface-container-lowest px-4 py-3 flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => scrollToSection(link.id)}
                className="w-full text-left px-3 py-2.5 rounded-lg font-label text-[14px] font-medium text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors"
              >
                {link.label}
              </button>
            ))}
            <div className="pt-2 mt-1 border-t border-surface-container-highest flex items-center gap-2 sm:hidden">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenLogin();
                }}
                className="flex-1 h-10 rounded-lg border border-outline-variant font-label text-[13px] font-semibold text-on-surface hover:bg-surface-container-low"
              >
                Student Login
              </button>
            </div>
          </div>
        )}
      </header>

      <main>
        {/* 2. Full-Viewport First Screen Hero Section (Above the Fold Only) */}
        <section
          id="hero"
          className="bg-surface-container-lowest border-b border-surface-container-highest min-h-[calc(100dvh-4rem)] flex items-center"
        >
          <div
            className={`${CONTAINER} py-10 sm:py-14 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-10 items-center`}
          >
            {/* Left Copy Column */}
            <div className="lg:col-span-6 xl:col-span-7 flex flex-col gap-5 sm:gap-6 text-center lg:text-left items-center lg:items-start">
              <p className="font-label text-[12px] sm:text-[13px] font-semibold uppercase tracking-[0.08em] text-primary">
                Class 9th – 12th · Polytechnic · Paramedical
              </p>

              <div className="flex flex-col gap-4">
                <h1 className="font-headline text-[clamp(2.125rem,4vw,3.5rem)] font-bold text-on-surface tracking-[-0.025em] leading-[1.1] max-w-[600px]">
                  Ace Your <span className="text-primary">Board Exams</span> with Khan Sir
                </h1>
                <p className="font-body text-[clamp(0.975rem,1.2vw,1.125rem)] text-on-surface-variant leading-[1.65] max-w-[540px]">
                  Daily live interactive classes, handwritten panel PDFs, and board-pattern
                  weekly tests for Bihar, UP, and state board students in simple Hindi and
                  English.
                </p>
              </div>

              {/* Core Feature Highlights */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-5 gap-y-2.5 pt-0.5">
                <span className="inline-flex items-center gap-1.5 font-body text-[13.5px] font-medium text-on-surface">
                  <CheckCircle2 className="w-4 h-4 text-success shrink-0" aria-hidden="true" />
                  <span>Live &amp; Recorded Classes</span>
                </span>
                <span className="inline-flex items-center gap-1.5 font-body text-[13.5px] font-medium text-on-surface">
                  <CheckCircle2 className="w-4 h-4 text-success shrink-0" aria-hidden="true" />
                  <span>Chapter Panel PDFs</span>
                </span>
                <span className="inline-flex items-center gap-1.5 font-body text-[13.5px] font-medium text-on-surface">
                  <CheckCircle2 className="w-4 h-4 text-success shrink-0" aria-hidden="true" />
                  <span>Board-Focused Tests</span>
                </span>
              </div>

              {/* Primary & Secondary CTAs */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3.5 pt-1 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="inline-flex items-center justify-center gap-2 h-12 px-7 rounded-lg bg-primary text-on-primary hover:opacity-95 font-label text-[14px] font-semibold transition-opacity duration-100 whitespace-nowrap cursor-pointer w-full sm:w-auto"
                >
                  <span>Start Learning Free</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('boards')}
                  className="inline-flex items-center justify-center h-12 px-7 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface hover:border-primary font-label text-[14px] font-semibold transition-colors duration-100 whitespace-nowrap cursor-pointer w-full sm:w-auto"
                >
                  Explore Courses
                </button>
              </div>

              {/* Concise Rating / Student Proof Line */}
              <div className="pt-5 mt-1 border-t border-surface-container w-full max-w-[540px] flex flex-wrap items-center justify-center lg:justify-start gap-x-4 gap-y-1.5 font-body text-[13.5px] text-on-surface-variant">
                <span className="font-mono font-semibold text-on-surface tabular-nums">
                  4.8 ★
                </span>
                <span aria-hidden="true">·</span>
                <span>Trusted by 5M+ Students across 8 State Boards</span>
              </div>
            </div>

            {/* Right Visual Column: Transparent Khan Sir Showcase with Floating Feature Badges Overlay */}
            <div className="lg:col-span-6 xl:col-span-5 flex flex-col items-center lg:items-end justify-center">
              <div className="relative w-full max-w-[420px] pt-2 px-4 sm:px-5 pb-2 flex flex-col items-center">
                {/* Full Transparent Khan Sir Portrait + Floating Overlay Badges */}
                <div className="relative w-full flex justify-center">
                  {heroError ? (
                    <div className="w-full h-[360px] flex flex-col items-center justify-center text-on-surface-variant gap-2">
                      <GraduationCap className="w-16 h-16 text-primary/40" />
                      <span className="font-title text-[14px]">Khan Sir</span>
                    </div>
                  ) : (
                    <img
                      src="/assets/aistudio/khan_sir_hero.png"
                      alt="Khan Sir"
                      onError={() => setHeroError(true)}
                      className="w-full h-auto max-h-[360px] xl:max-h-[430px] object-contain object-bottom select-none"
                    />
                  )}

                  {/* 1. Top-Left Floating Badge: Live Class */}
                  <div className="hero-float-1 absolute z-20 top-[4%] -left-3 sm:-left-9 flex items-center gap-2 sm:gap-2.5 pl-2 pr-3 sm:pl-2.5 sm:pr-4 py-1.5 sm:py-2 rounded-full bg-white/95 dark:bg-[#191C22]/95 backdrop-blur-sm border border-slate-200/80 dark:border-white/10 shadow-[0_10px_28px_rgba(15,23,42,0.12)] dark:shadow-[0_12px_28px_rgba(0,0,0,0.45)] select-none">
                    <span
                      aria-hidden="true"
                      className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-red-50 dark:bg-red-500/15 flex items-center justify-center shrink-0"
                    >
                      <svg viewBox="0 0 28 28" className="w-5 h-5 sm:w-6 sm:h-6" fill="none">
                        <path
                          d="M9.2 11.2a6.4 6.4 0 0 1 0-5.4M18.8 11.2a6.4 6.4 0 0 0 0-5.4M11.6 9.8a3.2 3.2 0 0 1 0-2.6M16.4 9.8a3.2 3.2 0 0 0 0-2.6"
                          stroke="#EF4444"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                        />
                        <circle cx="14" cy="8.5" r="1.5" fill="#EF4444" />
                        <rect x="4" y="13.5" width="20" height="9.5" rx="4.75" fill="#EF4444" />
                        <text
                          x="14"
                          y="20.1"
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize="6.4"
                          fontWeight="800"
                          fontFamily="sans-serif"
                        >
                          LIVE
                        </text>
                      </svg>
                    </span>
                    <span className="font-title text-[12px] sm:text-[13.5px] font-semibold text-on-surface whitespace-nowrap">
                      Live Class
                    </span>
                  </div>

                  {/* 2. Top-Right Floating Stat Card: Active Students 5M+ */}
                  <div className="hero-float-2 absolute z-20 top-[1%] -right-3 sm:-right-8 px-3 py-2 sm:px-4 sm:py-2.5 rounded-2xl bg-white/95 dark:bg-[#191C22]/95 backdrop-blur-sm border border-slate-200/80 dark:border-white/10 shadow-[0_10px_28px_rgba(15,23,42,0.12)] dark:shadow-[0_12px_28px_rgba(0,0,0,0.45)] flex flex-col items-start select-none">
                    <span className="font-label text-[10.5px] sm:text-[11.5px] font-medium text-on-surface-variant leading-tight whitespace-nowrap">
                      Active Students
                    </span>
                    <span className="font-headline text-[18px] sm:text-[22px] font-extrabold text-[#D97706] dark:text-[#FBBF24] leading-tight tabular-nums mt-0.5">
                      5M+
                    </span>
                  </div>

                  {/* 3. Mid-Right Floating Badge: PDF Notes */}
                  <div className="hero-float-4 absolute z-20 top-[41%] -right-3 sm:-right-9 flex items-center gap-2 sm:gap-2.5 pl-2 pr-3 sm:pl-2.5 sm:pr-4 py-1.5 sm:py-2 rounded-full bg-white/95 dark:bg-[#191C22]/95 backdrop-blur-sm border border-slate-200/80 dark:border-white/10 shadow-[0_10px_28px_rgba(15,23,42,0.12)] dark:shadow-[0_12px_28px_rgba(0,0,0,0.45)] select-none">
                    <span
                      aria-hidden="true"
                      className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-rose-50 dark:bg-rose-500/15 flex items-center justify-center shrink-0"
                    >
                      <svg viewBox="0 0 28 28" className="w-5 h-5 sm:w-6 sm:h-6" fill="none">
                        <path
                          d="M7.5 4.5h8.2L21 9.8v13.7a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 6 23.5V6a1.5 1.5 0 0 1 1.5-1.5Z"
                          fill="#FFFFFF"
                          stroke="#DC2626"
                          strokeWidth="1.6"
                        />
                        <path d="M15.5 4.5V10H21" stroke="#DC2626" strokeWidth="1.5" strokeLinejoin="round" />
                        <rect x="4.5" y="14.2" width="13.5" height="6.8" rx="1.8" fill="#DC2626" />
                        <text
                          x="11.25"
                          y="19.1"
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize="5.4"
                          fontWeight="800"
                          fontFamily="sans-serif"
                        >
                          PDF
                        </text>
                      </svg>
                    </span>
                    <span className="font-title text-[12px] sm:text-[13.5px] font-semibold text-on-surface whitespace-nowrap">
                      PDF Notes
                    </span>
                  </div>

                  {/* 4. Mid-Left Floating Badge: Live Test */}
                  <div className="hero-float-3 absolute z-20 top-[46%] -left-3 sm:-left-10 flex items-center gap-2 sm:gap-2.5 pl-2 pr-3 sm:pl-2.5 sm:pr-4 py-1.5 sm:py-2 rounded-full bg-white/95 dark:bg-[#191C22]/95 backdrop-blur-sm border border-slate-200/80 dark:border-white/10 shadow-[0_10px_28px_rgba(15,23,42,0.12)] dark:shadow-[0_12px_28px_rgba(0,0,0,0.45)] select-none">
                    <span
                      aria-hidden="true"
                      className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-indigo-50 dark:bg-indigo-500/15 flex items-center justify-center shrink-0"
                    >
                      <svg viewBox="0 0 28 28" className="w-5 h-5 sm:w-6 sm:h-6" fill="none">
                        <rect
                          x="6"
                          y="5"
                          width="16"
                          height="18"
                          rx="2.5"
                          fill="#EEF2FF"
                          stroke="#4F46E5"
                          strokeWidth="1.6"
                        />
                        <rect x="10" y="3.2" width="8" height="3.2" rx="1.2" fill="#4F46E5" />
                        <path
                          d="M9.5 11.2h9M9.5 14.8h6.5M9.5 18.4h7.5"
                          stroke="#4F46E5"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                        />
                        <circle cx="19.8" cy="18.2" r="3.4" fill="#10B981" />
                        <path
                          d="M18.4 18.2l1 1 2-2"
                          stroke="#FFFFFF"
                          strokeWidth="1.3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                    <span className="font-title text-[12px] sm:text-[13.5px] font-semibold text-on-surface whitespace-nowrap">
                      Live Test
                    </span>
                  </div>

                  {/* 5. Bottom-Left Floating Badge: Video Class */}
                  <div className="hero-float-5 absolute z-20 bottom-[13%] -left-2 sm:-left-7 flex items-center gap-2 sm:gap-2.5 pl-2 pr-3 sm:pl-2.5 sm:pr-4 py-1.5 sm:py-2 rounded-full bg-white/95 dark:bg-[#191C22]/95 backdrop-blur-sm border border-slate-200/80 dark:border-white/10 shadow-[0_10px_28px_rgba(15,23,42,0.12)] dark:shadow-[0_12px_28px_rgba(0,0,0,0.45)] select-none">
                    <span
                      aria-hidden="true"
                      className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-amber-100/90 dark:bg-amber-500/20 flex items-center justify-center shrink-0"
                    >
                      <svg viewBox="0 0 28 28" className="w-5 h-5 sm:w-6 sm:h-6" fill="none">
                        <rect x="4.5" y="7" width="19" height="14.5" rx="2.8" fill="#F59E0B" />
                        <path
                          d="M4.5 11h19M9 7l2.2 4M14.5 7l2.2 4"
                          stroke="#1E293B"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                        />
                        <path d="M12.2 13.7v4.8l4.2-2.4-4.2-2.4Z" fill="#FFFFFF" />
                      </svg>
                    </span>
                    <span className="font-title text-[12px] sm:text-[13.5px] font-semibold text-on-surface whitespace-nowrap">
                      Video Class
                    </span>
                  </div>

                  {/* 6. Bottom-Right Floating Badge: Mock Test */}
                  <div className="hero-float-6 absolute z-20 bottom-[5%] -right-2 sm:-right-6 flex items-center gap-2 sm:gap-2.5 pl-2 pr-3 sm:pl-2.5 sm:pr-4 py-1.5 sm:py-2 rounded-full bg-white/95 dark:bg-[#191C22]/95 backdrop-blur-sm border border-slate-200/80 dark:border-white/10 shadow-[0_10px_28px_rgba(15,23,42,0.12)] dark:shadow-[0_12px_28px_rgba(0,0,0,0.45)] select-none">
                    <span
                      aria-hidden="true"
                      className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-sky-50 dark:bg-sky-500/15 flex items-center justify-center shrink-0"
                    >
                      <svg viewBox="0 0 28 28" className="w-5 h-5 sm:w-6 sm:h-6" fill="none">
                        <rect
                          x="5.5"
                          y="6"
                          width="15"
                          height="17"
                          rx="2.5"
                          fill="#E0F2FE"
                          stroke="#0284C7"
                          strokeWidth="1.5"
                        />
                        <path
                          d="M8.8 11.5h8.2M8.8 15h5.5M8.8 18.5h6.5"
                          stroke="#0284C7"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                        />
                        <circle cx="19.5" cy="9.5" r="4.2" fill="#2563EB" />
                        <path
                          d="M19.5 7.4v2.3l1.6 1"
                          stroke="#FFFFFF"
                          strokeWidth="1.3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                    <span className="font-title text-[12px] sm:text-[13.5px] font-semibold text-on-surface whitespace-nowrap">
                      Mock Test
                    </span>
                  </div>
                </div>

                {/* Deep Navy Educator Nameplate */}
                <div className="relative z-10 w-full bg-[#06095B] dark:bg-[#13197A] text-white rounded-xl px-5 py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-headline text-[16px] font-semibold text-white leading-tight truncate">
                      Khan Sir
                    </p>
                    <p className="font-body text-[12px] text-[#D6DAFF] truncate mt-0.5">
                      Founder, Khan Global Studies
                    </p>
                  </div>
                  <span className="font-mono text-[12px] font-semibold text-[#D6DAFF] tabular-nums whitespace-nowrap shrink-0">
                    5M+ Students
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. TargetBoard-Style Platform Statistics Strip (Full-Width Primary Band) */}
        <section
          id="impact"
          aria-label="Platform impact statistics"
          className="bg-[#06095B] dark:bg-[#0D134D] text-white border-b border-[#1E267A]"
        >
          <div className={`${CONTAINER} py-8 sm:py-10`}>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6 lg:gap-4 items-center">
              {IMPACT_STATS.map((stat, idx) => {
                const Icon = stat.icon;
                return (
                  <div
                    key={stat.label}
                    className={`flex flex-col items-center text-center gap-1.5 ${
                      idx === IMPACT_STATS.length - 1 ? 'col-span-2 sm:col-span-1' : ''
                    } ${idx > 0 ? 'lg:border-l lg:border-white/15' : ''}`}
                  >
                    <div className="w-9 h-9 rounded-lg bg-white/10 text-[#D6DAFF] flex items-center justify-center mb-1">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <p className="font-headline text-[clamp(1.625rem,2.4vw,2.125rem)] font-bold text-white tabular-nums leading-none">
                      {stat.value}
                    </p>
                    <p className="font-body text-[12.5px] sm:text-[13px] text-[#D6DAFF]">
                      {stat.label}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. Choose Your Board Section (TargetBoard Centered-Header Grid Rhythm) */}
        <section id="boards" className="py-14 sm:py-16 lg:py-20">
          <div className={`${CONTAINER} flex flex-col gap-8`}>
            <div className="text-center max-w-2xl mx-auto flex flex-col gap-2">
              <p className="font-label text-[12px] font-semibold uppercase tracking-[0.08em] text-primary">
                State Boards &amp; Entrance Tracks
              </p>
              <h2 className="font-headline text-[clamp(1.625rem,2.6vw,2.25rem)] font-bold text-on-surface tracking-[-0.02em] leading-[1.18]">
                Choose Your Board
              </h2>
              <p className="font-body text-[14.5px] sm:text-[15px] text-on-surface-variant leading-relaxed">
                Select your state board or entrance exam to explore structured live and
                recorded batches.
              </p>
            </div>

            {/* Centered Track Filter Tabs */}
            <div
              role="tablist"
              aria-label="Filter boards by class or exam"
              className="flex flex-wrap items-center justify-center gap-2"
            >
              {TRACK_TABS.map((tab) => {
                const isActive = activeTrack === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTrack(tab.id)}
                    className={`h-9 px-4 rounded-lg font-label text-[13px] font-semibold transition-colors duration-100 cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-container-lowest border border-surface-container-highest text-on-surface-variant hover:border-primary/50 hover:text-on-surface'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* 4-Column Symmetrical Board Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {filteredBoards.map((board) => (
                <button
                  key={board.id}
                  type="button"
                  onClick={() => onOpenSignUp(board.signupValue)}
                  className="group text-left bg-surface-container-lowest border border-surface-container-highest hover:border-primary rounded-xl p-5 flex flex-col justify-between gap-4 transition-colors duration-150 cursor-pointer"
                >
                  <div className="flex flex-col gap-3.5">
                    <div className="flex items-start justify-between gap-3 w-full">
                      <BoardEmblem board={board} />
                      <span className="font-mono text-[11px] font-semibold text-on-surface-variant bg-surface-container-low px-2 py-0.5 rounded-md border border-surface-container-highest">
                        {board.code}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-headline text-[16.5px] font-semibold text-on-surface group-hover:text-primary transition-colors">
                        {board.name}
                      </h3>
                      <p className="font-body text-[13px] text-on-surface-variant mt-1">
                        {board.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-surface-container flex items-center justify-between gap-2">
                    <span className="font-label text-[12px] font-semibold text-on-surface-variant tabular-nums">
                      {board.batches}
                    </span>
                    <span className="inline-flex items-center gap-1 font-label text-[12.5px] font-semibold text-primary">
                      <span>Explore</span>
                      <ArrowRight
                        className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 5. Everything You Need to Excel (TargetBoard Ecosystem Grid) */}
        <section
          id="features"
          className="py-14 sm:py-16 lg:py-20 bg-surface-container-lowest border-y border-surface-container-highest"
        >
          <div className={`${CONTAINER} flex flex-col gap-10`}>
            <div className="text-center max-w-2xl mx-auto flex flex-col gap-2">
              <p className="font-label text-[12px] font-semibold uppercase tracking-[0.08em] text-primary">
                Complete Study Ecosystem
              </p>
              <h2 className="font-headline text-[clamp(1.625rem,2.6vw,2.25rem)] font-bold text-on-surface tracking-[-0.02em] leading-[1.18]">
                Everything You Need to Excel
              </h2>
              <p className="font-body text-[14.5px] sm:text-[15px] text-on-surface-variant leading-relaxed">
                Every batch combines live instruction, structured board notes, and regular
                practice so you prepare without distractions.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {ECOSYSTEM_FEATURES.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="bg-surface border border-surface-container-highest rounded-xl p-6 flex flex-col gap-4"
                  >
                    <div className="w-11 h-11 rounded-lg bg-primary-tint text-on-primary-tint flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <h3 className="font-headline text-[16.5px] font-semibold text-on-surface leading-snug">
                        {item.title}
                      </h3>
                      <p className="font-body text-[13.5px] text-on-surface-variant leading-[1.6]">
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 6. Why Learn on Board Exam by Khan Sir (TargetBoard 3-Pillar Differentiators) */}
        <section id="why-board-exams" className="py-14 sm:py-16 lg:py-20">
          <div className={`${CONTAINER} flex flex-col gap-10`}>
            <div className="text-center max-w-2xl mx-auto flex flex-col gap-2">
              <p className="font-label text-[12px] font-semibold uppercase tracking-[0.08em] text-primary">
                Built for State Board Toppers
              </p>
              <h2 className="font-headline text-[clamp(1.625rem,2.6vw,2.25rem)] font-bold text-on-surface tracking-[-0.02em] leading-[1.18]">
                Why Choose Board Exam by Khan Sir
              </h2>
              <p className="font-body text-[14.5px] sm:text-[15px] text-on-surface-variant leading-relaxed">
                Focused, affordable, and syllabus-accurate guidance crafted specifically
                for regional and state board aspirants.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {KGS_PILLARS.map((pillar, idx) => {
                const Icon = pillar.icon;
                return (
                  <div
                    key={pillar.title}
                    className="bg-surface-container-lowest border border-surface-container-highest rounded-xl p-6 flex flex-col gap-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="w-11 h-11 rounded-lg bg-primary text-on-primary flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <span className="font-mono text-[12px] font-semibold text-on-surface-variant tabular-nums">
                        0{idx + 1}
                      </span>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <h3 className="font-headline text-[17px] font-semibold text-on-surface leading-snug">
                        {pillar.title}
                      </h3>
                      <p className="font-body text-[13.5px] text-on-surface-variant leading-[1.6]">
                        {pillar.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 7. Explore Our YouTube Channels */}
        <section
          id="channels"
          className="py-14 sm:py-16 lg:py-20 bg-surface-container-lowest border-y border-surface-container-highest"
        >
          <div className={`${CONTAINER} flex flex-col gap-9`}>
            <div className="text-center max-w-2xl mx-auto flex flex-col gap-2">
              <p className="font-label text-[12px] font-semibold uppercase tracking-[0.08em] text-primary">
                Free Learning Community
              </p>
              <h2 className="font-headline text-[clamp(1.625rem,2.6vw,2.25rem)] font-bold text-on-surface tracking-[-0.02em] leading-[1.18]">
                Explore Our YouTube Channels
              </h2>
              <p className="font-body text-[14.5px] sm:text-[15px] text-on-surface-variant leading-relaxed">
                Join millions of students revising daily through free marathon classes and
                exam strategy videos across our official channels.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {YOUTUBE_CHANNELS.map((channel) => (
                <button
                  key={channel.name}
                  type="button"
                  onClick={() =>
                    onNotify(
                      `${channel.name} (${channel.subscribers}) — Search on YouTube to watch free revision sessions.`
                    )
                  }
                  className="text-left bg-surface border border-surface-container-highest hover:border-primary/50 rounded-xl p-4 flex items-center gap-3.5 transition-colors duration-100 cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-full bg-tertiary-tint text-tertiary flex items-center justify-center shrink-0">
                    <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-title text-[14px] font-semibold text-on-surface truncate">
                      {channel.name}
                    </h3>
                    <p className="font-mono text-[12px] text-on-surface-variant tabular-nums mt-0.5">
                      {channel.subscribers}
                    </p>
                  </div>
                </button>
              ))}
            </div>

            <div className="flex justify-center">
              <button
                type="button"
                onClick={() =>
                  onNotify(
                    'Official KGS YouTube network: @BoardExamByKhanSir & 7 exam channels.'
                  )
                }
                className="inline-flex items-center gap-1.5 font-label text-[13.5px] font-semibold text-primary hover:underline cursor-pointer"
              >
                <span>View All Official KGS Channels</span>
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>

        {/* 8. Mobile App Download Promotion Banner */}
        <section className="py-14 sm:py-16 lg:py-20">
          <div className={CONTAINER}>
            <div className="bg-[#06095B] dark:bg-[#0D134D] text-white border border-[#1E267A] rounded-2xl p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-8 flex flex-col gap-4 text-center lg:text-left items-center lg:items-start">
                <p className="font-label text-[12px] font-semibold uppercase tracking-[0.08em] text-[#D6DAFF]">
                  KGS Learning App · 10M+ Downloads
                </p>
                <h2 className="font-headline text-[clamp(1.625rem,2.6vw,2.25rem)] font-bold text-white tracking-[-0.02em] leading-[1.16]">
                  Study Smarter on Your Phone
                </h2>
                <p className="font-body text-[14.5px] sm:text-[15px] text-[#D6DAFF] leading-relaxed max-w-xl">
                  Attend daily live classes, access chapter panel PDFs on the go, and
                  attempt timed board mock tests anywhere — optimized for low-data mobile
                  connections.
                </p>
                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() =>
                      onNotify(
                        'Search "Khan Global Studies" on Google Play Store to install the Android app.'
                      )
                    }
                    className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg bg-white text-[#06095B] hover:bg-[#EDF0FF] font-label text-[13.5px] font-semibold transition-colors duration-100 cursor-pointer w-full sm:w-auto"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    <span>Get it on Google Play</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenLogin}
                    className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg border border-white/30 text-white hover:bg-white/10 font-label text-[13.5px] font-semibold transition-colors duration-100 cursor-pointer w-full sm:w-auto"
                  >
                    <span>Continue on Web</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-4 bg-[#13197A] dark:bg-[#151D63] border border-white/15 rounded-xl p-5 flex flex-col gap-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/15">
                  <span className="font-title text-[14px] font-semibold text-white">
                    Mobile Highlights
                  </span>
                  <span className="font-mono text-[13px] font-semibold text-[#D6DAFF] tabular-nums">
                    4.8 ★
                  </span>
                </div>
                <ul className="flex flex-col gap-3">
                  <li className="flex items-center gap-2.5 font-body text-[13px] text-[#D6DAFF]">
                    <WifiOff className="w-4 h-4 text-white shrink-0" aria-hidden="true" />
                    <span>Offline lecture &amp; notes access</span>
                  </li>
                  <li className="flex items-center gap-2.5 font-body text-[13px] text-[#D6DAFF]">
                    <Bell className="w-4 h-4 text-white shrink-0" aria-hidden="true" />
                    <span>Instant live class reminders</span>
                  </li>
                  <li className="flex items-center gap-2.5 font-body text-[13px] text-[#D6DAFF]">
                    <Gauge className="w-4 h-4 text-white shrink-0" aria-hidden="true" />
                    <span>240p–1080p adaptive playback</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* 9. About, Contact & Head Office Section */}
        <section
          id="contact"
          className="py-14 sm:py-16 lg:py-20 bg-surface-container-lowest border-t border-surface-container-highest"
        >
          <div className={`${CONTAINER} grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch`}>
            {/* About & Contact Details */}
            <div className="lg:col-span-7 flex flex-col justify-between gap-6">
              <div>
                <p className="font-label text-[12px] font-semibold uppercase tracking-[0.08em] text-primary mb-1.5">
                  Get in Touch
                </p>
                <h2 className="font-headline text-[clamp(1.625rem,2.6vw,2.15rem)] font-bold text-on-surface tracking-[-0.02em] leading-[1.18]">
                  About &amp; Student Support
                </h2>
                <p className="font-body text-[14.5px] text-on-surface-variant leading-relaxed mt-2">
                  Board Exam by Khan Sir helps state board and entrance students across
                  India build strong fundamentals through structured, affordable classes in
                  Hindi and English.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() =>
                    handleCopyEmail(
                      'help@khansirboardexams.online',
                      'Student Helpdesk email'
                    )
                  }
                  className="text-left bg-surface border border-surface-container-highest hover:border-primary/40 rounded-xl p-4 flex items-start gap-3 transition-colors cursor-pointer"
                >
                  <Mail className="w-5 h-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="font-label text-[13px] font-semibold text-on-surface">
                      Student Helpdesk
                    </p>
                    <p className="font-mono text-[12px] text-on-surface-variant truncate mt-1">
                      help@khansirboardexams.online
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    handleCopyEmail(
                      'store@khanglobalstudies.com',
                      'Books & Store Support email'
                    )
                  }
                  className="text-left bg-surface border border-surface-container-highest hover:border-primary/40 rounded-xl p-4 flex items-start gap-3 transition-colors cursor-pointer"
                >
                  <ShoppingBag
                    className="w-5 h-5 text-primary shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="font-label text-[13px] font-semibold text-on-surface">
                      Books &amp; Store Support
                    </p>
                    <p className="font-mono text-[12px] text-on-surface-variant truncate mt-1">
                      store@khanglobalstudies.com
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* Compact Head Office Card */}
            <div className="lg:col-span-5 bg-surface border border-surface-container-highest rounded-xl p-6 flex flex-col justify-between gap-6">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-lg bg-primary text-on-primary flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-title text-[16px] font-semibold text-on-surface">
                    Khan Global Studies — Head Office
                  </h3>
                  <p className="font-body text-[13px] text-on-surface-variant leading-relaxed mt-1">
                    B-18, Institutional Area, Sector 62, Noida, Uttar Pradesh — 201309
                  </p>
                  <p className="font-mono text-[12px] text-on-surface-variant mt-2 tabular-nums">
                    Mon–Sat · 09:00 AM – 07:00 PM IST
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-4 border-t border-surface-container-highest">
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="inline-flex items-center gap-1.5 font-label text-[13px] font-semibold text-primary hover:underline cursor-pointer"
                >
                  <span>Visit Help &amp; Support</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <span className="font-label text-[12px] font-semibold text-on-success-container bg-success-container px-2.5 py-1 rounded-md">
                  Support Open
                </span>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 10. Clean 4-Column Corporate Footer */}
      <footer className="bg-[#06095B] dark:bg-[#0A0E38] text-white py-12">
        <div className={CONTAINER}>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-10 border-b border-white/15">
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2.5">
                <GraduationCap className="w-5 h-5 text-white shrink-0" aria-hidden="true" />
                <span className="font-headline text-[16px] font-semibold text-white">
                  Board Exam by Khan Sir
                </span>
              </div>
              <p className="font-body text-[13px] text-[#D6DAFF] leading-relaxed">
                Quality board &amp; entrance exam preparation accessible to every student
                across India.
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              <h3 className="font-title text-[14px] font-semibold text-white">Programs</h3>
              <button
                type="button"
                onClick={() => {
                  setActiveTrack('9-10');
                  scrollToSection('boards');
                }}
                className="text-left font-body text-[13px] text-[#D6DAFF] hover:text-white transition-colors cursor-pointer"
              >
                Class 9th &amp; 10th Boards
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTrack('11-12');
                  scrollToSection('boards');
                }}
                className="text-left font-body text-[13px] text-[#D6DAFF] hover:text-white transition-colors cursor-pointer"
              >
                Class 11th &amp; 12th Boards
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTrack('polytechnic');
                  scrollToSection('boards');
                }}
                className="text-left font-body text-[13px] text-[#D6DAFF] hover:text-white transition-colors cursor-pointer"
              >
                Polytechnic &amp; Paramedical
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTrack('spoken');
                  scrollToSection('boards');
                }}
                className="text-left font-body text-[13px] text-[#D6DAFF] hover:text-white transition-colors cursor-pointer"
              >
                Spoken English
              </button>
            </div>

            <div className="flex flex-col gap-2.5">
              <h3 className="font-title text-[14px] font-semibold text-white">
                Student Portal
              </h3>
              <button
                type="button"
                onClick={onOpenLogin}
                className="text-left font-body text-[13px] text-[#D6DAFF] hover:text-white transition-colors cursor-pointer"
              >
                Student Dashboard
              </button>
              <button
                type="button"
                onClick={onOpenLogin}
                className="text-left font-body text-[13px] text-[#D6DAFF] hover:text-white transition-colors cursor-pointer"
              >
                Live Classes
              </button>
              <button
                type="button"
                onClick={onOpenLogin}
                className="text-left font-body text-[13px] text-[#D6DAFF] hover:text-white transition-colors cursor-pointer"
              >
                My Courses
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('contact')}
                className="text-left font-body text-[13px] text-[#D6DAFF] hover:text-white transition-colors cursor-pointer"
              >
                Help &amp; Support
              </button>
            </div>

            <div className="flex flex-col gap-2.5">
              <h3 className="font-title text-[14px] font-semibold text-white">Account</h3>
              <button
                type="button"
                onClick={onOpenLogin}
                className="text-left font-body text-[13px] text-[#D6DAFF] hover:text-white transition-colors cursor-pointer"
              >
                Student Login
              </button>
              <button
                type="button"
                onClick={() => onOpenSignUp()}
                className="text-left font-body text-[13px] text-[#D6DAFF] hover:text-white transition-colors cursor-pointer"
              >
                Create Free Account
              </button>
              <button
                type="button"
                onClick={onOpenLogin}
                className="text-left font-body text-[13px] text-[#D6DAFF] hover:text-white transition-colors cursor-pointer"
              >
                Profile Settings
              </button>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="font-body text-[13px] text-[#D6DAFF]">
              © 2026 Board Exam by Khan Sir. All rights reserved.
            </p>
            <p className="font-body text-[13px] text-[#D6DAFF]">
              Privacy Policy · Terms of Service
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
