const DIRECT_PROFILE_URL =
  'https://kgsapialpha.khansirboardexams.com/api/v2/';

export interface ApiProfileUser {
  userId: string;
  name: string;
  email: string;
  mobile: string;
  city: string;
  state: string;
  userPic: string;
}

export interface FetchProfileResult {
  user: ApiProfileUser | null;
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

function sanitizeAvatarUrl(raw: string): string {
  const trimmed = raw.trim();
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
  return '';
}

function normalizeProfilePayload(raw: unknown): ApiProfileUser | null {
  const root = asRecord(raw);
  if (!root) return null;

  const userObj = asRecord(root.user) ?? asRecord(root.data) ?? root;
  const userId = pickText(userObj, ['userId', 'user_id', 'id']);
  const name = pickText(userObj, ['name', 'fullName', 'full_name']);
  const email = pickText(userObj, ['email']);
  const mobile = pickText(userObj, ['mobile', 'phone']);
  const city = pickText(userObj, ['city']);
  const state = pickText(userObj, ['state']);
  const userPic = sanitizeAvatarUrl(pickText(userObj, ['userPic', 'user_pic', 'avatar']));

  if (!userId && !name && !email && !mobile) {
    return null;
  }

  return {
    userId,
    name,
    email,
    mobile,
    city,
    state,
    userPic,
  };
}

export async function fetchProfileFromApi(
  accessToken: string,
  userId: string
): Promise<FetchProfileResult> {
  const cleanUserId = userId.trim();
  if (!accessToken || !cleanUserId) {
    return {
      user: null,
      source: 'proxy',
      error: 'Missing user session for profile lookup.',
    };
  }

  try {
    const proxyRes = await fetch('/api/profile', {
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
      const user = normalizeProfilePayload(proxyData.raw);
      return {
        user,
        source: 'proxy',
        error: user ? undefined : 'Profile data was empty.',
      };
    }

    if (
      proxyData?.code === 'CLOUDFLARE_BLOCKED' ||
      proxyRes.status === 404 ||
      proxyRes.status === 503
    ) {
      try {
        const directPayload = new URLSearchParams({
          tag: 'getProfile',
          userId: cleanUserId,
        }).toString();

        const directRes = await fetch(DIRECT_PROFILE_URL, {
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
          const user = normalizeProfilePayload(directJson);
          return {
            user,
            source: 'direct',
            error: user ? undefined : 'Profile data was empty.',
          };
        }
      } catch {
        // Direct browser CORS failed; fall through cleanly
      }

      return {
        user: null,
        source: 'proxy',
        cloudflareBlocked: true,
        error:
          proxyData?.message ||
          'Profile API is blocked on non-India preview servers (Cloudflare 403). Deploy to Vercel (Mumbai region) to load live profile.',
      };
    }

    return {
      user: null,
      source: 'proxy',
      error: proxyData?.message || 'Unable to load profile right now.',
    };
  } catch {
    return {
      user: null,
      source: 'proxy',
      error: 'Network error while loading profile.',
    };
  }
}
