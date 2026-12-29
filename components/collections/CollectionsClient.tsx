'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { ItemCard } from '@/components/shared/ItemCard';
import { PageShell } from '@/components/shared/MotionPrimitives';
import { CONDITIONS, INITIAL_CATEGORIES, ITEM_STATUSES, type ItemCondition, type ItemStatus } from '@/lib/constants';
import { fetchVisibleCategories, fetchVisibleItems } from '@/lib/firestore-service';
import type { Category, Item } from '@/lib/types';

type SortOption = 'newest' | 'price_asc' | 'price_desc' | 'rating';

export function CollectionsClient() {
  const { t, locale } = useApp();
  const searchParams = useSearchParams();
  const router = useRouter();

  const selectedCategory = searchParams.get('category') || 'all';
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCondition, setSelectedCondition] = useState<ItemCondition | 'all'>('all');
  const [selectedStatus, setSelectedStatus] = useState<ItemStatus | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchVisibleCategories().catch(() => []),
      fetchVisibleItems(100).catch(() => []),
    ]).then(([cats, fetchedItems]) => {
      if (!active) return;
      setCategories(cats);
      setItems(fetchedItems);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const displayCategories: Category[] = useMemo(() => {
    if (categories.length > 0) return categories;
    return INITIAL_CATEGORIES.map((c) => ({ ...c, coverPhotoId: '' }));
  }, [categories]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    for (const c of displayCategories) map.set(c.id, c);
    return map;
  }, [displayCategories]);

  const selectCategory = (id: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (id === 'all') {
      params.delete('category');
    } else {
      params.set('category', id);
    }
    const qs = params.toString();
    router.replace(qs ? `/collections?${qs}` : '/collections', { scroll: false });
  };

  const resetFilters = () => {
    selectCategory('all');
    setSearchQuery('');
    setSelectedCondition('all');
    setSelectedStatus('all');
    setSortBy('newest');
  };

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = items.filter((item) => {
      if (selectedCategory !== 'all' && item.categoryId !== selectedCategory) return false;
      if (selectedCondition !== 'all' && item.condition !== selectedCondition) return false;
      if (selectedStatus !== 'all' && item.status !== selectedStatus) return false;
      if (q) {
        const hay = `${item.titleAr} ${item.titleEn} ${item.descriptionAr} ${item.descriptionEn}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'price_asc') {
      sorted.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price_desc') {
      sorted.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'rating') {
      sorted.sort((a, b) => (b.ratingAvg || 0) - (a.ratingAvg || 0) || (b.ratingCount || 0) - (a.ratingCount || 0));
    }
    return sorted;
  }, [items, selectedCategory, selectedCondition, selectedStatus, searchQuery, sortBy]);

  const hasActiveFilters =
    selectedCategory !== 'all' ||
    searchQuery.trim().length > 0 ||
    selectedCondition !== 'all' ||
    selectedStatus !== 'all';

  return (
    <PageShell className="max-w-[1280px] mx-auto px-5 sm:px-8 pt-28 sm:pt-36 pb-16">
      {/* Header */}
      <div className="space-y-4 pb-10 hairline-b">
        <p className="text-xs font-medium" style={{ color: 'var(--gold)' }}>
          {t.collections.eyebrow}
        </p>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <h1 className="font-display text-4xl sm:text-5xl leading-tight" style={{ color: 'var(--fg)' }}>
            {t.collections.title}
          </h1>
          <p className="text-sm tabular-nums" style={{ color: 'var(--fg-soft)' }}>
            {t.collections.resultsCount(filteredItems.length)}
          </p>
        </div>
        <p className="text-sm sm:text-base max-w-2xl leading-relaxed" style={{ color: 'var(--fg-muted)' }}>
          {t.collections.lead}
        </p>
      </div>

      {/* Category Filter Tabs (Functional Controls) */}
      <div className="pt-8 pb-6 flex items-center gap-2 overflow-x-auto">
        <button
          type="button"
          onClick={() => selectCategory('all')}
          className="px-4 py-2 text-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          style={{
            backgroundColor: selectedCategory === 'all' ? 'var(--gold)' : 'transparent',
            color: selectedCategory === 'all' ? 'var(--gold-ink)' : 'var(--fg-muted)',
            border: selectedCategory === 'all' ? '1px solid var(--gold)' : '1px solid var(--border)',
          }}
        >
          {t.collections.allCategories}
        </button>
        {displayCategories.map((cat) => {
          const active = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => selectCategory(cat.id)}
              className="px-4 py-2 text-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              style={{
                backgroundColor: active ? 'var(--gold)' : 'transparent',
                color: active ? 'var(--gold-ink)' : 'var(--fg-muted)',
                border: active ? '1px solid var(--gold)' : '1px solid var(--border)',
              }}
            >
              {locale === 'ar' ? cat.nameAr : cat.nameEn}
            </button>
          );
        })}
      </div>

      {/* Search & Controls Bar */}
      <div className="pb-10 space-y-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
              strokeWidth={1.5}
              style={{ color: 'var(--fg-soft)' }}
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.collections.searchPlaceholder}
              aria-label={t.collections.searchPlaceholder}
              className="w-full h-11 ps-10 pe-4 text-sm outline-none transition-colors"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border)',
                color: 'var(--fg)',
              }}
            />
          </div>

          <div className="flex items-center gap-3">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label={t.collections.sortLabel}
              className="h-11 px-4 text-sm outline-none cursor-pointer flex-1 sm:flex-none"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border)',
                color: 'var(--fg)',
              }}
            >
              <option value="newest">{t.collections.sortNewest}</option>
              <option value="price_asc">{t.collections.sortPriceAsc}</option>
              <option value="price_desc">{t.collections.sortPriceDesc}</option>
              <option value="rating">{t.collections.sortRating}</option>
            </select>

            <button
              type="button"
              onClick={() => setFiltersOpen((p) => !p)}
              aria-expanded={filtersOpen}
              className="h-11 px-4 inline-flex items-center gap-2 text-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              style={{
                backgroundColor: filtersOpen ? 'var(--gold-soft)' : 'var(--bg-card)',
                border: '1px solid var(--border)',
                color: filtersOpen ? 'var(--gold)' : 'var(--fg)',
              }}
            >
              <SlidersHorizontal className="w-4 h-4" strokeWidth={1.5} />
              <span>{t.collections.filterCondition}</span>
            </button>
          </div>
        </div>

        {filtersOpen && (
          <div
            className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-end"
            style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
          >
            <div className="space-y-1.5">
              <label className="text-xs block" style={{ color: 'var(--fg-soft)' }}>
                {t.collections.filterCondition}
              </label>
              <select
                value={selectedCondition}
                onChange={(e) => setSelectedCondition(e.target.value as ItemCondition | 'all')}
                className="w-full h-10 px-3 text-sm outline-none"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border)',
                  color: 'var(--fg)',
                }}
              >
                <option value="all">{t.collections.filterAll}</option>
                {CONDITIONS.map((cond) => (
                  <option key={cond} value={cond}>
                    {t.conditions[cond]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs block" style={{ color: 'var(--fg-soft)' }}>
                {t.collections.filterStatus}
              </label>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value as ItemStatus | 'all')}
                className="w-full h-10 px-3 text-sm outline-none"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border)',
                  color: 'var(--fg)',
                }}
              >
                <option value="all">{t.collections.allCategories}</option>
                {ITEM_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {t.statuses[st]}
                  </option>
                ))}
              </select>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="h-10 px-4 inline-flex items-center justify-center gap-2 text-xs cursor-pointer transition-colors"
                style={{ border: '1px solid var(--border-strong)', color: 'var(--fg)' }}
              >
                <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>{t.collections.resetFilters}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {[0, 1, 2, 3, 4, 5].map((n) => (
            <div
              key={n}
              className="aspect-[4/4.6] animate-pulse"
              style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
            />
          ))}
        </div>
      ) : filteredItems.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {filteredItems.map((item) => (
            <ItemCard key={item.id} item={item} category={categoryMap.get(item.categoryId)} />
          ))}
        </div>
      ) : (
        <div
          className="py-20 px-6 text-center space-y-4"
          style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
        >
          <p className="font-wordmark text-xs tracking-[0.24em]" style={{ color: 'var(--gold)' }}>
            VYQARIEL
          </p>
          <h2 className="font-display text-2xl sm:text-3xl" style={{ color: 'var(--fg)' }}>
            {items.length === 0 ? t.home.emptyItemsTitle : t.collections.emptyTitle}
          </h2>
          <p className="text-sm max-w-md mx-auto leading-relaxed" style={{ color: 'var(--fg-muted)' }}>
            {items.length === 0 ? t.home.emptyItemsBody : t.collections.emptyBody}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-2 px-6 py-2.5 text-sm cursor-pointer transition-opacity hover:opacity-85"
              style={{ backgroundColor: 'var(--gold)', color: 'var(--gold-ink)' }}
            >
              {t.collections.resetFilters}
            </button>
          )}
        </div>
      )}
    </PageShell>
  );
}
