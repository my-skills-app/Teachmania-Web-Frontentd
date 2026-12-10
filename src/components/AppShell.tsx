import { ReactNode, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  BookOpen,
  ChevronDown,
  Compass,
  FileText,
  GraduationCap,
  Layers,
  LayoutGrid,
  LogOut,
  Menu,
  Moon,
  Radio,
  Sun,
  Ticket,
  User,
  X,
} from 'lucide-react';
import {
  ActiveStreamInfo,
  NavPage,
  NotificationItem,
  StudentProfile,
} from '../types/portal';
import { CourseImage } from './CourseImage';

interface AppShellProps {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  onBackFromDetail?: () => void;
  profile: StudentProfile;
  activeStream?: ActiveStreamInfo | null;
  isDark: boolean;
  onToggleTheme: () => void;
  notifications: NotificationItem[];
  isLoadingNotifications?: boolean;
  onRefreshNotifications?: () => void;
  onMarkAllRead: () => void;
  onNotificationClick: (notif: NotificationItem) => void;
  onSignOut: () => void;
  children: ReactNode;
}

const PAGE_TITLES: Record<NavPage, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Student Dashboard',
    subtitle: 'Your batches, live classes, and study progress',
  },
  'all-courses': {
    title: 'All Courses',
    subtitle: 'Explore batches, compare plans, and start learning',
  },
  'my-courses': {
    title: 'My Courses',
    subtitle: 'Track progress, open playlists, and join batch groups',
  },
  'course-detail': {
    title: 'Course Detail',
    subtitle: 'Batch overview, features, and weekly timetable',
  },
  'course-playlist': {
    title: 'Course Playlist',
    subtitle: 'Subjects, chapters, recorded lectures, and panel PDFs',
  },
  'live-classes': {
    title: 'Live Classes',
    subtitle: 'Join real-time sessions with Khan Sir and faculty',
  },
  streams: {
    title: 'Streams',
    subtitle: 'Choose your class, state board, or entrance exam stream',
  },
  profile: {
    title: 'Profile & Settings',
    subtitle: 'Manage your personal details, board, and password',
  },
  support: {
    title: 'Help & Support',
    subtitle: 'Quick answers and support ticket tracking',
  },
  notes: {
    title: 'Saved Notes',
    subtitle: 'Panel board PDFs, formula sheets, and revision highlights',
  },
};

