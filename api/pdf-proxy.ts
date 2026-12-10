import type { IncomingMessage, ServerResponse } from 'node:http';

const CDN_PDF_BASE =
  'https://cdn.learncentre.tech/kgs10thapinews3.khansirboardexams.com/storage/pdf/';
const SAFE_PDF_FILE_RE = /^[a-zA-Z0-9._-]{3,160}\.pdf$/i;
const MAX_PDF_BYTES = 35 * 1024 * 1024;
const MAX_REDIRECTS = 2;

const ALLOWED_EXACT_HOSTS = new Set([
  'cdn.learncentre.tech',
  'khansirboardexams.com',
  'kgsapialpha.khansirboardexams.com',
  'kgs10thapinews3.khansirboardexams.com',
]);

function isPrivateOrIpHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
    return true;
  }
  // Reject IPv6 literals or IPv4 numeric addresses directly
  if (host.includes(':') || /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) {
    return true;
  }
  return false;
}

function isAllowedPdfHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (isPrivateOrIpHost(host)) return false;
  if (ALLOWED_EXACT_HOSTS.has(host)) return true;
  if (host.endsWith('.khansirboardexams.com') || host.endsWith('.learncentre.tech')) {
    return true;
  }
  return false;
}

function validateAndResolvePdfUrl(req: IncomingMessage): string | null {
  const rawUrl = req.url || '';
  try {
    const parsedReq = new URL(rawUrl, 'http://localhost');
    const fileParam = (parsedReq.searchParams.get('file') || '').trim();
    const urlParam = (parsedReq.searchParams.get('url') || '').trim();

    if (fileParam) {
      if (
        fileParam.includes('..') ||
        fileParam.includes('/') ||
        fileParam.includes('\\') ||
        !SAFE_PDF_FILE_RE.test(fileParam)
      ) {
        return null;
      }
      return `${CDN_PDF_BASE}${encodeURIComponent(fileParam)}`;
    }

    if (urlParam) {
      const target = new URL(urlParam);
      if (target.protocol !== 'https:') return null;
      if (target.username || target.password) return null;
      if (!isAllowedPdfHost(target.hostname)) return null;
      if (target.pathname.includes('..')) return null;
      if (!target.pathname.toLowerCase().endsWith('.pdf')) return null;
      return target.toString();
    }

    return null;
  } catch {
    return null;
  }
}

async function fetchAllowlistedPdf(
  initialUrl: string
): Promise<globalThis.Response | null> {
  let currentUrl = initialUrl;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const response = await fetch(currentUrl, {
      method: 'GET',
      redirect: 'manual',
      headers: {
        'User-Agent': 'okhttp/5.3.2',
        Accept: 'application/pdf,*/*;q=0.8',
      },
      signal: AbortSignal.timeout(20000),
    });

    if (response.status >= 300 && response.status < 400) {
      const loc = response.headers.get('location');
      if (!loc) return null;
      try {
        const nextUrl = new URL(loc, currentUrl);
        if (
          nextUrl.protocol !== 'https:' ||
          nextUrl.username ||
          nextUrl.password ||
          !isAllowedPdfHost(nextUrl.hostname) ||
          nextUrl.pathname.includes('..')
        ) {
          return null;
        }
        currentUrl = nextUrl.toString();
        continue;
      } catch {
        return null;
      }
    }

    return response;
  }

  return null;
}

export async function handlePdfProxyHttp(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
  res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
  res.setHeader('Pragma', 'no-cache');

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Method not allowed.' }));
    return;
  }

  const targetUrl = validateAndResolvePdfUrl(req);
  if (!targetUrl) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Invalid or disallowed PDF resource.' }));
    return;
  }

  try {
    const upstream = await fetchAllowlistedPdf(targetUrl);
    if (!upstream) {
      res.statusCode = 502;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: 'Unable to fetch PDF from upstream host.' }));
      return;
    }

    if (!upstream.ok) {
      res.statusCode = upstream.status === 403 ? 503 : upstream.status === 404 ? 404 : 502;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(
        JSON.stringify({
          code: upstream.status === 403 ? 'CLOUDFLARE_BLOCKED' : 'UPSTREAM_ERROR',
          error:
            upstream.status === 403
              ? 'PDF CDN blocked request from this server region.'
              : 'PDF document is currently unavailable.',
        })
      );
      return;
    }

    const declaredLength = Number(upstream.headers.get('content-length') || '0');
    if (Number.isFinite(declaredLength) && declaredLength > MAX_PDF_BYTES) {
      res.statusCode = 413;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: 'PDF document exceeds maximum supported size.' }));
      return;
    }

    const arrayBuf = await upstream.arrayBuffer();
    if (arrayBuf.byteLength < 5 || arrayBuf.byteLength > MAX_PDF_BYTES) {
      res.statusCode = 502;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: 'Invalid PDF payload size.' }));
      return;
    }

    const buffer = Buffer.from(arrayBuf);
    const headerSignature = buffer.subarray(0, 5).toString('ascii');
    if (headerSignature !== '%PDF-') {
      res.statusCode = 502;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: 'Upstream response was not a valid PDF document.' }));
      return;
    }

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline');
    res.setHeader('Content-Length', String(buffer.byteLength));

    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    res.end(buffer);
  } catch {
    res.statusCode = 502;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Could not load PDF document.' }));
  }
}

// Vercel Serverless Function entrypoint
export default async function handler(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  await handlePdfProxyHttp(req, res);
}
