import { Course, MixedContentItem } from '../types/portal';

const DIRECT_CATEGORY_MIXED_URL =
  'https://kgsapialpha.khansirboardexams.com/api/v2/';

export const VIDEO_IMAGE_CDN_BASE =
  'https://cdn.learncentre.tech/kgs10thapinews3.khansirboardexams.com/storage/video/';

export const CATEGORY_IMAGE_CDN_BASE =
  'https://cdn.learncentre.tech/kgs10thapinews3.khansirboardexams.com/storage/category/';

export const PDF_FILE_CDN_BASE =
  'https://cdn.learncentre.tech/kgs10thapinews3.khansirboardexams.com/storage/pdf/';

export interface FetchCategoryMixedResult {
  items: MixedContentItem[];
  source: 'proxy' | 'direct';
  error?: string;
  cloudflareBlocked?: boolean;
}

function asRecord(val: unknown): Record<string, unknown> | null {
  return val && typeof val === 'object' && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : null;
}

function pickText(obj: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
    if (typeof val === 'number' && Number.isFinite(val)) {
      return String(Math.trunc(val));
    }
  }
  return '';
}

function pickNum(obj: Record<string, unknown>, keys: string[]): number | undefined {
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === 'number' && Number.isFinite(val)) {
      return val;
    }
    if (typeof val === 'string' && val.trim() !== '') {
      const n = Number(val.trim());
      if (Number.isFinite(n)) return n;
    }
  }
  return undefined;
}

