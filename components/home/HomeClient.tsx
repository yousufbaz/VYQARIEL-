'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowLeft, ArrowRight, ChevronDown, MessageCircle } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { HeroWatchCanvas } from '@/components/home/HeroWatchCanvas';
import { HeroBugattiCanvas } from '@/components/home/HeroBugattiCanvas';
import { ItemCard } from '@/components/shared/ItemCard';
import { PhotoFrame } from '@/components/shared/PhotoFrame';
import { useScrollReveal } from '@/components/shared/MotionPrimitives';
import {
  buildWhatsAppUrl,
  DEFAULT_COVER_IMAGES,
  INITIAL_CATEGORIES,
} from '@/lib/constants';
import { fetchFeaturedItems, fetchVisibleCategories } from '@/lib/firestore-service';
import type { Category, Item } from '@/lib/types';

export function HomeClient() {
  const { t, locale, dir } = useApp();
  const [categories, setCategories] = useState<Category[]>([]);
  const [featured, setFeatured] = useState<Item[]>([]);
  const [loaded, setLoaded] = useState(false);

  const heroRef = useRef<HTMLElement | null>(null);
  const categoriesRef = useScrollReveal<HTMLElement>();
  const featuredRef = useScrollReveal<HTMLElement>();
  const atelierRef = useScrollReveal<HTMLElement>();

  const ArrowIcon = dir === 'rtl' ? ArrowLeft : ArrowRight;

  // Load visible categories and featured items once from Firestore
  useEffect(() => {
    let active = true;
    Promise.all([
      fetchVisibleCategories().catch(() => []),
      fetchFeaturedItems(6).catch(() => []),
    ]).then(([cats, items]) => {
      if (!active) return;
      setCategories(cats);
      setFeatured(items);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // GSAP Hero entrance choreography + subtle scroll exit parallax (respects reduced motion)
  useEffect(() => {
    const el = heroRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el.querySelectorAll('.hero-reveal'),
        { y: 30, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.95,
          stagger: 0.13,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        },
      );

      gsap.fromTo(
        el.querySelector('.hero-divider'),
        { scaleY: 0, transformOrigin: 'center top' },
        { scaleY: 1, duration: 1.25, delay: 0.25, ease: 'power3.inOut' },
      );

      gsap.to(el.querySelector('.hero-scroll-cue'), {
        y: 6,
        duration: 1.4,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });

      gsap.to(el.querySelector('.hero-content'), {
        y: -48,
        opacity: 0.25,
        ease: 'none',
        scrollTrigger: {
          trigger: el,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.5,
        },
      });
    }, el);

    return () => ctx.revert();
  }, []);

  const displayCategories: Category[] = useMemo(() => {
    if (categories.length > 0) return categories;
    return INITIAL_CATEGORIES.map((c) => ({
      ...c,
      coverPhotoId: '',
    }));
  }, [categories]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    for (const c of displayCategories) map.set(c.id, c);
    return map;
  }, [displayCategories]);

  return (
    <div className="w-full">
      {/* 1. Cinematic Dual Live-Canvas Hero: Real ticking watch hands + Real spinning hypercar wheels */}
      <section
        ref={heroRef}
        className="relative w-full min-h-[94svh] flex items-end overflow-hidden"
        style={{ backgroundColor: '#090807' }}
      >
        <div className="absolute inset-0 grid grid-cols-1 md:grid-cols-2">
          {/* Panel A: Live ticking Swiss dress watch (Patek-inspired) */}
          <div className="relative overflow-hidden h-full w-full">
            <HeroWatchCanvas />
          </div>

          {/* Panel B: Live speeding hypercar (Bugatti-inspired) with spinning wheels & road streaks */}
          <div className="relative overflow-hidden h-full w-full border-t md:border-t-0 md:border-s border-[#c9ae72]/25">
            <HeroBugattiCanvas />
          </div>
        </div>

        {/* Fine animated center champagne divider on desktop */}
        <div
          aria-hidden="true"
          className="hero-divider hidden md:block pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-px z-[5]"
          style={{
            background:
              'linear-gradient(to bottom, transparent 0%, rgba(201,174,114,0.6) 40%, rgba(201,174,114,0.28) 76%, transparent 100%)',
          }}
        />

        {/* Measured contrast scrim ensuring crisp legibility over both live canvases */}
        <div
          aria-hidden="true"
          className="absolute inset-0 z-[6] pointer-events-none"
          style={{
            background:
              'linear-gradient(to top, rgba(9,8,7,0.92) 0%, rgba(9,8,7,0.44) 38%, rgba(9,8,7,0.12) 72%, rgba(9,8,7,0.48) 100%)',
          }}
        />

        <div className="hero-content relative z-10 w-full max-w-[1280px] mx-auto px-5 sm:px-8 pb-14 sm:pb-20 pt-32 flex flex-col sm:flex-row sm:items-end justify-between gap-8">
          <div className="max-w-2xl space-y-6">
            <p
              className="hero-reveal text-xs font-medium tracking-[0.14em]"
              style={{ color: '#d4bd87' }}
            >
              {t.hero.eyebrow}
            </p>
            <h1
              className="hero-reveal font-display text-[clamp(2.5rem,5.4vw,4.5rem)] leading-[1.14] font-normal whitespace-pre-line"
              style={{ color: '#f5f1e8' }}
            >
              {t.hero.headline}
            </h1>
            <p
              className="hero-reveal text-sm sm:text-base leading-[1.75] max-w-xl"
              style={{ color: 'rgba(245, 241, 232, 0.86)' }}
            >
              {t.hero.subheading}
            </p>

            <div className="hero-reveal pt-3 flex flex-wrap items-center gap-4">
              <Link
                href="/collections"
                className="group inline-flex items-center gap-2.5 px-7 py-3.5 text-sm font-medium whitespace-nowrap transition-transform duration-300 hover:-translate-y-0.5 hover:opacity-95"
                style={{
                  backgroundColor: '#c9ae72',
                  color: '#0c0b0a',
                }}
              >
                <span>{t.hero.ctaPrimary}</span>
                <ArrowIcon
                  className={`w-4 h-4 transition-transform duration-300 ${
                    dir === 'rtl' ? 'group-hover:-translate-x-1' : 'group-hover:translate-x-1'
                  }`}
                  strokeWidth={1.5}
                />
              </Link>

              <a
                href={buildWhatsAppUrl({})}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm whitespace-nowrap transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/5"
                style={{
                  border: '1px solid rgba(245, 241, 232, 0.4)',
                  color: '#f5f1e8',
                }}
              >
                <MessageCircle className="w-4 h-4" strokeWidth={1.5} />
                <span>{t.hero.ctaSecondary}</span>
              </a>
            </div>
          </div>

          <a
            href="#collections-section"
            aria-label={locale === 'ar' ? 'التمرير للأسفل' : 'Scroll down'}
            className="hero-scroll-cue hidden sm:flex h-11 w-11 items-center justify-center rounded-full shrink-0 transition-opacity hover:opacity-100 opacity-75"
            style={{
              border: '1px solid rgba(201, 174, 114, 0.42)',
              color: '#d4bd87',
            }}
          >
            <ChevronDown className="w-4 h-4" strokeWidth={1.5} />
          </a>
        </div>
      </section>

      {/* 2. Categories Section */}
      <section
        id="collections-section"
        ref={categoriesRef}
        className="max-w-[1280px] mx-auto px-5 sm:px-8 pt-24 sm:pt-32"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 reveal-up">
          <div className="space-y-3 max-w-xl">
            <p className="text-xs font-medium" style={{ color: 'var(--gold)' }}>
              {t.home.categoriesEyebrow}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl leading-tight" style={{ color: 'var(--fg)' }}>
              {t.home.categoriesTitle}
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--fg-muted)' }}>
              {t.home.categoriesLead}
            </p>
          </div>
          <Link
            href="/collections"
            className="luxury-link inline-flex items-center gap-2 text-sm whitespace-nowrap shrink-0 self-start md:self-auto"
            style={{ color: 'var(--fg)' }}
          >
            <span>{t.home.viewAll}</span>
            <ArrowIcon className="w-4 h-4" strokeWidth={1.5} />
          </Link>
        </div>

        <div className="reveal-line h-px mb-12" style={{ backgroundColor: 'var(--border-strong)' }} />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
          {displayCategories.map((cat, index) => {
            const name = locale === 'ar' ? cat.nameAr : cat.nameEn;
            const desc = locale === 'ar' ? cat.descriptionAr : cat.descriptionEn;
            const fallback = DEFAULT_COVER_IMAGES[cat.coverKey] || DEFAULT_COVER_IMAGES.default;
            return (
              <Link
                key={cat.id}
                href={`/collections?category=${encodeURIComponent(cat.id)}`}
                className="group block reveal-up transition-transform duration-500 ease-out hover:-translate-y-1.5"
              >
                <div
                  className="aspect-[4/3] w-full overflow-hidden transition-colors duration-500 group-hover:border-[var(--gold)]"
                  style={{ border: '1px solid var(--border)' }}
                >
                  <PhotoFrame
                    photoId={cat.coverPhotoId || null}
                    fallbackSrc={fallback}
                    alt={name}
                    imgClassName="object-cover group-hover:scale-[1.06]"
                  />
                </div>
                <div className="pt-5 space-y-2">
                  <div className="flex items-center justify-between gap-4">
                    <h3 className="font-display text-2xl transition-colors duration-300 group-hover:text-[var(--gold)]" style={{ color: 'var(--fg)' }}>
                      {name}
                    </h3>
                    <span className="text-xs tabular-nums" style={{ color: 'var(--fg-soft)' }}>
                      {String(index + 1).padStart(2, '0')}
                    </span>
                  </div>
                  {desc && (
                    <p className="text-sm leading-relaxed line-clamp-2" style={{ color: 'var(--fg-muted)' }}>
                      {desc}
                    </p>
                  )}
                  <span
                    className="inline-flex items-center gap-1.5 pt-1 text-xs font-medium"
                    style={{ color: 'var(--gold)' }}
                  >
                    <span>{t.home.browseCategory}</span>
                    <ArrowIcon
                      className={`w-3.5 h-3.5 transition-transform duration-300 ${
                        dir === 'rtl' ? 'group-hover:-translate-x-1' : 'group-hover:translate-x-1'
                      }`}
                      strokeWidth={1.5}
                    />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 3. Featured Items Section */}
      <section ref={featuredRef} className="max-w-[1280px] mx-auto px-5 sm:px-8 pt-24 sm:pt-32">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 reveal-up">
          <div className="space-y-3 max-w-xl">
            <p className="text-xs font-medium" style={{ color: 'var(--gold)' }}>
              {t.home.featuredEyebrow}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl leading-tight" style={{ color: 'var(--fg)' }}>
              {t.home.featuredTitle}
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--fg-muted)' }}>
              {t.home.featuredLead}
            </p>
          </div>
          <Link
            href="/collections"
            className="luxury-link inline-flex items-center gap-2 text-sm whitespace-nowrap shrink-0 self-start md:self-auto"
            style={{ color: 'var(--fg)' }}
          >
            <span>{t.home.viewAll}</span>
            <ArrowIcon className="w-4 h-4" strokeWidth={1.5} />
          </Link>
        </div>

        <div className="reveal-line h-px mb-12" style={{ backgroundColor: 'var(--border-strong)' }} />

        {!loaded ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
            {[0, 1, 2].map((skeleton) => (
              <div
                key={skeleton}
                className="aspect-[4/4.6] animate-pulse"
                style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
              />
            ))}
          </div>
        ) : featured.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {featured.map((item) => (
              <ItemCard key={item.id} item={item} category={categoryMap.get(item.categoryId)} />
            ))}
          </div>
        ) : (
          <div
            className="reveal-up py-16 px-6 text-center space-y-4"
            style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
          >
            <p className="font-wordmark text-xs tracking-[0.25em]" style={{ color: 'var(--gold)' }}>
              VYQARIEL
            </p>
            <h3 className="font-display text-2xl sm:text-3xl" style={{ color: 'var(--fg)' }}>
              {t.home.emptyItemsTitle}
            </h3>
            <p className="text-sm leading-relaxed max-w-md mx-auto" style={{ color: 'var(--fg-muted)' }}>
              {t.home.emptyItemsBody}
            </p>
          </div>
        )}
      </section>

      {/* 4. Quiet Editorial Philosophy Split with Scrub Parallax */}
      <section ref={atelierRef} className="max-w-[1280px] mx-auto px-5 sm:px-8 pt-24 sm:pt-32">
        <div
          className="grid grid-cols-1 lg:grid-cols-12 items-stretch overflow-hidden"
          style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
        >
          <div className="lg:col-span-6 aspect-[4/3] lg:aspect-auto lg:min-h-[460px] overflow-hidden relative">
            <img
              src="/images/atelier-craft.jpg"
              alt={locale === 'ar' ? 'تفاصيل العناية بالمقتنيات في VYQARIEL' : 'Collector desk details at VYQARIEL'}
              referrerPolicy="no-referrer"
              loading="lazy"
              className="reveal-parallax w-full h-full object-cover will-change-transform"
            />
          </div>

          <div className="lg:col-span-6 p-8 sm:p-12 lg:p-16 flex flex-col justify-center space-y-6 reveal-up">
            <p className="text-xs font-medium" style={{ color: 'var(--gold)' }}>
              {t.home.atelierEyebrow}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl leading-tight" style={{ color: 'var(--fg)' }}>
              {t.home.atelierTitle}
            </h2>
            <div className="reveal-line h-px w-16" style={{ backgroundColor: 'var(--gold)' }} />
            <p className="text-sm sm:text-base leading-[1.85]" style={{ color: 'var(--fg-muted)' }}>
              {t.home.atelierBody}
            </p>
            <div className="pt-2">
              <Link
                href="/about"
                className="luxury-link inline-flex items-center gap-2 text-sm font-medium"
                style={{ color: 'var(--gold)' }}
              >
                <span>{t.home.atelierLink}</span>
                <ArrowIcon className="w-4 h-4" strokeWidth={1.5} />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
