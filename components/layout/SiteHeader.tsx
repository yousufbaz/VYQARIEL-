'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { ScrollProgressBar } from '@/components/shared/MotionPrimitives';
import type { ThemeMode } from '@/lib/types';

export function SiteHeader() {
  const { t, locale, toggleLocale, theme, setTheme, cycleTheme } = useApp();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const closeMenus = () => {
    setMenuOpen(false);
  };

  const navItems = [
    { href: '/', label: t.nav.home },
    { href: '/collections', label: t.nav.collections },
    { href: '/about', label: t.nav.about },
    { href: '/contact', label: t.nav.contact },
  ];

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  };

  const isDark = theme === 'dark';
  const overDarkHero = pathname === '/' && !scrolled && !menuOpen;

  return (
    <>
      <ScrollProgressBar />
      <header
        className="fixed top-0 inset-x-0 z-50 transition-colors duration-300"
        style={{
          backgroundColor: overDarkHero ? 'transparent' : 'var(--header-bg)',
          backdropFilter: overDarkHero ? 'none' : 'blur(12px)',
          borderBottom: overDarkHero ? '1px solid transparent' : '1px solid var(--border)',
        }}
      >
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-6">
        {/* Zone 1: Single-line brand wordmark */}
        <Link
          href="/"
          className="font-wordmark text-lg sm:text-xl font-medium whitespace-nowrap shrink-0 transition-opacity hover:opacity-80"
          style={{ color: overDarkHero ? '#f5f1e8' : 'var(--fg)' }}
        >
          VYQARIEL
        </Link>

        {/* Zone 2: 4 concise single-line navigation links */}
        <nav
          aria-label={locale === 'ar' ? 'التنقل الرئيسي' : 'Main Navigation'}
          className="hidden md:flex items-center gap-8"
        >
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              data-active={isActive(item.href)}
              className="luxury-link text-sm whitespace-nowrap shrink-0 transition-colors"
              style={{
                color: overDarkHero
                  ? isActive(item.href)
                    ? '#f5f1e8'
                    : 'rgba(245, 241, 232, 0.78)'
                  : isActive(item.href)
                    ? 'var(--fg)'
                    : 'var(--fg-muted)',
              }}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Zone 3: Direct 1-click Day/Night toggle + Language switch + Mobile menu */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={(e) => cycleTheme({ clientX: e.clientX, clientY: e.clientY })}
            aria-label={isDark ? t.theme.light : t.theme.dark}
            title={isDark ? t.theme.light : t.theme.dark}
            className="h-9 px-3 flex items-center gap-1.5 text-xs whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            style={{
              color: overDarkHero ? '#f5f1e8' : 'var(--fg)',
              border: overDarkHero
                ? '1px solid rgba(245, 241, 232, 0.25)'
                : '1px solid var(--border)',
            }}
          >
            {isDark ? (
              <Sun className="w-3.5 h-3.5" strokeWidth={1.6} />
            ) : (
              <Moon className="w-3.5 h-3.5" strokeWidth={1.6} />
            )}
            <span className="hidden sm:inline">{isDark ? t.theme.light : t.theme.dark}</span>
          </button>

          <button
            type="button"
            onClick={toggleLocale}
            aria-label={t.nav.switchLangLabel}
            className="h-9 px-3 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            style={{
              border: overDarkHero
                ? '1px solid rgba(245, 241, 232, 0.35)'
                : '1px solid var(--border-strong)',
              color: overDarkHero ? '#f5f1e8' : 'var(--fg)',
            }}
          >
            {t.nav.switchLang}
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? t.nav.close : t.nav.menu}
            aria-expanded={menuOpen}
            className="md:hidden h-10 w-10 flex items-center justify-center shrink-0 cursor-pointer"
            style={{ color: overDarkHero ? '#f5f1e8' : 'var(--fg)' }}
          >
            {menuOpen ? <X className="w-5 h-5" strokeWidth={1.5} /> : <Menu className="w-5 h-5" strokeWidth={1.5} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {menuOpen && (
        <div
          className="md:hidden px-6 pb-7 pt-3 space-y-1 hairline-t"
          style={{ backgroundColor: 'var(--bg)' }}
        >
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={closeMenus}
              className="block py-3 text-base hairline-b transition-colors"
              style={{
                color: isActive(item.href) ? 'var(--gold)' : 'var(--fg)',
              }}
            >
              {item.label}
            </Link>
          ))}
          <div className="pt-4 flex items-center justify-between gap-4">
            <span className="text-xs" style={{ color: 'var(--fg-soft)' }}>
              {t.theme.label}
            </span>
            <div className="flex items-center gap-2">
              {(['light', 'dark'] as ThemeMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={(e) => setTheme(mode, { clientX: e.clientX, clientY: e.clientY })}
                  className="px-4 py-1.5 text-xs transition-colors cursor-pointer"
                  style={{
                    border: '1px solid var(--border-strong)',
                    backgroundColor: theme === mode ? 'var(--gold)' : 'transparent',
                    color: theme === mode ? 'var(--gold-ink)' : 'var(--fg-muted)',
                  }}
                >
                  {t.theme[mode]}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      </header>
    </>
  );
}
