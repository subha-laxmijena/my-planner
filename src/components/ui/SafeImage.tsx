import React, { useEffect, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { authFetch } from '../../lib/firebase';

const mediaUrlCache = new Map<string, string>();

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = '',
  fallbackTitle,
}) => {
  const [failed, setFailed] = useState(false);
  const [resolvedSrc, setResolvedSrc] = useState<string | undefined>(() => {
    if (!src) return undefined;
    if (src.startsWith('/api/media/')) return mediaUrlCache.get(src);
    return src;
  });

  useEffect(() => {
    setFailed(false);
    if (!src) {
      setResolvedSrc(undefined);
      return;
    }

    if (!src.startsWith('/api/media/')) {
      setResolvedSrc(src);
      return;
    }

    const cached = mediaUrlCache.get(src);
    if (cached) {
      setResolvedSrc(cached);
      return;
    }

    let cancelled = false;
    authFetch(src)
      .then(async (res) => {
        if (!res.ok) throw new Error('Image fetch failed');
        const blob = await res.blob();
        const objectUrl = URL.createObjectURL(blob);
        mediaUrlCache.set(src, objectUrl);
        if (!cancelled) setResolvedSrc(objectUrl);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [src]);

  if (!src || failed || !resolvedSrc) {
    return (
      <div
        className={`flex flex-col items-center justify-center p-4 text-center ${className}`}
        style={{
          background:
            'linear-gradient(135deg, rgba(103,20,63,0.14) 0%, rgba(213,43,136,0.16) 55%, rgba(200,164,217,0.22) 100%)',
        }}
        aria-label={alt}
      >
        <ImageIcon className="w-6 h-6 text-[var(--accent-primary)] opacity-60 mb-1.5" />
        {fallbackTitle && (
          <span className="font-editorial text-xs italic text-[var(--text-secondary)] line-clamp-2">
            {fallbackTitle}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
