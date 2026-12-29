'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { buildWhatsAppUrl, WHATSAPP_NUMBER_DISPLAY } from '@/lib/constants';

export function SiteFooter() {
  const { t, locale } = useApp();
  const year = new Date().getFullYear();

  return (
    <footer className="hairline-t mt-24" style={{ backgroundColor: 'var(--bg-elevated)' }}>
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5 space-y-4">
            <Link
              href="/"
              className="font-wordmark text-xl font-medium inline-block"
              style={{ color: 'var(--fg)' }}
            >
              VYQARIEL
            </Link>
            <p className="text-sm leading-relaxed max-w-sm" style={{ color: 'var(--fg-muted)' }}>
              {t.footer.tagline}
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <p className="text-xs font-medium" style={{ color: 'var(--fg-soft)' }}>
              {t.footer.navigation}
            </p>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/" className="transition-colors hover:opacity-75" style={{ color: 'var(--fg-muted)' }}>
                  {t.nav.home}
                </Link>
              </li>
              <li>
                <Link href="/collections" className="transition-colors hover:opacity-75" style={{ color: 'var(--fg-muted)' }}>
                  {t.nav.collections}
                </Link>
              </li>
              <li>
                <Link href="/about" className="transition-colors hover:opacity-75" style={{ color: 'var(--fg-muted)' }}>
                  {t.nav.about}
                </Link>
              </li>
              <li>
                <Link href="/contact" className="transition-colors hover:opacity-75" style={{ color: 'var(--fg-muted)' }}>
                  {t.nav.contact}
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <p className="text-xs font-medium" style={{ color: 'var(--fg-soft)' }}>
              {t.footer.contact}
            </p>
            <a
              href={buildWhatsAppUrl({})}
              target="_blank"
              rel="noopener noreferrer"
              dir="ltr"
              className="inline-flex items-center gap-1.5 text-sm tabular-nums transition-colors hover:opacity-75"
              style={{ color: 'var(--gold)' }}
            >
              <span>{WHATSAPP_NUMBER_DISPLAY}</span>
              <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
            </a>
            <p className="text-xs pt-2" style={{ color: 'var(--fg-soft)' }}>
              <Link href="/admin" className="underline underline-offset-4 transition-opacity hover:opacity-80">
                {locale === 'ar' ? 'إدارة المعرض' : 'Collection Admin'}
              </Link>
            </p>
          </div>
        </div>

        <div
          className="hairline-t mt-12 pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs"
          style={{ color: 'var(--fg-soft)' }}
        >
          <p>
            © <span className="tabular-nums">{year}</span> VYQARIEL · {t.footer.rights}
          </p>
          <p className="tabular-nums">
            {locale === 'ar' ? 'الساعات · الهواتف · السيارات' : 'Timepieces · Devices · Automobiles'}
          </p>
        </div>
      </div>
    </footer>
  );
}
