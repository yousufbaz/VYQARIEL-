'use client';

import React from 'react';
import { Star } from 'lucide-react';

interface StarDisplayProps {
  rating: number;
  size?: 'sm' | 'md';
  showValue?: boolean;
  count?: number;
}

export function StarDisplay({ rating, size = 'sm', showValue = false, count }: StarDisplayProps) {
  const safeRating = Math.max(0, Math.min(5, rating || 0));
  const px = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';

  return (
    <div className="inline-flex items-center gap-1.5" aria-label={`${safeRating.toFixed(1)} / 5`}>
      <span className="inline-flex items-center gap-0.5" dir="ltr">
        {[1, 2, 3, 4, 5].map((idx) => {
          const filled = safeRating >= idx - 0.25;
          return (
            <Star
              key={idx}
              className={px}
              strokeWidth={1.5}
              style={{
                color: filled ? 'var(--gold)' : 'var(--border-strong)',
                fill: filled ? 'var(--gold)' : 'transparent',
              }}
            />
          );
        })}
      </span>
      {showValue && (
        <span className="text-xs tabular-nums" style={{ color: 'var(--fg-muted)' }}>
          {safeRating.toFixed(1)}
          {typeof count === 'number' ? ` (${count})` : ''}
        </span>
      )}
    </div>
  );
}
