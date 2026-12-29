'use client';

import React from 'react';
import Link from 'next/link';
import { useApp } from '@/components/providers/AppProvider';
import { PhotoFrame } from '@/components/shared/PhotoFrame';
import { StarDisplay } from '@/components/shared/StarDisplay';
import { formatPrice } from '@/lib/constants';
import type { Category, Item } from '@/lib/types';

interface ItemCardProps {
  item: Item;
  category?: Category;
}

export function ItemCard({ item, category }: ItemCardProps) {
  const { locale, t } = useApp();
  const title = locale === 'ar' ? item.titleAr || item.titleEn : item.titleEn || item.titleAr;
  const catLabel = category
    ? locale === 'ar'
      ? category.nameAr
      : category.nameEn
    : '';
  const conditionLabel = t.conditions[item.condition];
  const statusLabel = item.status !== 'available' ? t.statuses[item.status] : null;

  return (
    <Link
      href={`/item/${item.id}`}
      className="group block reveal-up transition-all duration-500 ease-out hover:-translate-y-1.5 hover:border-[var(--gold)]"
      style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border)' }}
    >
      <div className="aspect-[4/3] w-full overflow-hidden">
        <PhotoFrame
          photoId={item.coverPhotoId || item.photoIds?.[0]}
          alt={title}
          placeholderLabel={t.collections.photoPlaceholder}
          imgClassName="object-cover group-hover:scale-[1.06]"
        />
      </div>

      <div className="p-5 sm:p-6 space-y-2.5">
        <div className="flex items-center justify-between gap-3 text-xs" style={{ color: 'var(--fg-soft)' }}>
          <div className="flex items-center gap-2 min-w-0 truncate">
            {catLabel && <span className="truncate">{catLabel}</span>}
            {catLabel && <span aria-hidden="true">·</span>}
            <span className="whitespace-nowrap">{conditionLabel}</span>
          </div>
          {statusLabel && (
            <span className="whitespace-nowrap font-medium" style={{ color: 'var(--gold)' }}>
              {statusLabel}
            </span>
          )}
        </div>

        <h3
          className="text-xl leading-snug line-clamp-1 transition-colors group-hover:opacity-85"
          style={{ color: 'var(--fg)' }}
        >
          {title}
        </h3>

        <div className="pt-2 flex items-center justify-between gap-3 hairline-t">
          <span className="text-sm font-medium tabular-nums" style={{ color: 'var(--gold)' }}>
            {formatPrice(item.price, item.currency, locale)}
          </span>
          {item.ratingCount > 0 && (
            <StarDisplay rating={item.ratingAvg} count={item.ratingCount} showValue size="sm" />
          )}
        </div>
      </div>
    </Link>
  );
}
