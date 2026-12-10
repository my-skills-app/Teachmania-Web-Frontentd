import { NavPage, NotificationItem } from '../types/portal';

const DIRECT_NOTIFICATIONS_URL =
  'https://kgsapialpha.khansirboardexams.com/api/v2/';

export interface FetchNotificationsResult {
  notifications: NotificationItem[];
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

function sanitizeImageUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.toString();
      }
    } catch {
      return '';
    }
  }
  return '';
}

export function formatNotificationTime(createdAt: string): string {
  const trimmed = createdAt.trim();
  if (!trimmed) return 'Just now';

  const isoCandidate = trimmed.includes('T') ? trimmed : trimmed.replace(' ', 'T');
  const parsed = new Date(isoCandidate);
  if (Number.isNaN(parsed.getTime())) {
    return trimmed;
  }

  const diffMs = Date.now() - parsed.getTime();
  if (diffMs >= 0 && diffMs < 60 * 60 * 1000) {
    const mins = Math.max(1, Math.floor(diffMs / 60000));
    return `${mins}m ago`;
  }
  if (diffMs >= 0 && diffMs < 24 * 60 * 60 * 1000) {
    const hrs = Math.floor(diffMs / (60 * 60 * 1000));
    return `${hrs}h ago`;
  }

  const day = parsed.getDate();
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
  const month = months[parsed.getMonth()] || '';
  const hours24 = parsed.getHours();
  const minutes = String(parsed.getMinutes()).padStart(2, '0');
  const ampm = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 || 12;

  return `${day} ${month} · ${hours12}:${minutes} ${ampm}`;
}

function inferNotificationKindAndTarget(
  actionUrl: string,
  title: string,
  message: string
): { kind: 'pdf' | 'live' | 'general'; targetPage: NavPage } {
  const lowerAction = actionUrl.toLowerCase();
  const lowerText = `${title} ${message}`.toLowerCase();

  if (lowerAction.startsWith('live_event:') || lowerText.includes('live now') || lowerText.includes('watch live')) {
    return { kind: 'live', targetPage: 'live-classes' };
  }
  if (lowerAction.startsWith('pdf:') || lowerText.includes('new pdf') || lowerText.includes('panel pdf')) {
    return { kind: 'pdf', targetPage: 'notes' };
  }
  return { kind: 'general', targetPage: 'all-courses' };
}

function extractRawNotificationList(payload: unknown): Record<string, unknown>[] {
  if (Array.isArray(payload)) {
    return payload.map(asRecord).filter((x): x is Record<string, unknown> => x !== null);
  }
  const root = asRecord(payload);
  if (!root) return [];

  for (const key of ['notifications', 'notification', 'data', 'items', 'list']) {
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
      const found = extractRawNotificationList(nested);
      if (found.length > 0) return found;
    }
  }

  return [];
}

function normalizeNotificationsPayload(raw: unknown): NotificationItem[] {
  const items = extractRawNotificationList(raw);
  const normalized: NotificationItem[] = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const title = pickText(item, ['title', 'heading', 'subject']);
    const body = pickText(item, ['message', 'body', 'description', 'text']);
    if (!title && !body) continue;

    const id = pickText(item, ['id', 'notificationId', 'notification_id']) || `notif-${i + 1}`;
    const actionUrl = pickText(item, ['actionUrl', 'action_url', 'action']);
    const imageUrl = sanitizeImageUrl(pickText(item, ['imageUrl', 'image_url', 'image']));
    const createdAt = pickText(item, ['createdAt', 'created_at', 'date', 'time']);
    const { kind, targetPage } = inferNotificationKindAndTarget(actionUrl, title, body);

    normalized.push({
      id: String(id),
      title: title || 'New Update',
      body: body || title,
      timeAgo: formatNotificationTime(createdAt),
      unread: i < 8,
      targetPage,
      actionUrl: actionUrl || undefined,
      imageUrl: imageUrl || undefined,
      createdAt: createdAt || undefined,
      kind,
    });
  }

  return normalized;
}

export async function fetchNotificationsFromApi(
  accessToken: string,
  userId: string
): Promise<FetchNotificationsResult> {
  const cleanUserId = userId.trim();
  if (!accessToken || !cleanUserId) {
    return {
      notifications: [],
      source: 'proxy',
      error: 'Missing user session for notifications.',
    };
  }

  try {
    const proxyRes = await fetch('/api/notifications', {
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
      return {
        notifications: normalizeNotificationsPayload(proxyData.raw),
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
          tag: 'getNotifications',
          userId: cleanUserId,
        }).toString();

        const directRes = await fetch(DIRECT_NOTIFICATIONS_URL, {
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
          return {
            notifications: normalizeNotificationsPayload(directJson),
            source: 'direct',
          };
        }
      } catch {
        // Direct browser CORS failed; fall through cleanly
      }

      return {
        notifications: [],
        source: 'proxy',
        cloudflareBlocked: true,
        error:
          proxyData?.message ||
          'Notifications API is blocked on non-India preview servers (Cloudflare 403). Deploy to Vercel (Mumbai region) to load live notifications.',
      };
    }

    return {
      notifications: [],
      source: 'proxy',
      error: proxyData?.message || 'Unable to load notifications right now.',
    };
  } catch {
    return {
      notifications: [],
      source: 'proxy',
      error: 'Network error while fetching notifications.',
    };
  }
}
