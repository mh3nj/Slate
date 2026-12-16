/**
 * Interactive Antigravity-style cursor-reactive background dot field.
 * Renders on a single DPR-capped canvas, tracks CSS theme variables (--st-text, --st-accent),
 * respects prefers-reduced-motion, and auto-sleeps rAF when springs settle.
 */

import { useEffect, useRef } from 'react';
import {
  createDotGrid,
  DEFAULT_FIELD_CONFIG,
  parseCssColorToRgb,
  stepDotField,
  type DotParticle,
  type PointerState,
  type RippleWave,
} from '../lib/antigravity';
import type { CursorDotsMode } from '../lib/types';

interface AntigravityDotsProps {
  /** Optional trigger string (e.g. active theme id) to force an immediate color resample. */
  themeKey?: string;
  /** User choice: auto follows the system reduced motion setting, on always reacts, off never reacts. */
  mode?: CursorDotsMode;
  className?: string;
}

export function AntigravityDots({ themeKey, mode = 'auto', className = '' }: AntigravityDotsProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const colorsRef = useRef<{
    base: [number, number, number];
    accent: [number, number, number];
    isDark: boolean;
  }>({
    base: [236, 239, 245],
    accent: [113, 213, 189],
    isDark: true,
  });
  const redrawRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const parent = canvas.parentElement;
    if (!parent) return;

    const motionQuery =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let reducedMotion = motionQuery ? motionQuery.matches : false;
    const reactiveEnabled = () => mode === 'on' || (mode === 'auto' && !reducedMotion);

    let width = 0;
    let height = 0;
    let dpr = 1;
    let dots: DotParticle[] = [];
    const ripples: RippleWave[] = [];
    const pointer: PointerState = { x: -9999, y: -9999, vx: 0, vy: 0, active: false };
    let rafId: number | null = null;
    let lastTs = 0;
    let rectCache = parent.getBoundingClientRect();

    const sampleThemeColors = () => {
      const style = getComputedStyle(document.documentElement);
      const isDark = document.documentElement.classList.contains('dark');
      colorsRef.current = {
        base: parseCssColorToRgb(style.getPropertyValue('--st-text'), isDark ? [236, 239, 245] : [20, 24, 31]),
        accent: parseCssColorToRgb(style.getPropertyValue('--st-accent'), [113, 213, 189]),
        isDark,
      };
    };

    const draw = () => {
      if (width <= 0 || height <= 0) return;
      ctx.clearRect(0, 0, width, height);
      const { base, accent, isDark } = colorsRef.current;
      const [br, bg, bb] = base;
      const [ar, ag, ab] = accent;
      const baseAlpha = isDark ? 0.14 : 0.17;
      const baseRadius = 1.05;

      // Draw resting dots in a single fast path batch
      ctx.fillStyle = `rgba(${br},${bg},${bb},${baseAlpha})`;
      ctx.beginPath();
      const activeIndices: number[] = [];
      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        if (d.energy > 0.015 || Math.abs(d.dx) > 0.1 || Math.abs(d.dy) > 0.1) {
          activeIndices.push(i);
          continue;
        }
        ctx.moveTo(d.ox + baseRadius, d.oy);
        ctx.arc(d.ox, d.oy, baseRadius, 0, Math.PI * 2);
      }
      ctx.fill();

      // Draw energized dots with smooth accent tint, radius swell, and glow lift
      for (let i = 0; i < activeIndices.length; i++) {
        const d = dots[activeIndices[i]];
        const e = Math.max(0, Math.min(1, d.energy));
        const r = baseRadius + e * 1.85;
        const mixT = Math.min(1, e * 1.08);
        const cr = Math.round(br + (ar - br) * mixT);
        const cg = Math.round(bg + (ag - bg) * mixT);
        const cb = Math.round(bb + (ab - bb) * mixT);
        const alpha = baseAlpha + e * (isDark ? 0.72 : 0.68);
        const x = d.ox + d.dx;
        const y = d.oy + d.dy;

        ctx.fillStyle = `rgba(${cr},${cg},${cb},${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const stopLoop = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      canvas.setAttribute('data-animating', 'false');
    };

    const tick = (ts: number) => {
      const dt = lastTs ? (ts - lastTs) / 16.667 : 1;
      lastTs = ts;
      const keepGoing = stepDotField(dots, pointer, ripples, dt, DEFAULT_FIELD_CONFIG);
      draw();
      if (keepGoing) {
        rafId = requestAnimationFrame(tick);
      } else {
        if (!pointer.active) {
          // Snap tiny residuals to exact zero so the next idle frame uses the single batched path
          for (let i = 0; i < dots.length; i++) {
            dots[i].dx = 0;
            dots[i].dy = 0;
            dots[i].vx = 0;
            dots[i].vy = 0;
            dots[i].energy = 0;
          }
        }
        draw();
        stopLoop();
      }
    };

    const wakeLoop = () => {
      if (!reactiveEnabled() || rafId !== null) return;
      lastTs = 0;
      canvas.setAttribute('data-animating', 'true');
      rafId = requestAnimationFrame(tick);
    };

    const resize = () => {
      rectCache = parent.getBoundingClientRect();
      width = Math.max(0, Math.round(rectCache.width));
      height = Math.max(0, Math.round(rectCache.height));
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dots = createDotGrid(width, height, DEFAULT_FIELD_CONFIG.spacing);
      canvas.setAttribute('data-dots-count', String(dots.length));
      draw();
    };

    redrawRef.current = () => {
      sampleThemeColors();
      draw();
    };

    sampleThemeColors();
    resize();

    const ro = new ResizeObserver(() => resize());
    ro.observe(parent);

    const mo = new MutationObserver(() => {
      sampleThemeColors();
      draw();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'class'] });

    const refreshRect = () => {
      rectCache = parent.getBoundingClientRect();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!reactiveEnabled() || width <= 0 || height <= 0) return;
      const rect = parent.getBoundingClientRect();
      rectCache = rect;
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const margin = DEFAULT_FIELD_CONFIG.influenceRadius;
      const inside = x >= -margin && x <= rect.width + margin && y >= -margin && y <= rect.height + margin;
      if (inside) {
        if (pointer.active) {
          pointer.vx = Math.max(-36, Math.min(36, x - pointer.x));
          pointer.vy = Math.max(-36, Math.min(36, y - pointer.y));
        } else {
          pointer.vx = 0;
          pointer.vy = 0;
        }
        pointer.x = x;
        pointer.y = y;
        pointer.active = true;
        wakeLoop();
      } else if (pointer.active) {
        pointer.active = false;
        wakeLoop();
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!reactiveEnabled() || width <= 0 || height <= 0) return;
      const rect = parent.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x >= 0 && x <= rect.width && y >= 0 && y <= rect.height) {
        ripples.push({ x, y, radius: 10, maxRadius: 270, strength: 0.95 });
        if (ripples.length > 4) ripples.shift();
        wakeLoop();
      }
    };

    const onPointerLeave = () => {
      if (pointer.active) {
        pointer.active = false;
        wakeLoop();
      }
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      if (!reactiveEnabled()) {
        pointer.active = false;
        pointer.vx = 0;
        pointer.vy = 0;
        for (let i = 0; i < dots.length; i++) {
          dots[i].dx = 0;
          dots[i].dy = 0;
          dots[i].vx = 0;
          dots[i].vy = 0;
          dots[i].energy = 0;
        }
        stopLoop();
      }
      draw();
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        pointer.active = false;
        stopLoop();
      } else {
        sampleThemeColors();
        draw();
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('blur', onPointerLeave);
    window.addEventListener('scroll', refreshRect, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    if (motionQuery) motionQuery.addEventListener('change', onMotionChange);

    return () => {
      stopLoop();
      redrawRef.current = null;
      ro.disconnect();
      mo.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('blur', onPointerLeave);
      window.removeEventListener('scroll', refreshRect);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (motionQuery) motionQuery.removeEventListener('change', onMotionChange);
    };
  }, [mode]);

  useEffect(() => {
    redrawRef.current?.();
  }, [themeKey]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="antigravity-dots"
      data-cursor-dots-mode={mode}
      data-animating="false"
      className={`pointer-events-none absolute inset-0 z-0 block ${className}`}
    />
  );
}
