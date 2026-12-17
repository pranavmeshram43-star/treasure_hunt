import { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { getMediaAsset } from '../lib/firestoreService';
import { isSafeImageUrl } from '../lib/crypto';

interface MediaImageProps {
  assetId?: string;
  imageUrl?: string;
  alt: string;
  className?: string;
  emptyLabel?: string;
  onResolvedUrl?: (url: string | null) => void;
}

export function MediaImage({
  assetId,
  imageUrl,
  alt,
  className = '',
  emptyLabel = 'No image uploaded yet',
  onResolvedUrl,
}: MediaImageProps) {
  const [src, setSrc] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(assetId));
  const [failed, setFailed] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    setFailed(false);

    if (assetId) {
      setLoading(true);
      getMediaAsset(assetId)
        .then((asset) => {
          if (!active) return;
          const url = asset?.dataUrl || null;
          setSrc(url);
          onResolvedUrl?.(url);
          setLoading(false);
        })
        .catch(() => {
          if (!active) return;
          setSrc(null);
          onResolvedUrl?.(null);
          setFailed(true);
          setLoading(false);
        });
    } else if (imageUrl && isSafeImageUrl(imageUrl)) {
      setSrc(imageUrl);
      onResolvedUrl?.(imageUrl);
      setLoading(false);
    } else {
      setSrc(null);
      onResolvedUrl?.(null);
      setLoading(false);
    }

    return () => {
      active = false;
    };
  }, [assetId, imageUrl]);

  if (loading) {
    return (
      <div
        className={`flex items-center justify-center bg-[#24364B]/5 text-[#24364B]/60 text-sm animate-pulse ${className}`}
      >
        Loading image...
      </div>
    );
  }

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-[#F7F7F3] border border-dashed border-[#24364B]/20 text-[#24364B]/60 p-6 text-center ${className}`}
      >
        <ImageOff className="w-6 h-6 text-[#D6A84F]" />
        <span className="text-xs font-medium">{emptyLabel}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
