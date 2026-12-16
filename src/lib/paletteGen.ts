/**
 * Slate — custom palette generator, harmony engine, mood presets, and image color extraction.
 */

import {
  clamp,
  ensureContrast,
  hexToHsl,
  hslToHex,
  mix,
  rgbaToHex,
} from './color';
import type { HexColor, Masters } from './types';

export type HarmonyRule =
  | 'monochromatic'
  | 'analogous'
  | 'complementary'
  | 'splitComplementary'
  | 'triadic'
  | 'tetradic';

export type SurfaceTintStrength = 'neutral' | 'subtle' | 'tinted' | 'rich';

export interface PaletteSlots {
  canvas: HexColor;
  surface: HexColor;
  accent: HexColor;
  bubbleOut: HexColor;
  secondary: HexColor;
}

export type PaletteLocks = Record<keyof PaletteSlots, boolean>;

export interface GeneratePaletteOptions {
  seed: HexColor;
  rule: HarmonyRule;
  mode: 'dark' | 'light';
  tint: SurfaceTintStrength;
  current?: PaletteSlots;
  locks?: Partial<PaletteLocks>;
  rng?: () => number;
}

const TINT_SAT: Record<SurfaceTintStrength, number> = {
  neutral: 4,
  subtle: 12,
  tinted: 22,
  rich: 34,
};

function ruleOffsets(rule: HarmonyRule): [number, number] {
  switch (rule) {
    case 'monochromatic':
      return [0, 8];
    case 'analogous':
      return [28, -28];
    case 'complementary':
      return [180, 155];
    case 'splitComplementary':
      return [150, 210];
    case 'triadic':
      return [120, 240];
    case 'tetradic':
      return [90, 180];
  }
}

export function generatePaletteSlots(opts: GeneratePaletteOptions): PaletteSlots {
  const { seed, rule, mode, tint, current, locks = {}, rng = Math.random } = opts;
  const dark = mode === 'dark';
  const seedHsl = hexToHsl(seed);
  const jitter = (rng() - 0.5) * 10;
  const [offA, offB] = ruleOffsets(rule);

  const accentHue = locks.accent && current ? hexToHsl(current.accent).h : seedHsl.h;
  const accentSat = clamp(seedHsl.s < 18 ? 48 + rng() * 18 : seedHsl.s + (rng() - 0.5) * 10, 26, 86);
  const accentLight = dark ? clamp(58 + (rng() - 0.5) * 12, 48, 72) : clamp(38 + (rng() - 0.5) * 10, 28, 48);

  const baseSat = TINT_SAT[tint] * (dark ? 1 : 0.72);
  const baseHue = rule === 'complementary' || rule === 'splitComplementary'
    ? accentHue + offB + jitter
    : accentHue + jitter * 0.5;

  const canvas = locks.canvas && current
    ? current.canvas
    : hslToHex(baseHue, baseSat, dark ? clamp(8 + rng() * 4, 6, 13) : clamp(92 + rng() * 3, 90, 96));

  const surface = locks.surface && current
    ? current.surface
    : hslToHex(baseHue, baseSat * 0.9, dark ? clamp(13 + rng() * 3, 11, 17) : clamp(97 + rng() * 2, 96, 99));

  const accent = locks.accent && current
    ? current.accent
    : ensureContrast(hslToHex(accentHue, accentSat, accentLight), surface, 3.4);

  const bubbleOut = locks.bubbleOut && current
    ? current.bubbleOut
    : dark
      ? mix(accent, canvas, 0.56)
      : mix(accent, '#FFFFFF', 0.74);

  const secondary = locks.secondary && current
    ? current.secondary
    : ensureContrast(
        hslToHex(accentHue + offA, clamp(accentSat * 0.85, 32, 78), dark ? 62 : 40),
        surface,
        3.4,
      );

  return { canvas, surface, accent, bubbleOut, secondary };
}

