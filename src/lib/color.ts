/**
 * Slate — zero-dependency color math & WCAG contrast utilities.
 */

import type { HexColor } from './types';

export interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number; // 0..255
}

export interface Hsla {
  h: number; // 0..360
  s: number; // 0..100
  l: number; // 0..100
  a: number; // 0..255
}

export interface Hsva {
  h: number; // 0..360
  s: number; // 0..100
  v: number; // 0..100
  a: number; // 0..255
}

export const clamp = (n: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, Number.isFinite(n) ? n : min));

const byteHex = (n: number): string =>
  Math.round(clamp(n, 0, 255)).toString(16).padStart(2, '0');

export function isValidHex(input: string): boolean {
  const clean = (input || '').trim().replace(/^#/, '');
  return /^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{4}$|^[0-9a-fA-F]{6}$|^[0-9a-fA-F]{8}$/.test(clean);
}

export function normalizeHex(input: string, fallback = '#000000'): HexColor {
  if (!isValidHex(input)) return fallback;
  return rgbaToHex(parseHex(input));
}

export function stripAlphaHex(hex: string): HexColor {
  const { r, g, b } = parseHex(hex);
  return rgbaToHex({ r, g, b, a: 255 });
}

export function parseHex(hex: string): Rgba {
  const clean = (hex || '#000000').trim().replace(/^#/, '');
  if (clean.length === 3 || clean.length === 4) {
    const r = parseInt(clean[0] + clean[0], 16) || 0;
    const g = parseInt(clean[1] + clean[1], 16) || 0;
    const b = parseInt(clean[2] + clean[2], 16) || 0;
    const a = clean.length === 4 ? parseInt(clean[3] + clean[3], 16) : 255;
    return { r, g, b, a: Number.isNaN(a) ? 255 : a };
  }
  if (clean.length === 6 || clean.length === 8) {
    const r = parseInt(clean.slice(0, 2), 16) || 0;
    const g = parseInt(clean.slice(2, 4), 16) || 0;
    const b = parseInt(clean.slice(4, 6), 16) || 0;
    const a = clean.length === 8 ? parseInt(clean.slice(6, 8), 16) : 255;
    return { r, g, b, a: Number.isNaN(a) ? 255 : a };
  }
  return { r: 0, g: 0, b: 0, a: 255 };
}

export function rgbaToHex({ r, g, b, a = 255 }: Rgba): HexColor {
  const alpha = Math.round(clamp(a, 0, 255));
  const base = `#${byteHex(r)}${byteHex(g)}${byteHex(b)}`;
  return (alpha < 255 ? `${base}${byteHex(alpha)}` : base).toUpperCase();
}

export function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }
  return { h: h * 360, s: s * 100, l: l * 100 };
}

function hue2rgb(p: number, q: number, t: number): number {
  if (t < 0) t += 1;
  if (t > 1) t -= 1;
  if (t < 1 / 6) return p + (q - p) * 6 * t;
  if (t < 1 / 2) return q;
  if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
  return p;
}

export function hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
  h = (((h % 360) + 360) % 360) / 360;
  s = clamp(s, 0, 100) / 100;
  l = clamp(l, 0, 100) / 100;
  if (s === 0) {
    const v = l * 255;
    return { r: v, g: v, b: v };
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return {
    r: hue2rgb(p, q, h + 1 / 3) * 255,
    g: hue2rgb(p, q, h) * 255,
    b: hue2rgb(p, q, h - 1 / 3) * 255,
  };
}

export function hexToHsl(hex: string): Hsla {
  const { r, g, b, a } = parseHex(hex);
  const { h, s, l } = rgbToHsl(r, g, b);
  return { h, s, l, a };
}

export function hslToHex(h: number, s: number, l: number, a = 255): HexColor {
  const { r, g, b } = hslToRgb(h, s, l);
  return rgbaToHex({ r, g, b, a });
}

export function hexToHsv(hex: string): Hsva {
  let { r, g, b, a } = parseHex(hex);
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  const s = max === 0 ? 0 : d / max;
  const v = max;
  if (d !== 0) {
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
        break;
    }
    h *= 60;
  }
  return { h, s: s * 100, v: v * 100, a };
}

export function hsvToHex(h: number, s: number, v: number, a = 255): HexColor {
  h = ((h % 360) + 360) % 360;
  s = clamp(s, 0, 100) / 100;
  v = clamp(v, 0, 100) / 100;
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) {
    r = c; g = x;
  } else if (h < 120) {
    r = x; g = c;
  } else if (h < 180) {
    g = c; b = x;
  } else if (h < 240) {
    g = x; b = c;
  } else if (h < 300) {
    r = x; b = c;
  } else {
    r = c; b = x;
  }
  return rgbaToHex({ r: (r + m) * 255, g: (g + m) * 255, b: (b + m) * 255, a });
}

export const adjustLightness = (hex: string, deltaPct: number): HexColor => {
  const { h, s, l, a } = hexToHsl(hex);
  return hslToHex(h, s, clamp(l + deltaPct, 0, 100), a);
};

export const adjustSaturation = (hex: string, deltaPct: number): HexColor => {
  const { h, s, l, a } = hexToHsl(hex);
  return hslToHex(h, clamp(s + deltaPct, 0, 100), l, a);
};

