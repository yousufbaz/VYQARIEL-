'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { PageShell, useScrollReveal } from '@/components/shared/MotionPrimitives';

export function AboutClient() {
  const { t, dir, locale } = useApp();
  const topRef = useScrollReveal<HTMLElement>();
  const principlesRef = useScrollReveal<HTMLElement>();
  const ArrowIcon = dir === 'rtl' ? ArrowLeft : ArrowRight;

  return (
    <PageShell className="max-w-[1280px] mx-auto px-5 sm:px-8 pt-28 sm:pt-36 pb-16 space-y-24">
      <section ref={topRef} className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-6 space-y-6">
          <p className="text-xs font-medium" style={{ color: 'var(--gold)' }}>
            {t.about.eyebrow}
          </p>
          <h1 className="font-display text-4xl sm:text-5xl leading-tight" style={{ color: 'var(--fg)' }}>
            {t.about.title}
          </h1>
          <p className="text-base leading-[1.9]" style={{ color: 'var(--fg-muted)' }}>
            {t.about.intro}
          </p>
          <div className="pt-2">
            <Link
              href="/collections"
              className="inline-flex items-center gap-2.5 px-7 py-3.5 text-sm font-medium transition-opacity hover:opacity-90"
              style={{ backgroundColor: 'var(--gold)', color: 'var(--gold-ink)' }}
            >
              <span>{t.about.cta}</span>
              <ArrowIcon className="w-4 h-4" strokeWidth={1.5} />
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6 aspect-[4/3] overflow-hidden" style={{ border: '1px solid var(--border)' }}>
          <img
            src="/images/atelier-craft.jpg"
            alt={locale === 'ar' ? 'VYQARIEL — فلسفة الانتقاء' : 'VYQARIEL curation desk'}
            referrerPolicy="no-referrer"
            className="reveal-parallax w-full h-full object-cover will-change-transform"
          />
        </div>
      </section>

      <section ref={principlesRef} className="pt-8 space-y-12">
        <div className="reveal-line h-px w-full" style={{ backgroundColor: 'var(--border-strong)' }} />
        <h2 className="font-display text-3xl sm:text-4xl reveal-up" style={{ color: 'var(--fg)' }}>
          {t.about.principlesTitle}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {t.about.principles.map((p) => (
            <div
              key={p.number}
              className="p-8 space-y-4 reveal-up transition-all duration-500 ease-out hover:-translate-y-1.5 hover:border-[var(--gold)]"
              style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
            >
              <span className="font-display text-2xl tabular-nums block" style={{ color: 'var(--gold)' }}>
                {p.number}
              </span>
              <h3 className="font-display text-2xl" style={{ color: 'var(--fg)' }}>
                {p.title}
              </h3>
              <p className="text-sm leading-[1.85]" style={{ color: 'var(--fg-muted)' }}>
                {p.body}
              </p>
            </div>
          ))}
        </div>
      </section>
    </PageShell>
  );
}