/** Expand 5 core palette slots into a full 23-key Telegram Masters deck with safe WCAG contrast. */
export function slotsToMasters(slots: PaletteSlots, mode: 'dark' | 'light'): Masters {
  const dark = mode === 'dark';
  const surfHsl = hexToHsl(slots.surface);
  const text = hslToHex(surfHsl.h, clamp(surfHsl.s * 0.4, 3, 14), dark ? 93 : 12);
  const textMuted = ensureContrast(
    hslToHex(surfHsl.h, clamp(surfHsl.s * 0.35, 3, 12), dark ? 62 : 41),
    slots.surface,
    4.5,
  );
  const accentHsl = hexToHsl(slots.accent);
  const peer = (offset: number): HexColor =>
    ensureContrast(hslToHex(accentHsl.h + offset, clamp(accentHsl.s * 0.78, 42, 76), dark ? 64 : 42), slots.surface, 3.2);

  return {
    masterBg: slots.canvas,
    masterSurface: slots.surface,
    masterChatList: mix(slots.canvas, slots.surface, 0.65),
    masterHeader: slots.surface,
    masterInput: dark ? mix(slots.canvas, slots.surface, 0.8) : '#FFFFFF',
    masterDivider: dark ? mix(slots.canvas, '#000000', 0.38) : mix(slots.canvas, '#000000', 0.12),
    masterText: text,
    masterTextMuted: textMuted,
    masterAccent: slots.accent,
    masterBubbleIn: dark ? mix(slots.surface, '#FFFFFF', 0.04) : '#FFFFFF',
    masterBubbleOut: slots.bubbleOut,
    masterOnline: ensureContrast(slots.secondary, slots.surface, 3.2),
    masterDestructive: ensureContrast(hslToHex(4, 68, dark ? 63 : 45), slots.surface, 3.5),
    masterPositive: ensureContrast(hslToHex(145, 56, dark ? 58 : 36), slots.surface, 3.5),
    masterServiceBg: dark ? mix(slots.canvas, '#000000', 0.25) : mix(slots.accent, slots.canvas, 0.8),
    masterPeer1: peer(0),
    masterPeer2: peer(48),
    masterPeer3: peer(96),
    masterPeer4: peer(144),
    masterPeer5: peer(192),
    masterPeer6: peer(240),
    masterPeer7: peer(288),
    masterPeer8: peer(326),
  };
}

export function mastersToSlots(masters: Masters): PaletteSlots {
  return {
    canvas: masters.masterBg,
    surface: masters.masterSurface,
    accent: masters.masterAccent,
    bubbleOut: masters.masterBubbleOut,
    secondary: masters.masterOnline,
  };
}

export interface MoodPreset {
  id: string;
  name: string;
  mode: 'dark' | 'light';
  seed: HexColor;
  rule: HarmonyRule;
  tint: SurfaceTintStrength;
  slots: PaletteSlots;
}

export const MOOD_PRESETS: MoodPreset[] = [
  {
    id: 'obsidian-mint',
    name: 'Obsidian Mint',
    mode: 'dark',
    seed: '#71D5BD',
    rule: 'analogous',
    tint: 'subtle',
    slots: { canvas: '#0B1116', surface: '#131C24', accent: '#71D5BD', bubbleOut: '#1E4641', secondary: '#65B8E6' },
  },
  {
    id: 'warm-paper',
    name: 'Warm Paper',
    mode: 'light',
    seed: '#174C42',
    rule: 'analogous',
    tint: 'subtle',
    slots: { canvas: '#F2EFE8', surface: '#FAF8F4', accent: '#174C42', bubbleOut: '#D7EBE5', secondary: '#2E7D5B' },
  },
  {
    id: 'deep-ocean',
    name: 'Deep Ocean',
    mode: 'dark',
    seed: '#4BA3E3',
    rule: 'monochromatic',
    tint: 'tinted',
    slots: { canvas: '#09131F', surface: '#112033', accent: '#4BA3E3', bubbleOut: '#1E4368', secondary: '#5CD1C2' },
  },
  {
    id: 'nordic-pine',
    name: 'Nordic Pine',
    mode: 'dark',
    seed: '#68C28B',
    rule: 'analogous',
    tint: 'tinted',
    slots: { canvas: '#0D1512', surface: '#16231E', accent: '#68C28B', bubbleOut: '#244736', secondary: '#A5C96B' },
  },
  {
    id: 'terracotta-dusk',
    name: 'Terracotta Dusk',
    mode: 'dark',
    seed: '#E07A5F',
    rule: 'splitComplementary',
    tint: 'subtle',
    slots: { canvas: '#161213', surface: '#221B1D', accent: '#E07A5F', bubbleOut: '#4F2D27', secondary: '#74B8A8' },
  },
  {
    id: 'oled-mono',
    name: 'OLED Carbon',
    mode: 'dark',
    seed: '#D4D9E2',
    rule: 'monochromatic',
    tint: 'neutral',
    slots: { canvas: '#050608', surface: '#101216', accent: '#C9D2E0', bubbleOut: '#252A33', secondary: '#7FD1A0' },
  },
  {
    id: 'solar-amber',
    name: 'Solar Amber',
    mode: 'light',
    seed: '#B8651B',
    rule: 'analogous',
    tint: 'subtle',
    slots: { canvas: '#F5EEE4', surface: '#FCF9F4', accent: '#B8651B', bubbleOut: '#F1DFC7', secondary: '#3B7D5A' },
  },
  {
    id: 'soft-lavender',
    name: 'Soft Iris',
    mode: 'light',
    seed: '#6153B8',
    rule: 'triadic',
    tint: 'subtle',
    slots: { canvas: '#F0EFF6', surface: '#F9F9FC', accent: '#6153B8', bubbleOut: '#E0DCF4', secondary: '#2E8B7A' },
  },
];

