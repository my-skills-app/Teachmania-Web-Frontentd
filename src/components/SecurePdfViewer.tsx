import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  AlertCircle,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Lock,
  Maximize,
  Minimize,
  RefreshCw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

if (
  typeof window !== 'undefined' &&
  pdfjsLib.GlobalWorkerOptions.workerSrc !== pdfWorkerUrl
) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
}

const SAFE_PDF_FILE_RE = /^[a-zA-Z0-9._-]{3,160}\.pdf$/i;
const MIN_ZOOM = 0.65;
const MAX_ZOOM = 2.25;
const ZOOM_STEP = 0.15;

export interface SecurePdfViewerProps {
  title: string;
  pdfUrl?: string;
  pdfFile?: string;
  watermarkText?: string;
  fallbackSummary?: string;
  onProtectedAction?: (message: string) => void;
  className?: string;
}

function hasPdfSignature(bytes: Uint8Array): boolean {
  if (bytes.byteLength < 5) return false;
  return (
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46 && // F
    bytes[4] === 0x2d // -
  );
}

function buildProxyUrl(pdfUrl?: string, pdfFile?: string): string | null {
  const cleanFile = (pdfFile || '').trim();
  if (
    cleanFile &&
    !cleanFile.includes('/') &&
    !cleanFile.includes('\\') &&
    !cleanFile.includes('..') &&
    SAFE_PDF_FILE_RE.test(cleanFile)
  ) {
    return `/api/pdf-proxy?file=${encodeURIComponent(cleanFile)}`;
  }

  const cleanUrl = (pdfUrl || '').trim();
  if (cleanUrl && /^https:\/\//i.test(cleanUrl)) {
    return `/api/pdf-proxy?url=${encodeURIComponent(cleanUrl)}`;
  }

  return null;
}

interface ProtectedPdfPageProps {
  pdfDoc: PDFDocumentProxy;
  pageNumber: number;
  containerWidth: number;
  zoom: number;
  eager: boolean;
  scrollRoot: HTMLDivElement | null;
  watermarkText: string;
  onVisible?: (pageNumber: number) => void;
}

