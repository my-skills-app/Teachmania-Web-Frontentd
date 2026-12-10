import type { IncomingMessage, ServerResponse } from 'node:http';

const KGS_LIVE_ENDPOINTS = {
  list: 'https://kgsapialpha.khansirboardexams.com/api/v2/liveClass',
  sendComment: 'https://kgsapialpha.khansirboardexams.com/api/v2/sendComment',
} as const;

type LiveAction = keyof typeof KGS_LIVE_ENDPOINTS;

const MAX_BODY_BYTES = 16384;
const MAX_MESSAGE_LENGTH = 300;
const MAX_NAME_LENGTH = 80;
const COMMENT_COOLDOWN_MS = 3000;

// In-memory per-(userId, videoId) cooldown tracker for live comments
const lastCommentByUserVideo = new Map<string, number>();

export interface KgsLiveClassProxyResult {
  status: number;
  body: Record<string, unknown>;
}

function sanitizeId(value: unknown): string {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(Math.trunc(value));
  }
  if (typeof value === 'string') {
    const cleaned = value.trim().replace(/[^a-zA-Z0-9_-]/g, '');
    if (cleaned.length > 0 && cleaned.length <= 24) {
      return cleaned;
    }
  }
  return '';
}

function sanitizeAction(value: unknown): LiveAction {
  if (value === 'sendComment' || value === 'list') {
    return value;
  }
  return 'list';
}

function sanitizePlainText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function extractBearerToken(
  headers: IncomingMessage['headers']
): string {
  const authHeader = headers.authorization ?? headers['Authorization'];
  const raw = Array.isArray(authHeader) ? authHeader[0] : authHeader;
  if (!raw || typeof raw !== 'string') return '';
  let token = raw.trim();
  while (token.toLowerCase().startsWith('bearer ')) {
    token = token.slice(7).trim();
  }
  if (token.length < 10 || token.length > 8192) return '';
  return token;
}

async function readJsonBody(
  req: IncomingMessage
): Promise<Record<string, unknown> | null> {
  const maybeReq = req as IncomingMessage & { body?: unknown };
  if (Buffer.isBuffer(maybeReq.body)) {
    try {
      const text = maybeReq.body.toString('utf8').trim();
      return text ? (JSON.parse(text) as Record<string, unknown>) : {};
    } catch {
      return null;
    }
  }
  if (maybeReq.body && typeof maybeReq.body === 'object') {
    return maybeReq.body as Record<string, unknown>;
  }
  if (typeof maybeReq.body === 'string') {
    try {
      const text = maybeReq.body.trim();
      return text ? (JSON.parse(text) as Record<string, unknown>) : {};
    } catch {
      return null;
    }
  }

  return new Promise((resolve, reject) => {
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;

    req.on('data', (chunk: Uint8Array | string) => {
      const buf = typeof chunk === 'string' ? Buffer.from(chunk) : chunk;
      totalBytes += buf.length;
      if (totalBytes > MAX_BODY_BYTES) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(buf);
    });

    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8').trim();
        resolve(text ? (JSON.parse(text) as Record<string, unknown>) : {});
      } catch {
        resolve(null);
      }
    });

    req.on('error', () => reject(new Error('READ_ERROR')));
  });
}

function pruneCooldownMap(now: number) {
  if (lastCommentByUserVideo.size < 500) return;
  for (const [key, ts] of lastCommentByUserVideo.entries()) {
    if (now - ts > COMMENT_COOLDOWN_MS * 10) {
      lastCommentByUserVideo.delete(key);
    }
  }
}

