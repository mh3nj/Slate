/**
 * Slate — zero-dependency OKLab / OKLCH perceptual color space math,
 * sRGB gamut clipping, deterministic PRNG, and color-vision simulation.
 */

import { clamp, contrastRatio, parseHex, relativeLuminance, rgbaToHex } from './color';
import type { HexColor } from './types';

export interface Oklch {
  L: number; // 0..1 perceived lightness
  C: number; // 0..0.4 chroma
  h: number; // 0..360 hue degrees
}

export const wrapHue = (h: number): number => ((h % 360) + 360) % 360;

export function angularDistance(a: number, b: number): number {
  const d = Math.abs(wrapHue(a) - wrapHue(b));
  return d > 180 ? 360 - d : d;
}

export function shiftHueToward(from: number, target: number, amount: number): number {
  const f = wrapHue(from);
  const t = wrapHue(target);
  let diff = t - f;
  if (diff > 180) diff -= 360;
  if (diff < -180) diff += 360;
  return wrapHue(f + diff * clamp(amount, 0, 1));
}

function srgbToLinear(c: number): number {
  const v = clamp(c, 0, 1);
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function linearToSrgb(c: number): number {
  const v = clamp(c, 0, 1);
  return v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
}

export function oklchToLinearSrgb(L: number, C: number, h: number): [number, number, number] {
  const rad = (wrapHue(h) * Math.PI) / 180;
  const a = C * Math.cos(rad);
  const b = C * Math.sin(rad);

  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  const r = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const bl = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
  return [r, g, bl];
}

export function isInSrgbGamut(L: number, C: number, h: number): boolean {
  const [r, g, b] = oklchToLinearSrgb(L, C, h);
  const eps = 1e-4;
  return r >= -eps && r <= 1 + eps && g >= -eps && g <= 1 + eps && b >= -eps && b <= 1 + eps;
}

/** Find the maximum sRGB-displayable chroma for a given OKLCH lightness & hue. */
export function maxChromaInGamut(L: number, h: number): number {
  const lc = clamp(L, 0, 1);
  if (lc <= 0.001 || lc >= 0.999) return 0;
  let lo = 0;
  let hi = 0.36;
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) * 0.5;
    if (isInSrgbGamut(lc, mid, h)) lo = mid;
    else hi = mid;
  }
  return lo;
}

/** Convert OKLCH to a 6-digit sRGB hex, preserving perceived L and hue via binary-search chroma clamping. */
export function oklchToHex(L: number, C: number, h: number, a = 255): HexColor {
  const lc = clamp(L, 0, 1);
  const hue = wrapHue(h);
  let cc = Math.max(0, C);
  if (!isInSrgbGamut(lc, cc, hue)) {
    cc = Math.min(cc, maxChromaInGamut(lc, hue));
  }
  const [r, g, b] = oklchToLinearSrgb(lc, cc, hue);
  return rgbaToHex({
    r: linearToSrgb(r) * 255,
    g: linearToSrgb(g) * 255,
    b: linearToSrgb(b) * 255,
    a,
  });
}

export function hexToOklch(hex: string): Oklch {
  const { r, g, b } = parseHex(hex);
  const lr = srgbToLinear(r / 255);
  const lg = srgbToLinear(g / 255);
  const lb = srgbToLinear(b / 255);

  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);

  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bk = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;

  const C = Math.sqrt(a * a + bk * bk);
  const h = C < 1e-5 ? 0 : wrapHue((Math.atan2(bk, a) * 180) / Math.PI);
  return { L: clamp(L, 0, 1), C, h };
}

/** Smoothly adjust OKLCH lightness (preserving hue) until WCAG contrast clears minRatio against bgHex. */
export function ensureOklchContrast(
  L: number,
  C: number,
  h: number,
  bgHex: string,
  minRatio: number,
  preferLighter?: boolean,
): HexColor {
  const start = oklchToHex(L, C, h);
  let best = start;
  let bestRatio = contrastRatio(start, bgHex);
  if (bestRatio >= minRatio) return start;

  const goingLighter = preferLighter !== undefined ? preferLighter : relativeLuminance(bgHex) < 0.34;
  for (let i = 1; i <= 48; i++) {
    const nextL = clamp(L + (goingLighter ? i * 0.02 : -i * 0.02), 0.03, 0.99);
    const cand = oklchToHex(nextL, C, h);
    const ratio = contrastRatio(cand, bgHex);
    if (ratio > bestRatio) {
      bestRatio = ratio;
      best = cand;
    }
    if (ratio >= minRatio) return cand;
  }

  // If still short (e.g. high chroma or mid-tone background), try opposite direction as fallback
  for (let i = 1; i <= 48; i++) {
    const nextL = clamp(L + (goingLighter ? -i * 0.02 : i * 0.02), 0.02, 0.99);
    const cand = oklchToHex(nextL, C * 0.5, h);
    const ratio = contrastRatio(cand, bgHex);
    if (ratio > bestRatio) {
      bestRatio = ratio;
      best = cand;
    }
    if (ratio >= minRatio) return cand;
  }

  return best;
}

/** Fast Viénot/Machado linear approximation for deuteranopia / protanopia distinction checks. */
function simulateDeutanProtan(hex: string, mode: 'deutan' | 'protan'): [number, number, number] {
  const { r, g, b } = parseHex(hex);
  const lr = srgbToLinear(r / 255);
  const lg = srgbToLinear(g / 255);
  const lb = srgbToLinear(b / 255);
  if (mode === 'deutan') {
    return [0.367 * lr + 0.861 * lg - 0.228 * lb, 0.28 * lr + 0.673 * lg + 0.047 * lb, -0.012 * lr + 0.043 * lg + 0.969 * lb];
  }
  return [0.152 * lr + 1.053 * lg - 0.205 * lb, 0.115 * lr + 0.786 * lg + 0.099 * lb, -0.004 * lr - 0.048 * lg + 1.052 * lb];
}

function oklabDist(a: [number, number, number], b: [number, number, number]): number {
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  return Math.sqrt(dr * dr * 0.35 + dg * dg * 0.5 + db * db * 0.15);
}

/** True when two colors remain reasonably separable under normal vision, protanopia, and deuteranopia. */
export function isCvdDistinguishable(hexA: string, hexB: string): boolean {
  const dDeutan = oklabDist(simulateDeutanProtan(hexA, 'deutan'), simulateDeutanProtan(hexB, 'deutan'));
  const dProtan = oklabDist(simulateDeutanProtan(hexA, 'protan'), simulateDeutanProtan(hexB, 'protan'));
  return Math.min(dDeutan, dProtan) >= 0.11;
}

/** Fast deterministic 32-bit PRNG (Mulberry32). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomSeedInt(): number {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return (buf[0] % 0x3fffffff) + 1;
  }
  return Math.floor(Math.random() * 0x3fffffff) + 1;
}