function ProtectedPdfPage({
  pdfDoc,
  pageNumber,
  containerWidth,
  zoom,
  eager,
  scrollRoot,
  watermarkText,
  onVisible,
}: ProtectedPdfPageProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [shouldRender, setShouldRender] = useState(eager);
  const [pageSize, setPageSize] = useState<{ width: number; height: number } | null>(
    null
  );
  const [isRendered, setIsRendered] = useState(false);

  useEffect(() => {
    if (eager) {
      setShouldRender(true);
      return;
    }
    const el = wrapperRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setShouldRender(true);
          }
          if (entry.intersectionRatio >= 0.45 && onVisible) {
            onVisible(pageNumber);
          }
        }
      },
      {
        root: scrollRoot,
        rootMargin: '420px 0px',
        threshold: [0.05, 0.45, 0.75],
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [eager, pageNumber, scrollRoot, onVisible]);

  useEffect(() => {
    if (!shouldRender) return;

    let cancelled = false;
    let renderTask: RenderTask | null = null;

    const renderPage = async () => {
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const targetWidth = Math.max(180, containerWidth);
        const fitScale = targetWidth / baseViewport.width;
        const effectiveScale = Math.max(0.05, fitScale * zoom);
        const cssViewport = page.getViewport({ scale: effectiveScale });
        const cssWidth = Math.floor(cssViewport.width);
        const cssHeight = Math.floor(cssViewport.height);

        setPageSize({
          width: cssWidth,
          height: cssHeight,
        });

        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;

        const ctx = canvas.getContext('2d', { alpha: false });
        if (!ctx) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        const outputViewport = page.getViewport({
          scale: effectiveScale * dpr,
        });

        canvas.width = Math.max(1, Math.floor(outputViewport.width));
        canvas.height = Math.max(1, Math.floor(outputViewport.height));
        canvas.style.width = '100%';
        canvas.style.height = 'auto';

        renderTask = page.render({
          canvas,
          canvasContext: ctx,
          viewport: outputViewport,
        });

        await renderTask.promise;
        if (!cancelled) {
          setIsRendered(true);
        }
      } catch (err) {
        // Ignore expected render cancellation during zoom/resize
        const name =
          err && typeof err === 'object' && 'name' in err
            ? String((err as { name?: unknown }).name)
            : '';
        if (name !== 'RenderingCancelledException' && !cancelled) {
          setIsRendered(false);
        }
      }
    };

    void renderPage();

    return () => {
      cancelled = true;
      if (renderTask) {
        try {
          renderTask.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, [pdfDoc, pageNumber, containerWidth, zoom, shouldRender]);

  const fallbackHeight = Math.round(Math.max(240, containerWidth * 1.25 * zoom));

  return (
    <div
      ref={wrapperRef}
      data-pdf-page={pageNumber}
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      className="relative mx-auto bg-white rounded-lg shadow-sm border border-surface-container-highest overflow-hidden select-none"
      style={{
        width: pageSize ? `${pageSize.width}px` : '100%',
        maxWidth: zoom <= 1 ? '100%' : pageSize ? `${pageSize.width}px` : '100%',
        minHeight: pageSize ? `${pageSize.height}px` : `${fallbackHeight}px`,
      }}
    >
      <canvas
        ref={canvasRef}
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
        className="block w-full h-auto pointer-events-none select-none"
      />

      {!isRendered && (
        <div className="absolute inset-0 bg-surface-container-low/85 flex items-center justify-center">
          <div className="flex items-center gap-2 font-label text-[12px] font-medium text-on-surface-variant">
            <span className="w-4 h-4 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
            <span>Rendering page {pageNumber}...</span>
          </div>
        </div>
      )}

      {/* Subtle Anti-Piracy Watermark Layer */}
      {isRendered && watermarkText && (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 overflow-hidden flex flex-col justify-around items-center opacity-[0.065]"
        >
          {[0, 1, 2].map((row) => (
            <div
              key={row}
              className="flex items-center justify-around w-[140%] -rotate-24 whitespace-nowrap gap-16"
            >
              <span className="font-headline text-[15px] sm:text-[18px] font-bold tracking-wider text-[#06095B] uppercase">
                {watermarkText}
              </span>
              <span className="font-headline text-[15px] sm:text-[18px] font-bold tracking-wider text-[#06095B] uppercase">
                {watermarkText}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Subtle Page Number Tag */}
      <div className="pointer-events-none select-none absolute bottom-2 right-2.5 px-2 py-0.5 rounded bg-black/55 text-white font-label text-[10.5px] font-medium tabular-nums">
        {pageNumber}
      </div>
    </div>
  );
}

export function SecurePdfViewer({
  title,
  pdfUrl,
  pdfFile,
  watermarkText = 'Khan Sir Board Exams',
  fallbackSummary,
  onProtectedAction,
  className = '',
}: SecurePdfViewerProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const scrollAreaRef = useRef<HTMLDivElement | null>(null);

  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageInput, setPageInput] = useState('1');
  const [zoom, setZoom] = useState(1);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [isExpandedFullscreen, setIsExpandedFullscreen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadProgress, setLoadProgress] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [containerWidth, setContainerWidth] = useState(() =>
    typeof window !== 'undefined'
      ? Math.max(240, Math.min(760, window.innerWidth - 48))
      : 720
  );

  const isFullscreen = isNativeFullscreen || isExpandedFullscreen;
  const proxyUrl = useMemo(() => buildProxyUrl(pdfUrl, pdfFile), [pdfUrl, pdfFile]);

  // Measure exact inner content width of scroll viewport so Fit Width never overflows horizontally on mobile or desktop
  useEffect(() => {
    const el = scrollAreaRef.current;
    if (!el) return;

    const updateWidth = () => {
      const style = window.getComputedStyle(el);
      const padLeft = parseFloat(style.paddingLeft) || 0;
      const padRight = parseFloat(style.paddingRight) || 0;
      const innerWidth = el.clientWidth - padLeft - padRight - 2;
      if (innerWidth > 0) {
        setContainerWidth(Math.max(180, Math.floor(innerWidth)));
      }
    };

    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    window.addEventListener('resize', updateWidth);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateWidth);
    };
  }, [isFullscreen]);

  // Sync native fullscreen changes
  useEffect(() => {
    const onFsChange = () => {
      setIsNativeFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Lock body scroll when in-app expanded fullscreen overlay is active
  useEffect(() => {
    if (!isExpandedFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isExpandedFullscreen]);

  // Block Save (Ctrl/Cmd+S) and Print (Ctrl/Cmd+P) shortcuts while secure PDF viewer is mounted
  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if ((event.ctrlKey || event.metaKey) && (key === 's' || key === 'p')) {
        event.preventDefault();
        event.stopPropagation();
        onProtectedAction?.(
          'Downloading and printing are disabled for this PDF.'
        );
        return;
      }

      if (key === 'escape' && isExpandedFullscreen) {
        event.preventDefault();
        setIsExpandedFullscreen(false);
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown, { capture: true });
    return () =>
      window.removeEventListener('keydown', handleGlobalKeyDown, { capture: true });
  }, [isExpandedFullscreen, onProtectedAction]);

  // Load PDF binary securely into memory via backend proxy (with direct CORS fallback if geo-blocked)
  useEffect(() => {
    let cancelled = false;
    let activeTask: ReturnType<typeof pdfjsLib.getDocument> | null = null;

    setPdfDoc(null);
    setNumPages(0);
    setCurrentPage(1);
    setPageInput('1');
    setZoom(1);
    setLoadProgress(0);
    setLoadError(null);

    if (!proxyUrl) {
      setIsLoading(false);
      setLoadError(
        fallbackSummary
          ? null
          : 'No PDF document file is linked to this item yet.'
      );
      return;
    }

    setIsLoading(true);
    setLoadProgress(5);

    const readResponseWithProgress = async (
      response: globalThis.Response
    ): Promise<Uint8Array> => {
      const contentLength = Number(response.headers.get('content-length') || '0');
      const hasKnownLength = Number.isFinite(contentLength) && contentLength > 0;

      if (!response.body || typeof response.body.getReader !== 'function') {
        if (!cancelled) {
          setLoadProgress(65);
        }
        const buf = await response.arrayBuffer();
        if (!cancelled) setLoadProgress(92);
        return new Uint8Array(buf);
      }

      const reader = response.body.getReader();
      const chunks: Uint8Array[] = [];
      let receivedBytes = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (cancelled) {
          try {
            await reader.cancel();
          } catch {
            // ignore
          }
          return new Uint8Array(0);
        }
        if (value && value.byteLength > 0) {
          chunks.push(value);
          receivedBytes += value.byteLength;
          const pct = hasKnownLength
            ? Math.max(8, Math.min(92, Math.round(8 + (receivedBytes / contentLength) * 84)))
            : Math.min(90, Math.round(12 + (1 - Math.exp(-receivedBytes / 700000)) * 78));
          setLoadProgress(pct);
        }
      }

      const combined = new Uint8Array(receivedBytes);
      let offset = 0;
      for (const chunk of chunks) {
        combined.set(chunk, offset);
        offset += chunk.byteLength;
      }
      return combined;
    };

    const loadBytes = async (): Promise<Uint8Array> => {
      let proxyFailureMessage = 'Unable to load this PDF document right now.';
      let shouldTryDirect = false;

      try {
        const res = await fetch(proxyUrl, {
          method: 'GET',
          credentials: 'same-origin',
          cache: 'no-store',
        });

        if (res.ok) {
          const bytes = await readResponseWithProgress(res);
          if (cancelled) return bytes;
          if (hasPdfSignature(bytes)) {
            return bytes;
          }
          proxyFailureMessage = 'The PDF file could not be verified.';
        } else {
          const errJson = (await res.json().catch(() => null)) as {
            code?: string;
            error?: string;
          } | null;
          if (errJson?.error) proxyFailureMessage = errJson.error;
          if (
            res.status === 503 ||
            res.status === 404 ||
            res.status >= 500 ||
            errJson?.code === 'CLOUDFLARE_BLOCKED'
          ) {
            shouldTryDirect = true;
          }
        }
      } catch {
        shouldTryDirect = true;
      }

      // Direct fallback for user browsers in India when preview backend region is geo-blocked
      if (shouldTryDirect && pdfUrl && /^https:\/\//i.test(pdfUrl)) {
        try {
          if (!cancelled) {
            setLoadProgress(10);
          }
          const directRes = await fetch(pdfUrl, {
            method: 'GET',
            mode: 'cors',
            credentials: 'omit',
            cache: 'no-store',
          });
          if (directRes.ok) {
            const bytes = await readResponseWithProgress(directRes);
            if (cancelled) return bytes;
            if (hasPdfSignature(bytes)) {
              return bytes;
            }
          }
        } catch {
          // Direct CORS unavailable; surface proxy message
        }
      }

      throw new Error(proxyFailureMessage);
    };

    void loadBytes()
      .then(async (bytes) => {
        if (cancelled) return;
        setLoadProgress(96);
        const loadingTask = pdfjsLib.getDocument({
          data: bytes,
          useSystemFonts: true,
        });
        activeTask = loadingTask;
        const doc = await loadingTask.promise;
        if (cancelled) {
          void loadingTask.destroy();
          return;
        }
        setLoadProgress(100);
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setCurrentPage(1);
        setPageInput('1');
        setIsLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setIsLoading(false);
        setLoadError(
          err instanceof Error && err.message
            ? err.message
            : 'Unable to load this PDF document right now.'
        );
      });

    return () => {
      cancelled = true;
      if (activeTask) {
        void activeTask.destroy();
      }
    };
  }, [proxyUrl, pdfUrl, fallbackSummary, reloadNonce]);

  const scrollToPage = useCallback(
    (targetPage: number) => {
      const clamped = Math.max(1, Math.min(numPages || 1, targetPage));
      setCurrentPage(clamped);
      setPageInput(String(clamped));

      if (scrollAreaRef.current) {
        const node = scrollAreaRef.current.querySelector<HTMLElement>(
          `[data-pdf-page="${clamped}"]`
        );
        node?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [numPages]
  );

  const handleVisiblePage = useCallback((pageNum: number) => {
    setCurrentPage(pageNum);
    setPageInput(String(pageNum));
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    if (isExpandedFullscreen) {
      setIsExpandedFullscreen(false);
      return;
    }

    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        setIsNativeFullscreen(false);
      }
      return;
    }

    const el = rootRef.current;
    if (el && typeof el.requestFullscreen === 'function') {
      try {
        await el.requestFullscreen();
        return;
      } catch {
        // Sandboxed iframe may restrict native fullscreen; use seamless in-app fullscreen
      }
    }
    setIsExpandedFullscreen(true);
  }, [isExpandedFullscreen]);

  const handleZoomOut = () =>
    setZoom((z) => Math.max(MIN_ZOOM, Number((z - ZOOM_STEP).toFixed(2))));
  const handleZoomIn = () =>
    setZoom((z) => Math.min(MAX_ZOOM, Number((z + ZOOM_STEP).toFixed(2))));
  const handleZoomReset = () => setZoom(1);

  const handleViewerKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.target instanceof HTMLInputElement) return;
    if (event.key === 'ArrowRight' || event.key === 'PageDown') {
      if (currentPage < numPages) {
        event.preventDefault();
        scrollToPage(currentPage + 1);
      }
    } else if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
      if (currentPage > 1) {
        event.preventDefault();
        scrollToPage(currentPage - 1);
      }
    } else if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      handleZoomIn();
    } else if (event.key === '-') {
      event.preventDefault();
      handleZoomOut();
    } else if (event.key.toLowerCase() === 'f') {
      event.preventDefault();
      void handleToggleFullscreen();
    }
  };

  const pageNumbers = useMemo(
    () => Array.from({ length: numPages }, (_, idx) => idx + 1),
    [numPages]
  );

  const zoomPercent = Math.round(zoom * 100);

  return (
    <div
      ref={rootRef}
      tabIndex={0}
      onKeyDown={handleViewerKeyDown}
      onContextMenu={(e) => e.preventDefault()}
      onCopy={(e) => e.preventDefault()}
      onCut={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      aria-label={`Protected document viewer: ${title}`}
      className={`secure-pdf-protected flex flex-col bg-surface-container-low select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
        isExpandedFullscreen
          ? 'fixed inset-0 z-50 w-dvw h-dvh rounded-none'
          : isNativeFullscreen
            ? 'w-full h-full rounded-none'
            : 'w-full h-[70dvh] sm:h-[66vh] min-h-[420px] sm:min-h-[460px] max-h-[760px] lg:h-[calc(100dvh-9.5rem)] lg:min-h-[580px] lg:max-h-none'
      } ${className}`}
    >
      {/* Top Reader Control Toolbar — 100% UI-Consistent, Zero Download/Print Options */}
      <div className="px-3 sm:px-4 py-2.5 bg-surface-container-lowest border-b border-surface-container flex flex-wrap items-center justify-between gap-2 shrink-0">
        {/* Left: Fullscreen Title + Page Navigation */}
        <div className="flex items-center gap-2 min-w-0">
          {isFullscreen && (
            <div className="hidden md:flex items-center gap-2 pr-2 mr-1 border-r border-surface-container min-w-0 max-w-[260px]">
              <Lock className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
              <span className="font-title text-[13px] font-semibold text-on-surface truncate">
                {title}
              </span>
            </div>
          )}

          {numPages > 0 && (
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => scrollToPage(currentPage - 1)}
                aria-label="Previous page"
                title="Previous page"
                className="w-8 h-8 rounded-lg bg-surface-container-low hover:bg-surface-container border border-surface-container-highest text-on-surface flex items-center justify-center disabled:opacity-40 disabled:pointer-events-none transition-colors"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const parsed = Number(pageInput);
                  if (Number.isFinite(parsed)) {
                    scrollToPage(Math.trunc(parsed));
                  } else {
                    setPageInput(String(currentPage));
                  }
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-surface-container-low border border-surface-container-highest font-label text-[12px] font-semibold text-on-surface tabular-nums"
              >
                <input
                  type="text"
                  inputMode="numeric"
                  aria-label="Current page number"
                  value={pageInput}
                  onChange={(e) => setPageInput(e.target.value.replace(/[^\d]/g, ''))}
                  onBlur={() => {
                    const parsed = Number(pageInput);
                    if (Number.isFinite(parsed) && parsed >= 1) {
                      scrollToPage(Math.trunc(parsed));
                    } else {
                      setPageInput(String(currentPage));
                    }
                  }}
                  className="w-7 text-center bg-transparent text-on-surface focus:outline-none tabular-nums"
                />
                <span className="text-on-surface-variant">/ {numPages}</span>
              </form>

              <button
                type="button"
                disabled={currentPage >= numPages}
                onClick={() => scrollToPage(currentPage + 1)}
                aria-label="Next page"
                title="Next page"
                className="w-8 h-8 rounded-lg bg-surface-container-low hover:bg-surface-container border border-surface-container-highest text-on-surface flex items-center justify-center disabled:opacity-40 disabled:pointer-events-none transition-colors"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {/* Right: Zoom, Rotate, View Mode, Fullscreen */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {numPages > 0 && (
            <>
              {/* Zoom Group */}
              <div className="inline-flex items-center rounded-lg bg-surface-container-low border border-surface-container-highest overflow-hidden">
                <button
                  type="button"
                  onClick={handleZoomOut}
                  disabled={zoom <= MIN_ZOOM}
                  aria-label="Zoom out"
                  title="Zoom out"
                  className="w-8 h-8 hover:bg-surface-container text-on-surface flex items-center justify-center disabled:opacity-40 disabled:pointer-events-none transition-colors"
                >
                  <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={handleZoomReset}
                  title="Reset zoom to fit width"
                  className="px-2 h-8 hover:bg-surface-container font-label text-[12px] font-semibold text-on-surface tabular-nums border-x border-surface-container-highest transition-colors"
                >
                  {zoomPercent}%
                </button>
                <button
                  type="button"
                  onClick={handleZoomIn}
                  disabled={zoom >= MAX_ZOOM}
                  aria-label="Zoom in"
                  title="Zoom in"
                  className="w-8 h-8 hover:bg-surface-container text-on-surface flex items-center justify-center disabled:opacity-40 disabled:pointer-events-none transition-colors"
                >
                  <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </>
          )}

          {/* Fullscreen Toggle */}
          <button
            type="button"
            onClick={() => void handleToggleFullscreen()}
            aria-label={isFullscreen ? 'Exit fullscreen view' : 'Open fullscreen view'}
            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
            className={`inline-flex items-center gap-1.5 h-8 px-2.5 sm:px-3 rounded-lg font-label text-[12px] font-semibold transition-colors whitespace-nowrap ${
              isFullscreen
                ? 'bg-primary text-on-primary hover:opacity-95'
                : 'bg-primary text-on-primary hover:opacity-95'
            }`}
          >
            {isFullscreen ? (
              <>
                <Minimize className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Exit Fullscreen</span>
              </>
            ) : (
              <>
                <Maximize className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Fullscreen</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Protected Canvas Viewport */}
      <div
        ref={scrollAreaRef}
        className={`flex-1 overflow-y-auto p-2 sm:p-5 bg-surface-container/75 relative ${
          zoom <= 1 ? 'overflow-x-hidden' : 'overflow-x-auto'
        }`}
      >
        {isLoading ? (
          <div className="h-full min-h-[360px] flex flex-col items-center justify-center gap-3.5 text-center p-6">
            <div
              role="progressbar"
              aria-label="PDF loading progress"
              aria-valuenow={loadProgress}
              aria-valuemin={0}
              aria-valuemax={100}
              className="relative w-20 h-20 flex items-center justify-center"
            >
              <svg
                viewBox="0 0 80 80"
                className="w-full h-full -rotate-90"
                aria-hidden="true"
              >
                <circle
                  cx="40"
                  cy="40"
                  r="34"
                  fill="none"
                  strokeWidth="5"
                  className="stroke-surface-container-highest"
                />
                <circle
                  cx="40"
                  cy="40"
                  r="34"
                  fill="none"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 34}
                  strokeDashoffset={
                    2 * Math.PI * 34 * (1 - Math.max(4, loadProgress) / 100)
                  }
                  className="stroke-primary transition-[stroke-dashoffset] duration-200 ease-out"
                />
              </svg>
              <span className="absolute font-label text-[16px] font-bold text-on-surface tabular-nums">
                {loadProgress}%
              </span>
            </div>

            <p className="font-title text-[14px] font-semibold text-on-surface">
              Loading PDF
            </p>
          </div>
        ) : loadError ? (
          <div className="h-full min-h-[360px] flex flex-col items-center justify-center gap-4 text-center p-6 max-w-md mx-auto">
            <div className="w-12 h-12 rounded-xl bg-surface-container-lowest border border-surface-container-highest text-on-warning-container flex items-center justify-center">
              <AlertCircle className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1">
              <p className="font-headline text-[16px] font-semibold text-on-surface">
                Could Not Load Document
              </p>
              <p className="font-body text-[13px] text-on-surface-variant leading-relaxed">
                {loadError}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setReloadNonce((n) => n + 1)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[12.5px] font-semibold hover:opacity-95 transition-opacity"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Retry Loading</span>
            </button>
          </div>
        ) : !pdfDoc ? (
          <div className="max-w-2xl mx-auto my-4 p-6 rounded-xl bg-surface-container-lowest border border-surface-container-highest flex flex-col gap-3">
            <div className="flex items-center gap-2 text-primary">
              <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="font-label text-[12px] font-semibold">
                Class Study Notes
              </span>
            </div>
            <h3 className="font-headline text-[18px] font-semibold text-on-surface">
              {title}
            </h3>
            <p className="font-body text-[13.5px] text-on-surface-variant leading-relaxed">
              {fallbackSummary ||
                'Class panel notes will appear here once uploaded for this lecture.'}
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4 pb-6">
            {pageNumbers.map((pageNum) => (
              <ProtectedPdfPage
                key={`scroll-${pageNum}`}
                pdfDoc={pdfDoc}
                pageNumber={pageNum}
                containerWidth={containerWidth}
                zoom={zoom}
                eager={pageNum <= 2}
                scrollRoot={scrollAreaRef.current}
                watermarkText={watermarkText}
                onVisible={handleVisiblePage}
              />
            ))}
          </div>
        )}
      </div>

      {/* Subtle Bottom Status Strip (Visible on mobile/tablet; hidden on desktop so PDF gets full space) */}
      <div className="px-3.5 py-2 bg-surface-container-lowest border-t border-surface-container flex lg:hidden items-center justify-between gap-2 shrink-0">
        <span className="inline-flex items-center gap-1.5 font-label text-[11.5px] font-medium text-on-surface-variant truncate">
          <BookOpen className="w-3 h-3 text-primary shrink-0" aria-hidden="true" />
          <span className="truncate">Class Panel Notes</span>
        </span>
        {numPages > 0 && (
          <span className="font-label text-[11.5px] font-semibold text-on-surface-variant tabular-nums shrink-0">
            Page {currentPage} of {numPages}
          </span>
        )}
      </div>
    </div>
  );
}
