import type { IncomingMessage, ServerResponse } from 'node:http';

const CDN_STORAGE_BASE =
  'https://cdn.learncentre.tech/kgs10thapinews3.khansirboardexams.com/storage/';
const ALLOWED_FOLDERS = new Set(['top_teacher', 'course', 'event', 'video', 'category', 'teacher', 'teachers', 'timetable', 'stream']);
const SAFE_IMAGE_ID_RE = /^[a-zA-Z0-9_-]{4,128}\.(?:jpe?g|png|webp)$/i;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function extractImageParams(req: IncomingMessage): { id: string; folder: string } {
  const rawUrl = req.url || '';
  try {
    const parsed = new URL(rawUrl, 'http://localhost');
    const id = (parsed.searchParams.get('id') || '').trim();
    const rawFolder = (parsed.searchParams.get('folder') || 'course').trim().toLowerCase();
    const folder = ALLOWED_FOLDERS.has(rawFolder) ? rawFolder : 'course';
    return {
      id: SAFE_IMAGE_ID_RE.test(id) ? id : '',
      folder,
    };
  } catch {
    return { id: '', folder: 'course' };
  }
}

const STREAM_FALLBACK_FOLDERS = ['stream', 'streams', 'super_stream', 'superStream'] as const;

export async function handleCourseImageHttp(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Method not allowed.' }));
    return;
  }

  const { id: imageId, folder } = extractImageParams(req);
  if (!imageId) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Invalid course image id.' }));
    return;
  }

  const candidateFolders =
    folder === 'stream' ? [...STREAM_FALLBACK_FOLDERS] : [folder];

  try {
    let lastStatus = 404;

    for (const candidateFolder of candidateFolders) {
      const targetUrl = `${CDN_STORAGE_BASE}${candidateFolder}/${imageId}`;
      const upstream = await fetch(targetUrl, {
        method: 'GET',
        headers: {
          'User-Agent': 'okhttp/5.3.2',
          'Accept-Encoding': 'gzip',
        },
        signal: AbortSignal.timeout(12000),
      });

      const contentType = (upstream.headers.get('content-type') || '').toLowerCase();
      const isAllowedImage =
        contentType.startsWith('image/jpeg') ||
        contentType.startsWith('image/jpg') ||
        contentType.startsWith('image/png') ||
        contentType.startsWith('image/webp');

      if (upstream.ok && isAllowedImage) {
        const arrayBuf = await upstream.arrayBuffer();
        if (arrayBuf.byteLength === 0 || arrayBuf.byteLength > MAX_IMAGE_BYTES) {
          res.statusCode = 502;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ error: 'Invalid image payload size.' }));
          return;
        }

        const buffer = Buffer.from(arrayBuf);
        res.statusCode = 200;
        res.setHeader('Content-Type', contentType.split(';')[0]);
        res.setHeader('Content-Length', String(buffer.byteLength));
        res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400');

        if (req.method === 'HEAD') {
          res.end();
          return;
        }
        res.end(buffer);
        return;
      }

      lastStatus = upstream.status;
      if (upstream.status === 403) {
        break;
      }
    }

    res.statusCode = lastStatus === 403 ? 503 : 404;
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(
      JSON.stringify({
        error:
          lastStatus === 403
            ? 'CDN blocked request from this server region.'
            : 'Course image not available.',
      })
    );
  } catch {
    res.statusCode = 502;
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Could not fetch course image.' }));
  }
}

// Vercel Serverless Function entrypoint
export default async function handler(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  await handleCourseImageHttp(req, res);
}