/**
 * Extract 5 cohesive palette slots from an image URL or data URL using fast downsampled
 * color-bucket quantization (pure browser canvas, zero external libraries).
 */
export async function extractPaletteFromImage(
  src: string,
  preferredMode?: 'dark' | 'light',
): Promise<{ mode: 'dark' | 'light'; slots: PaletteSlots; swatches: HexColor[] }> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode image for palette extraction.'));
    el.src = src;
  });

  const size = 48;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable.');
  ctx.drawImage(img, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);

  // Quantize into 5-bit per channel buckets
  const buckets = new Map<string, { r: number; g: number; b: number; count: number }>();
  let totalLum = 0;
  let count = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 140) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    totalLum += 0.2126 * r + 0.7152 * g + 0.0722 * b;
    count++;
    const key = `${r >> 5},${g >> 5},${b >> 5}`;
    const entry = buckets.get(key) || { r: 0, g: 0, b: 0, count: 0 };
    entry.r += r;
    entry.g += g;
    entry.b += b;
    entry.count++;
    buckets.set(key, entry);
  }

  const avgLum = count ? totalLum / count : 80;
  const mode: 'dark' | 'light' = preferredMode || (avgLum < 138 ? 'dark' : 'light');
  const dark = mode === 'dark';

  const colors = [...buckets.values()]
    .map((b) => {
      const hex = rgbaToHex({ r: b.r / b.count, g: b.g / b.count, b: b.b / b.count, a: 255 });
      const hsl = hexToHsl(hex);
      return { hex, hsl, count: b.count };
    })
    .sort((a, b) => b.count - a.count);

  const distinct: { hex: HexColor; hsl: { h: number; s: number; l: number }; count: number }[] = [];
  for (const c of colors) {
    const tooClose = distinct.some((d) => {
      const dh = Math.min(Math.abs(d.hsl.h - c.hsl.h), 360 - Math.abs(d.hsl.h - c.hsl.h));
      return dh < 18 && Math.abs(d.hsl.l - c.hsl.l) < 12;
    });
    if (!tooClose) distinct.push(c);
    if (distinct.length >= 8) break;
  }

  const swatches = distinct.slice(0, 6).map((d) => d.hex);
  const dominant = distinct[0]?.hsl || { h: 205, s: 18, l: dark ? 14 : 90 };
  const vibrant = [...distinct].sort(
    (a, b) => b.hsl.s * Math.sqrt(b.count) - a.hsl.s * Math.sqrt(a.count),
  )[0]?.hsl || dominant;
  const secondaryPick = [...distinct]
    .filter((d) => {
      const dh = Math.min(Math.abs(d.hsl.h - vibrant.h), 360 - Math.abs(d.hsl.h - vibrant.h));
      return dh > 32;
    })
    .sort((a, b) => b.hsl.s - a.hsl.s)[0]?.hsl || { h: (vibrant.h + 150) % 360, s: 52, l: 55 };

  const bgColor = hslToHex(dominant.h, clamp(dominant.s * 0.55, 5, 28), dark ? 9 : 93);
  const surfaceColor = hslToHex(dominant.h, clamp(dominant.s * 0.5, 4, 24), dark ? 14 : 97);
  const accentColor = ensureContrast(
    hslToHex(vibrant.h, clamp(vibrant.s, 34, 82), dark ? 60 : 40),
    surfaceColor,
    3.5,
  );
  const bubbleOut = dark ? mix(accentColor, bgColor, 0.55) : mix(accentColor, '#FFFFFF', 0.74);
  const secondaryColor = ensureContrast(
    hslToHex(secondaryPick.h, clamp(secondaryPick.s, 36, 76), dark ? 62 : 40),
    surfaceColor,
    3.4,
  );

  return {
    mode,
    slots: {
      canvas: bgColor,
      surface: surfaceColor,
      accent: accentColor,
      bubbleOut,
      secondary: secondaryColor,
    },
    swatches: swatches.length ? swatches : [bgColor, surfaceColor, accentColor, bubbleOut, secondaryColor],
  };
}

export function randomSeedHex(rng: () => number = Math.random): HexColor {
  return hslToHex(Math.floor(rng() * 360), 48 + rng() * 34, 46 + rng() * 18);
}
