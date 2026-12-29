'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Maximize2,
  MessageCircle,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { ItemReviewsSection } from '@/components/item/ItemReviewsSection';
import { PageShell } from '@/components/shared/MotionPrimitives';
import { StarDisplay } from '@/components/shared/StarDisplay';
import { buildWhatsAppUrl, formatPrice, isSafeImageSrc } from '@/lib/constants';
import { fetchItemById, fetchPhotosByIds, fetchVisibleCategories } from '@/lib/firestore-service';
import type { Category, Item, PhotoDoc } from '@/lib/types';

export function ItemDetailClient({ itemId }: { itemId: string }) {
  const { t, locale, dir } = useApp();
  const [item, setItem] = useState<Item | null>(null);
  const [category, setCategory] = useState<Category | null>(null);
  const [photos, setPhotos] = useState<PhotoDoc[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeIdx, setActiveIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareUrl, setShareUrl] = useState('');

  const BackArrow = dir === 'rtl' ? ArrowRight : ArrowLeft;

  useEffect(() => {
    queueMicrotask(() => setShareUrl(window.location.href));
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([fetchItemById(itemId).catch(() => null), fetchVisibleCategories().catch(() => [])])
      .then(async ([foundItem, cats]) => {
        if (!active) return;
        if (!foundItem || !foundItem.visible) {
          setItem(null);
          setLoading(false);
          return;
        }
        setItem(foundItem);
        setCategory(cats.find((c) => c.id === foundItem.categoryId) || null);
        if (foundItem.photoIds?.length) {
          const loadedPhotos = await fetchPhotosByIds(foundItem.photoIds);
          if (active) setPhotos(loadedPhotos.filter((p) => isSafeImageSrc(p.dataUrl)));
        }
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [itemId]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!lightboxOpen) return;
      if (e.key === 'Escape') {
        setLightboxOpen(false);
        setZoomed(false);
      } else if (e.key === 'ArrowRight' && photos.length > 1) {
        setZoomed(false);
        setActiveIdx((i) => (i + 1) % photos.length);
      } else if (e.key === 'ArrowLeft' && photos.length > 1) {
        setZoomed(false);
        setActiveIdx((i) => (i - 1 + photos.length) % photos.length);
      }
    },
    [lightboxOpen, photos.length],
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl || window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  if (loading) {
    return (
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 pt-28 sm:pt-36 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 aspect-[4/3] animate-pulse" style={{ backgroundColor: 'var(--bg-elevated)' }} />
          <div className="lg:col-span-5 space-y-5">
            <div className="h-8 w-2/3 animate-pulse" style={{ backgroundColor: 'var(--bg-elevated)' }} />
            <div className="h-12 w-1/2 animate-pulse" style={{ backgroundColor: 'var(--bg-elevated)' }} />
            <div className="h-32 w-full animate-pulse" style={{ backgroundColor: 'var(--bg-elevated)' }} />
          </div>
        </div>
      </div>
    );
  }

  if (!item) {
    return (
      <PageShell className="max-w-[1280px] mx-auto px-5 sm:px-8 pt-36 pb-24 text-center space-y-5">
        <p className="font-wordmark text-xs tracking-[0.24em]" style={{ color: 'var(--gold)' }}>
          VYQARIEL
        </p>
        <h1 className="font-display text-4xl" style={{ color: 'var(--fg)' }}>
          {t.item.notFoundTitle}
        </h1>
        <p className="text-sm max-w-md mx-auto" style={{ color: 'var(--fg-muted)' }}>
          {t.item.notFoundBody}
        </p>
        <Link
          href="/collections"
          className="inline-flex items-center gap-2 px-6 py-3 text-sm"
          style={{ backgroundColor: 'var(--gold)', color: 'var(--gold-ink)' }}
        >
          <BackArrow className="w-4 h-4" strokeWidth={1.5} />
          <span>{t.item.backToCollection}</span>
        </Link>
      </PageShell>
    );
  }

  const title = locale === 'ar' ? item.titleAr || item.titleEn : item.titleEn || item.titleAr;
  const description =
    locale === 'ar'
      ? item.descriptionAr || item.descriptionEn
      : item.descriptionEn || item.descriptionAr;
  const categoryName = category
    ? locale === 'ar'
      ? category.nameAr
      : category.nameEn
    : '';
  const activePhoto = photos[activeIdx];
  const whatsappUrl = buildWhatsAppUrl({
    itemName: item.titleAr || item.titleEn,
    itemUrl: shareUrl,
  });

  return (
    <PageShell className="max-w-[1280px] mx-auto px-5 sm:px-8 pt-24 sm:pt-32 pb-20">
      <div className="pb-8">
        <Link
          href="/collections"
          className="inline-flex items-center gap-2 text-xs transition-opacity hover:opacity-75"
          style={{ color: 'var(--fg-muted)' }}
        >
          <BackArrow className="w-3.5 h-3.5" strokeWidth={1.5} />
          <span>{t.item.backToCollection}</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Left: Photo Gallery */}
        <div className="lg:col-span-7 space-y-4 lg:sticky lg:top-24">
          <div
            className="relative aspect-[4/3] w-full overflow-hidden group"
            style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
          >
            {activePhoto ? (
              <>
                <img
                  src={activePhoto.dataUrl}
                  alt={locale === 'ar' ? activePhoto.altAr || title : activePhoto.altEn || title}
                  referrerPolicy="no-referrer"
                  onClick={() => setLightboxOpen(true)}
                  className="w-full h-full object-contain cursor-zoom-in transition-transform duration-500"
                />
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  aria-label={t.item.zoomOpen}
                  className="absolute bottom-4 end-4 h-10 px-3 inline-flex items-center gap-1.5 text-xs cursor-pointer transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: 'rgba(14,13,12,0.78)',
                    color: '#f5f1e8',
                    border: '1px solid rgba(245,241,232,0.22)',
                  }}
                >
                  <Maximize2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>{t.item.zoomOpen}</span>
                </button>
                {photos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setActiveIdx((i) => (i - 1 + photos.length) % photos.length)}
                      aria-label={t.item.prevPhoto}
                      className="absolute top-1/2 -translate-y-1/2 start-3 h-10 w-10 flex items-center justify-center cursor-pointer"
                      style={{ backgroundColor: 'rgba(14,13,12,0.68)', color: '#f5f1e8' }}
                    >
                      {dir === 'rtl' ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveIdx((i) => (i + 1) % photos.length)}
                      aria-label={t.item.nextPhoto}
                      className="absolute top-1/2 -translate-y-1/2 end-3 h-10 w-10 flex items-center justify-center cursor-pointer"
                      style={{ backgroundColor: 'rgba(14,13,12,0.68)', color: '#f5f1e8' }}
                    >
                      {dir === 'rtl' ? <ChevronLeft className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                    </button>
                  </>
                )}
              </>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-3 px-6 text-center">
                <span className="font-wordmark text-sm tracking-[0.26em]" style={{ color: 'var(--gold)' }}>
                  VYQARIEL
                </span>
                <p className="text-sm" style={{ color: 'var(--fg-muted)' }}>
                  {t.item.noPhotosTitle}
                </p>
                <p className="text-xs" style={{ color: 'var(--fg-soft)' }}>
                  {t.item.noPhotosBody}
                </p>
              </div>
            )}
          </div>

          {photos.length > 1 && (
            <div className="grid grid-cols-5 sm:grid-cols-6 gap-2.5">
              {photos.map((photo, idx) => (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  aria-label={`${title} ${idx + 1}`}
                  className="aspect-square overflow-hidden cursor-pointer transition-opacity"
                  style={{
                    border: idx === activeIdx ? '1px solid var(--gold)' : '1px solid var(--border)',
                    opacity: idx === activeIdx ? 1 : 0.65,
                    backgroundColor: 'var(--bg-elevated)',
                  }}
                >
                  <img
                    src={photo.dataUrl}
                    alt={title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Contiguous Purchase / Inquiry Module */}
        <div className="lg:col-span-5 space-y-8">
          <div className="space-y-4">
            <div className="flex items-center flex-wrap gap-2 text-xs" style={{ color: 'var(--fg-soft)' }}>
              {categoryName && <span>{categoryName}</span>}
              {categoryName && <span aria-hidden="true">·</span>}
              <span>{t.conditions[item.condition]}</span>
              <span aria-hidden="true">·</span>
              <span style={{ color: 'var(--gold)' }}>{t.statuses[item.status]}</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.6rem] leading-tight" style={{ color: 'var(--fg)' }}>
              {title}
            </h1>

            <div className="flex items-center justify-between gap-4 pt-2 hairline-b pb-6">
              <div>
                <span className="text-xs block mb-1" style={{ color: 'var(--fg-soft)' }}>
                  {t.item.priceLabel}
                </span>
                <span className="font-display text-3xl tabular-nums" style={{ color: 'var(--gold)' }}>
                  {formatPrice(item.price, item.currency, locale)}
                </span>
              </div>
              {item.ratingCount > 0 && (
                <StarDisplay rating={item.ratingAvg} count={item.ratingCount} showValue size="md" />
              )}
            </div>
          </div>

          {description && (
            <p className="text-sm sm:text-base leading-[1.85] whitespace-pre-line" style={{ color: 'var(--fg-muted)' }}>
              {description}
            </p>
          )}

          {/* Direct WhatsApp Inquiry CTA */}
          <div className="space-y-3 pt-2">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-12 px-6 inline-flex items-center justify-center gap-2.5 text-sm font-medium transition-opacity hover:opacity-90"
              style={{ backgroundColor: 'var(--gold)', color: 'var(--gold-ink)' }}
            >
              <MessageCircle className="w-4 h-4" strokeWidth={1.5} />
              <span>{t.item.whatsappCta}</span>
            </a>

            <button
              type="button"
              onClick={copyLink}
              className="w-full h-11 px-6 inline-flex items-center justify-center gap-2 text-xs transition-colors cursor-pointer"
              style={{ border: '1px solid var(--border-strong)', color: 'var(--fg)' }}
            >
              {copied ? <Check className="w-3.5 h-3.5" strokeWidth={1.5} /> : <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />}
              <span>{copied ? t.item.copied : t.item.shareCopy}</span>
            </button>

            <p className="text-xs text-center" style={{ color: 'var(--fg-soft)' }}>
              {t.item.whatsappHint}
            </p>
          </div>

          {/* Specs Table */}
          <div className="space-y-4 pt-4">
            <h2 className="font-display text-2xl" style={{ color: 'var(--fg)' }}>
              {t.item.specsTitle}
            </h2>
            {item.specs && item.specs.length > 0 ? (
              <dl className="divide-y hairline-t hairline-b" style={{ borderColor: 'var(--border)' }}>
                {item.specs.map((spec, idx) => {
                  const label = locale === 'ar' ? spec.labelAr || spec.labelEn : spec.labelEn || spec.labelAr;
                  const value = locale === 'ar' ? spec.valueAr || spec.valueEn : spec.valueEn || spec.valueAr;
                  return (
                    <div
                      key={idx}
                      className="py-3.5 flex items-baseline justify-between gap-4 text-sm"
                      style={{ borderColor: 'var(--border)' }}
                    >
                      <dt style={{ color: 'var(--fg-soft)' }}>{label}</dt>
                      <dd className="text-end font-medium tabular-nums" style={{ color: 'var(--fg)' }}>
                        {value}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            ) : (
              <p className="text-xs" style={{ color: 'var(--fg-soft)' }}>
                {t.item.noSpecs}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Reviews */}
      <ItemReviewsSection
        itemId={item.id}
        initialAvg={item.ratingAvg}
        initialCount={item.ratingCount}
      />

      {/* Fullscreen Zoom Modal */}
      {lightboxOpen && activePhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className="fixed inset-0 z-[100] flex flex-col"
          style={{ backgroundColor: 'rgba(8,8,7,0.96)' }}
        >
          <div className="h-16 px-6 flex items-center justify-between border-b border-white/10">
            <span className="text-xs tabular-nums text-white/75">
              {activeIdx + 1} / {photos.length}
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                aria-label={zoomed ? 'Zoom out' : 'Zoom in'}
                className="h-9 px-3 flex items-center gap-1.5 text-xs text-white border border-white/20 cursor-pointer"
              >
                {zoomed ? <ZoomOut className="w-4 h-4" /> : <ZoomIn className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setLightboxOpen(false);
                  setZoomed(false);
                }}
                aria-label={t.item.zoomClose}
                className="h-9 w-9 flex items-center justify-center text-white border border-white/20 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div
            className="flex-1 overflow-auto flex items-center justify-center p-4 sm:p-8"
            onClick={() => setZoomed((z) => !z)}
          >
            <img
              src={activePhoto.dataUrl}
              alt={title}
              referrerPolicy="no-referrer"
              className={`max-h-[84vh] w-auto object-contain transition-transform duration-300 ${
                zoomed ? 'scale-150 cursor-zoom-out' : 'scale-100 cursor-zoom-in'
              }`}
            />
          </div>
        </div>
      )}
    </PageShell>
  );
}
