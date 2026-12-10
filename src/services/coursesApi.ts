import { COURSE_IMAGES } from '../data/portalData';
import { Course, CourseCategory, LiveSession, TimetableRow } from '../types/portal';

export const COURSE_IMAGE_CDN_BASE =
  'https://cdn.learncentre.tech/kgs10thapinews3.khansirboardexams.com/storage/course/';

export const TEACHER_IMAGE_CDN_BASE =
  'https://cdn.learncentre.tech/kgs10thapinews3.khansirboardexams.com/storage/top_teacher/';

export const EVENT_IMAGE_CDN_BASE =
  'https://cdn.learncentre.tech/kgs10thapinews3.khansirboardexams.com/storage/event/';

const DIRECT_ALL_COURSES_URL =
  'https://kgsapialpha.khansirboardexams.com/api/v2/allCourses';

const DIRECT_LIVE_CLASS_URL =
  'https://kgsapialpha.khansirboardexams.com/api/v2/liveClass';
const DIRECT_SEND_COMMENT_URL =
  'https://kgsapialpha.khansirboardexams.com/api/v2/sendComment';

const DIRECT_MY_COURSES_URL =
  'https://kgsapialpha.khansirboardexams.com/api/v2/';

const DEFAULT_API_TIMETABLE: TimetableRow[] = [
  { day: 'Mon / Wed / Fri', morning: 'Live Concept Class', evening: 'Practice & PYQ' },
  { day: 'Tue / Thu / Sat', morning: 'Subject Lecture', evening: 'Doubt Solving' },
  {
    day: 'Sunday',
    morning: 'Weekly Revision · Model Test · Panel Notes',
    evening: '',
    isHighlight: true,
  },
];

function asRecord(val: unknown): Record<string, unknown> | null {
  return val && typeof val === 'object' && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : null;
}

function pickString(obj: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
    if (typeof val === 'number' && Number.isFinite(val)) {
      return String(val);
    }
  }
  return '';
}

function pickNumber(obj: Record<string, unknown>, keys: string[]): number | undefined {
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === 'number' && Number.isFinite(val)) {
      return val;
    }
    if (typeof val === 'string' && val.trim() !== '') {
      const cleaned = val.replace(/[₹,\s]/g, '');
      const parsed = Number(cleaned);
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  }
  return undefined;
}

function pickBoolean(obj: Record<string, unknown>, keys: string[]): boolean {
  for (const key of keys) {
    const val = obj[key];
    if (val === true || val === 1) {
      return true;
    }
    if (typeof val === 'string') {
      const norm = val.trim().toLowerCase();
      if (norm === '1' || norm === 'true' || norm === 'yes') {
        return true;
      }
    }
  }
  return false;
}

function pickOptionalBoolean(
  obj: Record<string, unknown>,
  keys: string[]
): boolean | undefined {
  for (const key of keys) {
    if (!(key in obj)) continue;
    const val = obj[key];
    if (val === true || val === 1) return true;
    if (val === false || val === 0) return false;
    if (typeof val === 'string') {
      const norm = val.trim().toLowerCase();
      if (norm === '1' || norm === 'true' || norm === 'yes') return true;
      if (norm === '0' || norm === 'false' || norm === 'no') return false;
    }
  }
  return undefined;
}

function extractCourseIds(raw: Record<string, unknown>): string[] {
  const collected: string[] = [];
  const pushValue = (val: unknown) => {
    if (Array.isArray(val)) {
      for (const item of val) pushValue(item);
      return;
    }
    if (typeof val === 'number' && Number.isFinite(val)) {
      collected.push(String(Math.trunc(val)));
      return;
    }
    if (typeof val === 'string') {
      const parts = val
        .split(/[,;|\s]+/)
        .map((p) => p.trim())
        .filter(Boolean);
      collected.push(...parts);
      return;
    }
    const rec = asRecord(val);
    if (rec) {
      const nestedId = pickString(rec, ['courseId', 'course_id', 'id', '_id']);
      if (nestedId) collected.push(nestedId);
    }
  };

  for (const key of [
    'courseIds',
    'course_ids',
    'courseId',
    'course_id',
    'batchIds',
    'batch_ids',
    'batchId',
    'batch_id',
    'course',
  ]) {
    if (key in raw) {
      pushValue(raw[key]);
    }
  }

  return Array.from(new Set(collected.map((id) => id.trim()).filter(Boolean)));
}

function sanitizeHttpUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

