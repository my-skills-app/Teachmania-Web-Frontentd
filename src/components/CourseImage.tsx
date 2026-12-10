import { useEffect, useState } from 'react';
import { GraduationCap, Layers } from 'lucide-react';

const CDN_STORAGE_PREFIX =
  'https://cdn.learncentre.tech/kgs10thapinews3.khansirboardexams.com/storage/';
const CDN_COURSE_PREFIX = `${CDN_STORAGE_PREFIX}course/`;

interface CourseImageProps {
  src: string;
  fallbackSrc?: string;
  alt: string;
  className?: string;
  compact?: boolean;
  eager?: boolean;
}

type LoadStage = 'direct' | 'proxy' | 'fallback' | 'placeholder';

function resolveCourseSrc(rawSrc: string): string {
  const trimmed = rawSrc.trim();
  if (!trimmed) return '';
  if (
    /^https?:\/\//i.test(trimmed) ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed;
  }
  const cleanFile = trimmed
    .replace(/^storage\/course\//i, '')
    .replace(/^course\//i, '')
    .split(/[?#]/)[0]
    .trim();
  if (!cleanFile || cleanFile.includes('..')) return '';
  return `${CDN_COURSE_PREFIX}${encodeURIComponent(cleanFile)}`;
}

function extractCdnAsset(url: string): { folder: string; id: string } | null {
  if (!url.startsWith(CDN_STORAGE_PREFIX)) return null;
  const rest = url.slice(CDN_STORAGE_PREFIX.length).split(/[?#]/)[0].trim();
  const slashIdx = rest.indexOf('/');
  if (slashIdx === -1) return null;
  const folder = rest.slice(0, slashIdx).toLowerCase();
  const id = rest.slice(slashIdx + 1).trim();
  if (
    !['top_teacher', 'course', 'event', 'video', 'category', 'teacher', 'teachers', 'timetable', 'stream'].includes(folder) ||
    !id ||
    id.includes('/') ||
    id.includes('..')
  ) {
    return null;
  }
  return { folder, id };
}

export function CourseImage({
  src,
  fallbackSrc,
  alt,
  className = '',
  compact = false,
  eager = false,
}: CourseImageProps) {
  const resolvedSrc = resolveCourseSrc(src);
  const cdnAsset = extractCdnAsset(resolvedSrc);

  const initialStage: LoadStage = resolvedSrc
    ? 'direct'
    : fallbackSrc
      ? 'fallback'
      : 'placeholder';

  const [stage, setStage] = useState<LoadStage>(initialStage);

  useEffect(() => {
    setStage(resolvedSrc ? 'direct' : fallbackSrc ? 'fallback' : 'placeholder');
  }, [resolvedSrc, fallbackSrc]);

  if (stage === 'placeholder') {
    if (compact) {
      return (
        <div
          className={`flex items-center justify-center bg-primary-tint text-primary ${className}`}
          role="img"
          aria-label={alt}
        >
          <Layers className="w-3.5 h-3.5 opacity-85" aria-hidden="true" />
        </div>
      );
    }
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-primary-tint via-surface-container-low to-surface-container text-primary ${className}`}
        role="img"
        aria-label={alt}
      >
        <GraduationCap className="w-8 h-8 opacity-80" aria-hidden="true" />
        <span className="font-label text-xs font-medium px-3 text-center line-clamp-1 opacity-85">
          {alt}
        </span>
      </div>
    );
  }

  let activeSrc = resolvedSrc;
  if (stage === 'proxy' && cdnAsset) {
    activeSrc = `/api/course-image?folder=${encodeURIComponent(cdnAsset.folder)}&id=${encodeURIComponent(cdnAsset.id)}`;
  } else if (stage === 'fallback') {
    activeSrc = fallbackSrc || '';
  }

  const handleError = () => {
    if (stage === 'direct') {
      if (cdnAsset) {
        setStage('proxy');
      } else if (fallbackSrc) {
        setStage('fallback');
      } else {
        setStage('placeholder');
      }
      return;
    }

    if (stage === 'proxy') {
      setStage(fallbackSrc ? 'fallback' : 'placeholder');
      return;
    }

    setStage('placeholder');
  };

  return (
    <img
      src={activeSrc}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      referrerPolicy="no-referrer"
      onError={handleError}
      className={className}
    />
  );
}
