import { useEffect, useState } from 'react';
import { Maximize2, Minimize2, RotateCcw, ZoomIn, ZoomOut, X, Image as ImageIcon } from 'lucide-react';
import { getMediaAsset } from '../lib/firestoreService';
import { isSafeImageUrl } from '../lib/crypto';

interface ZoomableImageProps {
  assetId?: string;
  imageUrl?: string;
  alt: string;
  caption?: string;
  emptyTitle?: string;
  emptyDescription?: string;
}

export function ZoomableImage({
  assetId,
  imageUrl,
  alt,
  caption,
  emptyTitle = 'Puzzle sheet awaiting administrator upload',
  emptyDescription = 'The event administrator can upload the original puzzle image in the Admin Dashboard → Puzzle Manager.',
}: ZoomableImageProps) {
  const [resolvedSrc, setResolvedSrc] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(assetId));
  const [failed, setFailed] = useState<boolean>(false);
  const [zoom, setZoom] = useState<number>(1);
  const [fullscreen, setFullscreen] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    setFailed(false);
    setZoom(1);

    if (assetId) {
      setLoading(true);
      getMediaAsset(assetId)
        .then((asset) => {
          if (!active) return;
          setResolvedSrc(asset?.dataUrl || null);
          setLoading(false);
        })
        .catch(() => {
          if (!active) return;
          setResolvedSrc(null);
          setFailed(true);
          setLoading(false);
        });
    } else if (imageUrl && isSafeImageUrl(imageUrl)) {
      setResolvedSrc(imageUrl);
      setLoading(false);
    } else {
      setResolvedSrc(null);
      setLoading(false);
    }

    return () => {
      active = false;
    };
  }, [assetId, imageUrl]);

  useEffect(() => {
    if (!fullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreen(false);
      if (e.key === '+' || e.key === '=') setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))));
      if (e.key === '-') setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fullscreen]);

  const zoomIn = () => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))));
  const zoomOut = () => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))));
  const resetZoom = () => setZoom(1);

  if (loading) {
    return (
      <div className="w-full min-h-[360px] rounded-xl bg-white border border-[#24364B]/12 flex items-center justify-center text-sm text-[#24364B]/65">
        Loading original puzzle sheet...
      </div>
    );
  }

  if (!resolvedSrc || failed) {
    return (
      <div className="w-full min-h-[320px] rounded-xl bg-white border border-dashed border-[#24364B]/25 flex flex-col items-center justify-center p-8 text-center">
        <div className="w-12 h-12 rounded-full bg-[#24364B]/6 flex items-center justify-center mb-4">
          <ImageIcon className="w-6 h-6 text-[#D6A84F]" />
        </div>
        <p className="text-base font-semibold text-[#24364B] mb-1.5">{emptyTitle}</p>
        <p className="text-sm text-[#24364B]/65 max-w-md leading-relaxed">{emptyDescription}</p>
      </div>
    );
  }

  const isFitMode = zoom === 1;

  return (
    <>
      <div className="bg-white border border-[#24364B]/12 rounded-xl overflow-hidden shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2 border-b border-[#24364B]/10 bg-[#F7F7F3]/70">
          <span className="text-xs font-medium text-[#24364B]/75 tabular-nums">
            {isFitMode ? 'Fit to Screen (100%)' : `Zoom: ${Math.round(zoom * 100)}%`}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={zoomOut}
              disabled={zoom <= 1}
              aria-label="Zoom out"
              className="p-1.5 rounded-md text-[#24364B] hover:bg-[#24364B]/8 disabled:opacity-35 transition-colors cursor-pointer"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={zoomIn}
              disabled={zoom >= 3}
              aria-label="Zoom in"
              className="p-1.5 rounded-md text-[#24364B] hover:bg-[#24364B]/8 disabled:opacity-35 transition-colors cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={resetZoom}
              disabled={zoom === 1}
              aria-label="Reset zoom"
              className="p-1.5 rounded-md text-[#24364B] hover:bg-[#24364B]/8 disabled:opacity-35 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setFullscreen(true)}
              aria-label="Open fullscreen viewer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-[#24364B] bg-[#24364B]/6 hover:bg-[#24364B]/12 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              Fullscreen
            </button>
          </div>
        </div>

        <div
          className={`bg-white p-3 sm:p-4 flex justify-center ${
            isFitMode
              ? 'overflow-hidden items-center'
              : 'overflow-auto max-h-[66vh] items-start'
          }`}
        >
          <img
            src={resolvedSrc}
            alt={alt}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            style={
              isFitMode
                ? undefined
                : {
                    width: `${zoom * 100}%`,
                    maxWidth: 'none',
                  }
            }
            className={
              isFitMode
                ? 'w-auto h-auto max-w-full max-h-[56vh] sm:max-h-[64vh] object-contain rounded-md select-none'
                : 'h-auto rounded-md transition-[width] duration-150 select-none'
            }
          />
        </div>

        {caption && (
          <div className="px-4 py-2.5 border-t border-[#24364B]/10 bg-[#F7F7F3]/50 text-xs text-[#24364B]/70">
            {caption}
          </div>
        )}
      </div>

      {fullscreen && (
        <div
          className="fixed inset-0 z-50 bg-[#24364B]/95 flex flex-col"
          role="dialog"
          aria-modal="true"
          aria-label={alt}
        >
          <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-[#F7F7F3]/15 text-[#F7F7F3]">
            <span className="text-sm font-medium truncate">{alt}</span>
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs font-mono tabular-nums text-[#D6A84F] mr-1">
                {isFitMode ? 'Fit' : `${Math.round(zoom * 100)}%`}
              </span>
              <button
                type="button"
                onClick={zoomOut}
                disabled={zoom <= 1}
                aria-label="Zoom out"
                className="p-2 rounded-md hover:bg-[#F7F7F3]/10 disabled:opacity-35 cursor-pointer"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={zoomIn}
                disabled={zoom >= 3}
                aria-label="Zoom in"
                className="p-2 rounded-md hover:bg-[#F7F7F3]/10 disabled:opacity-35 cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={resetZoom}
                aria-label="Reset zoom"
                className="p-2 rounded-md hover:bg-[#F7F7F3]/10 cursor-pointer"
              >
                <Minimize2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setFullscreen(false)}
                aria-label="Close fullscreen"
                className="p-2 rounded-md bg-[#F7F7F3]/10 hover:bg-[#F7F7F3]/20 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div
            className={`flex-1 p-4 sm:p-6 flex justify-center ${
              isFitMode
                ? 'overflow-hidden items-center'
                : 'overflow-auto items-start'
            }`}
          >
            <img
              src={resolvedSrc}
              alt={alt}
              referrerPolicy="no-referrer"
              style={
                isFitMode
                  ? undefined
                  : {
                      width: `${zoom * 100}%`,
                      maxWidth: 'none',
                    }
              }
              className={
                isFitMode
                  ? 'w-auto h-auto max-w-full max-h-[calc(100vh-110px)] object-contain rounded-lg shadow-2xl bg-white select-none'
                  : 'h-auto rounded-lg shadow-2xl bg-white select-none'
              }
            />
          </div>
        </div>
      )}
    </>
  );
}
