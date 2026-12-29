'use client';

import React, { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { isSafeImageSrc } from '@/lib/constants';
import { fetchPhotoById } from '@/lib/firestore-service';

interface PhotoFrameProps {
  photoId?: string | null;
  fallbackSrc?: string | null;
  alt: string;
  className?: string;
  imgClassName?: string;
  placeholderLabel?: string;
  priority?: boolean;
}

export function PhotoFrame({
  photoId,
  fallbackSrc,
  alt,
  className = '',
  imgClassName = 'object-cover',
  placeholderLabel,
  priority = false,
}: PhotoFrameProps) {
  const safeFallback = fallbackSrc && isSafeImageSrc(fallbackSrc) ? fallbackSrc : null;
  const [loadedDoc, setLoadedDoc] = useState<{ id: string; url: string } | null>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  useEffect(() => {
    if (!photoId) return;
    let active = true;

    fetchPhotoById(photoId)
      .then((doc) => {
        if (!active) return;
        if (doc && isSafeImageSrc(doc.dataUrl)) {
          setLoadedDoc({ id: photoId, url: doc.dataUrl });
        }
      })
      .catch(() => {
        // Fallback gracefully to placeholder
      });

    return () => {
      active = false;
    };
  }, [photoId]);

  const src = photoId && loadedDoc?.id === photoId ? loadedDoc.url : safeFallback;
  const failed = Boolean(src && failedSrc === src);

  if (!src || failed) {
    return (
      <div
        className={`w-full h-full flex flex-col items-center justify-center gap-3 select-none ${className}`}
        style={{
          background:
            'radial-gradient(circle at 50% 35%, var(--bg-subtle) 0%, var(--bg-elevated) 75%)',
          color: 'var(--fg-soft)',
        }}
      >
        <ImageOff className="w-6 h-6 opacity-45" strokeWidth={1.25} />
        <span className="font-wordmark text-[11px] tracking-[0.22em] opacity-65">VYQARIEL</span>
        {placeholderLabel && <span className="text-xs opacity-75 px-4 text-center">{placeholderLabel}</span>}
      </div>
    );
  }

  return (
    <div className={`relative w-full h-full overflow-hidden ${className}`} style={{ backgroundColor: 'var(--bg-elevated)' }}>
      {/* Using standard img here because uploaded Firestore photos are dynamic base64 data URLs */}
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading={priority ? 'eager' : 'lazy'}
        onError={() => setFailedSrc(src)}
        className={`w-full h-full transition-transform duration-700 ease-out ${imgClassName}`}
      />
    </div>
  );
}