export const setAlpha255 = (hex: string, a255: number): HexColor => {
  const { r, g, b } = parseHex(hex);
  return rgbaToHex({ r, g, b, a: a255 });
};

export const alphaFrac = (hex: string, fraction: number): HexColor =>
  setAlpha255(hex, Math.round(clamp(fraction, 0, 1) * 255));

export function hexToCssRgba(hex: string, alphaOverride?: number): string {
  const { r, g, b, a } = parseHex(hex);
  const alpha = alphaOverride !== undefined ? clamp(alphaOverride, 0, 1) : a / 255;
  return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${Number(alpha.toFixed(3))})`;
}

export function mix(hexA: string, hexB: string, t: number): HexColor {
  const a = parseHex(hexA);
  const b = parseHex(hexB);
  const f = clamp(t, 0, 1);
  return rgbaToHex({
    r: a.r + (b.r - a.r) * f,
    g: a.g + (b.g - a.g) * f,
    b: a.b + (b.b - a.b) * f,
    a: Math.round(a.a + (b.a - a.a) * f),
  });
}

/** Alpha-composite foreground hex onto an opaque background hex for accurate WCAG contrast. */
export function compositeOver(fgHex: string, bgHex: string): HexColor {
  const fg = parseHex(fgHex);
  const bg = parseHex(bgHex);
  const alpha = fg.a / 255;
  if (alpha >= 0.999) return rgbaToHex({ ...fg, a: 255 });
  return rgbaToHex({
    r: fg.r * alpha + bg.r * (1 - alpha),
    g: fg.g * alpha + bg.g * (1 - alpha),
    b: fg.b * alpha + bg.b * (1 - alpha),
    a: 255,
  });
}

export function relativeLuminance(hex: string): number {
  const { r, g, b } = parseHex(hex);
  const lin = (c: number): number => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** WCAG 2.1 contrast ratio between two colors (1–21). */
export function contrastRatio(hexA: string, hexB: string): number {
  const compA = compositeOver(hexA, hexB);
  const l1 = relativeLuminance(compA) + 0.05;
  const l2 = relativeLuminance(hexB) + 0.05;
  return l1 > l2 ? l1 / l2 : l2 / l1;
}

export const isDarkColor = (hex: string): boolean => relativeLuminance(hex) < 0.36;

export const pickReadableText = (bgHex: string): HexColor =>
  contrastRatio('#F4F6FA', bgHex) >= contrastRatio('#11141A', bgHex) ? '#F4F6FA' : '#11141A';

/** Walk lightness (preserving hue/saturation & alpha) until the pair clears minRatio. */
export function ensureContrast(fgHex: string, bgHex: string, minRatio = 4.5): HexColor {
  const parsed = parseHex(fgHex);
  const { h, s, l: startL } = hexToHsl(fgHex);
  const goingLighter = relativeLuminance(bgHex) < 0.36;
  let best = fgHex;
  let bestRatio = contrastRatio(fgHex, bgHex);
  if (bestRatio >= minRatio) return fgHex;

  for (let step = 1; step <= 40; step++) {
    const l = clamp(startL + (goingLighter ? step * 2.5 : -step * 2.5), 2, 98);
    const cand = hslToHex(h, s, l, parsed.a);
    const ratio = contrastRatio(cand, bgHex);
    if (ratio > bestRatio) {
      bestRatio = ratio;
      best = cand;
    }
    if (ratio >= minRatio) return cand;
  }
  return best;
}

export const rotateHue = (hex: string, degrees: number): HexColor => {
  const { h, s, l, a } = hexToHsl(hex);
  return hslToHex(h + degrees, s, l, a);
};

export const elevate = (hex: string, deltaPct: number): HexColor =>
  adjustLightness(hex, isDarkColor(hex) ? deltaPct : -deltaPct);

export const shiftTemperature = (hex: string, delta: number): HexColor => {
  if (!delta) return hex;
  const { r, g, b, a } = parseHex(hex);
  const shift = clamp(delta, -40, 40) * 0.9;
  return rgbaToHex({
    r: clamp(r + shift, 0, 255),
    g: clamp(g + shift * 0.15, 0, 255),
    b: clamp(b - shift, 0, 255),
    a,
  });
};

export const shiftContrast = (hex: string, delta: number): HexColor => {
  if (!delta) return hex;
  const { r, g, b, a } = parseHex(hex);
  const factor = 1 + clamp(delta, -40, 40) / 100;
  return rgbaToHex({
    r: clamp((r - 128) * factor + 128, 0, 255),
    g: clamp((g - 128) * factor + 128, 0, 255),
    b: clamp((b - 128) * factor + 128, 0, 255),
    a,
  });
};

/** Build a 50–950 tonal scale centered on the given hex's hue and saturation. */
export function buildTonalScale(hex: string): { stop: number; hex: HexColor }[] {
  const { h, s } = hexToHsl(hex);
  const stops: [number, number][] = [
    [50, 96],
    [100, 91],
    [200, 82],
    [300, 70],
    [400, 58],
    [500, 47],
    [600, 38],
    [700, 29],
    [800, 21],
    [900, 14],
    [950, 8],
  ];
  return stops.map(([stop, l]) => {
    const satScale = stop <= 100 || stop >= 900 ? Math.max(8, s * 0.72) : s;
    return { stop, hex: hslToHex(h, satScale, l) };
  });
}
