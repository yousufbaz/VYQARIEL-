'use client';

import React, { useState } from 'react';
import { Check, Trash2, X } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { StarDisplay } from '@/components/shared/StarDisplay';
import { deleteReview, moderateReview } from '@/lib/firestore-service';
import type { Item, Review, ReviewStatus } from '@/lib/types';

interface ReviewsManagerProps {
  reviews: Review[];
  items: Item[];
  onRefresh: () => void;
}

export function ReviewsManager({ reviews, items, onRefresh }: ReviewsManagerProps) {
  const { t, locale } = useApp();
  const [filter, setFilter] = useState<'all' | ReviewStatus>('pending');
  const [busyId, setBusyId] = useState<string | null>(null);

  const itemMap = new Map(items.map((i) => [i.id, i]));
  const filtered = filter === 'all' ? reviews : reviews.filter((r) => r.status === filter);

  const act = async (id: string, itemId: string, status: ReviewStatus) => {
    setBusyId(id);
    try {
      await moderateReview(id, itemId, status);
      onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (id: string, itemId: string) => {
    setBusyId(id);
    try {
      await deleteReview(id, itemId);
      onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        {(['pending', 'approved', 'rejected', 'all'] as const).map((key) => {
          const active = filter === key;
          const label =
            key === 'pending'
              ? t.admin.pendingBadge
              : key === 'approved'
                ? t.admin.approvedBadge
                : key === 'rejected'
                  ? t.admin.rejectedBadge
                  : t.collections.allCategories;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className="px-4 py-1.5 text-xs cursor-pointer transition-colors"
              style={{
                backgroundColor: active ? 'var(--gold)' : 'transparent',
                color: active ? 'var(--gold-ink)' : 'var(--fg-muted)',
                border: active ? '1px solid var(--gold)' : '1px solid var(--border)',
              }}
            >
              {label}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <p className="py-12 text-center text-sm" style={{ color: 'var(--fg-soft)' }}>
          {t.admin.noData}
        </p>
      ) : (
        <div className="divide-y hairline-t hairline-b" style={{ borderColor: 'var(--border)' }}>
          {filtered.map((rev) => {
            const item = itemMap.get(rev.itemId);
            const itemTitle = item ? (locale === 'ar' ? item.titleAr : item.titleEn) : rev.itemId;
            return (
              <div
                key={rev.id}
                className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                style={{ borderColor: 'var(--border)' }}
              >
                <div className="space-y-1.5 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-3 text-xs" style={{ color: 'var(--fg-soft)' }}>
                    <span className="font-medium text-sm" style={{ color: 'var(--fg)' }}>
                      {rev.authorName}
                    </span>
                    <StarDisplay rating={rev.rating} size="sm" />
                    <span>· {itemTitle}</span>
                    <span style={{ color: rev.status === 'approved' ? 'var(--status-ok)' : rev.status === 'pending' ? 'var(--status-warn)' : 'var(--status-err)' }}>
                      · {rev.status === 'approved' ? t.admin.approvedBadge : rev.status === 'pending' ? t.admin.pendingBadge : t.admin.rejectedBadge}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--fg-muted)' }}>
                    {rev.comment}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {rev.status !== 'approved' && (
                    <button
                      type="button"
                      disabled={busyId === rev.id}
                      onClick={() => act(rev.id, rev.itemId, 'approved')}
                      className="h-9 px-3 inline-flex items-center gap-1 text-xs cursor-pointer"
                      style={{ border: '1px solid var(--status-ok)', color: 'var(--status-ok)' }}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{t.admin.approve}</span>
                    </button>
                  )}
                  {rev.status !== 'rejected' && (
                    <button
                      type="button"
                      disabled={busyId === rev.id}
                      onClick={() => act(rev.id, rev.itemId, 'rejected')}
                      className="h-9 px-3 inline-flex items-center gap-1 text-xs cursor-pointer"
                      style={{ border: '1px solid var(--status-warn)', color: 'var(--status-warn)' }}
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>{t.admin.reject}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busyId === rev.id}
                    onClick={() => remove(rev.id, rev.itemId)}
                    aria-label={t.admin.delete}
                    className="h-9 w-9 flex items-center justify-center cursor-pointer"
                    style={{ color: 'var(--status-err)' }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
