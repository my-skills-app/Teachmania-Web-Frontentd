import type { IncomingMessage, ServerResponse } from 'node:http';

const KGS_LOGIN_URL = 'https://kgsapialpha.khansirboardexams.com/api/v2/login/';
const MAX_BODY_BYTES = 4096;

export interface KgsApiUser {
  userId: string;
  name: string;
  email: string;
  mobile: string;
  userPic: string;
  streamId: string;
}

export interface KgsLoginSuccessPayload {
  success: 1;
  access_token: string;
  token_type: string;
  expires_in: number;
  user: KgsApiUser;
}

export interface KgsLoginProxyResult {
  status: number;
  body:
    | KgsLoginSuccessPayload
    | { success: 0; code?: string; message: string };
}

function sanitizeHttpUrl(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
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

function asString(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
}

export async function performKgsLogin(
  mobileRaw: unknown,
  passwordRaw: unknown
): Promise<KgsLoginProxyResult> {
  const mobile = typeof mobileRaw === 'string' ? mobileRaw.replace(/\D/g, '') : '';
  const password = typeof passwordRaw === 'string' ? passwordRaw : '';

  if (!/^\d{10}$/.test(mobile)) {
    return {
      status: 400,
      body: {
        success: 0,
        code: 'VALIDATION_ERROR',
        message: 'Please enter a valid 10-digit mobile number.',
      },
    };
  }

  if (password.length < 1 || password.length > 128) {
    return {
      status: 400,
      body: {
        success: 0,
        code: 'VALIDATION_ERROR',
        message: 'Please enter a valid password.',
      },
    };
  }

  const formPayload = new URLSearchParams({
    mobile,
    password,
    androidId: '7365331bd997e821',
    fcmId: '',
  }).toString();

  try {
    const upstream = await fetch(KGS_LOGIN_URL, {
      method: 'POST',
      headers: {
        'User-Agent': 'okhttp/5.3.2',
        'Accept-Encoding': 'gzip',
        'Content-Type': 'application/x-www-form-urlencoded',
        model: 'V2312',
        ktxx: '20.0',
        brand: 'vivo',
        ktx: 'co.tm.khansirboardexamt.mod',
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
            'Khan Sir API server blocked this non-India preview server (Cloudflare 403). Your credentials were not rejected — deploy to Vercel (Mumbai bom1 region) to connect from India.',
        },
      };
    }

    let data: Record<string, unknown> | null = null;
    try {
      data = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      return {
        status: 502,
        body: {
          success: 0,
          code: 'UPSTREAM_INVALID_RESPONSE',
          message: 'Unable to read response from login server. Please try again.',
        },
      };
    }

    const isSuccess =
      data &&
      (data.success === 1 || data.success === '1' || data.success === true) &&
      typeof data.access_token === 'string' &&
      data.access_token.length > 0 &&
      typeof data.user === 'object' &&
      data.user !== null;

    if (!isSuccess) {
      const serverMessage =
        asString(data?.message) ||
        asString(data?.error) ||
        asString(data?.msg) ||
        'Invalid mobile number or password. Please check and try again.';
      return {
        status: upstream.status >= 400 && upstream.status < 500 ? upstream.status : 401,
        body: { success: 0, code: 'INVALID_CREDENTIALS', message: serverMessage },
      };
    }

    const rawToken = String(data.access_token).trim().replace(/^bearer\s+/i, '').trim();
    const userObj = data.user as Record<string, unknown>;
    const normalized: KgsLoginSuccessPayload = {
      success: 1,
      access_token: rawToken,
      token_type: asString(data.token_type) || 'bearer',
      expires_in:
        typeof data.expires_in === 'number' && Number.isFinite(data.expires_in)
          ? data.expires_in
          : 1296000,
      user: {
        userId: asString(userObj.userId),
        name: asString(userObj.name) || 'Student',
        email: asString(userObj.email),
        mobile: asString(userObj.mobile) || mobile,
        userPic: sanitizeHttpUrl(userObj.userPic),
        streamId: asString(userObj.streamId) || '10',
      },
    };

    return {
      status: 200,
      body: normalized,
    };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'TimeoutError';
    return {
      status: isTimeout ? 504 : 502,
      body: {
        success: 0,
        code: isTimeout ? 'UPSTREAM_TIMEOUT' : 'UPSTREAM_NETWORK_ERROR',
        message: isTimeout
          ? 'Login server took too long to respond. Please try again.'
          : 'Could not connect to the login server. Please try again.',
      },
    };
  }
}

export async function readJsonBody(
  req: IncomingMessage
): Promise<Record<string, unknown> | null> {
  const maybeReq = req as IncomingMessage & { body?: unknown };
  if (maybeReq.body && typeof maybeReq.body === 'object') {
    return maybeReq.body as Record<string, unknown>;
  }
  if (typeof maybeReq.body === 'string') {
    try {
      return JSON.parse(maybeReq.body) as Record<string, unknown>;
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
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(text ? (JSON.parse(text) as Record<string, unknown>) : {});
      } catch {
        resolve(null);
      }
    });

    req.on('error', () => reject(new Error('READ_ERROR')));
  });
}

export async function handleLoginHttp(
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

  if (!body) {
    res.statusCode = 400;
    res.end(JSON.stringify({ success: 0, message: 'Invalid JSON request body.' }));
    return;
  }

  const result = await performKgsLogin(body.mobile, body.password);
  res.statusCode = result.status;
  res.end(JSON.stringify(result.body));
}

// Vercel Serverless Function entrypoint
export default async function handler(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  await handleLoginHttp(req, res);
}
