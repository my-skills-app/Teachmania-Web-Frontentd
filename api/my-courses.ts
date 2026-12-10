import type { IncomingMessage, ServerResponse } from 'node:http';

const KGS_MY_COURSES_URL =
  'https://kgsapialpha.khansirboardexams.com/api/v2/';
const MAX_BODY_BYTES = 16384;

export interface KgsMyCoursesProxyResult {
  status: number;
  body: Record<string, unknown>;
}

function sanitizeUserId(value: unknown): string {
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

export async function performKgsMyCourses(
  bearerToken: string,
  userIdRaw: unknown,
  isEBookRaw: unknown
): Promise<KgsMyCoursesProxyResult> {
  if (!bearerToken) {
    return {
      status: 401,
      body: {
        success: 0,
        code: 'UNAUTHORIZED',
        message: 'Authentication token is required to load purchased courses.',
      },
    };
  }

  const userId = sanitizeUserId(userIdRaw);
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

  const isEBook =
    isEBookRaw === 1 || isEBookRaw === '1' || isEBookRaw === true ? '1' : '0';

  const formPayload = new URLSearchParams({
    isEBook,
    tag: 'myCourses',
    userId,
  }).toString();

  try {
    const upstream = await fetch(KGS_MY_COURSES_URL, {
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
            'Khan Sir API server blocked this non-India preview server (Cloudflare 403). Deploy to Vercel (Mumbai bom1 region) to load live purchased courses.',
        },
      };
    }

    let parsed: unknown = null;
    try {
      const cleanJson = rawText.replace(/^\uFEFF/, '').trim();
      parsed = JSON.parse(cleanJson);
    } catch {
      return {
        status: 502,
        body: {
          success: 0,
          code: 'UPSTREAM_INVALID_RESPONSE',
          message: 'Unable to parse purchased courses response from server.',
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
        'Could not load purchased courses from server.';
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
          ? 'My courses server took too long to respond.'
          : 'Could not connect to the my courses server.',
      },
    };
  }
}

export async function handleMyCoursesHttp(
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

  const result = await performKgsMyCourses(
    token,
    body?.userId,
    body?.isEBook ?? 0
  );
  res.statusCode = result.status;
  res.end(JSON.stringify(result.body));
}

// Vercel Serverless Function entrypoint
export default async function handler(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  await handleMyCoursesHttp(req, res);
}
