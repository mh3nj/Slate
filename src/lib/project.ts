/**
 * Slate — project model, global adjustment lens, contrast audit, and polarity inverter.
 */

import {
  clamp,
  contrastRatio,
  ensureContrast,
  hexToHsl,
  hslToHex,
  isDarkColor,
  mix,
  shiftContrast,
  shiftTemperature,
} from './color';
import { DEFAULT_MASTERS } from './masters';
import type {
  Adjust,
  HexColor,
  Masters,
  Palette,
  Project,
  Wallpaper,
  WallpaperImageEdits,
  WallpaperPattern,
} from './types';

export const DEFAULT_IMAGE_EDITS: WallpaperImageEdits = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  exposure: 0,
  temperature: 0,
  hue: 0,
  blur: 0,
  vignette: 0,
  grain: 0,
  dim: 28,
  tintColor: '#0E1621',
  tintOpacity: 0,
  blendMode: 'normal',
  preset: 'none',
  rotate: 0,
  straighten: 0,
  flipX: false,
  flipY: false,
  zoom: 1,
  panX: 0,
  panY: 0,
  tileScale: 240,
};

export const DEFAULT_PATTERN: WallpaperPattern = {
  kind: 'none',
  color: '#FFFFFF',
  opacity: 0.14,
  scale: 1,
  rotation: 0,
};

export const DEFAULT_ADJUST: Adjust = {
  hue: 0,
  sat: 0,
  light: 0,
  temp: 0,
  contrast: 0,
};

export const emptyProject = (name = 'Slate Mint'): Project => ({
  name,
  masters: { ...DEFAULT_MASTERS },
  overrides: {},
  wallpaper: {
    kind: 'mesh',
    base: '#0B1218',
    blobs: [
      { color: '#1F5C58', x: 18, y: 22, radius: 62 },
      { color: '#1B3E66', x: 82, y: 18, radius: 58 },
      { color: '#2E6F64', x: 68, y: 78, radius: 66 },
      { color: '#16273B', x: 22, y: 80, radius: 54 },
    ],
    dim: 16,
    grain: 6,
    pattern: { ...DEFAULT_PATTERN, kind: 'doodles', color: '#71D5BD', opacity: 0.08, scale: 1 },
  },
  adjust: { ...DEFAULT_ADJUST },
});

/** Normalize legacy/partial wallpaper objects (including original mh3nj/slate 2-stop format). */
export function normalizeWallpaper(raw: unknown): Wallpaper {
  if (!raw || typeof raw !== 'object') return null;
  const w = raw as Record<string, unknown>;
  if (w.kind === 'image') {
    const src = (typeof w.src === 'string' && w.src) || (typeof w.dataUrl === 'string' && w.dataUrl) || '';
    if (!src) return null;
    const legacyBlur = typeof w.blur === 'number' ? w.blur : 0;
    const rawEdits = (w.edits && typeof w.edits === 'object' ? w.edits : {}) as Partial<WallpaperImageEdits>;
    return {
      kind: 'image',
      src,
      mode: w.mode === 'tile' ? 'tile' : 'scale',
      edits: {
        ...DEFAULT_IMAGE_EDITS,
        blur: legacyBlur,
        ...rawEdits,
      },
      pattern: w.pattern && typeof w.pattern === 'object'
        ? { ...DEFAULT_PATTERN, ...(w.pattern as Partial<WallpaperPattern>) }
        : undefined,
    };
  }
  if (w.kind === 'gradient') {
    const rawStops = Array.isArray(w.stops) ? w.stops : [];
    const stops = rawStops.length
      ? rawStops.map((s, idx) => {
          if (typeof s === 'string') {
            return {
              color: s,
              position: rawStops.length === 1 ? 0 : Math.round((idx / (rawStops.length - 1)) * 100),
            };
          }
          const obj = s as { color?: string; position?: number };
          return {
            color: obj.color || '#0E1621',
            position: typeof obj.position === 'number' ? clamp(obj.position, 0, 100) : Math.round((idx / Math.max(1, rawStops.length - 1)) * 100),
          };
        })
      : [
          { color: '#0E1621', position: 0 },
          { color: '#1E3A4C', position: 100 },
        ];
    return {
      kind: 'gradient',
      gradientType: w.gradientType === 'radial' || w.gradientType === 'conic' ? w.gradientType : 'linear',
      stops,
      angle: typeof w.angle === 'number' ? ((w.angle % 360) + 360) % 360 : 145,
      dim: typeof w.dim === 'number' ? clamp(w.dim, 0, 85) : 0,
      grain: typeof w.grain === 'number' ? clamp(w.grain, 0, 60) : 0,
      pattern: w.pattern && typeof w.pattern === 'object'
        ? { ...DEFAULT_PATTERN, ...(w.pattern as Partial<WallpaperPattern>) }
        : undefined,
    };
  }
  if (w.kind === 'mesh') {
    const blobs = Array.isArray(w.blobs) && w.blobs.length
      ? (w.blobs as { color?: string; x?: number; y?: number; radius?: number }[]).map((b, i) => ({
          color: b.color || '#1F5C58',
          x: typeof b.x === 'number' ? clamp(b.x, 0, 100) : (i % 2 === 0 ? 22 : 78),
          y: typeof b.y === 'number' ? clamp(b.y, 0, 100) : (i < 2 ? 22 : 78),
          radius: typeof b.radius === 'number' ? clamp(b.radius, 20, 95) : 60,
        }))
      : [
          { color: '#1F5C58', x: 20, y: 20, radius: 60 },
          { color: '#1B3E66', x: 80, y: 24, radius: 60 },
          { color: '#2E6F64', x: 70, y: 78, radius: 60 },
        ];
    return {
      kind: 'mesh',
      base: typeof w.base === 'string' ? w.base : '#0B1218',
      blobs,
      dim: typeof w.dim === 'number' ? clamp(w.dim, 0, 85) : 0,
      grain: typeof w.grain === 'number' ? clamp(w.grain, 0, 60) : 0,
      pattern: w.pattern && typeof w.pattern === 'object'
        ? { ...DEFAULT_PATTERN, ...(w.pattern as Partial<WallpaperPattern>) }
        : undefined,
    };
  }
  if (w.kind === 'solid') {
    return {
      kind: 'solid',
      color: typeof w.color === 'string' ? w.color : '#0E1621',
      pattern: w.pattern && typeof w.pattern === 'object'
        ? { ...DEFAULT_PATTERN, ...(w.pattern as Partial<WallpaperPattern>) }
        : undefined,
    };
  }
  return null;
}

