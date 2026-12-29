'use client';

import React, { useEffect, useRef } from 'react';

// Exact perspective wheel hub coordinates measured on public/images/hero-bugatti.jpg (1200x896)
// Car travels RIGHT -> LEFT so wheels spin counter-clockwise (-angle)
const FRONT_WHEEL = { cx: 0.231, cy: 0.620, rx: 0.025, ry: 0.056, tilt: -0.05, spokes: 10 };
const REAR_WHEEL = { cx: 0.613, cy: 0.654, rx: 0.048, ry: 0.078, tilt: -0.03, spokes: 10 };

interface SpeedLine {
  y: number;
  x: number;
  len: number;
  speed: number;
  alpha: number;
  thickness: number;
}

function drawSpinningWheel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  tilt: number,
  spokes: number,
  angle: number,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tilt);

  // Clip strictly inside the forged rim perimeter so zero bleed touches the tire/body
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.clip();

  // Subtle dark depth base so motion-blurred spokes read with crisp contrast
  const depthGrad = ctx.createRadialGradient(-rx * 0.15, -ry * 0.15, rx * 0.1, 0, 0, Math.max(rx, ry));
  depthGrad.addColorStop(0, 'rgba(18, 15, 12, 0.25)');
  depthGrad.addColorStop(0.65, 'rgba(12, 10, 8, 0.42)');
  depthGrad.addColorStop(1, 'rgba(6, 5, 4, 0.65)');
  ctx.fillStyle = depthGrad;
  ctx.fillRect(-rx * 1.2, -ry * 1.2, rx * 2.4, ry * 2.4);

  // Spinning forged bronze alloy spokes (rotating CCW for forward left motion)
  ctx.save();
  ctx.scale(1, ry / rx);

  // Motion-blur sweeping arc ring
  const blurArc = ctx.createConicGradient(angle, 0, 0);
  blurArc.addColorStop(0, 'rgba(218, 184, 120, 0.02)');
  blurArc.addColorStop(0.12, 'rgba(232, 198, 134, 0.34)');
  blurArc.addColorStop(0.24, 'rgba(218, 184, 120, 0.03)');
  blurArc.addColorStop(0.5, 'rgba(218, 184, 120, 0.02)');
  blurArc.addColorStop(0.62, 'rgba(232, 198, 134, 0.3)');
  blurArc.addColorStop(0.75, 'rgba(218, 184, 120, 0.03)');
  blurArc.addColorStop(1, 'rgba(218, 184, 120, 0.02)');

  ctx.beginPath();
  ctx.arc(0, 0, rx * 0.96, 0, Math.PI * 2);
  ctx.fillStyle = blurArc;
  ctx.fill();

  // Sharp dual-blade rotating spokes
  for (let i = 0; i < spokes; i++) {
    const a = angle + (i / spokes) * Math.PI * 2;
    const x1 = Math.cos(a) * rx * 0.22;
    const y1 = Math.sin(a) * rx * 0.22;
    const x2 = Math.cos(a) * rx * 0.96;
    const y2 = Math.sin(a) * rx * 0.96;

    const spokeGrad = ctx.createLinearGradient(x1, y1, x2, y2);
    spokeGrad.addColorStop(0, 'rgba(130, 102, 62, 0.55)');
    spokeGrad.addColorStop(0.55, 'rgba(226, 192, 128, 0.78)');
    spokeGrad.addColorStop(1, 'rgba(255, 228, 178, 0.85)');

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = spokeGrad;
    ctx.lineWidth = Math.max(1.2, rx * 0.065);
    ctx.lineCap = 'round';
    ctx.stroke();

    // Faint ghost trail behind each spoke for realistic high-RPM shutter blur
    const trailA = a + 0.19;
    ctx.beginPath();
    ctx.moveTo(Math.cos(trailA) * rx * 0.24, Math.sin(trailA) * rx * 0.24);
    ctx.lineTo(Math.cos(trailA) * rx * 0.94, Math.sin(trailA) * rx * 0.94);
    ctx.strokeStyle = 'rgba(224, 188, 120, 0.22)';
    ctx.lineWidth = Math.max(1.8, rx * 0.11);
    ctx.stroke();
  }

  // Subtle metallic outer rim lip highlight
  ctx.beginPath();
  ctx.arc(0, 0, rx * 0.94, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(232, 200, 138, 0.45)';
  ctx.lineWidth = Math.max(1, rx * 0.04);
  ctx.stroke();

  // Center lock hub cap
  const hubGrad = ctx.createRadialGradient(-rx * 0.06, -rx * 0.06, 0, 0, 0, rx * 0.22);
  hubGrad.addColorStop(0, '#f3d398');
  hubGrad.addColorStop(0.6, '#7a5d34');
  hubGrad.addColorStop(1, '#1c150e');
  ctx.beginPath();
  ctx.arc(0, 0, rx * 0.22, 0, Math.PI * 2);
  ctx.fillStyle = hubGrad;
  ctx.fill();

  ctx.restore();
  ctx.restore();
}

