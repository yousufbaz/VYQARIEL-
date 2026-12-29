'use client';

import React, { useEffect, useRef } from 'react';
import { useApp } from '@/components/providers/AppProvider';

// Exact 2D affine basis of the tilted watch dial measured on public/images/hero-patek-dial.jpg (1200x896)
const DIAL_CENTER = { x: 0.505, y: 0.493 };
// Vector pointing from center to 3 o'clock index
const AXIS_RIGHT = { x: 0.145, y: 0.067 };
// Vector pointing from center to 12 o'clock double-baton index
const AXIS_UP = { x: 0.065, y: -0.161 };

function dialPoint(
  originX: number,
  originY: number,
  imgW: number,
  imgH: number,
  angleRad: number,
  radiusRatio: number,
) {
  const s = Math.sin(angleRad) * radiusRatio;
  const c = Math.cos(angleRad) * radiusRatio;
  return {
    x: originX + (DIAL_CENTER.x + s * AXIS_RIGHT.x + c * AXIS_UP.x) * imgW,
    y: originY + (DIAL_CENTER.y + s * AXIS_RIGHT.y + c * AXIS_UP.y) * imgH,
  };
}

function drawPolygonHand(
  ctx: CanvasRenderingContext2D,
  originX: number,
  originY: number,
  imgW: number,
  imgH: number,
  angleRad: number,
  lengthRatio: number,
  tailRatio: number,
  baseWidthRatio: number,
  tipWidthRatio: number,
  fillStyle: CanvasGradient | string,
  shadowOffset: number,
  lume: boolean,
) {
  const perpAngle = angleRad + Math.PI / 2;
  // Compute clean perpendicular offset in the tilted dial plane
  const ux = Math.sin(perpAngle) * AXIS_RIGHT.x + Math.cos(perpAngle) * AXIS_UP.x;
  const uy = Math.sin(perpAngle) * AXIS_RIGHT.y + Math.cos(perpAngle) * AXIS_UP.y;

  const tailCenter = dialPoint(originX, originY, imgW, imgH, angleRad + Math.PI, tailRatio);
  const tipCenter = dialPoint(originX, originY, imgW, imgH, angleRad, lengthRatio);
  const shoulderCenter = dialPoint(originX, originY, imgW, imgH, angleRad, lengthRatio * 0.88);

  const p1 = { x: tailCenter.x - ux * baseWidthRatio * imgW, y: tailCenter.y - uy * baseWidthRatio * imgH };
  const p2 = { x: tailCenter.x + ux * baseWidthRatio * imgW, y: tailCenter.y + uy * baseWidthRatio * imgH };
  const p3 = { x: shoulderCenter.x + ux * tipWidthRatio * imgW, y: shoulderCenter.y + uy * tipWidthRatio * imgH };
  const p4 = { x: tipCenter.x, y: tipCenter.y };
  const p5 = { x: shoulderCenter.x - ux * tipWidthRatio * imgW, y: shoulderCenter.y - uy * tipWidthRatio * imgH };

  ctx.save();
  // Soft realistic cast shadow on the ridged dial
  ctx.shadowColor = 'rgba(5, 8, 14, 0.58)';
  ctx.shadowBlur = shadowOffset * 1.6;
  ctx.shadowOffsetX = shadowOffset * 0.65;
  ctx.shadowOffsetY = shadowOffset;

  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.lineTo(p3.x, p3.y);
  ctx.lineTo(p4.x, p4.y);
  ctx.lineTo(p5.x, p5.y);
  ctx.closePath();
  ctx.fillStyle = fillStyle;
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.lineWidth = Math.max(0.7, imgW * 0.0012);
  ctx.strokeStyle = 'rgba(255, 226, 188, 0.55)';
  ctx.stroke();

  if (lume) {
    const lStart = dialPoint(originX, originY, imgW, imgH, angleRad, 0.14);
    const lEnd = dialPoint(originX, originY, imgW, imgH, angleRad, lengthRatio * 0.8);
    ctx.beginPath();
    ctx.moveTo(lStart.x, lStart.y);
    ctx.lineTo(lEnd.x, lEnd.y);
    ctx.strokeStyle = 'rgba(236, 240, 228, 0.82)';
    ctx.lineWidth = Math.max(1.8, baseWidthRatio * imgW * 0.11);
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

export function HeroWatchCanvas() {
  const { locale } = useApp();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const timeRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const img = new window.Image();
    img.src = '/images/hero-patek-dial.jpg';

    let rafId = 0;
    let resizeRafId = 0;
    let width = 0;
    let height = 0;
    let loaded = false;
    let lastShownSecond = -1;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextW = parent.clientWidth;
      const nextH = parent.clientHeight;
      const bufferW = Math.max(1, Math.floor(nextW * dpr));
      const bufferH = Math.max(1, Math.floor(nextH * dpr));
      width = nextW;
      height = nextH;
      if (canvas.width !== bufferW || canvas.height !== bufferH) {
        canvas.width = bufferW;
        canvas.height = bufferH;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };

    const drawFrame = (timestamp: number) => {
      if (!loaded || width === 0 || height === 0) return;

      // Keep the dial steadily framed like a studio macro shot
      const baseScale = 1.02;
      const imgAspect = img.naturalWidth / img.naturalHeight;
      const viewAspect = width / height;

      let dw: number;
      let dh: number;
      if (viewAspect > imgAspect) {
        dw = width * baseScale;
        dh = dw / imgAspect;
      } else {
        dh = height * baseScale;
        dw = dh * imgAspect;
      }
      const dx = (width - dw) / 2;
      const dy = (height - dh) / 2;

      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(img, dx, dy, dw, dh);

      // REAL live local clock time with coupled hour -> minute -> second gears (28,800 vph Swiss glide)
      const now = new Date();
      const rawSec = now.getSeconds();
      const steppedMs = reduced ? 0 : Math.floor(now.getMilliseconds() / 125) * 125;
      const sec = rawSec + steppedMs / 1000;
      const min = now.getMinutes() + sec / 60;
      const hr = (now.getHours() % 12) + min / 60;

      // Update discreet live readout once per real second (no React re-renders!)
      if (rawSec !== lastShownSecond && timeRef.current) {
        lastShownSecond = rawSec;
        const hh = String(now.getHours()).padStart(2, '0');
        const mm = String(now.getMinutes()).padStart(2, '0');
        const ss = String(rawSec).padStart(2, '0');
        timeRef.current.textContent = `${hh}:${mm}:${ss}`;
      }

      const secAngle = (sec / 60) * Math.PI * 2;
      const minAngle = (min / 60) * Math.PI * 2;
      const hrAngle = (hr / 12) * Math.PI * 2;

      const centerPt = dialPoint(dx, dy, dw, dh, 0, 0);
      const handGrad = ctx.createLinearGradient(
        centerPt.x - dw * 0.08,
        centerPt.y - dh * 0.08,
        centerPt.x + dw * 0.08,
        centerPt.y + dh * 0.08,
      );
      handGrad.addColorStop(0, '#f4d3b0');
      handGrad.addColorStop(0.5, '#d6a47e');
      handGrad.addColorStop(1, '#9f6c4a');

      const shadowBase = Math.max(2.5, dw * 0.0045);

      // Hour hand (moves slowly & smoothly coupled to real minutes)
      drawPolygonHand(
        ctx,
        dx,
        dy,
        dw,
        dh,
        hrAngle,
        0.58,
        0.09,
        0.105,
        0.088,
        handGrad,
        shadowBase,
        true,
      );

      // Minute hand (moves smoothly coupled to real seconds)
      drawPolygonHand(
        ctx,
        dx,
        dy,
        dw,
        dh,
        minAngle,
        0.84,
        0.11,
        0.082,
        0.064,
        handGrad,
        shadowBase * 1.15,
        true,
      );

      // Ultra-slim rose-gold mechanical second hand sweeping calmly in real time
      const secTip = dialPoint(dx, dy, dw, dh, secAngle, 0.94);
      const secTail = dialPoint(dx, dy, dw, dh, secAngle + Math.PI, 0.28);
      ctx.save();
      ctx.shadowColor = 'rgba(5, 8, 14, 0.55)';
      ctx.shadowBlur = shadowBase * 1.2;
      ctx.shadowOffsetX = shadowBase * 0.7;
      ctx.shadowOffsetY = shadowBase * 1.1;
      ctx.beginPath();
      ctx.moveTo(secTail.x, secTail.y);
      ctx.lineTo(secTip.x, secTip.y);
      ctx.strokeStyle = '#ecc8a0';
      ctx.lineWidth = Math.max(1.2, dw * 0.0022);
      ctx.lineCap = 'round';
      ctx.stroke();

      // Counterweight ring
      const cwPt = dialPoint(dx, dy, dw, dh, secAngle + Math.PI, 0.21);
      ctx.beginPath();
      ctx.arc(cwPt.x, cwPt.y, Math.max(2.2, dw * 0.0042), 0, Math.PI * 2);
      ctx.fillStyle = '#e7be94';
      ctx.fill();
      ctx.restore();

      // Polished central pinion cap
      const capR = Math.max(4, dw * 0.0095);
      const capGrad = ctx.createRadialGradient(
        centerPt.x - capR * 0.35,
        centerPt.y - capR * 0.35,
        capR * 0.1,
        centerPt.x,
        centerPt.y,
        capR,
      );
      capGrad.addColorStop(0, '#fae1c4');
      capGrad.addColorStop(0.55, '#c9936a');
      capGrad.addColorStop(1, '#5e3d26');

      ctx.beginPath();
      ctx.arc(centerPt.x, centerPt.y, capR, 0, Math.PI * 2);
      ctx.fillStyle = capGrad;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(centerPt.x, centerPt.y, capR * 0.32, 0, Math.PI * 2);
      ctx.fillStyle = '#332014';
      ctx.fill();

      // Very gentle slow sapphire crystal reflection
      if (!reduced) {
        const sweep = ((timestamp * 0.00007) % 2.0) - 0.5;
        const grad = ctx.createLinearGradient(
          dx + dw * (sweep - 0.16),
          dy + dh * 0.15,
          dx + dw * (sweep + 0.16),
          dy + dh * 0.85,
        );
        grad.addColorStop(0, 'rgba(255, 248, 232, 0)');
        grad.addColorStop(0.5, 'rgba(255, 244, 218, 0.07)');
        grad.addColorStop(1, 'rgba(255, 248, 232, 0)');

        ctx.save();
        ctx.beginPath();
        ctx.ellipse(centerPt.x, centerPt.y, dw * 0.21, dh * 0.24, -0.35, 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = grad;
        ctx.fillRect(dx + dw * 0.2, dy + dh * 0.15, dw * 0.65, dh * 0.7);
        ctx.restore();
      }

      if (!reduced) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    img.onload = () => {
      loaded = true;
      resize();
      rafId = window.requestAnimationFrame(drawFrame);
    };

    const ro = new ResizeObserver(() => {
      if (resizeRafId) window.cancelAnimationFrame(resizeRafId);
      resizeRafId = window.requestAnimationFrame(() => {
        resizeRafId = 0;
        resize();
        if (reduced) drawFrame(0);
      });
    });
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (resizeRafId) window.cancelAnimationFrame(resizeRafId);
      ro.disconnect();
    };
  }, []);

  return (
    <div className="relative w-full h-full">
      <canvas
        ref={canvasRef}
        aria-label={
          locale === 'ar'
            ? 'ساعة ميكانيكية مرتبطة بالوقت المحلي الفعلي'
            : 'Mechanical watch synchronized to live local time'
        }
        className="absolute inset-0 w-full h-full block"
      />
      <div
        className="hidden sm:flex items-center gap-2 pointer-events-none absolute top-20 start-6 z-[8] select-none"
        style={{ color: 'rgba(235, 218, 178, 0.72)' }}
      >
        <span className="text-[10px] tracking-[0.1em] opacity-75">
          {locale === 'ar' ? 'التوقيت المحلي' : 'LOCAL TIME'}
        </span>
        <span
          ref={timeRef}
          dir="ltr"
          aria-live="off"
          className="text-[11px] tracking-[0.16em] tabular-nums"
        />
      </div>
    </div>
  );
}