function stripHtml(input: string): string {
  return input
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildCourseImageUrl(rawImage: string): string {
  const trimmed = rawImage.trim();
  if (!trimmed) return '';

  if (/^https?:\/\//i.test(trimmed)) {
    return sanitizeHttpUrl(trimmed);
  }

  const cleanedPath = trimmed
    .replace(/^\/+/, '')
    .replace(/^public\//i, '')
    .replace(/^storage\/(course|teachers?|timetable)\//i, '')
    .replace(/^(course|teachers?|timetable)\//i, '');

  const noQuery = cleanedPath.split(/[?#]/)[0].trim();
  if (!noQuery || noQuery.includes('..')) {
    return '';
  }

  const safeFile = noQuery.includes('/')
    ? noQuery.slice(noQuery.lastIndexOf('/') + 1).trim()
    : noQuery;
  if (!safeFile) {
    return '';
  }

  const withExtension = /\.[a-z0-9]{2,5}$/i.test(safeFile)
    ? safeFile
    : `${safeFile}.jpeg`;

  return `${COURSE_IMAGE_CDN_BASE}${encodeURIComponent(withExtension)}`;
}

export function buildTeacherImageUrl(rawPic: string): string {
  const trimmed = rawPic.trim();
  if (!trimmed) return '';

  if (/^https?:\/\//i.test(trimmed)) {
    return sanitizeHttpUrl(trimmed);
  }

  const cleanedPath = trimmed
    .replace(/^\/+/, '')
    .replace(/^public\//i, '')
    .replace(/^storage\/(top_teacher|course|teachers?|timetable)\//i, '')
    .replace(/^(top_teacher|course|teachers?|timetable)\//i, '');

  const noQuery = cleanedPath.split(/[?#]/)[0].trim();
  if (!noQuery || noQuery.includes('..')) {
    return '';
  }

  const safeFile = noQuery.includes('/')
    ? noQuery.slice(noQuery.lastIndexOf('/') + 1).trim()
    : noQuery;
  if (!safeFile) {
    return '';
  }

  const withExtension = /\.[a-z0-9]{2,5}$/i.test(safeFile)
    ? safeFile
    : `${safeFile}.jpg`;

  return `${TEACHER_IMAGE_CDN_BASE}${encodeURIComponent(withExtension)}`;
}

export function buildEventImageUrl(rawEventImg: string): string {
  const trimmed = rawEventImg.trim();
  if (!trimmed) return '';

  if (/^https?:\/\//i.test(trimmed)) {
    return sanitizeHttpUrl(trimmed);
  }

  const cleanedPath = trimmed
    .replace(/^\/+/, '')
    .replace(/^public\//i, '')
    .replace(/^storage\/(event|course|top_teacher|teachers?|timetable)\//i, '')
    .replace(/^(event|course|top_teacher|teachers?|timetable)\//i, '');

  const noQuery = cleanedPath.split(/[?#]/)[0].trim();
  if (!noQuery || noQuery.includes('..')) {
    return '';
  }

  const safeFile = noQuery.includes('/')
    ? noQuery.slice(noQuery.lastIndexOf('/') + 1).trim()
    : noQuery;
  if (!safeFile) {
    return '';
  }

  const withExtension = /\.[a-z0-9]{2,5}$/i.test(safeFile)
    ? safeFile
    : `${safeFile}.jpg`;

  return `${EVENT_IMAGE_CDN_BASE}${encodeURIComponent(withExtension)}`;
}

function inferCategory(text: string): CourseCategory {
  const lower = text.toLowerCase();
  if (lower.includes('polytechnic') || lower.includes('पॉलिटेक्निक') || lower.includes('dcece')) {
    return 'polytechnic';
  }
  if (
    lower.includes('paramedical') ||
    lower.includes('पैरामेडिकल') ||
    lower.includes('nidan') ||
    lower.includes('निदान') ||
    lower.includes('arogya') ||
    lower.includes('आरोग्य')
  ) {
    return 'paramedical';
  }
  if (lower.includes('english') || lower.includes('spoken') || lower.includes('अंग्रेजी')) {
    return 'english';
  }
  return 'board';
}

function inferFallbackImage(title: string, category: CourseCategory): string {
  const lower = title.toLowerCase();
  if (lower.includes('d.el.ed') || lower.includes('deled')) return COURSE_IMAGES.deled;
  if (lower.includes('ranker')) return COURSE_IMAGES.ranker;
  if (category === 'polytechnic') return COURSE_IMAGES.polytechnic;
  if (category === 'paramedical') return COURSE_IMAGES.paramedical;
  if (category === 'english') return COURSE_IMAGES.english;
  return COURSE_IMAGES.biharBoard;
}

function inferBadgeText(title: string, category: CourseCategory, price: number, streamId: string): string {
  if (price === 0) return 'FREE BATCH';
  const lower = title.toLowerCase();
  if (lower.includes('cbse')) return 'CBSE · CLASS 10';
  if (lower.includes('d.el.ed') || lower.includes('deled')) return 'D.EL.ED ENTRANCE';
  if (lower.includes('12th') || lower.includes('class 12')) return 'BIHAR BOARD · CLASS 12';
  if (lower.includes('10th') || lower.includes('class 10')) return 'BIHAR BOARD · CLASS 10';
  if (category === 'polytechnic') {
    return lower.includes('2027') ? 'POLYTECHNIC 2027' : 'POLYTECHNIC';
  }
  if (category === 'paramedical') {
    return lower.includes('2027') ? 'PARAMEDICAL 2027' : 'PARAMEDICAL';
  }
  if (category === 'english') return 'SPOKEN ENGLISH';
  return `BIHAR BOARD · CLASS ${streamId}`;
}

function inferSubtitle(title: string, category: CourseCategory, price: number): string {
  const lower = title.toLowerCase();
  if (price === 0 && category === 'english') {
    return 'Daily live classes · Speaking practice & panel PDFs';
  }
  if (category === 'english') {
    return 'Live + Recorded · Grammar, fluency & vocabulary';
  }
  if (lower.includes('d.el.ed')) {
    return 'All 6 subjects · Live classes, panel PDFs & CBT mock tests';
  }
  if (lower.includes('cbse')) {
    return 'NCERT + VVI board prep · Live classes & model papers';
  }
  if (lower.includes('12th') || lower.includes('रणभूमि')) {
    return '12th Arts full revision · Live classes & handwritten notes';
  }
  if (category === 'polytechnic') {
    return 'Physics, Chemistry & Maths · Panel PDFs & mock tests';
  }
  if (category === 'paramedical') {
    return 'Live classes, PYQ bank & full-length mock tests';
  }
  return 'Live & Recorded classes · Panel PDFs & mock tests';
}

function extractRawCourseList(payload: unknown): Record<string, unknown>[] {
  if (Array.isArray(payload)) {
    return payload.map(asRecord).filter((x): x is Record<string, unknown> => x !== null);
  }

  const root = asRecord(payload);
  if (!root) return [];

  const directArrayKeys = [
    'courses',
    'allCourses',
    'all_courses',
    'courseList',
    'course_list',
    'data',
    'result',
    'results',
    'batches',
    'items',
    'list',
  ];

  for (const key of directArrayKeys) {
    const candidate = root[key];
    if (Array.isArray(candidate) && candidate.length > 0) {
      const records = candidate
        .map(asRecord)
        .filter((x): x is Record<string, unknown> => x !== null);
      if (records.length > 0) {
        return records;
      }
    }
  }

  for (const wrapperKey of ['data', 'result', 'response', 'payload']) {
    const nested = asRecord(root[wrapperKey]);
    if (nested) {
      const found = extractRawCourseList(nested);
      if (found.length > 0) return found;
    }
  }

  return [];
}

function normalizeSingleCourse(
  raw: Record<string, unknown>,
  index: number,
  streamId: string,
  preferCourseId = false
): { course: Course; isPurchased: boolean; position: number; originalIndex: number } | null {
  const idVal = pickString(
    raw,
    preferCourseId
      ? ['courseId', 'course_id', 'id', '_id', 'batchId', 'batch_id']
      : ['id', 'courseId', 'course_id', '_id', 'batchId', 'batch_id']
  );
  const title = stripHtml(
    pickString(raw, [
      'courseName',
      'course_name',
      'title',
      'name',
      'batchName',
      'batch_name',
    ])
  );

  if (!title) return null;

  const id = idVal || `kgs-course-${index + 1}`;
  const rawDescription = stripHtml(
    pickString(raw, [
      'description',
      'courseDescription',
      'course_description',
      'about',
      'details',
    ])
  );
  const rawSubtitle = stripHtml(
    pickString(raw, [
      'shortDescription',
      'short_description',
      'subTitle',
      'subtitle',
      'tagline',
    ])
  );

  // Exact API field is `courseImg` (e.g. "904ad4c6516b8e1f2023eac9c3874388.jpeg")
  const imageField = pickString(raw, [
    'courseImg',
    'courseImage',
    'course_image',
    'image',
    'imageId',
    'image_id',
    'thumbnail',
    'courseThumbnail',
    'banner',
  ]);
  const imageUrl = buildCourseImageUrl(imageField);

  const isFree = pickBoolean(raw, ['isFree', 'is_free', 'free']);
  // Exact API fields are `coursePrice` and `strikeoutPrice`
  const sellingPrice = pickNumber(raw, [
    'coursePrice',
    'course_price',
    'offerPrice',
    'offer_price',
    'discountPrice',
    'sellingPrice',
    'salePrice',
    'price',
    'amount',
    'fees',
  ]);
  const mrpPrice = pickNumber(raw, [
    'strikeoutPrice',
    'strikeout_price',
    'mrp',
    'originalPrice',
    'original_price',
    'actualPrice',
    'strikePrice',
    'oldPrice',
  ]);

  const price = isFree ? 0 : Math.max(0, Math.round(sellingPrice ?? mrpPrice ?? 0));
  const originalPrice =
    mrpPrice !== undefined && mrpPrice > price ? Math.round(mrpPrice) : undefined;

  let discountLabel = pickString(raw, [
    'discountLabel',
    'discount_label',
    'discountText',
    'offerText',
  ]);
  if (!discountLabel) {
    if (price === 0) {
      discountLabel = '100% Free';
    } else if (originalPrice && originalPrice > price) {
      const pct = Math.round(((originalPrice - price) / originalPrice) * 100);
      if (pct > 0) discountLabel = `${pct}% OFF`;
    }
  }

  const categoryRaw = pickString(raw, [
    'categoryName',
    'category_name',
    'category',
    'streamName',
  ]);
  const category = inferCategory(`${categoryRaw} ${title} ${rawSubtitle}`);
  const fallbackImage = inferFallbackImage(title, category);
  const badgeText =
    pickString(raw, ['badge', 'badgeText', 'tag', 'label']) ||
    inferBadgeText(title, category, price, streamId);

  const badgeVariant: Course['badgeVariant'] =
    price === 0
      ? 'success'
      : badgeText.includes('2027') && category === 'paramedical'
        ? 'tertiary'
        : 'primary';

  const whatsappGroupJoin = sanitizeHttpUrl(
    pickString(raw, ['whatsappGroupJoin', 'whatsapp_group_join', 'whatsappLink'])
  );
  const shareLink = sanitizeHttpUrl(
    pickString(raw, ['shareLink', 'share_link'])
  );
  const position = pickNumber(raw, ['position']) ?? index;

  const validityRaw = pickString(raw, [
    'validTill',
    'valid_till',
    'validity',
    'expiryDate',
    'expiry_date',
  ]);
  const formatExpiryDate = (rawVal: string): string => {
    const trimmed = rawVal.trim();
    if (!trimmed) return '';
    const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!match) return trimmed;
    const months = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];
    const year = match[1];
    const monthIdx = Number(match[2]) - 1;
    const day = match[3];
    const monthName = months[monthIdx];
    return monthName ? `${day} ${monthName} ${year}` : `${day}/${match[2]}/${year}`;
  };
  const formattedValidity = formatExpiryDate(validityRaw);
  const durationRaw = pickString(raw, ['duration', 'durationLabel', 'courseDuration']);
  const studentsRaw = pickString(raw, [
    'studentsLabel',
    'enrolledCount',
    'studentsCount',
  ]);
  const ratingRaw = pickString(raw, ['rating', 'avgRating']) || '4.9';

  const subtitle = rawSubtitle || inferSubtitle(title, category, price);
  const description =
    rawDescription ||
    `${title} — Structured preparation batch with live & recorded lectures, handwritten panel PDFs, and exam-focused mock tests by Khan Sir and faculty.`;

  const isPurchased = pickBoolean(raw, [
    'isPurchased',
    'is_purchased',
    'isEnrolled',
    'is_enrolled',
    'purchased',
    'enrolled',
  ]);

  const totalLectures = Math.max(
    1,
    Math.round(
      pickNumber(raw, ['totalLectures', 'total_lectures', 'videoCount']) ?? 28
    )
  );

  const course: Course = {
    id: String(id),
    title,
    subtitle: subtitle.length > 96 ? `${subtitle.slice(0, 93)}...` : subtitle,
    category,
    badgeText: badgeText.slice(0, 28),
    badgeVariant,
    rating: ratingRaw,
    price,
    originalPrice,
    discountLabel: discountLabel || undefined,
    image: imageUrl || fallbackImage,
    fallbackImage,
    imageAlt: title,
    whatsappGroupJoin: whatsappGroupJoin || null,
    shareLink: shareLink || undefined,
    position,
    showInCatalog: true,
    durationLabel: durationRaw || 'Full Syllabus',
    studentsLabel: studentsRaw ? `${studentsRaw} Students` : 'Active Batch',
    modeLabel: 'Live & Recorded',
    description,
    features: [
      'Live Classes',
      'Recorded Videos',
      'Panel Study Notes',
      'Downloadable PDFs',
      'Practice Tests',
      'Doubt Sessions',
    ],
    introVideoTitle: `${title} — Orientation`,
    introVideoDuration: '05:00',
    introVideoId:
      pickString(raw, [
        'introVideoId',
        'intro_video_id',
        'demoVideoId',
        'demo_video_id',
        'youtubeId',
        'youtube_id',
      ]) || null,
    validTill: formattedValidity || 'Exam Validity',
    totalLectures,
    completedLectures: 0,
    progressPercent: 0,
    timetable: DEFAULT_API_TIMETABLE,
    lectures: [
      {
        id: `${id}-lec-1`,
        title: `${title} | Orientation & Syllabus Overview`,
        subject: 'Orientation',
        duration: '45:00',
        completed: false,
        progressPercent: 0,
        summary: description,
        hasPanelPdf: true,
      },
    ],
  };

  return { course, isPurchased, position, originalIndex: index };
}

export interface FetchAllCoursesResult {
  courses: Course[];
  purchasedIds: string[];
  source: 'proxy' | 'direct';
  error?: string;
  cloudflareBlocked?: boolean;
}

export async function fetchAllCoursesFromApi(
  accessToken: string,
  streamId = '10',
  isEBook = false
): Promise<FetchAllCoursesResult> {
  const cleanStream = streamId.trim() || '10';

  const parseRawPayload = (
    raw: unknown,
    source: 'proxy' | 'direct'
  ): FetchAllCoursesResult => {
    const rawItems = extractRawCourseList(raw);
    const mappedEntries = rawItems
      .map((item, idx) => normalizeSingleCourse(item, idx, cleanStream))
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

    mappedEntries.sort((a, b) =>
      a.position !== b.position
        ? a.position - b.position
        : a.originalIndex - b.originalIndex
    );

    const courses = mappedEntries.map((e) => e.course);
    const purchasedIds = mappedEntries
      .filter((e) => e.isPurchased)
      .map((e) => e.course.id);

    return {
      courses,
      purchasedIds,
      source,
    };
  };

  try {
    const proxyRes = await fetch('/api/all-courses', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        streamId: cleanStream,
        isEBook,
      }),
    });

    const proxyData = (await proxyRes.json().catch(() => null)) as {
      success?: number;
      code?: string;
      raw?: unknown;
      message?: string;
    } | null;

    if (proxyRes.ok && proxyData?.success === 1 && proxyData.raw !== undefined) {
      return parseRawPayload(proxyData.raw, 'proxy');
    }

    if (
      proxyData?.code === 'CLOUDFLARE_BLOCKED' ||
      proxyRes.status === 404 ||
      proxyRes.status === 503
    ) {
      try {
        const directPayload = new URLSearchParams({
          streamId: cleanStream,
          isEBook: String(isEBook),
        }).toString();

        const directRes = await fetch(DIRECT_ALL_COURSES_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            model: 'V2312',
            ktxx: '20.0',
            brand: 'vivo',
            ktx: 'co.tm.khansirboardexamt.mod',
            authorization: `Bearer ${accessToken}`,
          },
          body: directPayload,
        });

        const directJson = await directRes.json().catch(() => null);
        if (directRes.ok && directJson) {
          return parseRawPayload(directJson, 'direct');
        }
      } catch {
        // Browser CORS blocked direct call; fall through cleanly
      }

      return {
        courses: [],
        purchasedIds: [],
        source: 'proxy',
        cloudflareBlocked: true,
        error:
          proxyData?.message ||
          'Live courses API is blocked on non-India preview servers (Cloudflare 403). Deploy to Vercel (Mumbai region) to load live batches.',
      };
    }

    return {
      courses: [],
      purchasedIds: [],
      source: 'proxy',
      error: proxyData?.message || 'Unable to load live courses right now.',
    };
  } catch {
    return {
      courses: [],
      purchasedIds: [],
      source: 'proxy',
      error: 'Network error while fetching live courses.',
    };
  }
}

export interface FetchMyCoursesResult {
  courses: Course[];
  source: 'proxy' | 'direct';
  error?: string;
  cloudflareBlocked?: boolean;
}

export async function fetchMyCoursesFromApi(
  accessToken: string,
  userId: string,
  isEBook = false
): Promise<FetchMyCoursesResult> {
  const cleanToken = accessToken.trim().replace(/^bearer\s+/i, '').trim();
  const cleanUserId = userId.trim();

  if (!cleanToken || !cleanUserId) {
    return {
      courses: [],
      source: 'proxy',
      error: 'Missing login session for purchased courses.',
    };
  }

  const parseRawPayload = (
    raw: unknown,
    source: 'proxy' | 'direct'
  ): FetchMyCoursesResult => {
    const rawItems = extractRawCourseList(raw);
    const mappedEntries = rawItems
      .map((item, idx) => normalizeSingleCourse(item, idx, '10', true))
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

    const courses = mappedEntries.map((e) => e.course);
    return { courses, source };
  };

  try {
    const proxyRes = await fetch('/api/my-courses', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${cleanToken}`,
      },
      body: JSON.stringify({
        userId: cleanUserId,
        isEBook: isEBook ? 1 : 0,
      }),
    });

    const proxyData = (await proxyRes.json().catch(() => null)) as {
      success?: number;
      code?: string;
      raw?: unknown;
      message?: string;
    } | null;

    if (proxyRes.ok && proxyData?.success === 1 && proxyData.raw !== undefined) {
      return parseRawPayload(proxyData.raw, 'proxy');
    }

    const shouldTryDirect =
      proxyData === null ||
      proxyData?.code === 'CLOUDFLARE_BLOCKED' ||
      proxyRes.status === 404 ||
      proxyRes.status >= 500;

    if (shouldTryDirect) {
      try {
        const directPayload = new URLSearchParams({
          isEBook: isEBook ? '1' : '0',
          tag: 'myCourses',
          userId: cleanUserId,
        }).toString();

        const directRes = await fetch(DIRECT_MY_COURSES_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            model: 'V2312',
            ktxx: '30.0',
            brand: 'vivo',
            ktx: 'co.tm.khansirboardexams',
            authorization: `Bearer ${cleanToken}`,
          },
          body: directPayload,
        });

        const directJson = await directRes.json().catch(() => null);
        if (directRes.ok && directJson) {
          return parseRawPayload(directJson, 'direct');
        }
      } catch {
        // Direct browser CORS failed; fall through cleanly
      }

      if (proxyData?.code === 'CLOUDFLARE_BLOCKED' || proxyRes.status === 503) {
        return {
          courses: [],
          source: 'proxy',
          cloudflareBlocked: true,
          error:
            proxyData?.message ||
            'My courses API is blocked on non-India preview servers (Cloudflare 403). Deploy to Vercel (Mumbai region) to load your purchased courses.',
        };
      }
    }

    return {
      courses: [],
      source: 'proxy',
      error:
        proxyData?.message ||
        `Unable to load purchased courses (HTTP ${proxyRes.status}).`,
    };
  } catch {
    return {
      courses: [],
      source: 'proxy',
      error: 'Network error while fetching purchased courses.',
    };
  }
}

/* -------------------------------------------------------------------------- */
/* Course Info API (/api/v2/courseInfo)                                       */
/* -------------------------------------------------------------------------- */

const CDN_STORAGE_BASE =
  'https://cdn.learncentre.tech/kgs10thapinews3.khansirboardexams.com/storage/';

const DIRECT_COURSE_INFO_URL =
  'https://kgsapialpha.khansirboardexams.com/api/v2/courseInfo';

const FEATURE_LABELS: Record<string, string> = {
  live: 'Live Classes',
  video: 'Recorded Videos',
  notes: 'Panel Study Notes',
  pdf: 'Downloadable PDFs',
  topper: 'Topper Guidance',
  test: 'Mock Tests',
  doubt: 'Doubt Sessions',
  pyq: 'Previous Year Papers',
};

export function buildCdnStorageUrl(
  rawFile: string,
  folder: 'top_teacher' | 'course' | 'event' | 'teacher' | 'teachers' | 'timetable' = 'course'
): string {
  const trimmed = rawFile.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) {
    return sanitizeHttpUrl(trimmed);
  }
  const cleaned = trimmed
    .replace(/^\/+/, '')
    .replace(/^storage\/(top_teacher|course|event|teachers?|timetable)\//i, '')
    .replace(/^(top_teacher|course|event|teachers?|timetable)\//i, '');
  const safeFile = cleaned.split(/[?#]/)[0].trim();
  if (!safeFile || safeFile.includes('..') || safeFile.includes('/')) {
    return '';
  }
  return `${CDN_STORAGE_BASE}${folder}/${encodeURIComponent(safeFile)}`;
}

export function parseCourseFeaturesJson(rawFeatures: unknown): string[] {
  let obj: Record<string, unknown> | null = null;
  if (typeof rawFeatures === 'string' && rawFeatures.trim()) {
    try {
      const parsed = JSON.parse(rawFeatures);
      obj = asRecord(parsed);
    } catch {
      return [];
    }
  } else {
    obj = asRecord(rawFeatures);
  }
  if (!obj) return [];

  const entries = Object.entries(obj).sort(([a], [b]) => Number(a) - Number(b));
  const result: string[] = [];
  for (const [, val] of entries) {
    if (typeof val !== 'string' || !val.trim()) continue;
    const key = val.trim().toLowerCase();
    const label =
      FEATURE_LABELS[key] ||
      key.charAt(0).toUpperCase() + key.slice(1);
    if (!result.includes(label)) {
      result.push(label);
    }
  }
  return result;
}

export const DEFAULT_COURSE_TEACHERS = [
  {
    id: '10',
    teacherName: 'ABHISHEK PANDAY SIR',
    teacherPic: '1786104871.jpg',
    aboutUs:
      'Experienced Chemistry Teacher with 6 years of teaching experience, qualified with B.Sc, B.Ed, M.Sc (Chemistry) and CTET.',
  },
  {
    id: '11',
    teacherName: 'Raushan Arya Sir',
    teacherPic: '1786104927.jpg',
    aboutUs: 'Experienced Biology Teacher with 7 years of teaching experience.',
  },
  {
    id: '12',
    teacherName: 'SN SIR',
    teacherPic: '1786104973.jpg',
    aboutUs:
      'Experienced Mathematics Teacher with 10 years of teaching experience, qualified with B.Sc, M.Sc and B.Ed.',
  },
  {
    id: '13',
    teacherName: 'Krishna sir',
    teacherPic: '1786105288.jpg',
    aboutUs: 'Experienced Physics Teacher with 6+ years of teaching experience.',
  },
  {
    id: '14',
    teacherName: 'Archi Ma’am',
    teacherPic: '1786105345.jpg',
    aboutUs: 'Experienced SST Teacher with 3.5 years of teaching experience.',
  },
  {
    id: '15',
    teacherName: 'Shubham Sir',
    teacherPic: '1786105454.jpg',
    aboutUs:
      'Experienced Mathematics Teacher with 5+ years of teaching experience, qualified through various competitive examinations including SSC, Airforce, DDA, IB, KVS and RRB.',
  },
  {
    id: '16',
    teacherName: 'Rajesh Sir',
    teacherPic: '1786105514.jpg',
    aboutUs:
      'Experienced Hindi & Sanskrit Teacher with 6 years of teaching experience (3 years offline and 3 years online).',
  },
  {
    id: '17',
    teacherName: 'Shishupal Sir',
    teacherPic: '1786105663.jpg',
    aboutUs:
      'Experienced Educator with 10+ years of teaching experience, helping students achieve top results through effective teaching and quality study materials.',
  },
];

export function getFallbackCourseInfo(course: Course): import('../types/portal').CourseDetailInfo {
  return {
    courseId: course.id,
    courseName: course.title,
    courseImage: course.image,
    timeTableImg: '',
    strikeoutPrice: course.originalPrice,
    coursePrice: course.price,
    courseDetail: course.description,
    features: course.features,
    introVideoId: course.introVideoId ?? null,
    batchInfoPdf: '',
    isPurchased: false,
    shareLink: course.shareLink,
    plans: [
      {
        coursePackageId: Number(course.id) || 147,
        courseId: Number(course.id) || 92,
        packageOptionId: 3,
        amount: course.price,
        strikeoutAmount: course.originalPrice ?? null,
        fixDate: null,
        packagePlanName: course.price === 0 ? 'FREE' : 'GOLD',
        packageDisplayName: '6 Month',
        packageDay: 180,
      },
    ],
    teachers: DEFAULT_COURSE_TEACHERS,
  };
}

function normalizeCourseInfoResponse(
  raw: unknown,
  fallbackCourseId: string
): import('../types/portal').CourseDetailInfo | null {
  const root = asRecord(raw);
  if (!root) return null;

  const coursesArr = Array.isArray(root.courses) ? root.courses : [];
  const firstCourse = asRecord(coursesArr[0]);
  if (!firstCourse) return null;

  const courseImgField = pickString(firstCourse, ['courseImg', 'courseImage', 'image']);
  const timeTableField = pickString(firstCourse, ['timeTableImg', 'timetableImg']);
  const batchPdfField = pickString(firstCourse, ['batchInfoPdf']);
  const introVideoId =
    pickString(firstCourse, [
      'introVideoId',
      'intro_video_id',
      'videoId',
      'video_id',
      'demoVideoId',
      'demo_video_id',
      'youtubeId',
      'youtube_id',
    ]) || null;
  const rawDetail = pickString(firstCourse, ['courseDetail', 'description']);
  const features = parseCourseFeaturesJson(firstCourse.courseFeatures);

  const plansArr = Array.isArray(root.plans) ? root.plans : [];
  const plans: import('../types/portal').CoursePlan[] = plansArr
    .map(asRecord)
    .filter((p): p is Record<string, unknown> => p !== null)
    .map((p, idx) => ({
      coursePackageId: pickNumber(p, ['coursePackageId', 'id']) ?? idx + 1,
      courseId: pickNumber(p, ['courseId']) ?? (Number(fallbackCourseId) || 0),
      packageOptionId: pickNumber(p, ['packageOptionId']) ?? 1,
      amount: Math.max(0, Math.round(pickNumber(p, ['amount', 'price']) ?? 0)),
      strikeoutAmount: pickNumber(p, ['strikeoutAmount', 'strikeoutPrice']) ?? null,
      fixDate: pickString(p, ['fixDate']) || null,
      packagePlanName: pickString(p, ['packagePlanName', 'planName']) || 'STANDARD',
      packageDisplayName: pickString(p, ['packageDisplayName', 'displayName']) || 'Full Course',
      packageDay: pickNumber(p, ['packageDay', 'days']) ?? 180,
    }));

  const teachersArr = Array.isArray(root.teachers) ? root.teachers : [];
  const teachers: import('../types/portal').CourseTeacher[] = teachersArr
    .map(asRecord)
    .filter((t): t is Record<string, unknown> => t !== null)
    .map((t, idx) => ({
      id: pickString(t, ['id']) || String(idx + 1),
      teacherName: stripHtml(pickString(t, ['teacherName', 'teacher_name', 'name'])) || 'Faculty',
      teacherPic: pickString(t, ['teacherPic', 'teacher_pic', 'teacherImage', 'teacher_image', 'pic', 'photo', 'image']),
      aboutUs: stripHtml(pickString(t, ['aboutUs', 'about_us', 'bio', 'description'])),
    }));

  return {
    courseId: pickString(firstCourse, ['id']) || fallbackCourseId,
    courseName: stripHtml(pickString(firstCourse, ['courseName', 'title'])) || undefined,
    courseImage: courseImgField ? buildCourseImageUrl(courseImgField) : undefined,
    timeTableImg: timeTableField ? buildCourseImageUrl(timeTableField) : '',
    strikeoutPrice: pickNumber(firstCourse, ['strikeoutPrice']),
    coursePrice: pickNumber(firstCourse, ['coursePrice']),
    courseDetail: rawDetail ? stripHtml(rawDetail) : null,
    features,
    introVideoId,
    batchInfoPdf: batchPdfField ? sanitizeHttpUrl(batchPdfField) : '',
    isPurchased: pickBoolean(firstCourse, ['isPurchased', 'is_purchased']),
    shareLink: sanitizeHttpUrl(pickString(firstCourse, ['shareLink'])),
    plans,
    teachers,
  };
}

export interface FetchCourseInfoResult {
  info: import('../types/portal').CourseDetailInfo | null;
  source: 'proxy' | 'direct';
  error?: string;
}

export async function fetchCourseInfoFromApi(
  accessToken: string,
  courseId: string,
  userId: string
): Promise<FetchCourseInfoResult> {
  try {
    const proxyRes = await fetch('/api/course-info', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ courseId, userId }),
    });

    const proxyData = (await proxyRes.json().catch(() => null)) as {
      success?: number;
      code?: string;
      raw?: unknown;
      message?: string;
    } | null;

    if (proxyRes.ok && proxyData?.success === 1 && proxyData.raw !== undefined) {
      return {
        info: normalizeCourseInfoResponse(proxyData.raw, courseId),
        source: 'proxy',
      };
    }

    if (
      proxyData?.code === 'CLOUDFLARE_BLOCKED' ||
      proxyRes.status === 404 ||
      proxyRes.status === 503
    ) {
      try {
        const directPayload = new URLSearchParams({
          courseId,
          userId,
        }).toString();

        const directRes = await fetch(DIRECT_COURSE_INFO_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            model: 'V2312',
            ktxx: '20.0',
            brand: 'vivo',
            ktx: 'co.tm.khansirboardexamt.mod',
            authorization: `Bearer ${accessToken}`,
          },
          body: directPayload,
        });

        const directJson = await directRes.json().catch(() => null);
        if (directRes.ok && directJson) {
          return {
            info: normalizeCourseInfoResponse(directJson, courseId),
            source: 'direct',
          };
        }
      } catch {
        // Direct browser CORS failed; fall through cleanly
      }
    }

    return {
      info: null,
      source: 'proxy',
      error: proxyData?.message || 'Unable to load live course details.',
    };
  } catch {
    return {
      info: null,
      source: 'proxy',
      error: 'Network error while loading course details.',
    };
  }
}

/* -------------------------------------------------------------------------- */
/* Live Classes API (/api/v2/liveClass)                                       */
/* -------------------------------------------------------------------------- */

function inferLiveInstructor(title: string, courseName: string): string {
  const combined = `${title} ${courseName}`;
  const match = combined.match(/([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?\s+(?:Sir|Ma'am|Ma’am|Mam))/);
  if (match && match[1]) {
    return match[1].trim();
  }
  if (/khan\s*sir/i.test(combined)) return 'Khan Sir & Faculty';
  return 'Board Exam By Khan Sir Faculty';
}

function inferLiveStreamLabel(title: string, courseName: string, category: CourseCategory): string {
  const lower = `${title} ${courseName}`.toLowerCase();
  if (category === 'polytechnic') return 'Polytechnic 2027';
  if (category === 'paramedical') return 'Paramedical 2027';
  if (category === 'english') return 'Spoken English';
  if (lower.includes('12th') || lower.includes('class 12')) {
    return lower.includes('arts') ? 'Class 12 · Arts' : 'Class 12';
  }
  if (lower.includes('10th') || lower.includes('class 10')) {
    return 'Class 10 · Board';
  }
  if (lower.includes('d.el.ed') || lower.includes('deled')) return 'D.El.Ed Entrance';
  return 'Board Batch';
}

function extractRawLiveClassList(payload: unknown): Record<string, unknown>[] {
  if (Array.isArray(payload)) {
    return payload.map(asRecord).filter((x): x is Record<string, unknown> => x !== null);
  }
  const root = asRecord(payload);
  if (!root) return [];

  for (const key of ['liveClass', 'liveClasses', 'live_class', 'data', 'items', 'list']) {
    const candidate = root[key];
    if (Array.isArray(candidate)) {
      return candidate
        .map(asRecord)
        .filter((x): x is Record<string, unknown> => x !== null);
    }
  }

  for (const wrapperKey of ['data', 'result', 'response', 'payload']) {
    const nested = asRecord(root[wrapperKey]);
    if (nested) {
      const found = extractRawLiveClassList(nested);
      if (found.length > 0) return found;
    }
  }

  return [];
}

function normalizeSingleLiveClass(
  raw: Record<string, unknown>,
  index: number
): LiveSession | null {
  const title = stripHtml(
    pickString(raw, ['eventName', 'event_name', 'title', 'name'])
  );
  if (!title) return null;

  const id = pickString(raw, ['id', 'eventId', 'event_id']) || `live-${index + 1}`;
  const rawVideoIdCandidate = pickString(raw, ['videoId', 'video_id']);
  const videoId =
    rawVideoIdCandidate && /^\d+$/.test(rawVideoIdCandidate)
      ? rawVideoIdCandidate
      : String(id);
  const courseIds = extractCourseIds(raw);
  const primaryCourseId = courseIds[0] || '';

  const batchLabel =
    stripHtml(pickString(raw, ['courseName', 'course_name', 'batchName', 'batch_name'])) ||
    'Board Exam Batch';

  const eventImgRaw = pickString(raw, ['eventImg', 'event_img', 'image', 'thumbnail']);
  const category = inferCategory(`${title} ${batchLabel}`);
  const fallbackImage = inferFallbackImage(`${title} ${batchLabel}`, category);
  const image = buildEventImageUrl(eventImgRaw) || fallbackImage;

  const videoLink =
    pickString(raw, ['videoLink', 'video_link', 'youtubeId', 'videoId']) || null;
  const videoSourceType = pickNumber(raw, ['videoSourceType', 'video_source_type']);
  const access = pickNumber(raw, ['access']) ?? 1;

  const explicitPurchased = pickOptionalBoolean(raw, [
    'isPurchased',
    'is_purchased',
    'isPurchase',
    'is_purchase',
    'purchased',
    'isEnrolled',
    'is_enrolled',
    'enrolled',
    'hasAccess',
    'has_access',
    'isUnlocked',
    'is_unlocked',
  ]);
  const explicitLocked = pickOptionalBoolean(raw, ['isLocked', 'is_locked', 'locked']);
  const isPurchased =
    explicitPurchased !== undefined
      ? explicitPurchased
      : explicitLocked !== undefined
        ? !explicitLocked
        : false;

  return {
    id: String(id),
    title,
    batchLabel,
    courseId: primaryCourseId,
    courseIds: courseIds.length > 0 ? courseIds : undefined,
    instructor: inferLiveInstructor(title, batchLabel),
    streamLabel: inferLiveStreamLabel(title, batchLabel, category),
    isLiveNow: true,
    scheduleLabel: isPurchased ? 'Live · Unlocked' : 'Live Session',
    image,
    fallbackImage,
    imageAlt: title,
    videoId,
    videoLink,
    videoSourceType,
    access,
    isPurchased,
    topicNotes: [],
  };
}

export interface FetchLiveClassesResult {
  sessions: LiveSession[];
  purchasedCourseIds: string[];
  source: 'proxy' | 'direct';
  error?: string;
  cloudflareBlocked?: boolean;
}

export async function fetchLiveClassesFromApi(
  accessToken: string,
  userId: string
): Promise<FetchLiveClassesResult> {
  const cleanUserId = userId.trim();

  const parseRawPayload = (
    raw: unknown,
    source: 'proxy' | 'direct'
  ): FetchLiveClassesResult => {
    const rawItems = extractRawLiveClassList(raw);
    const seenIds = new Set<string>();
    const sessions = rawItems
      .map((item, idx) => normalizeSingleLiveClass(item, idx))
      .filter((item): item is LiveSession => item !== null)
      .map((session, idx) => {
        if (!seenIds.has(session.id)) {
          seenIds.add(session.id);
          return session;
        }
        const uniqueId = `${session.id}-${idx + 1}`;
        seenIds.add(uniqueId);
        return { ...session, id: uniqueId };
      });

    const purchasedSet = new Set<string>();
    for (const s of sessions) {
      if (s.isPurchased) {
        const ids =
          s.courseIds && s.courseIds.length > 0
            ? s.courseIds
            : s.courseId
              ? [s.courseId]
              : [];
        if (ids.length === 1) {
          purchasedSet.add(ids[0]);
        }
      }
    }

    return {
      sessions,
      purchasedCourseIds: Array.from(purchasedSet),
      source,
    };
  };

  if (!accessToken || !cleanUserId) {
    return {
      sessions: [],
      purchasedCourseIds: [],
      source: 'proxy',
      error: 'Missing user session for live classes.',
    };
  }

  try {
    const proxyRes = await fetch('/api/live-class', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ userId: cleanUserId }),
    });

    const proxyData = (await proxyRes.json().catch(() => null)) as {
      success?: number;
      code?: string;
      raw?: unknown;
      message?: string;
    } | null;

    if (proxyRes.ok && proxyData?.success === 1 && proxyData.raw !== undefined) {
      return parseRawPayload(proxyData.raw, 'proxy');
    }

    if (
      proxyData?.code === 'CLOUDFLARE_BLOCKED' ||
      proxyRes.status === 404 ||
      proxyRes.status === 503
    ) {
      try {
        const directPayload = new URLSearchParams({
          userId: cleanUserId,
        }).toString();

        const directRes = await fetch(DIRECT_LIVE_CLASS_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            model: 'V2312',
            ktxx: '30.0',
            brand: 'vivo',
            ktx: 'co.tm.khansirboardexams',
            authorization: `Bearer ${accessToken}`,
          },
          body: directPayload,
        });

        const directJson = await directRes.json().catch(() => null);
        if (directRes.ok && directJson) {
          return parseRawPayload(directJson, 'direct');
        }
      } catch {
        // Direct browser CORS failed; fall through cleanly
      }

      return {
        sessions: [],
        purchasedCourseIds: [],
        source: 'proxy',
        cloudflareBlocked: true,
        error:
          proxyData?.message ||
          'Live class API is blocked on non-India preview servers (Cloudflare 403). Deploy to Vercel (Mumbai region) to load live classes.',
      };
    }

    return {
      sessions: [],
      purchasedCourseIds: [],
      source: 'proxy',
      error: proxyData?.message || 'Unable to load live classes right now.',
    };
  } catch {
    return {
      sessions: [],
      purchasedCourseIds: [],
      source: 'proxy',
      error: 'Network error while fetching live classes.',
    };
  }
}

export interface SentLiveComment {
  id: string;
  userId: string;
  name: string;
  videoId: string;
  message: string;
  createdAt: string;
}

export interface SendLiveCommentResult {
  ok: boolean;
  comment?: SentLiveComment;
  source: 'proxy' | 'direct';
  retryAfterSeconds?: number;
  error?: string;
  cloudflareBlocked?: boolean;
}

function normalizeSendCommentPayload(
  raw: unknown,
  fallback: { userId: string; name: string; videoId: string; message: string }
): { ok: boolean; comment?: SentLiveComment; error?: string } {
  const root = asRecord(raw);
  if (!root) {
    return { ok: false, error: 'Invalid response from live comment server.' };
  }

  const successVal = root.success;
  const isOk =
    successVal === 1 ||
    successVal === true ||
    successVal === '1' ||
    String(root.status || '').toLowerCase() === 'success';

  if (!isOk) {
    const errMsg =
      pickString(root, ['message', 'error']) || 'Could not send your question.';
    return { ok: false, error: errMsg };
  }

  const commentObj = asRecord(root.comment) ?? asRecord(root.data) ?? {};
  const id =
    pickString(commentObj, ['id', 'commentId', 'comment_id']) ||
    `cmt_${Date.now()}`;
  const userId =
    pickString(commentObj, ['userId', 'user_id']) || fallback.userId;
  const name =
    stripHtml(pickString(commentObj, ['name', 'userName', 'user_name'])) ||
    fallback.name;
  const videoId =
    pickString(commentObj, ['videoId', 'video_id']) || fallback.videoId;
  const message =
    stripHtml(pickString(commentObj, ['message', 'comment', 'text'])) ||
    fallback.message;
  const createdAt =
    pickString(commentObj, ['createdAt', 'created_at']) || '';

  return {
    ok: true,
    comment: {
      id,
      userId,
      name,
      videoId,
      message,
      createdAt,
    },
  };
}

export async function sendLiveCommentToApi(params: {
  accessToken: string;
  userId: string;
  name: string;
  videoId: string;
  message: string;
}): Promise<SendLiveCommentResult> {
  const cleanToken = params.accessToken.trim().replace(/^bearer\s+/i, '').trim();
  const cleanUserId = params.userId.trim();
  const cleanName = params.name.trim() || 'Student';
  const cleanVideoId = params.videoId.trim();
  const cleanMessage = params.message.trim().slice(0, 300);

  if (!cleanToken || !cleanUserId || !cleanVideoId || !cleanMessage) {
    return {
      ok: false,
      source: 'proxy',
      error: 'Missing required fields to send your question.',
    };
  }

  const fallbackMeta = {
    userId: cleanUserId,
    name: cleanName,
    videoId: cleanVideoId,
    message: cleanMessage,
  };

  try {
    const proxyRes = await fetch('/api/live-class', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${cleanToken}`,
      },
      body: JSON.stringify({
        action: 'sendComment',
        userId: cleanUserId,
        name: cleanName,
        videoId: cleanVideoId,
        message: cleanMessage,
      }),
    });

    const proxyData = (await proxyRes.json().catch(() => null)) as {
      success?: number;
      code?: string;
      raw?: unknown;
      retryAfterSeconds?: number;
      message?: string;
    } | null;

    if (proxyRes.status === 429 || proxyData?.code === 'RATE_LIMITED') {
      return {
        ok: false,
        source: 'proxy',
        retryAfterSeconds: proxyData?.retryAfterSeconds ?? 3,
        error:
          proxyData?.message ||
          'Please wait 3 seconds before sending your next question.',
      };
    }

    if (proxyRes.ok && proxyData?.success === 1 && proxyData.raw !== undefined) {
      const normalized = normalizeSendCommentPayload(proxyData.raw, fallbackMeta);
      return {
        ok: normalized.ok,
        comment: normalized.comment,
        source: 'proxy',
        error: normalized.error,
      };
    }

    if (
      proxyData?.code === 'CLOUDFLARE_BLOCKED' ||
      proxyRes.status === 404 ||
      proxyRes.status === 503
    ) {
      try {
        const directPayload = new URLSearchParams({
          userId: cleanUserId,
          name: cleanName,
          videoId: cleanVideoId,
          message: cleanMessage,
        }).toString();

        const directRes = await fetch(DIRECT_SEND_COMMENT_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            model: 'V2312',
            ktxx: '30.0',
            brand: 'vivo',
            ktx: 'co.tm.khansirboardexams',
            authorization: `Bearer ${cleanToken}`,
          },
          body: directPayload,
        });

        const directJson = await directRes.json().catch(() => null);
        if (directRes.ok && directJson) {
          const normalized = normalizeSendCommentPayload(directJson, fallbackMeta);
          return {
            ok: normalized.ok,
            comment: normalized.comment,
            source: 'direct',
            error: normalized.error,
          };
        }
      } catch {
        // Direct browser CORS failed; fall through cleanly
      }

      return {
        ok: false,
        source: 'proxy',
        cloudflareBlocked: true,
        error:
          proxyData?.message ||
          'Live comment API is blocked on non-India preview servers (Cloudflare 403).',
      };
    }

    return {
      ok: false,
      source: 'proxy',
      error: proxyData?.message || 'Unable to send your question right now.',
    };
  } catch {
    return {
      ok: false,
      source: 'proxy',
      error: 'Network error while sending your question.',
    };
  }
}