export function HeroBugattiCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const img = new window.Image();
    img.src = '/images/hero-bugatti.jpg';

    // Atmospheric speed lines streaming left -> right (car rushing forward toward the left)
    const speedLines: SpeedLine[] = Array.from({ length: 18 }, (_, i) => ({
      y: 0.72 + ((i * 0.0165) % 0.25),
      x: (i * 0.17) % 1.2,
      len: 0.08 + (i % 4) * 0.045,
      speed: 0.85 + (i % 5) * 0.28,
      alpha: 0.08 + (i % 3) * 0.06,
      thickness: i % 3 === 0 ? 1.6 : 1,
    }));

    const tunnelStreaks: SpeedLine[] = Array.from({ length: 7 }, (_, i) => ({
      y: 0.18 + i * 0.065,
      x: (i * 0.29) % 1.2,
      len: 0.16 + (i % 3) * 0.07,
      speed: 0.55 + (i % 3) * 0.22,
      alpha: 0.06 + (i % 2) * 0.04,
      thickness: 1.2,
    }));

    let rafId = 0;
    let resizeRafId = 0;
    let width = 0;
    let height = 0;
    let loaded = false;
    let wheelAngle = 0;
    let lastTs = 0;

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
      const dt = lastTs ? Math.min(0.05, (timestamp - lastTs) / 1000) : 0.016;
      lastTs = timestamp;

      // Silky-smooth counter-clockwise wheel spin (zero strobe/aliasing, clearly CCW to the eye)
      if (!reduced) {
        wheelAngle -= dt * 2.85;
      }

      // Keep the hypercar solidly planted on the road (no floating/wobbling photo)
      const baseScale = 1.02 + (reduced ? 0 : Math.sin(timestamp * 0.00025) * 0.006);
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

      // Draw spinning forged alloy wheels locked strictly to the exact tire hubs
      drawSpinningWheel(
        ctx,
        dx + FRONT_WHEEL.cx * dw,
        dy + FRONT_WHEEL.cy * dh,
        FRONT_WHEEL.rx * dw,
        FRONT_WHEEL.ry * dh,
        FRONT_WHEEL.tilt,
        FRONT_WHEEL.spokes,
        wheelAngle,
      );

      drawSpinningWheel(
        ctx,
        dx + REAR_WHEEL.cx * dw,
        dy + REAR_WHEEL.cy * dh,
        REAR_WHEEL.rx * dw,
        REAR_WHEEL.ry * dh,
        REAR_WHEEL.tilt,
        REAR_WHEEL.spokes,
        wheelAngle,
      );

      // Subtle pulsing crimson LED rear lightbar glow
      if (!reduced) {
        const pulse = 0.55 + Math.sin(timestamp * 0.005) * 0.25;
        const tailX = dx + 0.825 * dw;
        const tailY = dy + 0.578 * dh;
        const tailGrad = ctx.createRadialGradient(tailX, tailY, 2, tailX, tailY, dw * 0.14);
        tailGrad.addColorStop(0, `rgba(255, 68, 56, ${0.22 * pulse})`);
        tailGrad.addColorStop(1, 'rgba(255, 68, 56, 0)');
        ctx.fillStyle = tailGrad;
        ctx.beginPath();
        ctx.ellipse(tailX, tailY, dw * 0.14, dh * 0.06, -0.04, 0, Math.PI * 2);
        ctx.fill();
      }

      // Asphalt motion-blur streaks racing left -> right underneath the hypercar
      if (!reduced) {
        ctx.save();
        for (const line of speedLines) {
          line.x += dt * line.speed;
          if (line.x > 1.25) line.x = -0.25;
          const lx = dx + line.x * dw;
          const ly = dy + line.y * dh;
          const lw = line.len * dw;

          const lg = ctx.createLinearGradient(lx, ly, lx + lw, ly + lw * 0.09);
          lg.addColorStop(0, 'rgba(232, 200, 140, 0)');
          lg.addColorStop(0.5, `rgba(232, 200, 140, ${line.alpha})`);
          lg.addColorStop(1, 'rgba(232, 200, 140, 0)');

          ctx.beginPath();
          ctx.moveTo(lx, ly);
          ctx.lineTo(lx + lw, ly + lw * 0.09);
          ctx.strokeStyle = lg;
          ctx.lineWidth = line.thickness;
          ctx.stroke();
        }

        // Upper tunnel ambient light streaks passing smoothly overhead
        for (const streak of tunnelStreaks) {
          streak.x += dt * streak.speed;
          if (streak.x > 1.3) streak.x = -0.3;
          const lx = dx + streak.x * dw;
          const ly = dy + streak.y * dh;
          const lw = streak.len * dw;

          const tg = ctx.createLinearGradient(lx, ly, lx + lw, ly - lw * 0.03);
          tg.addColorStop(0, 'rgba(245, 232, 205, 0)');
          tg.addColorStop(0.5, `rgba(245, 232, 205, ${streak.alpha})`);
          tg.addColorStop(1, 'rgba(245, 232, 205, 0)');

          ctx.beginPath();
          ctx.moveTo(lx, ly);
          ctx.lineTo(lx + lw, ly - lw * 0.03);
          ctx.strokeStyle = tg;
          ctx.lineWidth = streak.thickness;
          ctx.stroke();
        }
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
    <canvas
      ref={canvasRef}
      aria-label="سيارة خارقة بعجلات دوارة ومشهد سرعة داخل نفق معماري"
      className="absolute inset-0 w-full h-full block"
    />
  );
}
