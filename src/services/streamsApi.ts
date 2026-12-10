import { ActiveStreamInfo, StreamItem, SuperStreamGroup } from '../types/portal';

export const STREAM_IMAGE_CDN_BASE =
  'https://cdn.learncentre.tech/kgs10thapinews3.khansirboardexams.com/storage/stream/';

const DIRECT_SUPER_STREAM_URL =
  'https://kgsapialpha.khansirboardexams.com/api/v2/superStream';
const DIRECT_SAVE_STREAM_URL =
  'https://kgsapialpha.khansirboardexams.com/api/v2/saveStream';
const DIRECT_CHECK_STREAM_URL =
  'https://kgsapialpha.khansirboardexams.com/api/v2/checkStream';

function asRecord(val: unknown): Record<string, unknown> | null {
  return val && typeof val === 'object' && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : null;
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

function pickString(obj: Record<string, unknown>, keys: string[]): string {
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

function pickSelectedFlag(obj: Record<string, unknown>): boolean {
  const val = obj.isSelected ?? obj.is_selected ?? obj.selected;
  if (val === true || val === 1) return true;
  if (typeof val === 'string') {
    const norm = val.trim().toLowerCase();
    return norm === '1' || norm === 'true' || norm === 'yes';
  }
  return false;
}

export function buildStreamImageUrl(rawImage: string): string {
  const trimmed = rawImage.trim();
  if (!trimmed) return '';

  if (/^https?:\/\//i.test(trimmed)) {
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

  const cleaned = trimmed
    .replace(/^\/+/, '')
    .replace(/^public\//i, '')
    .replace(/^storage\/stream\//i, '')
    .replace(/^stream\//i, '')
    .split(/[?#]/)[0]
    .trim();

  if (!cleaned || cleaned.includes('..') || cleaned.includes('/')) {
    return '';
  }

  return `${STREAM_IMAGE_CDN_BASE}${encodeURIComponent(cleaned)}`;
}

function makeStream(
  id: string,
  streamName: string,
  description: string,
  streamImage: string,
  isSelected = false
): StreamItem {
  return {
    id,
    streamName,
    description,
    streamImage,
    imageUrl: buildStreamImageUrl(streamImage),
    isSelected,
  };
}

export const FALLBACK_SUPER_STREAMS: SuperStreamGroup[] = [
  {
    id: '2',
    superStreamName: '9th',
    isSelected: false,
    streams: [
      makeStream('2', 'Bihar Board', 'Bihar Board', '0a6d09cee2f6b3e901e3a532ef4a7e9c.jpg'),
      makeStream('3', 'UP Board', 'UP Board', '30665fd92c328fe0e259a83479808b4d.jpg'),
      makeStream('4', 'Jharkhand Board', 'JAC Board', '33025668dbe9dbce35fac9dfb34776ad.jpg'),
      makeStream('5', 'MP Board', 'MP Board', 'a191fa2f26751c84a370de1df0ad2541.jpg'),
      makeStream('6', 'Rajasthan Board', 'Rajasthan Board', '0e1adedc2c3241fd218ea9204ae0d17f.jpg'),
      makeStream('7', 'Haryana Board', 'Haryana Board', 'af92a8259bcedb4b55693ace8a0aedd0.jpg'),
      makeStream('8', 'Uttarakhand Board', 'UK Board', 'fbe6e0702a4ed88f873316600a4e5cd5.jpg'),
      makeStream('9', 'Chhattisgarh Board', 'Chhattisgarh Board', '86f209c62ddfc5acbebbed748f6c419d.jpg'),
    ],
  },
  {
    id: '3',
    superStreamName: '10th',
    isSelected: false,
    streams: [
      makeStream('10', 'Bihar Board', 'Bihar Board', '4760dd2e2723f922c47f956892b75435.jpg', true),
      makeStream('11', 'UP Board', 'UP Board', '821c910a6af4a310dea41ea62ea62052.jpg'),
      makeStream('12', 'Jharkhand Board', 'JAC Board', '074c7fab30d4100a74875a2d49598c40.jpg'),
      makeStream('13', 'MP Board', 'MP Board', 'de6e5b3cd47f0f77c80a82b45d23e78a.jpg'),
      makeStream('14', 'Rajasthan Board', 'Rajasthan Board', '6f25fb2e7d728fc40a38c5bf1f65f19e.jpg'),
      makeStream('15', 'Haryana Board', 'Haryana Board', '4caa89102e3d671d4ce6fcc44a8eb04b.jpg'),
      makeStream('16', 'Uttarakhand Board', 'UK Board', 'ed4d021861f1c2e1dc4bf0a4c0db6eb9.jpg'),
      makeStream('17', 'Chhattisgarh Board', 'Chhattisgarh Board', '49c447b0d1b1bdc23691b069c2dcb808.jpg'),
    ],
  },
  {
    id: '4',
    superStreamName: '11th',
    isSelected: false,
    streams: [
      makeStream('18', 'Bihar Board', 'Bihar Board', '429c088b53dd964921f0e6ebdcb2bad0.jpg'),
      makeStream('19', 'UP Board', 'UP Board', '35d710e2fb10055f307f228be8f0adbe.jpg'),
      makeStream('20', 'Jharkhand Board', 'JAC Board', 'd762129f345c8bc02ece28ac22f8fea6.jpg'),
      makeStream('21', 'MP Board', 'MP Board', 'fbdc5eab65e41b026ce85b2ab5986e50.jpg'),
      makeStream('22', 'Rajasthan Board', 'Rajasthan Board', '1d9189cf8f51fddadbb4a3fe268f5e72.jpg'),
      makeStream('23', 'Haryana Board', 'Haryana Board', 'cf46e4a6d86c75e6aef55b29f94e9031.jpg'),
      makeStream('24', 'Uttarakhand Board', 'UK Board', 'a2fe68010a2ee1fd21c78a8e3485df0c.jpg'),
      makeStream('25', 'Chhattisgarh Board', 'Chhattisgarh Board', '926c0c3d2236058605d6e89ef1cbf253.jpg'),
    ],
  },
  {
    id: '5',
    superStreamName: '12th',
    isSelected: false,
    streams: [
      makeStream('26', 'Bihar Board', 'Bihar Board', 'e15e4fa642dbb9452645340b79838ca5.jpg'),
      makeStream('27', 'UP Board', 'UP Board', 'cf9549aa952d161633d3756dcf0b1818.jpg'),
      makeStream('28', 'Jharkhand Board', 'JAC Board', '309f338158ef84e48ed24c865d4c3e4e.jpg'),
      makeStream('29', 'MP Board', 'MP Board', '585664f8ceb9d01ddd3885d8b8cc12df.jpg'),
      makeStream('30', 'Rajasthan Board', 'Rajasthan Board', 'b85f3ae239a0342bb3998f15c6892c8e.jpg'),
      makeStream('31', 'Haryana Board', 'Haryana Board', '78e5c636efd903b2f2115c233f89d029.jpg'),
      makeStream('32', 'Uttarakhand Board', 'UK Board', 'a8d30650dd019748f4f4d5d3d6aa0fe9.jpg'),
      makeStream('33', 'Chhattisgarh Board', 'Chhattisgarh Board', 'e3acaa22328429febb58cf6dbb41043c.jpg'),
    ],
  },
  {
    id: '6',
    superStreamName: 'Spoken',
    isSelected: false,
    streams: [
      makeStream('34', 'Spoken English', 'Spoken', '7db87ade313bcfa1b2b308282cf5f003.png'),
    ],
  },
  {
    id: '7',
    superStreamName: 'Polytechnic',
    isSelected: false,
    streams: [
      makeStream('35', 'Bihar And Jharkhand', 'Bihar And Jharkhand', '8937d9bb5b06353e28dc69dfef3d2df1.png'),
    ],
  },
  {
    id: '8',
    superStreamName: 'Paramedical',
    isSelected: false,
    streams: [
      makeStream('36', 'All Board', 'Paramedical Entrance', '792515ed84dd266d54ae4cef5d1906c1.jpeg'),
    ],
  },
  {
    id: '9',
    superStreamName: 'Entrance Exam',
    isSelected: false,
    streams: [
      makeStream('37', 'Gov. Entrance Exam', 'Gov. Entrance Exam', 'd275fab5d8444afc28cd84e2971e16c0.png'),
    ],
  },
];

function extractRawSuperStreams(payload: unknown): Record<string, unknown>[] {
  if (Array.isArray(payload)) {
    return payload.map(asRecord).filter((x): x is Record<string, unknown> => x !== null);
  }
  const root = asRecord(payload);
  if (!root) return [];

  for (const key of ['superStreams', 'super_streams', 'streams', 'data', 'items']) {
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
      const found = extractRawSuperStreams(nested);
      if (found.length > 0) return found;
    }
  }

  return [];
}

function normalizeSuperStreamsPayload(raw: unknown): {
  superStreams: SuperStreamGroup[];
  selectedStreamId?: string;
} {
  const rawGroups = extractRawSuperStreams(raw);
  let selectedStreamId: string | undefined;

  const superStreams: SuperStreamGroup[] = [];

  rawGroups.forEach((groupObj, gIdx) => {
    const groupId =
      pickString(groupObj, ['id', 'superStreamId', 'super_stream_id']) ||
      `super-${gIdx + 1}`;
    const superStreamName =
      stripHtml(
        pickString(groupObj, ['superStreamName', 'super_stream_name', 'name', 'title'])
      ) || `Category ${gIdx + 1}`;
    const groupSelected = pickSelectedFlag(groupObj);

    const rawStreamsArr = Array.isArray(groupObj.streams)
      ? groupObj.streams
      : Array.isArray(groupObj.items)
        ? groupObj.items
        : [];

    const streams: StreamItem[] = [];
    rawStreamsArr.forEach((entry, sIdx) => {
      const rec = asRecord(entry);
      if (!rec) return;
      const streamId =
        pickString(rec, ['id', 'streamId', 'stream_id']) || `${groupId}-${sIdx + 1}`;
      const streamName = stripHtml(
        pickString(rec, ['streamName', 'stream_name', 'name', 'title'])
      );
      if (!streamName) return;
      const description =
        stripHtml(pickString(rec, ['description', 'desc', 'subTitle', 'subtitle'])) ||
        streamName;
      const streamImage = pickString(rec, [
        'streamImage',
        'stream_image',
        'image',
        'icon',
      ]);
      const isSelected = pickSelectedFlag(rec);
      if (isSelected && !selectedStreamId) {
        selectedStreamId = streamId;
      }

      streams.push({
        id: streamId,
        streamName,
        description,
        streamImage,
        imageUrl: buildStreamImageUrl(streamImage),
        isSelected,
      });
    });

    if (streams.length > 0) {
      superStreams.push({
        id: groupId,
        superStreamName,
        isSelected: groupSelected,
        streams,
      });
    }
  });

  return { superStreams, selectedStreamId };
}

export interface FetchSuperStreamsResult {
  superStreams: SuperStreamGroup[];
  selectedStreamId?: string;
  source: 'proxy' | 'direct';
  error?: string;
  cloudflareBlocked?: boolean;
}

export async function fetchSuperStreamsFromApi(
  accessToken: string,
  userId: string
): Promise<FetchSuperStreamsResult> {
  const cleanToken = accessToken.trim().replace(/^bearer\s+/i, '').trim();
  const cleanUserId = userId.trim();

  if (!cleanToken || !cleanUserId) {
    return {
      superStreams: [],
      source: 'proxy',
      error: 'Missing login session for streams.',
    };
  }

  try {
    const proxyRes = await fetch('/api/super-stream', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${cleanToken}`,
      },
      body: JSON.stringify({ action: 'list', userId: cleanUserId }),
    });

    const proxyData = (await proxyRes.json().catch(() => null)) as {
      success?: number;
      code?: string;
      raw?: unknown;
      message?: string;
    } | null;

    if (proxyRes.ok && proxyData?.success === 1 && proxyData.raw !== undefined) {
      const normalized = normalizeSuperStreamsPayload(proxyData.raw);
      return {
        superStreams: normalized.superStreams,
        selectedStreamId: normalized.selectedStreamId,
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
          userId: cleanUserId,
        }).toString();

        const directRes = await fetch(DIRECT_SUPER_STREAM_URL, {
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
          const normalized = normalizeSuperStreamsPayload(directJson);
          return {
            superStreams: normalized.superStreams,
            selectedStreamId: normalized.selectedStreamId,
            source: 'direct',
          };
        }
      } catch {
        // Direct browser CORS failed; fall through cleanly
      }

      return {
        superStreams: [],
        source: 'proxy',
        cloudflareBlocked: true,
        error:
          proxyData?.message ||
          'Streams API is blocked on non-India preview servers (Cloudflare 403).',
      };
    }

    return {
      superStreams: [],
      source: 'proxy',
      error: proxyData?.message || 'Unable to load streams right now.',
    };
  } catch {
    return {
      superStreams: [],
      source: 'proxy',
      error: 'Network error while fetching streams.',
    };
  }
}

export function formatStreamTargetBoard(
  superStreamName: string,
  streamName: string
): string {
  const cleanSuper = superStreamName.trim();
  const cleanStream = streamName.trim();
  if (!cleanSuper) return cleanStream;
  if (!cleanStream) return cleanSuper;
  if (/^\d+(st|nd|rd|th)$/i.test(cleanSuper)) {
    return `${cleanStream} · Class ${cleanSuper.replace(/(st|nd|rd|th)$/i, '')}`;
  }
  if (cleanStream.toLowerCase().includes(cleanSuper.toLowerCase())) {
    return cleanStream;
  }
  return `${cleanSuper} · ${cleanStream}`;
}

export function findMatchingStreamInGroups(
  groups: SuperStreamGroup[],
  target: {
    streamId?: string;
    superStreamName?: string;
    streamName?: string;
  }
): { group: SuperStreamGroup; stream: StreamItem } | null {
  const cleanId = target.streamId?.trim();
  if (cleanId) {
    for (const group of groups) {
      const found = group.streams.find((s) => s.id === cleanId);
      if (found) return { group, stream: found };
    }
  }

  const normSuper = target.superStreamName?.trim().toLowerCase() || '';
  const normStream = target.streamName?.trim().toLowerCase() || '';
  if (!normStream) return null;

  if (normSuper) {
    for (const group of groups) {
      if (group.superStreamName.trim().toLowerCase() === normSuper) {
        const exact = group.streams.find(
          (s) => s.streamName.trim().toLowerCase() === normStream
        );
        if (exact) return { group, stream: exact };
      }
    }
  }

  for (const group of groups) {
    const fallback = group.streams.find(
      (s) => s.streamName.trim().toLowerCase() === normStream
    );
    if (fallback) return { group, stream: fallback };
  }

  return null;
}

export interface SaveStreamResult {
  ok: boolean;
  streamId?: string;
  medium?: 'Hindi' | 'English';
  source: 'proxy' | 'direct';
  error?: string;
  cloudflareBlocked?: boolean;
}

function normalizeSaveStreamResponse(raw: unknown): {
  ok: boolean;
  streamId?: string;
  medium?: 'Hindi' | 'English';
  error?: string;
} {
  const root = asRecord(raw);
  if (!root) return { ok: false, error: 'Invalid save stream response.' };
  const successVal = root.success;
  const isOk =
    successVal === 1 ||
    successVal === true ||
    successVal === '1' ||
    String(root.status || '').toLowerCase() === 'success';

  const data = asRecord(root.data);
  const streamId = data
    ? pickString(data, ['streamId', 'stream_id', 'id'])
    : pickString(root, ['streamId', 'stream_id']);
  const rawMedium = data
    ? pickString(data, ['medium', 'language'])
    : pickString(root, ['medium', 'language']);
  const medium: 'Hindi' | 'English' | undefined =
    rawMedium.toLowerCase() === 'english'
      ? 'English'
      : rawMedium.toLowerCase() === 'hindi'
        ? 'Hindi'
        : undefined;

  if (!isOk) {
    const errMsg = pickString(root, ['message', 'error']) || 'Could not save stream.';
    return { ok: false, error: errMsg };
  }

  return { ok: true, streamId: streamId || undefined, medium };
}

export async function saveStreamToApi(
  accessToken: string,
  userId: string,
  streamId: string,
  medium: 'Hindi' | 'English' = 'Hindi'
): Promise<SaveStreamResult> {
  const cleanToken = accessToken.trim().replace(/^bearer\s+/i, '').trim();
  const cleanUserId = userId.trim();
  const cleanStreamId = streamId.trim();
  const cleanMedium: 'Hindi' | 'English' =
    medium === 'English' ? 'English' : 'Hindi';

  if (!cleanToken || !cleanUserId || !cleanStreamId) {
    return {
      ok: false,
      source: 'proxy',
      error: 'Missing login session or stream ID.',
    };
  }

  try {
    const proxyRes = await fetch('/api/super-stream', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${cleanToken}`,
      },
      body: JSON.stringify({
        action: 'save',
        userId: cleanUserId,
        streamId: cleanStreamId,
        medium: cleanMedium,
      }),
    });

    const proxyData = (await proxyRes.json().catch(() => null)) as {
      success?: number;
      code?: string;
      raw?: unknown;
      message?: string;
    } | null;

    if (proxyRes.ok && proxyData?.success === 1 && proxyData.raw !== undefined) {
      const normalized = normalizeSaveStreamResponse(proxyData.raw);
      return {
        ok: normalized.ok,
        streamId: normalized.streamId || cleanStreamId,
        medium: normalized.medium || cleanMedium,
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
          streamId: cleanStreamId,
          medium: cleanMedium,
        }).toString();

        const directRes = await fetch(DIRECT_SAVE_STREAM_URL, {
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
          const normalized = normalizeSaveStreamResponse(directJson);
          return {
            ok: normalized.ok,
            streamId: normalized.streamId || cleanStreamId,
            medium: normalized.medium || cleanMedium,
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
          'Save stream API is blocked on non-India preview servers (Cloudflare 403).',
      };
    }

    return {
      ok: false,
      source: 'proxy',
      error: proxyData?.message || 'Unable to save stream right now.',
    };
  } catch {
    return {
      ok: false,
      source: 'proxy',
      error: 'Network error while saving stream.',
    };
  }
}

export interface CheckStreamResult {
  stream: ActiveStreamInfo | null;
  source: 'proxy' | 'direct';
  error?: string;
  cloudflareBlocked?: boolean;
}

function normalizeCheckStreamPayload(raw: unknown): ActiveStreamInfo | null {
  const root = asRecord(raw);
  if (!root) return null;

  const dataNode = asRecord(root.data) ?? root;
  const superStreamName = stripHtml(
    pickString(dataNode, ['superStreamName', 'super_stream_name']) ||
      pickString(root, ['superStreamName', 'super_stream_name'])
  );
  const streamName = stripHtml(
    pickString(dataNode, ['streamName', 'stream_name', 'name']) ||
      pickString(root, ['streamName', 'stream_name', 'name'])
  );
  const streamImage =
    pickString(dataNode, ['streamImage', 'stream_image', 'image']) ||
    pickString(root, ['streamImage', 'stream_image', 'image']);
  const streamId =
    pickString(dataNode, ['streamId', 'stream_id', 'id']) ||
    pickString(root, ['streamId', 'stream_id']);
  const rawMedium =
    pickString(dataNode, ['medium', 'language']) ||
    pickString(root, ['medium', 'language']);
  const medium: 'Hindi' | 'English' | undefined =
    rawMedium.toLowerCase() === 'english'
      ? 'English'
      : rawMedium.toLowerCase() === 'hindi'
        ? 'Hindi'
        : undefined;

  if (!superStreamName && !streamName) {
    return null;
  }

  return {
    streamId: streamId || undefined,
    superStreamName,
    streamName,
    streamImage,
    imageUrl: buildStreamImageUrl(streamImage),
    medium,
  };
}

export async function checkStreamFromApi(
  accessToken: string,
  userId: string
): Promise<CheckStreamResult> {
  const cleanToken = accessToken.trim().replace(/^bearer\s+/i, '').trim();
  const cleanUserId = userId.trim();

  if (!cleanToken || !cleanUserId) {
    return {
      stream: null,
      source: 'proxy',
      error: 'Missing login session to check stream.',
    };
  }

  try {
    const proxyRes = await fetch('/api/super-stream', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${cleanToken}`,
      },
      body: JSON.stringify({ action: 'check', userId: cleanUserId }),
    });

    const proxyData = (await proxyRes.json().catch(() => null)) as {
      success?: number;
      code?: string;
      raw?: unknown;
      message?: string;
    } | null;

    if (proxyRes.ok && proxyData?.success === 1 && proxyData.raw !== undefined) {
      return {
        stream: normalizeCheckStreamPayload(proxyData.raw),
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
          userId: cleanUserId,
        }).toString();

        const directRes = await fetch(DIRECT_CHECK_STREAM_URL, {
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
          return {
            stream: normalizeCheckStreamPayload(directJson),
            source: 'direct',
          };
        }
      } catch {
        // Direct browser CORS failed; fall through cleanly
      }

      return {
        stream: null,
        source: 'proxy',
        cloudflareBlocked: true,
        error:
          proxyData?.message ||
          'Check stream API is blocked on non-India preview servers (Cloudflare 403).',
      };
    }

    return {
      stream: null,
      source: 'proxy',
      error: proxyData?.message || 'Unable to check active stream right now.',
    };
  } catch {
    return {
      stream: null,
      source: 'proxy',
      error: 'Network error while checking active stream.',
    };
  }
}