export async function performKgsLiveAction(
  bearerToken: string,
  actionRaw: unknown,
  params: {
    userId?: unknown;
    name?: unknown;
    videoId?: unknown;
    message?: unknown;
  }
): Promise<KgsLiveClassProxyResult> {
  if (!bearerToken) {
    return {
      status: 401,
      body: {
        success: 0,
        code: 'UNAUTHORIZED',
        message: 'Authentication token is required for live class requests.',
      },
    };
  }

  const action = sanitizeAction(actionRaw);
  const userId = sanitizeId(params.userId);
  if (!userId) {
    return {
      status: 400,
      body: {
        success: 0,
        code: 'VALIDATION_ERROR',
        message: 'A valid userId is required.',
      },
    };
  }

  const payloadFields: Record<string, string> = { userId };

  if (action === 'sendComment') {
    const videoId = sanitizeId(params.videoId);
    const message = sanitizePlainText(params.message, MAX_MESSAGE_LENGTH);
    const name = sanitizePlainText(params.name, MAX_NAME_LENGTH) || 'Student';

    if (!videoId) {
      return {
        status: 400,
        body: {
          success: 0,
          code: 'VALIDATION_ERROR',
          message: 'A valid videoId is required to send a question.',
        },
      };
    }

    if (!message) {
      return {
        status: 400,
        body: {
          success: 0,
          code: 'VALIDATION_ERROR',
          message: 'Please enter your question before sending.',
        },
      };
    }

    const now = Date.now();
    const rateKey = `${userId}:${videoId}`;
    const lastSentAt = lastCommentByUserVideo.get(rateKey) || 0;
    const elapsed = now - lastSentAt;
    if (elapsed < COMMENT_COOLDOWN_MS) {
      const retryAfterSeconds = Math.ceil((COMMENT_COOLDOWN_MS - elapsed) / 1000);
      return {
        status: 429,
        body: {
          success: 0,
          code: 'RATE_LIMITED',
          retryAfterSeconds,
          message: `Please wait ${retryAfterSeconds}s before sending your next question.`,
        },
      };
    }

    pruneCooldownMap(now);
    lastCommentByUserVideo.set(rateKey, now);

    payloadFields.name = name;
    payloadFields.videoId = videoId;
    payloadFields.message = message;
  }

  const upstreamUrl = KGS_LIVE_ENDPOINTS[action];
  const formPayload = new URLSearchParams(payloadFields).toString();

  try {
    const upstream = await fetch(upstreamUrl, {
      method: 'POST',
      headers: {
        'User-Agent': 'okhttp/5.3.2',
        'Accept-Encoding': 'gzip',
        'Content-Type': 'application/x-www-form-urlencoded',
        model: 'V2312',
        ktxx: '30.0',
        brand: 'vivo',
        ktx: 'co.tm.khansirboardexams',
        authorization: `Bearer ${bearerToken}`,
      },
      body: formPayload,
      signal: AbortSignal.timeout(15000),
    });

    const contentType = upstream.headers.get('content-type') || '';
    const rawText = await upstream.text();

    const isCloudflareBlock =
      upstream.status === 403 &&
      (contentType.includes('text/html') ||
        rawText.includes('Cloudflare') ||
        rawText.includes('cf-error') ||
        rawText.includes('Attention Required'));

    if (isCloudflareBlock) {
      return {
        status: 503,
        body: {
          success: 0,
          code: 'CLOUDFLARE_BLOCKED',
          message:
            action === 'sendComment'
              ? 'Khan Sir API server blocked this non-India preview server (Cloudflare 403). Deploy to Vercel (Mumbai bom1 region) to send live questions.'
              : 'Khan Sir API server blocked this non-India preview server (Cloudflare 403). Deploy to Vercel (Mumbai bom1 region) to load live classes.',
        },
      };
    }

    let parsed: unknown = null;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      return {
        status: 502,
        body: {
          success: 0,
          code: 'UPSTREAM_INVALID_RESPONSE',
          message: 'Unable to parse live class response from server.',
        },
      };
    }

    if (!upstream.ok) {
      const obj =
        parsed && typeof parsed === 'object'
          ? (parsed as Record<string, unknown>)
          : {};
      const msg =
        (typeof obj.message === 'string' && obj.message) ||
        (typeof obj.error === 'string' && obj.error) ||
        (action === 'sendComment'
          ? 'Could not send your question right now.'
          : 'Could not load live classes from server.');
      return {
        status: upstream.status >= 400 && upstream.status < 500 ? upstream.status : 502,
        body: {
          success: 0,
          code: upstream.status === 401 ? 'UNAUTHORIZED' : 'UPSTREAM_ERROR',
          message: msg,
        },
      };
    }

    return {
      status: 200,
      body: {
        success: 1,
        raw: parsed,
      },
    };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'TimeoutError';
    return {
      status: isTimeout ? 504 : 502,
      body: {
        success: 0,
        code: isTimeout ? 'UPSTREAM_TIMEOUT' : 'UPSTREAM_NETWORK_ERROR',
        message: isTimeout
          ? 'Live class server took too long to respond.'
          : 'Could not connect to the live class server.',
      },
    };
  }
}

export async function handleLiveClassHttp(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.end(JSON.stringify({ success: 0, message: 'Method not allowed.' }));
    return;
  }

  const token = extractBearerToken(req.headers);
  if (!token) {
    res.statusCode = 401;
    res.end(
      JSON.stringify({
        success: 0,
        code: 'UNAUTHORIZED',
        message: 'Missing or invalid authorization token.',
      })
    );
    return;
  }

  let body: Record<string, unknown> | null = null;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    const tooLarge = err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE';
    res.statusCode = tooLarge ? 413 : 400;
    res.end(
      JSON.stringify({
        success: 0,
        message: tooLarge ? 'Request payload is too large.' : 'Invalid request body.',
      })
    );
    return;
  }

  const result = await performKgsLiveAction(token, body?.action, {
    userId: body?.userId,
    name: body?.name,
    videoId: body?.videoId,
    message: body?.message,
  });
  res.statusCode = result.status;
  res.end(JSON.stringify(result.body));
}

// Vercel Serverless Function entrypoint
export default async function handler(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  await handleLiveClassHttp(req, res);
}
