'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut as fbSignOut, type User } from 'firebase/auth';
import gsap from 'gsap';
import { ADMIN_EMAIL } from '@/lib/constants';
import { auth, googleProvider } from '@/lib/firebase';
import { getCopy } from '@/lib/i18n';
import type { Locale, ThemeMode } from '@/lib/types';

interface AppContextValue {
  locale: Locale;
  dir: 'rtl' | 'ltr';
  t: ReturnType<typeof getCopy>;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
  theme: ThemeMode;
  setTheme: (next: ThemeMode, originEvent?: { clientX: number; clientY: number }) => void;
  cycleTheme: (originEvent?: { clientX: number; clientY: number }) => void;
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

const THEME_STORAGE_KEY = 'vyqariel_theme';
const LOCALE_STORAGE_KEY = 'vyqariel_locale';
const THEME_BG: Record<ThemeMode, string> = {
  light: '#f6f3ed',
  dark: '#0c0b0a',
};
const THEME_ORDER: ThemeMode[] = ['light', 'dark'];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>('ar');
  const [theme, setThemeState] = useState<ThemeMode>('dark');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const maskRef = useRef<HTMLDivElement | null>(null);
  const isAnimatingTheme = useRef(false);

  // Hydrate persisted theme & locale cleanly on client mount
  useEffect(() => {
    try {
      const savedLocale = window.localStorage.getItem(LOCALE_STORAGE_KEY);
      const nextLocale: Locale = savedLocale === 'en' ? 'en' : 'ar';
      document.documentElement.lang = nextLocale;
      document.documentElement.dir = nextLocale === 'ar' ? 'rtl' : 'ltr';

      const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
      const nextTheme: ThemeMode = savedTheme === 'light' ? 'light' : 'dark';
      document.documentElement.dataset.theme = nextTheme;

      queueMicrotask(() => {
        setLocaleState(nextLocale);
        setThemeState(nextTheme);
      });
    } catch {
      document.documentElement.lang = 'ar';
      document.documentElement.dir = 'rtl';
      document.documentElement.dataset.theme = 'dark';
    }
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    document.documentElement.lang = next;
    document.documentElement.dir = next === 'ar' ? 'rtl' : 'ltr';
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale(locale === 'ar' ? 'en' : 'ar');
  }, [locale, setLocale]);

  const setTheme = useCallback(
    (next: ThemeMode, originEvent?: { clientX: number; clientY: number }) => {
      if (next === theme) return;
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Ignore storage errors
      }

      const mask = maskRef.current;
      if (!mask || prefersReducedMotion() || isAnimatingTheme.current) {
        setThemeState(next);
        document.documentElement.dataset.theme = next;
        return;
      }

      isAnimatingTheme.current = true;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const x = originEvent?.clientX ?? vw / 2;
      const y = originEvent?.clientY ?? vh / 2;
      const maxRadius = Math.hypot(Math.max(x, vw - x), Math.max(y, vh - y));

      // Smooth GSAP circular reveal from trigger point
      gsap.set(mask, {
        backgroundColor: THEME_BG[next],
        opacity: 1,
        clipPath: `circle(0px at ${x}px ${y}px)`,
      });

      gsap.to(mask, {
        clipPath: `circle(${Math.ceil(maxRadius)}px at ${x}px ${y}px)`,
        duration: 0.62,
        ease: 'power3.inOut',
        onComplete: () => {
          setThemeState(next);
          document.documentElement.dataset.theme = next;
          gsap.to(mask, {
            opacity: 0,
            duration: 0.24,
            ease: 'power2.out',
            onComplete: () => {
              gsap.set(mask, { clipPath: 'circle(0px at 50% 50%)', opacity: 0 });
              isAnimatingTheme.current = false;
            },
          });
        },
      });
    },
    [theme],
  );

  const cycleTheme = useCallback(
    (originEvent?: { clientX: number; clientY: number }) => {
      const idx = THEME_ORDER.indexOf(theme);
      const next = THEME_ORDER[(idx + 1) % THEME_ORDER.length];
      setTheme(next, originEvent);
    },
    [theme, setTheme],
  );

  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const signOutUser = useCallback(async () => {
    await fbSignOut(auth);
  }, []);

  const isAdmin = Boolean(
    user && user.emailVerified && user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase(),
  );

  const value = useMemo<AppContextValue>(
    () => ({
      locale,
      dir: locale === 'ar' ? 'rtl' : 'ltr',
      t: getCopy(locale),
      setLocale,
      toggleLocale,
      theme,
      setTheme,
      cycleTheme,
      user,
      authReady,
      isAdmin,
      signInWithGoogle,
      signOutUser,
    }),
    [locale, setLocale, toggleLocale, theme, setTheme, cycleTheme, user, authReady, isAdmin, signInWithGoogle, signOutUser],
  );

  return (
    <AppContext.Provider value={value}>
      <div id="theme-transition-mask" ref={maskRef} aria-hidden="true" />
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
