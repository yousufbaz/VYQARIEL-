'use client';

import React, { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useApp } from '@/components/providers/AppProvider';

let registered = false;

function ensureScrollTrigger() {
  if (!registered && typeof window !== 'undefined') {
    gsap.registerPlugin(ScrollTrigger);
    registered = true;
  }
}

function reducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Refined GSAP scroll choreography for any section:
 * - `.reveal-up`: smooth rise + gentle scale settle (staggered)
 * - `.reveal-line`: champagne hairline drawing reveal (scaleX: 0 -> 1)
 * - `.reveal-parallax`: subtle continuous scrubbed vertical depth on editorial images
 */
export function useScrollReveal<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion()) return;
    ensureScrollTrigger();

    const ctx = gsap.context(() => {
      const upTargets = el.querySelectorAll<HTMLElement>('.reveal-up');
      if (upTargets.length) {
        gsap.fromTo(
          upTargets,
          { y: 32, opacity: 0, scale: 0.98 },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.85,
            stagger: 0.1,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: el,
              start: 'top 84%',
              once: true,
            },
          },
        );
      }

      const lines = el.querySelectorAll<HTMLElement>('.reveal-line');
      if (lines.length) {
        gsap.fromTo(
          lines,
          { scaleX: 0, transformOrigin: 'center center' },
          {
            scaleX: 1,
            duration: 1.05,
            ease: 'power3.inOut',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: el,
              start: 'top 85%',
              once: true,
            },
          },
        );
      }

      const parallaxTargets = el.querySelectorAll<HTMLElement>('.reveal-parallax');
      parallaxTargets.forEach((target) => {
        gsap.fromTo(
          target,
          { yPercent: -6, scale: 1.08 },
          {
            yPercent: 6,
            scale: 1.08,
            ease: 'none',
            scrollTrigger: {
              trigger: target.parentElement || target,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.7,
            },
          },
        );
      });
    }, el);

    return () => ctx.revert();
  }, []);

  return ref;
}

/**
 * Hairline champagne gold progress rail running along the very top edge of the viewport.
 */
export function ScrollProgressBar() {
  const barRef = useRef<HTMLDivElement | null>(null);
  const pathname = usePathname();
  const { dir } = useApp();

  useEffect(() => {
    const bar = barRef.current;
    if (!bar || reducedMotion()) return;
    ensureScrollTrigger();

    gsap.set(bar, { scaleX: 0 });
    const tween = gsap.to(bar, {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: document.documentElement,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.25,
        invalidateOnRefresh: true,
      },
    });

    const timer = window.setTimeout(() => ScrollTrigger.refresh(), 120);

    return () => {
      window.clearTimeout(timer);
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, [pathname]);

  return (
    <div
      ref={barRef}
      aria-hidden="true"
      className={`fixed top-0 inset-x-0 h-[2px] z-[60] pointer-events-none ${
        dir === 'rtl' ? 'origin-right' : 'origin-left'
      }`}
      style={{
        transform: 'scaleX(0)',
        background: 'linear-gradient(90deg, rgba(201,174,114,0.35), var(--gold), rgba(242,226,184,0.85))',
      }}
    />
  );
}

export function PageShell({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { opacity: 0, y: 18 },
        {
          opacity: 1,
          y: 0,
          duration: 0.6,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        },
      );
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