export function normalizeProject(proj: Partial<Project> | null | undefined): Project {
  const name = typeof proj?.name === 'string' && proj.name.trim() ? proj.name.trim() : 'Untitled Theme';
  return {
    name,
    masters: { ...DEFAULT_MASTERS, ...(proj?.masters || {}) },
    overrides: proj?.overrides && typeof proj.overrides === 'object' ? { ...proj.overrides } : {},
    wallpaper: normalizeWallpaper(proj?.wallpaper),
    adjust: { ...DEFAULT_ADJUST, ...(proj?.adjust || {}) },
  };
}

export function hasActiveAdjust(adjust?: Adjust | null): boolean {
  if (!adjust) return false;
  return Boolean(adjust.hue || adjust.sat || adjust.light || adjust.temp || adjust.contrast);
}

/** Apply the non-destructive global adjustment lens over all masters. */
export function applyGlobalAdjust(masters: Masters, adjust?: Adjust | null): Masters {
  if (!hasActiveAdjust(adjust) || !adjust) return masters;
  const out: Masters = { ...masters };
  for (const [k, v] of Object.entries(masters)) {
    const { h, s, l, a } = hexToHsl(v);
    let next = hslToHex(
      h + (adjust.hue || 0),
      clamp(s + (adjust.sat || 0), 0, 100),
      clamp(l + (adjust.light || 0), 0, 100),
      a,
    );
    if (adjust.temp) next = shiftTemperature(next, adjust.temp);
    if (adjust.contrast) next = shiftContrast(next, adjust.contrast);
    out[k] = next;
  }
  return out;
}