export function AppShell({
  activePage,
  onNavigate,
  onBackFromDetail,
  profile,
  activeStream,
  isDark,
  onToggleTheme,
  notifications,
  isLoadingNotifications = false,
  onMarkAllRead,
  onNotificationClick,
  onSignOut,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setAvatarError(false);
  }, [profile.userPic]);

  useEffect(() => {
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activePage]);

  const unreadCount = notifications.filter((n) => n.unread).length;
  const headerInfo = PAGE_TITLES[activePage];
  const boardShort = profile.targetBoard.split('·')[0].trim() || 'Bihar Board';
  const activeStreamLabel = activeStream
    ? activeStream.superStreamName && activeStream.streamName
      ? activeStream.streamName
          .toLowerCase()
          .includes(activeStream.superStreamName.toLowerCase())
        ? activeStream.streamName
        : `${activeStream.superStreamName} · ${activeStream.streamName}`
      : activeStream.streamName || activeStream.superStreamName
    : boardShort;
  const sidebarStreamTag = activeStream?.superStreamName
    ? /^\d+(st|nd|rd|th)$/i.test(activeStream.superStreamName)
      ? `Class ${activeStream.superStreamName.replace(/(st|nd|rd|th)$/i, '')}`
      : activeStream.superStreamName
    : profile.targetBoard.includes('Class')
      ? profile.targetBoard.split('·')[1]?.trim()
      : boardShort;

  const navItems: {
    id: NavPage;
    label: string;
    icon: typeof LayoutGrid;
    hasLiveDot?: boolean;
  }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
    { id: 'all-courses', label: 'All Courses', icon: BookOpen },
    { id: 'my-courses', label: 'My Courses', icon: GraduationCap },
    { id: 'live-classes', label: 'Live Classes', icon: Radio, hasLiveDot: true },
    { id: 'streams', label: 'Streams', icon: Compass },
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'support', label: 'Help & Support', icon: Ticket },
    { id: 'notes', label: 'Saved Notes', icon: Layers },
  ];

  const handleNavSelect = (page: NavPage) => {
    onNavigate(page);
    setMobileMenuOpen(false);
  };

  const isNavItemActive = (itemId: NavPage) => {
    if (activePage === 'course-detail' && itemId === 'all-courses') return true;
    if (activePage === 'course-playlist' && itemId === 'my-courses') return true;
    return activePage === itemId;
  };

  const sidebarContent = (
    <div className="flex flex-col justify-between h-full min-h-0">
      <div className="flex-1 min-h-0 overflow-y-auto">
        {/* Neutral Theme-Aware Brand Header */}
        <div className="h-16 px-4 bg-surface-container-lowest text-on-surface border-b border-surface-container-highest flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-full bg-white border border-surface-container-highest text-primary flex items-center justify-center shrink-0 overflow-hidden shadow-xs">
              {logoError ? (
                <GraduationCap className="w-5 h-5" aria-hidden="true" />
              ) : (
                <img
                  src="/assets/aistudio/images__2__dccf3a67.jpg"
                  alt="Board Exam by Khan Sir logo"
                  onError={() => setLogoError(true)}
                  className="w-full h-full object-cover scale-[1.03] rounded-full"
                />
              )}
            </div>
            <div className="min-w-0">
              <p className="font-headline text-[15px] font-semibold text-on-surface leading-tight truncate">
                Board Exam
              </p>
              <p className="font-body text-[12px] text-on-surface-variant leading-tight truncate">
                by Khan Sir
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-colors duration-100"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Student Profile Card */}
        <div className="p-4 pb-2">
          <button
            type="button"
            onClick={() => handleNavSelect('profile')}
            className="w-full text-left p-3 rounded-lg bg-surface-container-low border border-surface-container-highest hover:border-outline-variant flex items-center gap-3 transition-colors duration-150"
          >
            <div className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0 overflow-hidden">
              {profile.userPic && !avatarError ? (
                <img
                  src={profile.userPic}
                  alt={profile.fullName}
                  onError={() => setAvatarError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-5 h-5" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0">
              <p className="font-title text-[14px] font-semibold text-on-surface truncate">
                {profile.fullName}
              </p>
              <p className="font-body text-[12px] text-on-surface-variant truncate">
                Student · {sidebarStreamTag || 'Class 10'}
              </p>
            </div>
          </button>
        </div>

        {/* Primary Navigation */}
        <nav aria-label="Main navigation" className="px-4 py-2 flex flex-col gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isNavItemActive(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavSelect(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg font-label text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-100 ${
                  active
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.hasLiveDot && (
                  <span
                    role="status"
                    aria-label="Live class active"
                    className={`inline-block w-2 h-2 rounded-full shrink-0 ${
                      active ? 'bg-on-primary' : 'bg-tertiary'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Sign Out Footer */}
      <div className="p-4 border-t border-surface-container">
        <button
          type="button"
          onClick={onSignOut}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-surface-container-lowest border border-surface-container-highest text-on-surface font-label text-[13px] font-semibold hover:bg-surface-container-low transition-colors duration-100 whitespace-nowrap"
        >
          <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="w-full h-dvh overflow-hidden flex flex-col lg:flex-row bg-surface text-on-surface">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:flex w-64 xl:w-[264px] shrink-0 h-full bg-surface-container-lowest border-r border-surface-container-highest flex-col">
        {sidebarContent}
      </aside>

      {/* Mobile & Tablet Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full bg-surface-container-lowest border-r border-surface-container-highest z-10 flex flex-col shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 h-full overflow-hidden">
        {/* Top Header Bar */}
        <header className="h-16 shrink-0 bg-surface-container-lowest border-b border-surface-container-highest px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 sm:gap-4 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-md bg-surface-container-lowest border border-surface-container-highest text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface shrink-0"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>

            {activePage === 'course-detail' || activePage === 'course-playlist' ? (
              <button
                type="button"
                onClick={onBackFromDetail}
                className="inline-flex items-center gap-1.5 font-label text-[13px] font-semibold text-primary hover:underline whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>
                  {activePage === 'course-playlist'
                    ? 'Back to My Courses'
                    : 'Back to Courses'}
                </span>
              </button>
            ) : (
              <div className="min-w-0">
                <h1 className="font-headline text-[16px] sm:text-[17px] font-semibold text-on-surface truncate">
                  {headerInfo.title}
                </h1>
                <p className="hidden sm:block font-body text-[12px] text-on-surface-variant truncate">
                  {headerInfo.subtitle}
                </p>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('streams')}
              className="inline-flex items-center gap-2 h-9 pl-1.5 pr-3 rounded-full bg-primary-tint text-on-primary-tint border border-primary/15 font-label text-[12px] font-semibold whitespace-nowrap shrink-0 max-w-[165px] sm:max-w-[240px] lg:max-w-[300px] hover:border-primary/35 hover:opacity-95 transition-all cursor-pointer"
              title={`Current stream: ${activeStreamLabel} (click to switch)`}
            >
              {activeStream?.imageUrl ? (
                <span className="w-6 h-6 rounded-full bg-white border border-surface-container-highest overflow-hidden flex items-center justify-center shrink-0 p-0.5">
                  <CourseImage
                    key={activeStream.imageUrl}
                    src={activeStream.imageUrl}
                    alt={activeStream.streamName || activeStream.superStreamName}
                    compact
                    eager
                    className="w-full h-full object-contain rounded-full"
                  />
                </span>
              ) : (
                <span className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </span>
              )}
              <span className="truncate">{activeStreamLabel}</span>
              <ChevronDown
                className="w-3.5 h-3.5 shrink-0 opacity-70"
                aria-hidden="true"
              />
            </button>

            {/* Notifications Dropdown Trigger */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label={`${unreadCount} unread notifications`}
                aria-expanded={notifOpen}
                className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-surface-container-lowest border border-surface-container-highest text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors duration-100"
              >
                <Bell className="w-4 h-4" aria-hidden="true" />
              </button>
              {unreadCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute -top-1.5 -right-1.5 inline-flex items-center justify-center min-w-5 h-5 px-1 rounded-full bg-tertiary text-on-tertiary font-label text-[11px] font-semibold tabular-nums pointer-events-none"
                >
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}

              {notifOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setNotifOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="fixed sm:absolute right-3 sm:right-0 top-16 sm:top-auto sm:mt-2 w-[calc(100vw-1.5rem)] sm:w-[390px] max-w-[400px] rounded-xl bg-surface-container-lowest border border-surface-container-highest shadow-lg z-30 overflow-hidden">
                    <div className="px-4 py-3 border-b border-surface-container flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-headline text-[14px] font-semibold text-on-surface">
                          Notifications
                        </span>
                        <span className="font-label text-[12px] font-medium text-on-surface-variant tabular-nums">
                          ({notifications.length})
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={onMarkAllRead}
                            className="font-label text-[12px] font-semibold text-primary hover:underline"
                          >
                            Mark all read
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="max-h-[min(24rem,65dvh)] overflow-y-auto divide-y divide-surface-container">
                      {notifications.length === 0 ? (
                        <div className="px-4 py-8 text-center">
                          <p className="font-body text-[13px] text-on-surface-variant">
                            {isLoadingNotifications
                              ? 'Loading notifications...'
                              : 'No notifications yet.'}
                          </p>
                        </div>
                      ) : (
                        notifications.map((n) => {
                          const isLive =
                            n.kind === 'live' ||
                            n.actionUrl?.startsWith('live_event:');
                          const isPdf =
                            n.kind === 'pdf' || n.actionUrl?.startsWith('pdf:');
                          return (
                            <button
                              key={n.id}
                              type="button"
                              onClick={() => {
                                onNotificationClick(n);
                                setNotifOpen(false);
                              }}
                              className={`w-full text-left px-4 py-3 hover:bg-surface-container-low transition-colors flex items-start gap-3 ${
                                n.unread ? 'bg-primary-tint/30' : ''
                              }`}
                            >
                              <div
                                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                                  isLive
                                    ? 'bg-tertiary-tint text-on-tertiary-tint'
                                    : isPdf
                                      ? 'bg-primary-tint text-on-primary-tint'
                                      : 'bg-surface-container text-on-surface-variant'
                                }`}
                              >
                                {isLive ? (
                                  <Radio className="w-4 h-4" aria-hidden="true" />
                                ) : isPdf ? (
                                  <FileText className="w-4 h-4" aria-hidden="true" />
                                ) : (
                                  <Bell className="w-4 h-4" aria-hidden="true" />
                                )}
                              </div>
                              <div className="min-w-0 flex-1 flex flex-col gap-1">
                                <div className="flex items-start justify-between gap-2">
                                  <span className="font-title text-[13px] leading-snug font-semibold text-on-surface line-clamp-2">
                                    {n.title}
                                  </span>
                                  {n.unread && (
                                    <span
                                      aria-hidden="true"
                                      className="w-2 h-2 rounded-full bg-primary shrink-0 mt-1.5"
                                    />
                                  )}
                                </div>
                                <p className="font-body text-[12px] text-on-surface-variant line-clamp-2">
                                  {n.body}
                                </p>
                                <span className="font-body text-[11px] font-medium text-on-surface-variant/85">
                                  {n.timeAgo}
                                </span>
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-surface-container-lowest border border-surface-container-highest text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors duration-100"
            >
              {isDark ? (
                <Moon className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Sun className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </header>

        {/* Main Scrollable Content Inside Workspace */}
        <div
          ref={scrollContainerRef}
          className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden flex flex-col"
        >
          {children}
        </div>
      </div>
    </div>
  );
}
