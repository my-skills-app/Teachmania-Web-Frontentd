export type NavPage =
  | 'dashboard'
  | 'all-courses'
  | 'my-courses'
  | 'course-detail'
  | 'course-playlist'
  | 'live-classes'
  | 'streams'
  | 'profile'
  | 'support'
  | 'notes';

export type CourseCategory = 'board' | 'polytechnic' | 'paramedical' | 'english';

export interface LectureItem {
  id: string;
  title: string;
  subject: string;
  duration: string;
  completed: boolean;
  progressPercent: number;
  summary: string;
  hasPanelPdf: boolean;
  youtubeId?: string | null;
}

export interface PlaylistContentItem {
  id: string;
  kind: 'video' | 'pdf';
  title: string;
  duration?: string;
  pages?: number;
  sizeLabel?: string;
  completed?: boolean;
  progressPercent?: number;
  summary?: string;
  youtubeId?: string | null;
  lectureId?: string;
  image?: string;
  pdfFile?: string;
  pdfUrl?: string;
}

export type MixedContentItem =
  | {
      type: 'category';
      id: string;
      courseId: string;
      parentId: string;
      name: string;
      image: string;
      itemsCount: number;
      position: number;
      isPurchased: boolean;
    }
  | {
      type: 'video';
      id: string;
      courseId: string;
      title: string;
      image: string;
      videoLink: string | null;
      videoSourceType?: number;
      access: number;
      position: number;
      isPurchased: boolean;
      cvmId?: string;
    }
  | {
      type: 'pdf';
      id: string;
      courseId: string;
      categoryId?: string;
      title: string;
      pdfFile: string;
      pdfUrl: string;
      downloadMode?: number;
      access: number;
      position: number;
      isPurchased: boolean;
      cpmId?: string;
    }
  | {
      type: 'other';
      id: string;
      courseId: string;
      rawType: string;
      title: string;
      subtitle?: string;
      image?: string;
      actionUrl?: string;
      position: number;
      isPurchased: boolean;
      rawFields?: Record<string, string>;
    };

export interface PlaylistChapter {
  id: string;
  code: string;
  title: string;
  videoCount: number;
  pdfCount: number;
  items: PlaylistContentItem[];
}

export interface PlaylistSubject {
  id: string;
  name: string;
  chapterCountLabel: string;
  chapters: PlaylistChapter[];
}

export interface TimetableRow {
  day: string;
  morning: string;
  evening: string;
  isHighlight?: boolean;
}

export interface Course {
  id: string;
  title: string;
  subtitle: string;
  category: CourseCategory;
  badgeText: string;
  badgeVariant: 'primary' | 'success' | 'tertiary';
  rating: string;
  price: number;
  originalPrice?: number;
  discountLabel?: string;
  image: string;
  fallbackImage?: string;
  imageAlt: string;
  whatsappGroupJoin?: string | null;
  shareLink?: string;
  position?: number;
  showInCatalog: boolean;
  durationLabel: string;
  studentsLabel: string;
  modeLabel: string;
  description: string;
  features: string[];
  introVideoTitle: string;
  introVideoDuration: string;
  introVideoId?: string | null;
  validTill: string;
  totalLectures: number;
  completedLectures: number;
  progressPercent: number;
  timetable: TimetableRow[];
  lectures: LectureItem[];
}

export interface CoursePlan {
  coursePackageId: number;
  courseId: number;
  packageOptionId: number;
  amount: number;
  strikeoutAmount?: number | null;
  fixDate?: string | null;
  packagePlanName: string;
  packageDisplayName: string;
  packageDay: number;
}

export interface CourseTeacher {
  id: string;
  teacherName: string;
  teacherPic: string;
  aboutUs: string;
}

export interface CourseDetailInfo {
  courseId: string;
  courseName?: string;
  courseImage?: string;
  timeTableImg?: string;
  strikeoutPrice?: number;
  coursePrice?: number;
  courseDetail?: string | null;
  features: string[];
  introVideoId?: string | null;
  batchInfoPdf?: string;
  isPurchased: boolean;
  shareLink?: string;
  plans: CoursePlan[];
  teachers: CourseTeacher[];
}

export interface LiveSession {
  id: string;
  title: string;
  batchLabel: string;
  courseId: string;
  courseIds?: string[];
  instructor: string;
  streamLabel: string;
  isLiveNow: boolean;
  watchingCount?: number;
  scheduleLabel: string;
  image: string;
  fallbackImage?: string;
  imageAlt: string;
  videoId?: string;
  videoLink?: string | null;
  videoSourceType?: number;
  access?: number;
  isPurchased?: boolean;
  topicNotes: string[];
}

export interface SavedNote {
  id: string;
  title: string;
  courseTitle: string;
  subject: string;
  pages: number;
  updatedAt: string;
  bookmarked: boolean;
  highlights: string[];
  formulas: string[];
}

export interface SupportTicket {
  id: string;
  category: string;
  description: string;
  attachmentName?: string;
  createdAt: string;
  status: 'Open' | 'In Review' | 'Resolved';
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  timeAgo: string;
  unread: boolean;
  targetPage: NavPage;
  actionUrl?: string;
  imageUrl?: string;
  createdAt?: string;
  kind?: 'pdf' | 'live' | 'general';
}

export interface StudentProfile {
  userId?: string;
  fullName: string;
  email: string;
  mobile: string;
  userPic?: string;
  streamId?: string;
  city: string;
  state: string;
  targetBoard: string;
  memberSince: string;
  lastUpdated: string;
}

export interface LoginApiUser {
  userId: string;
  name: string;
  email: string;
  mobile: string;
  userPic: string;
  streamId: string;
}

export interface LoginApiResponse {
  success: number;
  code?: string;
  access_token?: string;
  token_type?: string;
  expires_in?: number;
  user?: LoginApiUser;
  message?: string;
}

export interface AuthSession {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  userId: string;
}

export interface PracticeQuestion {
  id: string;
  subject: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface StreamItem {
  id: string;
  streamName: string;
  description: string;
  streamImage: string;
  imageUrl: string;
  isSelected: boolean;
}

export interface SuperStreamGroup {
  id: string;
  superStreamName: string;
  isSelected: boolean;
  streams: StreamItem[];
}

export interface ActiveStreamInfo {
  streamId?: string;
  superStreamName: string;
  streamName: string;
  streamImage: string;
  imageUrl: string;
  medium?: 'Hindi' | 'English';
}