/** Convert a dark master deck to a balanced light counterpart (or vice versa), preserving hue. */
export function invertMastersPolarity(masters: Masters): Masters {
  const currentlyDark = isDarkColor(masters.masterBg);
  const toLight = currentlyDark;
  const bgHsl = hexToHsl(masters.masterBg);
  const accentHsl = hexToHsl(masters.masterAccent);
  const hue = bgHsl.s > 4 ? bgHsl.h : accentHsl.h;
  const sat = clamp(bgHsl.s * (toLight ? 0.45 : 0.9), 4, toLight ? 24 : 36);

  const masterBg = hslToHex(hue, sat, toLight ? 93 : 9);
  const masterSurface = hslToHex(hue, sat * 0.85, toLight ? 97 : 13);
  const masterChatList = hslToHex(hue, sat * 0.75, toLight ? 98 : 11);
  const masterHeader = hslToHex(hue, sat * 0.75, toLight ? 98 : 13);
  const masterInput = hslToHex(hue, sat * 0.65, toLight ? 99 : 12);
  const masterDivider = hslToHex(hue, sat * 0.7, toLight ? 85 : 6);
  const masterText = hslToHex(hue, clamp(sat * 0.5, 4, 16), toLight ? 13 : 93);
  const masterTextMuted = ensureContrast(
    hslToHex(hue, clamp(sat * 0.45, 4, 14), toLight ? 40 : 62),
    masterSurface,
    4.5,
  );
  const masterAccent = ensureContrast(
    hslToHex(accentHsl.h, clamp(accentHsl.s, 30, 82), toLight ? 38 : 62),
    masterSurface,
    3.4,
  );
  const masterBubbleIn = hslToHex(hue, sat * 0.6, toLight ? 100 : 15);
  const masterBubbleOut = toLight
    ? mix(masterAccent, '#FFFFFF', 0.76)
    : mix(masterAccent, masterBg, 0.58);
  const masterServiceBg = toLight
    ? hslToHex(hue, sat, 82)
    : hslToHex(hue, sat, 14);

  const adjustSemantic = (hex: HexColor): HexColor => {
    const c = hexToHsl(hex);
    return ensureContrast(hslToHex(c.h, clamp(c.s, 42, 78), toLight ? 38 : 62), masterSurface, 3.6);
  };

  return {
    masterBg,
    masterSurface,
    masterChatList,
    masterHeader,
    masterInput,
    masterDivider,
    masterText,
    masterTextMuted,
    masterAccent,
    masterBubbleIn,
    masterBubbleOut,
    masterOnline: adjustSemantic(masters.masterOnline),
    masterDestructive: adjustSemantic(masters.masterDestructive),
    masterPositive: adjustSemantic(masters.masterPositive),
    masterServiceBg,
    masterPeer1: adjustSemantic(masters.masterPeer1),
    masterPeer2: adjustSemantic(masters.masterPeer2),
    masterPeer3: adjustSemantic(masters.masterPeer3),
    masterPeer4: adjustSemantic(masters.masterPeer4),
    masterPeer5: adjustSemantic(masters.masterPeer5),
    masterPeer6: adjustSemantic(masters.masterPeer6),
    masterPeer7: adjustSemantic(masters.masterPeer7),
    masterPeer8: adjustSemantic(masters.masterPeer8),
  };
}

/** Foreground -> background pairs checked by the WCAG accessibility audit. */
export const CONTRAST_PAIRS: Record<string, string> = {
  textPrimary: 'bgPrimary',
  textSecondary: 'bgPrimary',
  textLink: 'bgPrimary',
  bubbleInText: 'bubbleInBg',
  bubbleInLink: 'bubbleInBg',
  bubbleInTime: 'bubbleInBg',
  bubbleOutText: 'bubbleOutBg',
  bubbleOutLink: 'bubbleOutBg',
  bubbleOutTime: 'bubbleOutBg',
  headerText: 'headerBg',
  headerSubtext: 'headerBg',
  listName: 'listBg',
  listMessage: 'listBg',
  listDate: 'listBg',
  inputText: 'inputBg',
  inputPlaceholder: 'inputBg',
  menuText: 'menuBg',
  menuIcon: 'menuBg',
  fileNameIn: 'bubbleInBg',
  fileNameOut: 'bubbleOutBg',
  forwardedNameIn: 'bubbleInBg',
  forwardedNameOut: 'bubbleOutBg',
  pinnedBarTitle: 'pinnedBarBg',
  pinnedBarMessage: 'pinnedBarBg',
};

export type ContrastLevel = 'good' | 'ok' | 'bad';

export function contrastLevel(ratio: number): ContrastLevel {
  if (ratio >= 4.5) return 'good';
  if (ratio >= 3) return 'ok';
  return 'bad';
}

export interface ContrastAuditItem {
  fgKey: string;
  bgKey: string;
  fg: HexColor;
  bg: HexColor;
  ratio: number;
  level: ContrastLevel;
}

export function auditPaletteContrast(palette: Palette): ContrastAuditItem[] {
  const results: ContrastAuditItem[] = [];
  for (const [fgKey, bgKey] of Object.entries(CONTRAST_PAIRS)) {
    const fg = palette[fgKey];
    const bg = palette[bgKey];
    if (!fg || !bg) continue;
    const ratio = contrastRatio(fg, bg);
    results.push({ fgKey, bgKey, fg, bg, ratio, level: contrastLevel(ratio) });
  }
  return results.sort((a, b) => a.ratio - b.ratio);
}

/** Generate semantic overrides to lift every failing text pair up to at least 4.5:1 (or 3.1:1 for subtle timestamps). */
export function buildContrastFixOverrides(palette: Palette): Record<string, HexColor> {
  const fixes: Record<string, HexColor> = {};
  for (const [fgKey, bgKey] of Object.entries(CONTRAST_PAIRS)) {
    const fg = palette[fgKey];
    const bg = palette[bgKey];
    if (!fg || !bg) continue;
    const isSubtle = fgKey.includes('Time') || fgKey.includes('Date') || fgKey.includes('Placeholder');
    const target = isSubtle ? 3.2 : 4.5;
    if (contrastRatio(fg, bg) < target) {
      fixes[fgKey] = ensureContrast(fg, bg, target);
    }
  }
  return fixes;
}