function pickBool(obj: Record<string, unknown>, keys: string[]): boolean {
  for (const key of keys) {
    const val = obj[key];
    if (val === true || val === 1 || val === '1' || val === 'true') {
      return true;
    }
  }
  return false;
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

function buildStorageAssetUrl(
  rawVal: string,
  base: string,
  stripFolderPattern: RegExp
): string {
  const trimmed = rawVal.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) {
    return sanitizeHttpUrl(trimmed);
  }
  const cleaned = trimmed
    .replace(/^\/+/, '')
    .replace(/^public\//i, '')
    .replace(stripFolderPattern, '');
  const noQuery = cleaned.split(/[?#]/)[0].trim();
  if (!noQuery || noQuery.includes('..')) return '';
  const safeFile = noQuery.includes('/')
    ? noQuery.slice(noQuery.lastIndexOf('/') + 1).trim()
    : noQuery;
  if (!safeFile) return '';
  return `${base}${encodeURIComponent(safeFile)}`;
}

export function buildVideoImageUrl(rawImg: string): string {
  return buildStorageAssetUrl(
    rawImg,
    VIDEO_IMAGE_CDN_BASE,
    /^(?:storage\/)?(?:video|course|event)\//i
  );
}

export function buildCategoryImageUrl(rawImg: string): string {
  return buildStorageAssetUrl(
    rawImg,
    CATEGORY_IMAGE_CDN_BASE,
    /^(?:storage\/)?(?:category|course)\//i
  );
}

export function buildPdfFileUrl(rawPdf: string): string {
  return buildStorageAssetUrl(
    rawPdf,
    PDF_FILE_CDN_BASE,
    /^(?:storage\/)?(?:pdf|pdfs)\//i
  );
}

interface RawMixedEntry {
  record: Record<string, unknown>;
  hintType?: string;
}

function extractMixedItemsRaw(payload: unknown): RawMixedEntry[] {
  if (Array.isArray(payload)) {
    return payload
      .map(asRecord)
      .filter((x): x is Record<string, unknown> => x !== null)
      .map((record) => ({ record }));
  }
  const root = asRecord(payload);
  if (!root) return [];

  const checkedKeys = new Set<string>();

  // Primary KGS composite array (only return immediately if non-empty)
  for (const primaryKey of [
    'mixedContentItems',
    'mixed_content_items',
    'mixedItems',
    'contentItems',
    'items',
    'contents',
    'list',
  ]) {
    checkedKeys.add(primaryKey);
    const candidate = root[primaryKey];
    if (Array.isArray(candidate) && candidate.length > 0) {
      const records = candidate
        .map(asRecord)
        .filter((x): x is Record<string, unknown> => x !== null)
        .map((record) => ({ record }));
      if (records.length > 0) return records;
    }
  }

  // Separate typed arrays fallback (some folders return categories/videos/pdfs/tests separately)
  const typedKeys: { key: string; hintType: string }[] = [
    { key: 'categories', hintType: 'category' },
    { key: 'subCategories', hintType: 'category' },
    { key: 'sub_categories', hintType: 'category' },
    { key: 'folders', hintType: 'category' },
    { key: 'videos', hintType: 'video' },
    { key: 'videoList', hintType: 'video' },
    { key: 'liveVideos', hintType: 'video' },
    { key: 'pdfs', hintType: 'pdf' },
    { key: 'pdfList', hintType: 'pdf' },
    { key: 'notes', hintType: 'pdf' },
    { key: 'tests', hintType: 'test' },
    { key: 'quizzes', hintType: 'quiz' },
    { key: 'ebooks', hintType: 'ebook' },
  ];

  const combined: RawMixedEntry[] = [];
  for (const { key, hintType } of typedKeys) {
    checkedKeys.add(key);
    const arr = root[key];
    if (Array.isArray(arr)) {
      for (const el of arr) {
        const rec = asRecord(el);
        if (rec) combined.push({ record: rec, hintType });
      }
    }
  }
  if (combined.length > 0) {
    return combined;
  }

  // Check nested wrappers (e.g. root.data.mixedContentItems)
  for (const wrapperKey of ['data', 'result', 'response', 'payload']) {
    checkedKeys.add(wrapperKey);
    const nested = root[wrapperKey];
    if (nested) {
      const found = extractMixedItemsRaw(nested);
      if (found.length > 0) return found;
    }
  }

  // Final catch-all: inspect any remaining unknown array-of-objects key so new API sections still display
  const unknownEntries: RawMixedEntry[] = [];
  for (const [key, value] of Object.entries(root)) {
    if (checkedKeys.has(key) || !Array.isArray(value) || value.length === 0) continue;
    for (const el of value) {
      const rec = asRecord(el);
      if (rec) unknownEntries.push({ record: rec, hintType: key });
    }
  }
  if (unknownEntries.length > 0) {
    return unknownEntries;
  }

  return [];
}

function extractReadableFields(obj: Record<string, unknown>): Record<string, string> {
  const skipKeys = new Set([
    'status',
    'access',
    'position',
    'unifiedPosition',
    'isPurchased',
    'courseId',
    'parentId',
    'downloadMode',
    'videoSourceType',
  ]);
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (skipKeys.has(k)) continue;
    if (typeof v === 'string' && v.trim()) {
      out[k] = v.trim();
    } else if (typeof v === 'number' && Number.isFinite(v)) {
      out[k] = String(v);
    }
  }
  return out;
}

function pickFallbackTitle(obj: Record<string, unknown>, fallback: string): string {
  const direct = pickText(obj, [
    'title',
    'name',
    'categoryName',
    'category_name',
    'videoName',
    'video_name',
    'pdfTitle',
    'pdf_title',
    'testName',
    'test_name',
    'testTitle',
    'test_title',
    'quizName',
    'quizTitle',
    'eventName',
    'event_name',
    'heading',
    'label',
    'subject',
    'fileName',
    'pdfFile',
  ]);
  if (direct) return direct;

  // Fallback to first readable non-id string field so no item is ever hidden
  for (const [k, v] of Object.entries(obj)) {
    if (
      typeof v === 'string' &&
      v.trim().length > 1 &&
      !['id', 'courseId', 'parentId', 'status', 'access', 'position', 'type', 'contentType'].includes(k)
    ) {
      return v.trim();
    }
  }
  return fallback;
}

function normalizeMixedItems(rawPayload: unknown, fallbackCourseId: string): MixedContentItem[] {
  const rawList = extractMixedItemsRaw(rawPayload);
  const entries: { item: MixedContentItem; sortPos: number; origIdx: number }[] = [];

  for (let i = 0; i < rawList.length; i++) {
    const { record: outer, hintType } = rawList[i];
    const inner = asRecord(outer.data) ?? outer;
    const rawType = (
      pickText(outer, ['type', 'contentType', 'content_type']) ||
      pickText(inner, ['contentType', 'content_type', 'type']) ||
      hintType ||
      ''
    ).toLowerCase();

    const unifiedPosition =
      pickNum(outer, ['unifiedPosition', 'unified_position']) ??
      pickNum(outer, ['position']) ??
      pickNum(inner, ['position']) ??
      i + 1;
    const isPurchased =
      pickBool(outer, ['isPurchased', 'is_purchased']) ||
      pickBool(inner, ['isPurchased', 'is_purchased']);
    const courseId =
      pickText(outer, ['courseId', 'course_id']) ||
      pickText(inner, ['courseId', 'course_id']) ||
      fallbackCourseId;

    const hasVideoFields = Boolean(
      pickText(inner, ['videoLink', 'video_link', 'videoName', 'video_name', 'youtubeId', 'videoUrl'])
    );
    const hasPdfFields = Boolean(
      pickText(inner, ['pdfFile', 'pdf_file', 'pdfTitle', 'pdf_title', 'pdfUrl'])
    );
    const hasCategoryFields = Boolean(
      pickText(inner, ['categoryName', 'category_name', 'folderName', 'chapterName'])
    );

    const isCategory =
      rawType === 'category' ||
      rawType === 'folder' ||
      rawType === 'subcategory' ||
      rawType === 'sub_category' ||
      rawType.includes('category') ||
      rawType.includes('folder') ||
      (!rawType && hasCategoryFields && !hasVideoFields && !hasPdfFields);

    const isVideo =
      !isCategory &&
      (rawType === 'video' ||
        rawType.includes('video') ||
        rawType.includes('live') ||
        rawType === 'recorded' ||
        rawType === 'lecture' ||
        (!rawType && hasVideoFields));

    const isPdf =
      !isCategory &&
      !isVideo &&
      (rawType === 'pdf' ||
        rawType.includes('pdf') ||
        rawType === 'notes' ||
        rawType === 'note' ||
        rawType === 'dpp' ||
        (!rawType && hasPdfFields));

    if (isCategory) {
      const id = pickText(inner, ['id', 'categoryId', 'category_id']) || `cat-${i + 1}`;
      const name = pickFallbackTitle(inner, `Folder #${id}`);
      const parentId = pickText(inner, ['parentId', 'parent_id']);
      const itemsCount = Math.max(
        0,
        Math.round(pickNum(inner, ['items', 'itemCount', 'totalItems', 'count']) ?? 0)
      );
      const image = buildCategoryImageUrl(
        pickText(inner, ['categoryImage', 'category_image', 'image', 'icon'])
      );

      entries.push({
        item: {
          type: 'category',
          id,
          courseId,
          parentId,
          name,
          image,
          itemsCount,
          position: unifiedPosition,
          isPurchased,
        },
        sortPos: unifiedPosition,
        origIdx: i,
      });
    } else if (isVideo) {
      const id = pickText(inner, ['id', 'videoId', 'video_id']) || `vid-${i + 1}`;
      const title = pickFallbackTitle(inner, `Video Lecture #${id}`);
      const image = buildVideoImageUrl(
        pickText(inner, ['videoImg', 'video_img', 'eventImg', 'thumbnail', 'image'])
      );
      const videoLink =
        pickText(inner, ['videoLink', 'video_link', 'youtubeId', 'videoUrl', 'url', 'link']) || null;
      const videoSourceType = pickNum(inner, ['videoSourceType', 'video_source_type']);
      const access = pickNum(inner, ['access']) ?? 1;
      const cvmId = pickText(inner, ['cvmId', 'cvm_id']) || undefined;

      entries.push({
        item: {
          type: 'video',
          id,
          courseId,
          title,
          image,
          videoLink,
          videoSourceType,
          access,
          position: unifiedPosition,
          isPurchased,
          cvmId,
        },
        sortPos: unifiedPosition,
        origIdx: i,
      });
    } else if (isPdf) {
      const id = pickText(inner, ['id', 'pdfId', 'pdf_id']) || `pdf-${i + 1}`;
      const title = pickFallbackTitle(inner, `Panel PDF #${id}`);
      const pdfFile = pickText(inner, ['pdfFile', 'pdf_file', 'file', 'fileUrl', 'url']);
      const pdfUrl = buildPdfFileUrl(pdfFile);
      const categoryId = pickText(inner, ['categoryId', 'category_id']) || undefined;
      const downloadMode = pickNum(inner, ['downloadMode', 'download_mode']);
      const access = pickNum(inner, ['access']) ?? 1;
      const cpmId = pickText(inner, ['cpmId', 'cpm_id']) || undefined;

      entries.push({
        item: {
          type: 'pdf',
          id,
          courseId,
          categoryId,
          title,
          pdfFile,
          pdfUrl,
          downloadMode,
          access,
          position: unifiedPosition,
          isPurchased,
          cpmId,
        },
        sortPos: unifiedPosition,
        origIdx: i,
      });
    } else {
      // Catch-all: ANY new/unidentified item type (test, quiz, assignment, link, audio, etc.)
      // is kept in the list as 'other' so folder data is ALWAYS shown instead of dropped.
      const id = pickText(inner, ['id', 'itemId', 'testId', 'quizId']) || `item-${i + 1}`;
      const title = pickFallbackTitle(
        inner,
        rawType ? `${rawType.toUpperCase()} #${id}` : `Unidentified Item #${id}`
      );
      const subtitleParts: string[] = [];
      const desc = pickText(inner, ['description', 'subtitle', 'message', 'instructions', 'duration']);
      if (desc) subtitleParts.push(desc);
      const qCount = pickText(inner, ['totalQuestions', 'questionsCount', 'questions']);
      if (qCount) subtitleParts.push(`${qCount} Questions`);
      const marks = pickText(inner, ['totalMarks', 'marks']);
      if (marks) subtitleParts.push(`${marks} Marks`);

      const rawImg = pickText(inner, ['image', 'img', 'thumbnail', 'testImg', 'icon']);
      const image = rawImg ? buildVideoImageUrl(rawImg) : undefined;
      const rawUrl = pickText(inner, ['url', 'link', 'actionUrl', 'testUrl', 'fileUrl', 'pdfFile']);
      const actionUrl = /^https?:\/\//i.test(rawUrl)
        ? sanitizeHttpUrl(rawUrl)
        : rawUrl.toLowerCase().endsWith('.pdf')
          ? buildPdfFileUrl(rawUrl)
          : undefined;

      entries.push({
        item: {
          type: 'other',
          id,
          courseId,
          rawType: rawType || 'unidentified',
          title,
          subtitle: subtitleParts.join(' · ') || undefined,
          image,
          actionUrl: actionUrl || undefined,
          position: unifiedPosition,
          isPurchased,
          rawFields: extractReadableFields(inner),
        },
        sortPos: unifiedPosition,
        origIdx: i,
      });
    }
  }

  entries.sort((a, b) =>
    a.sortPos !== b.sortPos ? a.sortPos - b.sortPos : a.origIdx - b.origIdx
  );

  return entries.map((e) => e.item);
}

export async function fetchCategoryMixedFromApi(
  accessToken: string,
  courseId: string,
  userId: string,
  categoryId = ''
): Promise<FetchCategoryMixedResult> {
  const cleanToken = accessToken.trim().replace(/^bearer\s+/i, '').trim();
  const cleanCourseId = courseId.trim();
  const cleanUserId = userId.trim();
  const cleanCategoryId = categoryId.trim();

  if (!cleanToken || !cleanCourseId || !cleanUserId) {
    return {
      items: [],
      source: 'proxy',
      error: 'Missing login session token or course details. Please login again.',
    };
  }

  try {
    const proxyRes = await fetch('/api/category-mixed', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${cleanToken}`,
      },
      body: JSON.stringify({
        courseId: cleanCourseId,
        userId: cleanUserId,
        categoryId: cleanCategoryId,
      }),
    });

    const proxyData = (await proxyRes.json().catch(() => null)) as {
      success?: number;
      code?: string;
      raw?: unknown;
      message?: string;
    } | null;

    if (proxyRes.ok && proxyData?.success === 1 && proxyData.raw !== undefined) {
      const normalized = normalizeMixedItems(proxyData.raw, cleanCourseId);
      const rawObj = asRecord(proxyData.raw);
      if (normalized.length === 0 && rawObj && (rawObj.success === 0 || rawObj.success === '0')) {
        const upstreamMsg = pickText(rawObj, ['message', 'msg', 'error']);
        return {
          items: [],
          source: 'proxy',
          error: upstreamMsg || 'Could not load items for this folder.',
        };
      }
      return {
        items: normalized,
        source: 'proxy',
      };
    }

    const shouldTryDirect =
      proxyData === null ||
      proxyData?.code === 'CLOUDFLARE_BLOCKED' ||
      proxyRes.status === 404 ||
      proxyRes.status >= 500;

    if (shouldTryDirect) {
      try {
        const directPayload = new URLSearchParams({
          tag: 'getCategoryMixed',
          courseId: cleanCourseId,
          userId: cleanUserId,
          categoryId: cleanCategoryId,
        }).toString();

        const directRes = await fetch(DIRECT_CATEGORY_MIXED_URL, {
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
          const normalized = normalizeMixedItems(directJson, cleanCourseId);
          const rawObj = asRecord(directJson);
          if (
            normalized.length === 0 &&
            rawObj &&
            (rawObj.success === 0 || rawObj.success === '0')
          ) {
            const upstreamMsg = pickText(rawObj, ['message', 'msg', 'error']);
            return {
              items: [],
              source: 'direct',
              error: upstreamMsg || 'Could not load items for this folder.',
            };
          }
          return {
            items: normalized,
            source: 'direct',
          };
        }
      } catch {
        // Direct browser CORS failed; fall through cleanly
      }

      if (proxyData?.code === 'CLOUDFLARE_BLOCKED' || proxyRes.status === 503) {
        return {
          items: [],
          source: 'proxy',
          cloudflareBlocked: true,
          error:
            proxyData?.message ||
            'Playlist API is blocked on non-India preview servers (Cloudflare 403). Deploy to Vercel (Mumbai region) to load live playlist content.',
        };
      }
    }

    return {
      items: [],
      source: 'proxy',
      error:
        proxyData?.message ||
        `Unable to load playlist content (HTTP ${proxyRes.status}).`,
    };
  } catch {
    return {
      items: [],
      source: 'proxy',
      error: 'Network error while fetching playlist content.',
    };
  }
}

/* -------------------------------------------------------------------------- */
/* Real Seeded Composite Tree (Fallback when Cloudflare blocks preview host)  */
/* -------------------------------------------------------------------------- */

const COURSE_77_TREE: Record<string, MixedContentItem[]> = {
  '': [
    {
      type: 'category',
      id: '9426',
      courseId: '77',
      parentId: '',
      name: 'Physics',
      image: '',
      itemsCount: 9,
      position: 1,
      isPurchased: true,
    },
    {
      type: 'category',
      id: '9427',
      courseId: '77',
      parentId: '',
      name: 'Chemistry',
      image: '',
      itemsCount: 8,
      position: 2,
      isPurchased: true,
    },
    {
      type: 'category',
      id: '9428',
      courseId: '77',
      parentId: '',
      name: 'Maths',
      image: '',
      itemsCount: 5,
      position: 3,
      isPurchased: true,
    },
  ],
  '9426': [
    {
      type: 'category',
      id: '9430',
      courseId: '77',
      parentId: '9426',
      name: 'मापन (Measurement)',
      image: '',
      itemsCount: 17,
      position: 1,
      isPurchased: true,
    },
    {
      type: 'category',
      id: '9787',
      courseId: '77',
      parentId: '9426',
      name: 'गति (Motion)',
      image: '',
      itemsCount: 0,
      position: 2,
      isPurchased: true,
    },
    {
      type: 'category',
      id: '10605',
      courseId: '77',
      parentId: '9426',
      name: 'Ch-3 | बल तथा गति के नियम',
      image: '',
      itemsCount: 0,
      position: 3,
      isPurchased: true,
    },
    {
      type: 'category',
      id: '11296',
      courseId: '77',
      parentId: '9426',
      name: 'Work, Energy & Power',
      image: '',
      itemsCount: 0,
      position: 4,
      isPurchased: true,
    },
    {
      type: 'category',
      id: '11846',
      courseId: '77',
      parentId: '9426',
      name: 'Ch-5 Gravitation',
      image: '',
      itemsCount: 0,
      position: 5,
      isPurchased: true,
    },
    {
      type: 'category',
      id: '11946',
      courseId: '77',
      parentId: '9426',
      name: 'Ch-6 Hydrostatics',
      image: '',
      itemsCount: 0,
      position: 6,
      isPurchased: true,
    },
    {
      type: 'category',
      id: '12107',
      courseId: '77',
      parentId: '9426',
      name: 'Chapter-7 Heat, temperature & Thermodynamics',
      image: '',
      itemsCount: 0,
      position: 7,
      isPurchased: true,
    },
    {
      type: 'category',
      id: '12339',
      courseId: '77',
      parentId: '9426',
      name: 'Ch-8 Kinetic theory of matter',
      image: '',
      itemsCount: 0,
      position: 8,
      isPurchased: true,
    },
    {
      type: 'category',
      id: '12688',
      courseId: '77',
      parentId: '9426',
      name: 'Periodic Motion and Wave Motion (आवर्ती गति एवं तरंग गति)',
      image: '',
      itemsCount: 0,
      position: 9,
      isPurchased: true,
    },
  ],
  '9430': [
    {
      type: 'video',
      id: '25607',
      courseId: '77',
      title: 'Polytechnic 2027 | मापन (Measurement) | Lec-01',
      image: buildVideoImageUrl('2929ea58e328c739630149f002a05f04.jpeg'),
      videoLink: 'KBWrCdZkkZg',
      videoSourceType: 200,
      access: 1,
      position: 1,
      isPurchased: true,
      cvmId: '26548',
    },
    {
      type: 'pdf',
      id: '22157',
      courseId: '77',
      categoryId: '9430',
      title: 'Polytechnic 2027 | मापन (Measurement) | Lec-01 | Panel PDF',
      pdfFile: '3f29a03e9775924fc1642bba2a777867.pdf',
      pdfUrl: buildPdfFileUrl('3f29a03e9775924fc1642bba2a777867.pdf'),
      downloadMode: 1,
      access: 1,
      position: 2,
      isPurchased: true,
      cpmId: '29668',
    },
    {
      type: 'video',
      id: '25703',
      courseId: '77',
      title: 'Polytechnic 2027 | मापन (Measurement) | Lec-02',
      image: buildVideoImageUrl('2929ea58e328c739630149f002a05f04.jpeg'),
      videoLink: 'z_Y2njLTyBE',
      videoSourceType: 200,
      access: 1,
      position: 3,
      isPurchased: true,
      cvmId: '26644',
    },
    {
      type: 'pdf',
      id: '22220',
      courseId: '77',
      categoryId: '9430',
      title: 'Polytechnic 2027 | मापन (Measurement) | Lec-02 | Panel PDF',
      pdfFile: '950286545167bc02aac61b00809bbbb2.pdf',
      pdfUrl: buildPdfFileUrl('950286545167bc02aac61b00809bbbb2.pdf'),
      downloadMode: 1,
      access: 1,
      position: 4,
      isPurchased: true,
      cpmId: '29790',
    },
    {
      type: 'video',
      id: '25781',
      courseId: '77',
      title: 'Polytechnic 2027 | मापन (Measurement) | Lec-03',
      image: buildVideoImageUrl('bc981c3e2675792a85f1a95f5c946766.jpeg'),
      videoLink: '1EdDHDCr8JE',
      videoSourceType: 200,
      access: 1,
      position: 5,
      isPurchased: true,
      cvmId: '26729',
    },
    {
      type: 'pdf',
      id: '22290',
      courseId: '77',
      categoryId: '9430',
      title: 'Polytechnic 2027 | मापन (Measurement) | Lec-03 | Panel PDF',
      pdfFile: '22d6cf50e8743a84b61d6bca1de573eb.pdf',
      pdfUrl: buildPdfFileUrl('22d6cf50e8743a84b61d6bca1de573eb.pdf'),
      downloadMode: 1,
      access: 1,
      position: 6,
      isPurchased: true,
      cpmId: '29894',
    },
    {
      type: 'video',
      id: '25825',
      courseId: '77',
      title: 'Polytechnic 2027 | मापन (Measurement) | Lec-04',
      image: buildVideoImageUrl('792ea580f668ae96297563a2f8416070.jpeg'),
      videoLink: 'OF-E1REeZF4',
      videoSourceType: 200,
      access: 1,
      position: 7,
      isPurchased: true,
      cvmId: '26773',
    },
    {
      type: 'pdf',
      id: '22325',
      courseId: '77',
      categoryId: '9430',
      title: 'Polytechnic 2027 | मापन (Measurement) | Lec-04 | Panel PDF',
      pdfFile: '49c9b2afcbb771e9f2bde8f52e2ce1cb.pdf',
      pdfUrl: buildPdfFileUrl('49c9b2afcbb771e9f2bde8f52e2ce1cb.pdf'),
      downloadMode: 1,
      access: 1,
      position: 8,
      isPurchased: true,
      cpmId: '29928',
    },
    {
      type: 'video',
      id: '25871',
      courseId: '77',
      title: 'Polytechnic 2027 | मापन (Measurement) | Lec-05',
      image: buildVideoImageUrl('70d9cbae04330f74f23ccd90bb84bdab.jpeg'),
      videoLink: '1wmGs0bgxRA',
      videoSourceType: 200,
      access: 1,
      position: 9,
      isPurchased: true,
      cvmId: '26822',
    },
    {
      type: 'pdf',
      id: '22396',
      courseId: '77',
      categoryId: '9430',
      title: 'Polytechnic 2027 | मापन (Measurement) | Lec-05 | Panel PDF',
      pdfFile: 'ef5735cdf3a1b502c2907850cfa522fb.pdf',
      pdfUrl: buildPdfFileUrl('ef5735cdf3a1b502c2907850cfa522fb.pdf'),
      downloadMode: 1,
      access: 1,
      position: 10,
      isPurchased: true,
      cpmId: '30006',
    },
    {
      type: 'video',
      id: '25911',
      courseId: '77',
      title: 'Polytechnic 2027 | मापन (Measurement) | Lec-06',
      image: buildVideoImageUrl('20faeedc0ed60544e0d7a33d5c6e0494.jpeg'),
      videoLink: 'NN_geOIaxks',
      videoSourceType: 200,
      access: 1,
      position: 11,
      isPurchased: true,
      cvmId: '26864',
    },
    {
      type: 'pdf',
      id: '22455',
      courseId: '77',
      categoryId: '9430',
      title: 'Polytechnic 2027 | मापन (Measurement) | Lec-06 | Panel PDF',
      pdfFile: 'b5a0b9e83ef779ee1ed4f7cbb27d77cd.pdf',
      pdfUrl: buildPdfFileUrl('b5a0b9e83ef779ee1ed4f7cbb27d77cd.pdf'),
      downloadMode: 1,
      access: 1,
      position: 12,
      isPurchased: true,
      cpmId: '30088',
    },
    {
      type: 'video',
      id: '26025',
      courseId: '77',
      title: 'Polytechnic 2027 | मापन (Measurement) | Lec-07',
      image: buildVideoImageUrl('12eedf8ed515070924a1283929180b4e.jpeg'),
      videoLink: 'xD1pGcTWxb4',
      videoSourceType: 200,
      access: 1,
      position: 13,
      isPurchased: true,
      cvmId: '26993',
    },
    {
      type: 'pdf',
      id: '22560',
      courseId: '77',
      categoryId: '9430',
      title: 'Polytechnic 2027 | मापन (Measurement) | Lec-07 | Panel PDF',
      pdfFile: 'ee36d4f521f2c12d7b6c16196c9a8cc2.pdf',
      pdfUrl: buildPdfFileUrl('ee36d4f521f2c12d7b6c16196c9a8cc2.pdf'),
      downloadMode: 1,
      access: 1,
      position: 14,
      isPurchased: true,
      cpmId: '30306',
    },
    {
      type: 'video',
      id: '26145',
      courseId: '77',
      title: 'Polytechnic 2027 | मापन (Measurement) | Lec-08',
      image: buildVideoImageUrl('48b90a5360dc0e3c5050d0a6109fb429.jpeg'),
      videoLink: 'iKqAFDXpI9k',
      videoSourceType: 200,
      access: 1,
      position: 15,
      isPurchased: true,
      cvmId: '27119',
    },
    {
      type: 'video',
      id: '26292',
      courseId: '77',
      title: 'Polytechnic 2027 | मापन (Measurement) | Lec-09',
      image: buildVideoImageUrl('f3f3b2afa0e8f35e1b47e06b0458521e.jpeg'),
      videoLink: 'KScT86MFZWE',
      videoSourceType: 200,
      access: 1,
      position: 16,
      isPurchased: true,
      cvmId: '27271',
    },
    {
      type: 'pdf',
      id: '22626',
      courseId: '77',
      categoryId: '9430',
      title: 'Polytechnic 2027 | मापन (Measurement) | Lec-09 | Panel PDF',
      pdfFile: 'daa6098a9132a36548f85c3daf46861c.pdf',
      pdfUrl: buildPdfFileUrl('daa6098a9132a36548f85c3daf46861c.pdf'),
      downloadMode: 1,
      access: 1,
      position: 17,
      isPurchased: true,
      cpmId: '30542',
    },
  ],
  '9427': [
    {
      type: 'category',
      id: '9427-ch1',
      courseId: '77',
      parentId: '9427',
      name: 'Ch-05 | अम्ल, भस्म एवं लवण (Acids, Bases & Salts)',
      image: '',
      itemsCount: 2,
      position: 1,
      isPurchased: true,
    },
    {
      type: 'category',
      id: '9427-ch2',
      courseId: '77',
      parentId: '9427',
      name: 'परमाणु संरचना (Atomic Structure)',
      image: '',
      itemsCount: 2,
      position: 2,
      isPurchased: true,
    },
  ],
  '9428': [
    {
      type: 'category',
      id: '9428-ch1',
      courseId: '77',
      parentId: '9428',
      name: 'घातांक एवं करणी (Surds & Indices)',
      image: '',
      itemsCount: 2,
      position: 1,
      isPurchased: true,
    },
    {
      type: 'category',
      id: '9428-ch2',
      courseId: '77',
      parentId: '9428',
      name: 'त्रिकोणमिति (Trigonometry)',
      image: '',
      itemsCount: 2,
      position: 2,
      isPurchased: true,
    },
  ],
};

export function getFallbackMixedItems(
  course: Course,
  categoryId = ''
): MixedContentItem[] {
  const cleanCat = categoryId.trim();

  if (course.id === '77') {
    if (COURSE_77_TREE[cleanCat]) {
      return COURSE_77_TREE[cleanCat];
    }
    if (cleanCat === '12688') {
      return [
        {
          type: 'video',
          id: '333',
          courseId: course.id,
          title: 'Polytechnic 2027 | सेतु बैच | Physics | Ch-9 | Periodic motion & wave motion | Lec-1',
          image: '',
          videoLink: 'ZFiOais_agM',
          videoSourceType: 200,
          access: 1,
          position: 1,
          isPurchased: true,
        },
      ];
    }
    if (cleanCat === '9427-ch1') {
      return [
        {
          type: 'video',
          id: '334',
          courseId: course.id,
          title: 'Polytechnic 2027 | सेतु बैच | Science | Ch-05 | अम्ल, भस्म एवं लवण | Lec-9',
          image: '',
          videoLink: 'dxeCVvhTnt8',
          videoSourceType: 200,
          access: 1,
          position: 1,
          isPurchased: true,
        },
      ];
    }
    if (cleanCat === '9428-ch1') {
      return [
        {
          type: 'video',
          id: '332',
          courseId: course.id,
          title: 'Polytechnic 2027 | Math | घातांक एवं करणी | Lec-05',
          image: '',
          videoLink: '8SYtrJ8ddrA',
          videoSourceType: 200,
          access: 1,
          position: 1,
          isPurchased: true,
        },
      ];
    }
  }

  // Generic composite fallback for any other course
  if (!cleanCat) {
    const isEnglish = course.category === 'english';
    const isParamedical = course.category === 'paramedical';
    return [
      {
        type: 'category',
        id: `${course.id}-sub-1`,
        courseId: course.id,
        parentId: '',
        name: isEnglish ? 'Spoken English' : isParamedical ? 'Biology & GK' : 'Science',
        image: '',
        itemsCount: 2,
        position: 1,
        isPurchased: true,
      },
      {
        type: 'category',
        id: `${course.id}-sub-2`,
        courseId: course.id,
        parentId: '',
        name: isEnglish ? 'Grammar & Vocabulary' : isParamedical ? 'Chemistry' : 'Mathematics',
        image: '',
        itemsCount: 2,
        position: 2,
        isPurchased: true,
      },
      {
        type: 'category',
        id: `${course.id}-sub-3`,
        courseId: course.id,
        parentId: '',
        name: isEnglish ? 'Daily Practice Drills' : 'Hindi & Model Tests',
        image: '',
        itemsCount: 1,
        position: 3,
        isPurchased: true,
      },
    ];
  }

  // Return course lectures as mixed video + pdf fallback for any opened subfolder
  const fallbackLectures: MixedContentItem[] = [];
  course.lectures.forEach((lec, idx) => {
    fallbackLectures.push({
      type: 'video',
      id: lec.id,
      courseId: course.id,
      title: lec.title,
      image: '',
      videoLink: lec.youtubeId || course.introVideoId || null,
      videoSourceType: 200,
      access: 1,
      position: idx * 2 + 1,
      isPurchased: true,
    });
    if (lec.hasPanelPdf) {
      fallbackLectures.push({
        type: 'pdf',
        id: `${lec.id}-pdf`,
        courseId: course.id,
        categoryId: cleanCat,
        title: `${lec.title} | Panel PDF`,
        pdfFile: '',
        pdfUrl: '',
        downloadMode: 1,
        access: 1,
        position: idx * 2 + 2,
        isPurchased: true,
      });
    }
  });

  return fallbackLectures;
}
