/**
 * Slate — pure zero-AI procedural Telegram & Studio theme generator engine.
 * Works perceptually in OKLCH when rules are active, and switches to true
 * unbounded totally random generation when `breakAllRules` is enabled.
 */

import { clamp, contrastRatio, isDarkColor, isValidHex, mix, normalizeHex, pickReadableText, rgbaToHex } from './color';
import {
  AESTHETIC_OPTIONS,
  allModifierMaps,
  COLOR_FAMILIES,
  composeThemeName,
  CONCRETE_HARMONIES,
  DEPTH_OPTIONS,
  FINISH_OPTIONS,
  HARMONY_OPTIONS,
  MOOD_OPTIONS,
  SEASON_OPTIONS,
  TEMPERATURE_OPTIONS,
  TIME_OPTIONS,
  WORLD_OPTIONS,
  type ConcreteHarmony,
  type DepthId,
  type GeneratorHarmony,
  type HueArc,
  type TagModifier,
  type TempId,
} from './generatorData';
import {
  angularDistance,
  ensureOklchContrast,
  hexToOklch,
  isCvdDistinguishable,
  mulberry32,
  oklchToHex,
  randomSeedInt,
  shiftHueToward,
  wrapHue,
} from './oklch';
import type { HexColor, Masters, StudioThemeTokens, Wallpaper, WallpaperPatternKind } from './types';

export type BubbleStyle = 'any' | 'soft' | 'bold' | 'neutral' | 'contrast' | 'secondary';
export type SurfaceDepthStyle = 'any' | 'flat' | 'layered' | 'high';
export type PeerNameStyle = 'any' | 'harmonized' | 'vivid' | 'mono';
export type TextToneStyle = 'any' | 'crisp' | 'tinted' | 'warm-eye';
export type ContrastLevel = 'soft' | 'aa' | 'aaa' | 'eye-comfort';
export type AngleTolerance = 'strict' | 'loose';
export type WallpaperPairStyle = 'auto' | 'gradient' | 'mesh' | 'pattern-mesh' | 'solid';
export type GeneratorTarget = 'telegram' | 'studio' | 'both';

export type RoleKey = 'canvas' | 'surface' | 'text' | 'bubbleIn' | 'bubbleOut' | 'accent' | 'secondary';
export type RoleColors = Record<RoleKey, HexColor>;
export type RoleLocks = Record<RoleKey, boolean>;

export type FilterCategoryKey =
  | 'moods'
  | 'worlds'
  | 'times'
  | 'seasons'
  | 'aesthetics'
  | 'finishes'
  | 'temperatures'
  | 'depths'
  | 'colors'
  | 'telegram';

export interface GeneratorRules {
  /** Master override: completely unbounded, totally random colors (no color theory rules). */
  breakAllRules: boolean;
  /** Enforce primary/secondary/tertiary & color-wheel harmony geometry. */
  harmonyGeometry: boolean;
  /** Shift shadows slightly cooler and highlights slightly warmer. */
  hueShiftedShading: boolean;
  /** Keep canvas/surfaces calm and accent restrained (60-30-10). */
  proportion603010: boolean;
  /** Enforce readable contrast on text, muted text, and accents. */
  contrastGuard: boolean;
  contrastLevel: ContrastLevel;
  /** Skip muddy dark-yellow/olive-brown traps and vibrating complementary pairs. */
  antiMud: boolean;
  /** Keep destructive red/coral and positive green/teal recognizable. */
  semanticSafety: boolean;
  /** Keep background and accent thermally compatible (unless Split Warm/Cool). */
  temperatureUnity: boolean;
  /** Check accent/positive/destructive distinction under protanopia & deuteranopia. */
  colorBlindSafe: boolean;
  angleTolerance: AngleTolerance;
  /** 0 = textbook tight, 100 = high surprise variation. */
  chaos: number;
}

export interface GeneratorConfig {
  moods: string[];
  worlds: string[];
  times: string[];
  seasons: string[];
  aesthetics: string[];
  finishes: string[];
  temperatures: TempId[];
  depths: DepthId[];
  includeColors: string[];
  avoidColors: string[];
  bubbleStyle: BubbleStyle;
  surfaceDepth: SurfaceDepthStyle;
  peerStyle: PeerNameStyle;
  textTone: TextToneStyle;
  harmony: GeneratorHarmony;
  pinnedSeed: HexColor | null;
  pairWallpaper: boolean;
  wallpaperStyle: WallpaperPairStyle;
  rules: GeneratorRules;
}

export interface SavedRecipe {
  id: string;
  name: string;
  config: GeneratorConfig;
  createdAt: number;
}

export interface WheelNode {
  role: RoleKey;
  label: string;
  hue: number;
  chroma: number;
  hex: HexColor;
}

export interface GeneratedRoll {
  id: string;
  seedNum: number;
  code: string;
  name: string;
  mode: 'dark' | 'light';
  harmonyUsed: ConcreteHarmony | 'random';
  isWild: boolean;
  activeRuleCount: number;
  roles: RoleColors;
  masters: Masters;
  studioTokens: StudioThemeTokens;
  wallpaper: Wallpaper;
  textContrast: number;
  accentContrast: number;
  wheelNodes: WheelNode[];
  conflicts: string[];
}

export type NudgeAction =
  | 'warmer'
  | 'cooler'
  | 'softer'
  | 'punchier'
  | 'darker'
  | 'lighter'
  | 'more-contrast'
  | 'dreamier'
  | 'swap-accents';

export const STANDARD_RULES: GeneratorRules = {
  breakAllRules: false,
  harmonyGeometry: true,
  hueShiftedShading: true,
  proportion603010: true,
  contrastGuard: true,
  contrastLevel: 'aa',
  antiMud: true,
  semanticSafety: true,
  temperatureUnity: true,
  colorBlindSafe: false,
  angleTolerance: 'strict',
  chaos: 18,
};

export const BROKEN_RULES: GeneratorRules = {
  breakAllRules: true,
  harmonyGeometry: false,
  hueShiftedShading: false,
  proportion603010: false,
  contrastGuard: false,
  contrastLevel: 'aa',
  antiMud: false,
  semanticSafety: false,
  temperatureUnity: false,
  colorBlindSafe: false,
  angleTolerance: 'loose',
  chaos: 100,
};

export const DEFAULT_GENERATOR_CONFIG: GeneratorConfig = {
  moods: [],
  worlds: [],
  times: [],
  seasons: [],
  aesthetics: [],
  finishes: [],
  temperatures: [],
  depths: [],
  includeColors: [],
  avoidColors: [],
  bubbleStyle: 'any',
  surfaceDepth: 'any',
  peerStyle: 'any',
  textTone: 'any',
  harmony: 'any',
  pinnedSeed: null,
  pairWallpaper: true,
  wallpaperStyle: 'auto',
  rules: { ...STANDARD_RULES },
};

export const ROLE_KEYS: RoleKey[] = [
  'canvas',
  'surface',
  'text',
  'bubbleIn',
  'bubbleOut',
  'accent',
  'secondary',
];

export const EMPTY_ROLE_LOCKS: RoleLocks = {
  canvas: false,
  surface: false,
  text: false,
  bubbleIn: false,
  bubbleOut: false,
  accent: false,
  secondary: false,
};

function extractLockedRoles(
  roles: Partial<RoleColors> | undefined,
  locks: Partial<RoleLocks> = {},
): Partial<RoleColors> | undefined {
  if (!roles) return undefined;
  const out: Partial<RoleColors> = {};
  let count = 0;
  for (const k of ROLE_KEYS) {
    const hex = roles[k];
    if (locks[k] && hex && isValidHex(hex)) {
      out[k] = normalizeHex(hex);
      count++;
    }
  }
  return count ? out : undefined;
}

export const RULE_BOOL_KEYS: (keyof GeneratorRules)[] = [
  'harmonyGeometry',
  'hueShiftedShading',
  'proportion603010',
  'contrastGuard',
  'antiMud',
  'semanticSafety',
  'temperatureUnity',
  'colorBlindSafe',
];

export function countActiveRules(rules: GeneratorRules): number {
  if (rules.breakAllRules) return 0;
  return RULE_BOOL_KEYS.filter((k) => Boolean(rules[k])).length;
}

export function countActiveSelections(config: GeneratorConfig): number {
  let n =
    config.moods.length +
    config.worlds.length +
    config.times.length +
    config.seasons.length +
    config.aesthetics.length +
    config.finishes.length +
    config.temperatures.length +
    config.depths.length +
    config.includeColors.length +
    config.avoidColors.length;
  if (config.bubbleStyle !== 'any') n++;
  if (config.surfaceDepth !== 'any') n++;
  if (config.peerStyle !== 'any') n++;
  if (config.textTone !== 'any') n++;
  return n;
}

const MOD_MAP = allModifierMaps();

function collectTags(config: GeneratorConfig): TagModifier[] {
  const ids = [
    ...config.moods,
    ...config.worlds,
    ...config.times,
    ...config.seasons,
    ...config.aesthetics,
    ...config.finishes,
  ];
  return ids.map((id) => MOD_MAP.get(id)).filter((t): t is TagModifier => Boolean(t));
}

export function detectConflicts(config: GeneratorConfig): string[] {
  if (config.rules.breakAllRules) return [];
  const notes: string[] = [];
  const tags = collectTags(config);

  // Depth polarity conflict
  const hasDarkDepth = config.depths.some((d) => DEPTH_OPTIONS.find((x) => x.id === d)?.mode === 'dark');
  const hasLightDepth = config.depths.some((d) => DEPTH_OPTIONS.find((x) => x.id === d)?.mode === 'light');
  if (hasDarkDepth && hasLightDepth) {
    notes.push('Both dark and light depths are selected — each roll picks one.');
  }

  // Strong polarity clash between depth and tags
  const minBias = Math.min(0, ...tags.map((t) => t.polarityBias || 0));
  const maxBias = Math.max(0, ...tags.map((t) => t.polarityBias || 0));
  if (hasDarkDepth && !hasLightDepth && maxBias >= 0.7) {
    const lightTag = tags.find((t) => (t.polarityBias || 0) >= 0.7);
    notes.push(`Dark base depth and ${lightTag?.label} pull brightness opposite ways — keeping base dark and softening accents.`);
  } else if (hasLightDepth && !hasDarkDepth && minBias <= -0.75) {
    const darkTag = tags.find((t) => (t.polarityBias || 0) <= -0.75);
    notes.push(`Light base depth and ${darkTag?.label} pull opposite ways — keeping base light with rich accents.`);
  } else if (minBias <= -0.75 && maxBias >= 0.75) {
    notes.push('Selected vibes pull strongly toward both dark and light — blending polarity.');
  }

  // Temperature clash
  const hasCold = config.temperatures.includes('icy') || config.temperatures.includes('cool');
  const hasHot = config.temperatures.includes('warm') || config.temperatures.includes('toasty');
  if (hasCold && hasHot && !config.temperatures.includes('split')) {
    notes.push('Cool and warm temperatures are both picked — balancing or alternating between rolls.');
  }

  // All families avoided
  if (config.avoidColors.length >= COLOR_FAMILIES.length) {
    notes.push('All color families are marked Avoid — ignoring the avoid filter so a hue can still be chosen.');
  }

  // Include vs avoid overlap (shouldn't happen via UI, guard anyway)
  if (config.includeColors.some((c) => config.avoidColors.includes(c))) {
    notes.push('Some color families are both included and avoided — included wins.');
  }

  // Monochrome + vibrant/neon
  if (
    (config.finishes.includes('monochrome') || config.aesthetics.includes('e-ink')) &&
    (config.finishes.includes('neon') || config.finishes.includes('vibrant'))
  ) {
    notes.push('Monochrome/E-Ink and Vibrant/Neon conflict — averaging saturation.');
  }

  return notes;
}

const pick = <T,>(arr: T[], rng: () => number): T => arr[Math.floor(rng() * arr.length)];
const randRange = (min: number, max: number, rng: () => number): number => min + (max - min) * rng();

function randomRawHex(rng: () => number): HexColor {
  return rgbaToHex({
    r: Math.floor(rng() * 256),
    g: Math.floor(rng() * 256),
    b: Math.floor(rng() * 256),
    a: 255,
  });
}

function isHueAvoided(hue: number, avoidIds: string[]): boolean {
  if (!avoidIds.length || avoidIds.length >= COLOR_FAMILIES.length) return false;
  return avoidIds.some((id) => {
    const fam = COLOR_FAMILIES.find((f) => f.id === id);
    return fam ? angularDistance(hue, fam.hue) <= fam.spread : false;
  });
}

function isMuddy(L: number, C: number, h: number): boolean {
  const hue = wrapHue(h);
  // Dark yellow / olive-brown / murky chartreuse zone in OKLCH
  if (hue >= 76 && hue <= 122 && L < 0.56 && C > 0.055 && C < 0.17) return true;
  // Low-chroma dark brown-orange sludge
  if (hue >= 48 && hue <= 76 && L < 0.38 && C > 0.045 && C < 0.11) return true;
  return false;
}

function avoidMud(L: number, C: number, h: number, preferLighter: boolean): { L: number; C: number; h: number } {
  if (!isMuddy(L, C, h)) return { L, C, h };
  if (preferLighter) {
    return { L: Math.max(L, 0.72), C: C * 0.96, h: h >= 88 && h <= 112 ? shiftHueToward(h, 80, 0.35) : h };
  }
  return { L: Math.min(L, 0.44), C: Math.max(C, 0.12), h: h >= 76 && h <= 105 ? shiftHueToward(h, 58, 0.55) : shiftHueToward(h, 138, 0.45) };
}

function pickWeightedHue(arcs: HueArc[], avoidIds: string[], rng: () => number): number {
  const filtered = arcs.filter((a) => !isHueAvoided(a.center, avoidIds));
  const pool = filtered.length ? filtered : arcs;

  for (let attempt = 0; attempt < 24; attempt++) {
    let candidate: number;
    if (pool.length && rng() < 0.9) {
      const totalW = pool.reduce((sum, a) => sum + (a.weight ?? 1), 0);
      let r = rng() * totalW;
      let chosen = pool[0];
      for (const a of pool) {
        r -= a.weight ?? 1;
        if (r <= 0) {
          chosen = a;
          break;
        }
      }
      // Gaussian-ish spread via sum of two uniforms
      const jitter = ((rng() + rng()) - 1) * chosen.spread;
      candidate = wrapHue(chosen.center + jitter);
    } else {
      candidate = rng() * 360;
    }
    if (!isHueAvoided(candidate, avoidIds)) return candidate;
  }
  // Fallback sweep
  for (let deg = 0; deg < 360; deg += 15) {
    if (!isHueAvoided(deg, avoidIds)) return deg;
  }
  return rng() * 360;
}

function buildPairedWallpaper(
  masters: Masters,
  isDark: boolean,
  style: WallpaperPairStyle,
  tags: TagModifier[],
  isWild: boolean,
  rng: () => number,
): Wallpaper {
  if (isWild) {
    const kind = pick(['gradient', 'mesh', 'solid'] as const, rng);
    const patKinds: WallpaperPatternKind[] = ['none', 'dots', 'grid', 'diagonal', 'topo', 'geometric', 'doodles'];
    const patKind = pick(patKinds, rng);
    const pattern = patKind === 'none'
      ? undefined
      : { kind: patKind, color: randomRawHex(rng), opacity: randRange(0.08, 0.42, rng), scale: randRange(0.7, 1.8, rng), rotation: Math.floor(rng() * 360) };
    if (kind === 'solid') return { kind: 'solid', color: masters.masterBg, pattern };
    if (kind === 'gradient') {
      return {
        kind: 'gradient',
        gradientType: pick(['linear', 'radial', 'conic'] as const, rng),
        angle: Math.floor(rng() * 360),
        stops: [
          { color: masters.masterBg, position: 0 },
          { color: randomRawHex(rng), position: Math.floor(randRange(28, 72, rng)) },
          { color: masters.masterAccent, position: 100 },
        ],
        grain: Math.floor(randRange(0, 14, rng)),
        pattern,
      };
    }
    return {
      kind: 'mesh',
      base: masters.masterBg,
      blobs: [
        { color: masters.masterAccent, x: Math.floor(randRange(10, 90, rng)), y: Math.floor(randRange(10, 90, rng)), radius: Math.floor(randRange(35, 80, rng)) },
        { color: masters.masterOnline, x: Math.floor(randRange(10, 90, rng)), y: Math.floor(randRange(10, 90, rng)), radius: Math.floor(randRange(35, 80, rng)) },
        { color: randomRawHex(rng), x: Math.floor(randRange(10, 90, rng)), y: Math.floor(randRange(10, 90, rng)), radius: Math.floor(randRange(35, 75, rng)) },
      ],
      grain: Math.floor(randRange(0, 12, rng)),
      pattern,
    };
  }

  let chosen = style;
  if (chosen === 'auto') {
    const hints = tags.map((t) => t.wallpaperHint).filter(Boolean) as WallpaperPairStyle[];
    chosen = hints.length ? pick(hints, rng) : pick(['gradient', 'mesh', 'pattern-mesh'] as const, rng);
  }

  const patPool: WallpaperPatternKind[] = ['dots', 'topo', 'geometric', 'doodles', 'diagonal', 'grid'];
  const subtlePat = {
    kind: pick(patPool, rng),
    color: isDark ? masters.masterAccent : masters.masterText,
    opacity: isDark ? 0.09 : 0.06,
    scale: Number(randRange(0.9, 1.35, rng).toFixed(2)),
    rotation: 0,
  };

  if (chosen === 'solid') {
    return {
      kind: 'solid',
      color: masters.masterBg,
      pattern: rng() < 0.45 ? { ...subtlePat, opacity: isDark ? 0.06 : 0.045 } : undefined,
    };
  }

  if (chosen === 'gradient') {
    const gType = rng() < 0.72 ? 'linear' : 'radial';
    return {
      kind: 'gradient',
      gradientType: gType,
      angle: Math.floor(randRange(115, 225, rng)),
      stops: isDark
        ? [
            { color: masters.masterBg, position: 0 },
            { color: mix(masters.masterBg, masters.masterAccent, 0.16), position: 42 },
            { color: mix(masters.masterBg, masters.masterOnline, 0.12), position: 76 },
            { color: mix(masters.masterBg, '#000000', 0.22), position: 100 },
          ]
        : [
            { color: masters.masterBg, position: 0 },
            { color: mix(masters.masterBg, masters.masterAccent, 0.11), position: 44 },
            { color: mix(masters.masterBg, masters.masterOnline, 0.09), position: 78 },
            { color: mix(masters.masterBg, '#FFFFFF', 0.28), position: 100 },
          ],
      dim: 0,
      grain: 5,
      pattern: rng() < 0.4 ? subtlePat : undefined,
    };
  }

  const blobA = mix(masters.masterBg, masters.masterAccent, isDark ? 0.28 : 0.18);
  const blobB = mix(masters.masterBg, masters.masterOnline, isDark ? 0.22 : 0.14);
  const blobC = mix(masters.masterBg, masters.masterBubbleOut, isDark ? 0.26 : 0.22);
  return {
    kind: 'mesh',
    base: masters.masterBg,
    blobs: [
      { color: blobA, x: Math.floor(randRange(12, 34, rng)), y: Math.floor(randRange(12, 32, rng)), radius: 64 },
      { color: blobB, x: Math.floor(randRange(68, 88, rng)), y: Math.floor(randRange(18, 45, rng)), radius: 58 },
      { color: blobC, x: Math.floor(randRange(35, 68, rng)), y: Math.floor(randRange(70, 90, rng)), radius: 66 },
    ],
    dim: 0,
    grain: 5,
    pattern: chosen === 'pattern-mesh' ? subtlePat : undefined,
  };
}

export function mastersToStudioTokens(
  masters: Masters,
  isDark: boolean,
  isWild = false,
): StudioThemeTokens {
  const bg = masters.masterBg;
  const sidebar = masters.masterChatList;
  const surface = masters.masterSurface;
  const elevated = isWild
    ? masters.masterBubbleOut
    : isDark
      ? mix(surface, '#FFFFFF', 0.06)
      : mix(surface, '#000000', 0.035);
  const input = masters.masterInput;
  const border = isWild
    ? masters.masterDivider
    : isDark
      ? mix(surface, '#FFFFFF', 0.12)
      : mix(surface, '#000000', 0.11);
  const accent = masters.masterAccent;
  const text = isWild ? masters.masterText : masters.masterText;
  const textMuted = masters.masterTextMuted;
  const accentText = isWild ? pickReadableText(accent) : pickReadableText(accent);

  const warning = isWild
    ? masters.masterPeer3
    : oklchToHex(isDark ? 0.78 : 0.56, 0.14, 82);

  return {
    bg,
    sidebar,
    surface,
    elevated,
    input,
    border,
    text,
    textMuted,
    accent,
    accentText,
    positive: masters.masterPositive,
    warning,
    destructive: masters.masterDestructive,
    logoMark: accent,
    logoType: text,
  };
}

function buildWheelNodes(roles: RoleColors): WheelNode[] {
  const meta: { role: RoleKey; label: string }[] = [
    { role: 'canvas', label: 'Canvas' },
    { role: 'surface', label: 'Surface' },
    { role: 'text', label: 'Text' },
    { role: 'bubbleIn', label: 'Bubble In' },
    { role: 'bubbleOut', label: 'Outgoing' },
    { role: 'accent', label: 'Accent' },
    { role: 'secondary', label: 'Secondary' },
  ];
  return meta.map(({ role, label }) => {
    const hex = roles[role];
    const ok = hexToOklch(hex);
    return { role, label, hue: ok.h, chroma: ok.C, hex };
  });
}

function resolveWildRoll(
  config: GeneratorConfig,
  seedNum: number,
  rng: () => number,
  currentRoles?: Partial<RoleColors>,
  locks: Partial<RoleLocks> = {},
): GeneratedRoll {
  const get = (k: RoleKey): HexColor => {
    const lockedHex = locks[k] ? currentRoles?.[k] : undefined;
    return lockedHex ?? randomRawHex(rng);
  };
  const lockedAccent = locks.accent ? currentRoles?.accent : undefined;
  const roles: RoleColors = {
    canvas: get('canvas'),
    surface: get('surface'),
    text: get('text'),
    bubbleIn: get('bubbleIn'),
    bubbleOut: get('bubbleOut'),
    accent: lockedAccent ?? (config.pinnedSeed || randomRawHex(rng)),
    secondary: get('secondary'),
  };
  const mode: 'dark' | 'light' = isDarkColor(roles.canvas) ? 'dark' : 'light';
  const masters: Masters = {
    masterBg: roles.canvas,
    masterSurface: roles.surface,
    masterChatList: randomRawHex(rng),
    masterHeader: randomRawHex(rng),
    masterInput: randomRawHex(rng),
    masterDivider: randomRawHex(rng),
    masterText: roles.text,
    masterTextMuted: randomRawHex(rng),
    masterAccent: roles.accent,
    masterBubbleIn: roles.bubbleIn,
    masterBubbleOut: roles.bubbleOut,
    masterOnline: roles.secondary,
    masterDestructive: randomRawHex(rng),
    masterPositive: randomRawHex(rng),
    masterServiceBg: randomRawHex(rng),
    masterPeer1: randomRawHex(rng),
    masterPeer2: randomRawHex(rng),
    masterPeer3: randomRawHex(rng),
    masterPeer4: randomRawHex(rng),
    masterPeer5: randomRawHex(rng),
    masterPeer6: randomRawHex(rng),
    masterPeer7: randomRawHex(rng),
    masterPeer8: randomRawHex(rng),
  };
  const accentHue = hexToOklch(roles.accent).h;
  const wallpaper = config.pairWallpaper
    ? buildPairedWallpaper(masters, mode === 'dark', config.wallpaperStyle, [], true, rng)
    : null;
  const studioTokens = mastersToStudioTokens(masters, mode === 'dark', true);
  return {
    id: `roll-${seedNum}-${Math.floor(rng() * 1e6)}`,
    seedNum,
    code: encodeRecipeCode(config, seedNum, extractLockedRoles(roles, locks)),
    name: composeThemeName([], accentHue, mode === 'dark', true, rng),
    mode,
    harmonyUsed: 'random',
    isWild: true,
    activeRuleCount: 0,
    roles,
    masters,
    studioTokens,
    wallpaper,
    textContrast: Number(contrastRatio(roles.text, roles.surface).toFixed(1)),
    accentContrast: Number(contrastRatio(roles.accent, roles.surface).toFixed(1)),
    wheelNodes: buildWheelNodes(roles),
    conflicts: [],
  };
}

export interface GenerateRollOptions {
  seedNum?: number;
  currentRoles?: Partial<RoleColors>;
  locks?: Partial<RoleLocks>;
  mutateFrom?: RoleColors;
  mutateStrength?: number; // 0..1, default 0.25
}

export function generateRoll(config: GeneratorConfig, options: GenerateRollOptions = {}): GeneratedRoll {
  const seedNum = options.seedNum ?? randomSeedInt();
  const rng = mulberry32(seedNum);
  const locks = options.locks || {};
  const rules = config.rules;
  const activeRuleCount = countActiveRules(rules);

  // If user checked "Break all color rules" (totally random), bypass ALL color theory & guards
  if (rules.breakAllRules || activeRuleCount === 0) {
    return resolveWildRoll(config, seedNum, rng, options.currentRoles, locks);
  }

  const tags = collectTags(config);
  const conflicts = detectConflicts(config);
  const chaos = clamp(rules.chaos, 0, 100) / 100;
  const avoidIds = config.avoidColors.filter((c) => !config.includeColors.includes(c));

  // 1. Choose Base Depth & Polarity
  let depthSpec = DEPTH_OPTIONS[1]; // Deep Night default fallback
  if (config.depths.length) {
    const pickedId = pick(config.depths, rng);
    depthSpec = DEPTH_OPTIONS.find((d) => d.id === pickedId) || depthSpec;
  } else {
    const polaritySum = tags.reduce((s, t) => s + (t.polarityBias || 0), 0);
    const polarityAvg = tags.length ? polaritySum / Math.sqrt(tags.length) : -0.15;
    const darkProb = clamp(0.55 - polarityAvg * 0.42 + (rng() - 0.5) * chaos * 0.4, 0.08, 0.92);
    const isDark = rng() < darkProb;
    const pool = DEPTH_OPTIONS.filter((d) => d.mode === (isDark ? 'dark' : 'light'));
    depthSpec = pick(pool, rng);
  }
  const isDark = depthSpec.mode === 'dark';

  // 2. Choose Harmony Rule
  let harmonyUsed: ConcreteHarmony | 'random' = 'analogous';
  if (!rules.harmonyGeometry) {
    harmonyUsed = 'random';
  } else if (config.harmony !== 'any') {
    harmonyUsed = config.harmony;
  } else if (config.temperatures.includes('split')) {
    harmonyUsed = pick(['warm-cool-polar', 'split-complementary', 'complementary'], rng);
  } else {
    const hints = tags.flatMap((t) => t.harmonies || []);
    harmonyUsed = hints.length && rng() < 0.78 ? pick(hints, rng) : pick(CONCRETE_HARMONIES, rng);
  }

  const harmonyDef = HARMONY_OPTIONS.find((h) => h.id === harmonyUsed) || HARMONY_OPTIONS[3];

  // 3. Aggregate Chroma & Temperature biases
  let chromaMult = 1;
  let tintMult = 1;
  let tempBias = 0;
  for (const t of tags) {
    if (t.chromaMult !== undefined) chromaMult *= Math.pow(t.chromaMult, 0.72);
    if (t.tintMult !== undefined) tintMult *= Math.pow(t.tintMult, 0.72);
    if (t.tempBias !== undefined) tempBias += t.tempBias * 0.45;
  }
  const tempObj = config.temperatures.length ? TEMPERATURE_OPTIONS.find((t) => t.id === pick(config.temperatures, rng)) : undefined;
  const isSplitTemp = config.temperatures.includes('split') && (!tempObj || tempObj.id === 'split');
  if (tempObj) tempBias += tempObj.tempBias * 0.85;
  if (depthSpec.warmBias) tempBias += depthSpec.warmBias * 0.5;
  tempBias = clamp(tempBias, -1, 1);

  const rangeBounds = tags.map((t) => t.chromaRange).filter(Boolean) as [number, number][];
  let baseChroma = clamp(0.145 * chromaMult, 0.015, 0.28);
  if (rangeBounds.length) {
    const avgMin = rangeBounds.reduce((s, r) => s + r[0], 0) / rangeBounds.length;
    const avgMax = rangeBounds.reduce((s, r) => s + r[1], 0) / rangeBounds.length;
    baseChroma = randRange(avgMin, avgMax, rng);
  } else {
    baseChroma = clamp(baseChroma + (rng() - 0.5) * (0.045 + chaos * 0.08), 0.012, 0.29);
  }

  // 4. Pick Accent Hue
  let accentHue: number;
  if (locks.accent && options.currentRoles?.accent) {
    accentHue = hexToOklch(options.currentRoles.accent).h;
  } else if (options.mutateFrom) {
    const str = options.mutateStrength ?? 0.24;
    const baseOk = hexToOklch(options.mutateFrom.accent);
    accentHue = wrapHue(baseOk.h + (rng() - 0.5) * 44 * str);
    baseChroma = clamp(baseOk.C + (rng() - 0.5) * 0.06 * str, 0.01, 0.3);
  } else if (config.pinnedSeed && isValidHex(config.pinnedSeed)) {
    const pOk = hexToOklch(config.pinnedSeed);
    accentHue = wrapHue(pOk.h + (rng() - 0.5) * chaos * 12);
    if (pOk.C > 0.04) baseChroma = clamp(pOk.C * (0.85 + rng() * 0.3), 0.03, 0.29);
  } else {
    const arcs: HueArc[] = [];
    for (const famId of config.includeColors) {
      const fam = COLOR_FAMILIES.find((f) => f.id === famId);
      if (fam) arcs.push({ center: fam.hue, spread: fam.spread, weight: 3.5 });
    }
    for (const t of tags) {
      if (t.hues) arcs.push(...t.hues);
    }
    if (tempObj?.hues) {
      arcs.push(...tempObj.hues.map((a) => ({ ...a, weight: 1.6 })));
    }
    accentHue = pickWeightedHue(arcs, avoidIds, rng);
  }

  // 5. Derive Secondary, Tertiary, and Surface-Tint Hues
  const tol = rules.angleTolerance === 'loose' ? 22 : 7;
  const angleJitter = () => (rng() - 0.5) * (tol + chaos * 28);

  let secondaryHue: number;
  let tertiaryHue: number;
  let baseTintHue: number;

  if (!rules.harmonyGeometry) {
    // User unchecked harmony geometry — hues are unconstrained random
    secondaryHue = rng() * 360;
    tertiaryHue = rng() * 360;
    baseTintHue = rng() * 360;
  } else {
    const [offSec, offTer, offBg] = harmonyDef.offsets;
    secondaryHue = wrapHue(accentHue + offSec + angleJitter());
    tertiaryHue = wrapHue(accentHue + offTer + angleJitter());
    baseTintHue = wrapHue(accentHue + offBg + angleJitter() * 0.6);

    if (isSplitTemp || harmonyUsed === 'warm-cool-polar') {
      const accentIsWarm = accentHue >= 20 && accentHue <= 115;
      baseTintHue = accentIsWarm ? wrapHue(235 + (rng() - 0.5) * 40) : wrapHue(58 + (rng() - 0.5) * 35);
    } else if (rules.temperatureUnity) {
      if (tempBias > 0.25) baseTintHue = shiftHueToward(baseTintHue, 62, tempBias * 0.55);
      else if (tempBias < -0.25) baseTintHue = shiftHueToward(baseTintHue, 240, -tempBias * 0.55);
      else baseTintHue = shiftHueToward(baseTintHue, accentHue, 0.55);
    } else {
      // Unchecked temperature unity allows opposing canvas tint
      baseTintHue = wrapHue(baseTintHue + (rng() - 0.5) * 160);
    }

    if (isHueAvoided(secondaryHue, avoidIds)) {
      secondaryHue = wrapHue(secondaryHue + 45);
    }
  }

  // 6. Canvas & Surface (OKLCH, honoring 60-30-10 & hue-shifted shading)
  const surfSepMult =
    config.surfaceDepth === 'flat' ? 0.45 : config.surfaceDepth === 'high' ? 1.55 : config.surfaceDepth === 'layered' ? 1.0 : 1.0;

  const isNeutralPop = harmonyUsed === 'achromatic-pop' || config.finishes.includes('monochrome') || config.aesthetics.includes('e-ink');
  const maxBgChroma = rules.proportion603010
    ? (isNeutralPop ? 0.008 : 0.032) * depthSpec.tintScale * tintMult
    : (isDark ? 0.14 : 0.1) * (0.5 + chaos * 0.8);

  const baseCanvasL = options.mutateFrom
    ? clamp(hexToOklch(options.mutateFrom.canvas).L + (rng() - 0.5) * 0.08 * (options.mutateStrength ?? 0.24), isDark ? 0.06 : 0.88, isDark ? 0.34 : 0.995)
    : randRange(depthSpec.canvasL[0], depthSpec.canvasL[1], rng);

  const canvasChroma = clamp(maxBgChroma * (0.65 + rng() * 0.45), 0, rules.proportion603010 ? 0.045 : 0.18);
  const shadowHue = rules.hueShiftedShading
    ? shiftHueToward(baseTintHue, isDark ? 255 : 240, 0.24)
    : baseTintHue;
  const highlightHue = rules.hueShiftedShading
    ? shiftHueToward(baseTintHue, 78, 0.18)
    : baseTintHue;

  const canvas = (locks.canvas && options.currentRoles?.canvas)
    ? options.currentRoles.canvas
    : oklchToHex(baseCanvasL, canvasChroma, shadowHue);

  const surfaceDelta = depthSpec.surfaceDelta * surfSepMult;
  const surfaceL = clamp(baseCanvasL + surfaceDelta, 0.08, 0.995);
  const surface = (locks.surface && options.currentRoles?.surface)
    ? options.currentRoles.surface
    : oklchToHex(surfaceL, canvasChroma * (isDark ? 0.92 : 0.72), isDark ? baseTintHue : highlightHue);

  // 7. Contrast targets
  const minTextRatio =
    !rules.contrastGuard
      ? 1.0
      : rules.contrastLevel === 'aaa'
        ? 7.2
        : rules.contrastLevel === 'soft'
          ? 3.8
          : rules.contrastLevel === 'eye-comfort'
            ? 5.8
            : 4.8;
  const minMutedRatio = !rules.contrastGuard ? 1.0 : rules.contrastLevel === 'aaa' ? 5.0 : rules.contrastLevel === 'soft' ? 3.0 : 4.5;
  const minAccentRatio = !rules.contrastGuard ? 1.0 : rules.contrastLevel === 'aaa' ? 4.8 : rules.contrastLevel === 'soft' ? 2.6 : 3.4;

  // 8. Text & Muted Text
  const textTone = config.textTone === 'any' ? (rules.contrastLevel === 'eye-comfort' ? 'warm-eye' : 'tinted') : config.textTone;
  const textHue = textTone === 'warm-eye' ? 75 : textTone === 'crisp' ? baseTintHue : highlightHue;
  const textChroma = textTone === 'crisp' ? 0.004 : textTone === 'warm-eye' ? 0.016 : clamp(canvasChroma * 0.55, 0.004, 0.022);
  const targetTextL = isDark
    ? rules.contrastLevel === 'eye-comfort'
      ? 0.86
      : 0.93
    : rules.contrastLevel === 'eye-comfort'
      ? 0.25
      : 0.19;

  const text = (locks.text && options.currentRoles?.text)
    ? options.currentRoles.text
    : rules.contrastGuard
      ? ensureOklchContrast(targetTextL, textChroma, textHue, surface, minTextRatio, isDark)
      : oklchToHex(clamp(targetTextL + (rng() - 0.5) * 0.5, 0.08, 0.96), textChroma + rng() * 0.08, textHue);

  const textMuted = rules.contrastGuard
    ? ensureOklchContrast(isDark ? 0.7 : 0.46, textChroma * 0.9, textHue, surface, minMutedRatio, isDark)
    : oklchToHex(isDark ? randRange(0.45, 0.78, rng) : randRange(0.28, 0.62, rng), textChroma + rng() * 0.05, textHue);

  // 9. Accent & Secondary
  let accL = isDark ? randRange(0.68, 0.8, rng) : randRange(0.44, 0.58, rng);
  let accC = baseChroma;
  let accH = accentHue;
  if (rules.antiMud) {
    const clean = avoidMud(accL, accC, accH, isDark);
    accL = clean.L;
    accC = clean.C;
    accH = clean.h;
  }
  if (rules.contrastLevel === 'eye-comfort' && rules.contrastGuard) {
    accC = Math.min(accC, 0.155);
    accL = isDark ? clamp(accL, 0.66, 0.78) : clamp(accL, 0.42, 0.55);
  }

  const accent = (locks.accent && options.currentRoles?.accent)
    ? options.currentRoles.accent
    : config.pinnedSeed && isValidHex(config.pinnedSeed) && rules.chaos < 10 && !options.mutateFrom
      ? rules.contrastGuard
        ? ensureOklchContrast(hexToOklch(config.pinnedSeed).L, hexToOklch(config.pinnedSeed).C, hexToOklch(config.pinnedSeed).h, surface, minAccentRatio, isDark)
        : normalizeHex(config.pinnedSeed)
      : rules.contrastGuard
        ? ensureOklchContrast(accL, accC, accH, surface, minAccentRatio, isDark)
        : oklchToHex(randRange(0.25, 0.9, rng), accC, accH);

  let secL = isDark ? randRange(0.68, 0.8, rng) : randRange(0.44, 0.58, rng);
  let secC = clamp(accC * 0.88, 0.02, 0.24);
  let secH = secondaryHue;
  if (rules.antiMud) {
    const clean = avoidMud(secL, secC, secH, isDark);
    secL = clean.L;
    secC = clean.C;
    secH = clean.h;
  }
  let secondary = (locks.secondary && options.currentRoles?.secondary)
    ? options.currentRoles.secondary
    : rules.contrastGuard
      ? ensureOklchContrast(secL, secC, secH, surface, minAccentRatio, isDark)
      : oklchToHex(randRange(0.25, 0.9, rng), secC, secH);

  if (rules.colorBlindSafe && !locks.secondary && !isCvdDistinguishable(accent, secondary)) {
    const shiftedL = isDark ? clamp(secL + 0.1, 0.55, 0.88) : clamp(secL - 0.1, 0.26, 0.65);
    secondary = rules.contrastGuard
      ? ensureOklchContrast(shiftedL, secC, wrapHue(accH + 175), surface, minAccentRatio, isDark)
      : oklchToHex(shiftedL, secC, wrapHue(accH + 175));
  }

  // 10. Incoming & Outgoing Bubbles (honoring Telegram bubbleStyle)
  const bubbleIn = (locks.bubbleIn && options.currentRoles?.bubbleIn)
    ? options.currentRoles.bubbleIn
    : isDark
      ? oklchToHex(clamp(surfaceL + 0.03 * surfSepMult, 0.12, 0.42), canvasChroma * 0.95, baseTintHue)
      : oklchToHex(clamp(surfaceL + 0.025, 0.95, 0.998), canvasChroma * 0.25, highlightHue);

  const bStyle = config.bubbleStyle === 'any' ? pick(['soft', 'soft', 'bold', 'secondary', 'neutral'] as const, rng) : config.bubbleStyle;
  let bubbleOut: HexColor;
  if (locks.bubbleOut && options.currentRoles?.bubbleOut) {
    bubbleOut = options.currentRoles.bubbleOut;
  } else {
    const outHue = bStyle === 'secondary' ? secondaryHue : bStyle === 'contrast' ? tertiaryHue : accH;
    const outChroma =
      bStyle === 'neutral'
        ? canvasChroma * 1.15
        : bStyle === 'bold'
          ? clamp(accC * 0.72, 0.05, 0.17)
          : clamp(accC * 0.48, 0.025, 0.11);
    const outL = isDark
      ? bStyle === 'bold'
        ? clamp(baseCanvasL + 0.2, 0.28, 0.44)
        : clamp(baseCanvasL + 0.13, 0.22, 0.36)
      : bStyle === 'bold'
        ? clamp(0.84 - accC * 0.2, 0.76, 0.89)
        : clamp(0.91 - accC * 0.08, 0.86, 0.95);
    bubbleOut = oklchToHex(outL, outChroma, outHue);
    if (rules.contrastGuard) {
      // Ensure primary message text stays comfortably readable inside outgoing bubble
      const targetOutL = isDark ? Math.min(outL, 0.38) : Math.max(outL, 0.84);
      if (contrastRatio(text, bubbleOut) < Math.min(minTextRatio, 4.2)) {
        bubbleOut = oklchToHex(targetOutL, outChroma * 0.72, outHue);
      }
    }
  }

  // 11. Semantic Positive / Destructive & Peer Colors
  const destructiveHue = rules.semanticSafety ? 24 : wrapHue(accH + 215);
  const positiveHue = rules.semanticSafety ? (rules.colorBlindSafe ? 172 : 148) : wrapHue(accH + 110);
  const destructive = rules.contrastGuard
    ? ensureOklchContrast(isDark ? 0.69 : 0.5, rules.colorBlindSafe ? 0.18 : 0.165, destructiveHue, surface, 3.6, isDark)
    : oklchToHex(isDark ? 0.66 : 0.5, 0.17, destructiveHue);
  const positive = rules.contrastGuard
    ? ensureOklchContrast(isDark ? 0.72 : 0.48, 0.15, positiveHue, surface, 3.6, isDark)
    : oklchToHex(isDark ? 0.7 : 0.48, 0.15, positiveHue);

  const peerStyle = config.peerStyle === 'any' ? 'harmonized' : config.peerStyle;
  const makePeer = (idx: number): HexColor => {
    let h = accH;
    let c = clamp(accC * 0.82, 0.07, 0.17);
    if (peerStyle === 'vivid') {
      h = wrapHue(accH + idx * 45);
      c = clamp(accC * 1.05, 0.12, 0.21);
    } else if (peerStyle === 'mono') {
      h = wrapHue(accH + (idx - 3.5) * 6);
      c = clamp(accC * 0.55, 0.03, 0.1);
    } else {
      h = wrapHue(accH + idx * 44 + (idx % 2 === 0 ? 0 : 12));
    }
    const l = isDark ? 0.73 : 0.48;
    const clean = rules.antiMud ? avoidMud(l, c, h, isDark) : { L: l, C: c, h };
    return rules.contrastGuard ? ensureOklchContrast(clean.L, clean.C, clean.h, bubbleIn, 3.2, isDark) : oklchToHex(clean.L, clean.C, clean.h);
  };

  const roles: RoleColors = { canvas, surface, text, bubbleIn, bubbleOut, accent, secondary };
  const masters: Masters = {
    masterBg: canvas,
    masterSurface: surface,
    masterChatList: mix(canvas, surface, 0.58),
    masterHeader: surface,
    masterInput: isDark ? mix(canvas, surface, 0.78) : oklchToHex(Math.min(0.998, surfaceL + 0.015), canvasChroma * 0.2, highlightHue),
    masterDivider: isDark ? mix(canvas, '#000000', 0.36) : mix(canvas, '#000000', 0.12),
    masterText: text,
    masterTextMuted: textMuted,
    masterAccent: accent,
    masterBubbleIn: bubbleIn,
    masterBubbleOut: bubbleOut,
    masterOnline: secondary,
    masterDestructive: destructive,
    masterPositive: positive,
    masterServiceBg: isDark ? mix(canvas, '#000000', 0.28) : mix(accent, canvas, 0.84),
    masterPeer1: makePeer(0),
    masterPeer2: makePeer(1),
    masterPeer3: makePeer(2),
    masterPeer4: makePeer(3),
    masterPeer5: makePeer(4),
    masterPeer6: makePeer(5),
    masterPeer7: makePeer(6),
    masterPeer8: makePeer(7),
  };

  const wallpaper = config.pairWallpaper
    ? buildPairedWallpaper(masters, isDark, config.wallpaperStyle, tags, false, rng)
    : null;
  const studioTokens = mastersToStudioTokens(masters, isDark, false);

  return {
    id: `roll-${seedNum}-${Math.floor(rng() * 1e6)}`,
    seedNum,
    code: encodeRecipeCode(config, seedNum, extractLockedRoles(roles, locks)),
    name: composeThemeName(tags, accH, isDark, false, rng),
    mode: isDark ? 'dark' : 'light',
    harmonyUsed,
    isWild: false,
    activeRuleCount,
    roles,
    masters,
    studioTokens,
    wallpaper,
    textContrast: Number(contrastRatio(text, surface).toFixed(1)),
    accentContrast: Number(contrastRatio(accent, surface).toFixed(1)),
    wheelNodes: buildWheelNodes(roles),
    conflicts,
  };
}

export function generateBatch(
  config: GeneratorConfig,
  count = 6,
  options: Omit<GenerateRollOptions, 'seedNum'> = {},
  baseSeed?: number,
): GeneratedRoll[] {
  const start = baseSeed ?? randomSeedInt();
  const rng = mulberry32(start);
  const out: GeneratedRoll[] = [];
  for (let i = 0; i < count; i++) {
    const s = Math.floor(rng() * 0x3fffffff) + 1;
    out.push(generateRoll(config, { ...options, seedNum: s }));
  }
  return out;
}

export function applyRolesToRoll(
  roll: GeneratedRoll,
  nextRoles: RoleColors,
  config: GeneratorConfig,
): GeneratedRoll {
  const isDark = isDarkColor(nextRoles.canvas);
  const nextMasters: Masters = {
    ...roll.masters,
    masterBg: nextRoles.canvas,
    masterSurface: nextRoles.surface,
    masterChatList: mix(nextRoles.canvas, nextRoles.surface, 0.58),
    masterHeader: nextRoles.surface,
    masterInput: isDark ? mix(nextRoles.canvas, nextRoles.surface, 0.78) : '#FFFFFF',
    masterText: nextRoles.text,
    masterAccent: nextRoles.accent,
    masterBubbleIn: nextRoles.bubbleIn,
    masterBubbleOut: nextRoles.bubbleOut,
    masterOnline: nextRoles.secondary,
  };
  const rng = mulberry32(roll.seedNum + 77);
  return {
    ...roll,
    mode: isDark ? 'dark' : 'light',
    roles: nextRoles,
    masters: nextMasters,
    studioTokens: mastersToStudioTokens(nextMasters, isDark, roll.isWild),
    wallpaper: config.pairWallpaper
      ? buildPairedWallpaper(nextMasters, isDark, config.wallpaperStyle, collectTags(config), roll.isWild, rng)
      : roll.wallpaper,
    textContrast: Number(contrastRatio(nextRoles.text, nextRoles.surface).toFixed(1)),
    accentContrast: Number(contrastRatio(nextRoles.accent, nextRoles.surface).toFixed(1)),
    wheelNodes: buildWheelNodes(nextRoles),
  };
}

export function nudgeRoll(
  roll: GeneratedRoll,
  action: NudgeAction,
  locks: Partial<RoleLocks>,
  config: GeneratorConfig,
): GeneratedRoll {
  const next: RoleColors = { ...roll.roles };
  if (action === 'swap-accents') {
    if (!locks.accent && !locks.secondary) {
      const tmp = next.accent;
      next.accent = next.secondary;
      next.secondary = tmp;
    }
    return applyRolesToRoll(roll, next, config);
  }

  const keys: RoleKey[] = ['canvas', 'surface', 'text', 'bubbleIn', 'bubbleOut', 'accent', 'secondary'];
  for (const k of keys) {
    if (locks[k]) continue;
    const ok = hexToOklch(next[k]);
    const isBgRole = k === 'canvas' || k === 'surface' || k === 'bubbleIn';
    switch (action) {
      case 'warmer':
        next[k] = oklchToHex(ok.L, Math.max(ok.C, isBgRole ? 0.008 : 0.02), shiftHueToward(ok.h, 62, 0.22));
        break;
      case 'cooler':
        next[k] = oklchToHex(ok.L, Math.max(ok.C, isBgRole ? 0.008 : 0.02), shiftHueToward(ok.h, 240, 0.22));
        break;
      case 'softer':
        next[k] = oklchToHex(ok.L, ok.C * 0.78, ok.h);
        break;
      case 'punchier':
        next[k] = oklchToHex(ok.L, isBgRole ? Math.min(ok.C * 1.15, 0.08) : Math.min(ok.C * 1.24 + 0.015, 0.3), ok.h);
        break;
      case 'darker':
        if (k !== 'text') next[k] = oklchToHex(clamp(ok.L - (isBgRole ? 0.045 : 0.03), 0.04, 0.96), ok.C, ok.h);
        break;
      case 'lighter':
        if (k !== 'text') next[k] = oklchToHex(clamp(ok.L + (isBgRole ? 0.045 : 0.03), 0.08, 0.995), ok.C, ok.h);
        break;
      case 'more-contrast':
        if (k === 'text') next[k] = oklchToHex(roll.mode === 'dark' ? Math.min(0.98, ok.L + 0.06) : Math.max(0.08, ok.L - 0.06), ok.C, ok.h);
        else if (isBgRole) next[k] = oklchToHex(roll.mode === 'dark' ? Math.max(0.05, ok.L - 0.035) : Math.min(0.995, ok.L + 0.025), ok.C, ok.h);
        break;
      case 'dreamier':
        if (k === 'text') next[k] = oklchToHex(roll.mode === 'dark' ? Math.max(0.76, ok.L - 0.05) : Math.min(0.36, ok.L + 0.05), ok.C, ok.h);
        else if (isBgRole) next[k] = oklchToHex(roll.mode === 'dark' ? Math.min(0.32, ok.L + 0.03) : Math.max(0.89, ok.L - 0.025), ok.C * 1.08, ok.h);
        else next[k] = oklchToHex(ok.L, ok.C * 0.88, ok.h);
        break;
    }
  }
  return applyRolesToRoll(roll, next, config);
}

export function surpriseConfig(
  current: GeneratorConfig,
  categoryLocks: Partial<Record<FilterCategoryKey, boolean>> = {},
  rng: () => number = Math.random,
): GeneratorConfig {
  const next: GeneratorConfig = { ...current };
  if (!categoryLocks.moods) {
    const a = pick(MOOD_OPTIONS, rng).id;
    const b = rng() < 0.55 ? pick(MOOD_OPTIONS, rng).id : null;
    next.moods = b && b !== a ? [a, b] : [a];
  }
  if (!categoryLocks.worlds) {
    next.worlds = [pick(WORLD_OPTIONS, rng).id];
  }
  if (!categoryLocks.times) {
    next.times = rng() < 0.65 ? [pick(TIME_OPTIONS, rng).id] : [];
  }
  if (!categoryLocks.seasons) {
    next.seasons = rng() < 0.45 ? [pick(SEASON_OPTIONS, rng).id] : [];
  }
  if (!categoryLocks.aesthetics) {
    next.aesthetics = rng() < 0.5 ? [pick(AESTHETIC_OPTIONS, rng).id] : [];
  }
  if (!categoryLocks.finishes) {
    next.finishes = [pick(FINISH_OPTIONS.filter((f) => f.id !== 'monochrome'), rng).id];
  }
  if (!categoryLocks.temperatures) {
    next.temperatures = rng() < 0.55 ? [pick(TEMPERATURE_OPTIONS, rng).id] : [];
  }
  if (!categoryLocks.depths) {
    next.depths = [pick(DEPTH_OPTIONS, rng).id];
  }
  if (!categoryLocks.colors) {
    next.includeColors = rng() < 0.45 ? [pick(COLOR_FAMILIES, rng).id] : [];
    next.avoidColors = [];
  }
  if (!categoryLocks.telegram) {
    next.bubbleStyle = pick(['any', 'soft', 'bold', 'secondary', 'neutral'] as const, rng);
    next.surfaceDepth = pick(['any', 'flat', 'layered', 'high'] as const, rng);
    next.peerStyle = pick(['any', 'harmonized', 'vivid'] as const, rng);
    next.textTone = pick(['any', 'crisp', 'tinted', 'warm-eye'] as const, rng);
  }
  return next;
}

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64: string): string {
  const norm = b64.replace(/-/g, '+').replace(/_/g, '/');
  const pad = norm.length % 4 === 0 ? '' : '='.repeat(4 - (norm.length % 4));
  const bin = atob(norm + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

/** Encode a compact, shareable deterministic recipe + seed code (`SLT-...`). */
export function encodeRecipeCode(
  config: GeneratorConfig,
  seedNum: number,
  lockedRoles?: Partial<RoleColors>,
): string {
  const seedTag = Math.max(1, Math.floor(seedNum)).toString(36).toUpperCase();
  const diff: Record<string, unknown> = {};
  const arrKeys: (keyof GeneratorConfig)[] = [
    'moods',
    'worlds',
    'times',
    'seasons',
    'aesthetics',
    'finishes',
    'temperatures',
    'depths',
    'includeColors',
    'avoidColors',
  ];
  for (const k of arrKeys) {
    const val = config[k] as string[];
    if (val.length) diff[k] = val;
  }
  if (config.bubbleStyle !== 'any') diff.bs = config.bubbleStyle;
  if (config.surfaceDepth !== 'any') diff.sd = config.surfaceDepth;
  if (config.peerStyle !== 'any') diff.ps = config.peerStyle;
  if (config.textTone !== 'any') diff.tt = config.textTone;
  if (config.harmony !== 'any') diff.hm = config.harmony;
  if (config.pinnedSeed) diff.px = config.pinnedSeed;
  if (!config.pairWallpaper) diff.pw = 0;
  if (config.wallpaperStyle !== 'auto') diff.ws = config.wallpaperStyle;

  const rDiff: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(config.rules) as [keyof GeneratorRules, unknown][]) {
    if (v !== STANDARD_RULES[k]) rDiff[k] = v;
  }
  if (Object.keys(rDiff).length) diff.r = rDiff;

  if (lockedRoles) {
    const lk: Partial<RoleColors> = {};
    for (const k of ROLE_KEYS) {
      const hex = lockedRoles[k];
      if (hex && isValidHex(hex)) lk[k] = normalizeHex(hex);
    }
    if (Object.keys(lk).length) diff.lk = lk;
  }

  if (!Object.keys(diff).length) return `SLT-${seedTag}`;
  return `SLT-${seedTag}.${toBase64Url(JSON.stringify(diff))}`;
}

export function decodeRecipeCode(
  raw: string,
): { ok: true; config: GeneratorConfig; seedNum: number; lockedRoles?: Partial<RoleColors> } | { ok: false; error: string } {
  const trimmed = (raw || '').trim();
  if (!trimmed) return { ok: false, error: 'Paste a recipe code starting with SLT-.' };
  const match = trimmed.match(/^SLT-([0-9A-Za-z]{1,10})(?:\.([A-Za-z0-9_-]+))?$/);
  if (!match) return { ok: false, error: 'Invalid code format. Expected something like SLT-4K9A2.' };
  const seedNum = parseInt(match[1], 36);
  if (!Number.isFinite(seedNum) || seedNum <= 0) return { ok: false, error: 'Recipe seed could not be read.' };

  const cfg: GeneratorConfig = {
    ...DEFAULT_GENERATOR_CONFIG,
    rules: { ...STANDARD_RULES },
  };
  if (!match[2]) return { ok: true, config: cfg, seedNum };

  try {
    const parsed = JSON.parse(fromBase64Url(match[2])) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') throw new Error('bad');
    const asStrArr = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
    if (parsed.moods) cfg.moods = asStrArr(parsed.moods);
    if (parsed.worlds) cfg.worlds = asStrArr(parsed.worlds);
    if (parsed.times) cfg.times = asStrArr(parsed.times);
    if (parsed.seasons) cfg.seasons = asStrArr(parsed.seasons);
    if (parsed.aesthetics) cfg.aesthetics = asStrArr(parsed.aesthetics);
    if (parsed.finishes) cfg.finishes = asStrArr(parsed.finishes);
    if (parsed.temperatures) cfg.temperatures = asStrArr(parsed.temperatures) as TempId[];
    if (parsed.depths) cfg.depths = asStrArr(parsed.depths) as DepthId[];
    if (parsed.includeColors) cfg.includeColors = asStrArr(parsed.includeColors);
    if (parsed.avoidColors) cfg.avoidColors = asStrArr(parsed.avoidColors);
    if (typeof parsed.bs === 'string') cfg.bubbleStyle = parsed.bs as BubbleStyle;
    if (typeof parsed.sd === 'string') cfg.surfaceDepth = parsed.sd as SurfaceDepthStyle;
    if (typeof parsed.ps === 'string') cfg.peerStyle = parsed.ps as PeerNameStyle;
    if (typeof parsed.tt === 'string') cfg.textTone = parsed.tt as TextToneStyle;
    if (typeof parsed.hm === 'string') cfg.harmony = parsed.hm as GeneratorHarmony;
    if (typeof parsed.px === 'string' && isValidHex(parsed.px)) cfg.pinnedSeed = normalizeHex(parsed.px);
    if (parsed.pw === 0) cfg.pairWallpaper = false;
    if (typeof parsed.ws === 'string') cfg.wallpaperStyle = parsed.ws as WallpaperPairStyle;
    if (parsed.r && typeof parsed.r === 'object') {
      cfg.rules = { ...STANDARD_RULES, ...(parsed.r as Partial<GeneratorRules>) };
    }
    let lockedRoles: Partial<RoleColors> | undefined;
    if (parsed.lk && typeof parsed.lk === 'object') {
      const rawLk = parsed.lk as Record<string, unknown>;
      const cleaned: Partial<RoleColors> = {};
      for (const k of ROLE_KEYS) {
        const val = rawLk[k];
        if (typeof val === 'string' && isValidHex(val)) cleaned[k] = normalizeHex(val);
      }
      if (Object.keys(cleaned).length) lockedRoles = cleaned;
    }
    return { ok: true, config: cfg, seedNum, ...(lockedRoles ? { lockedRoles } : {}) };
  } catch {
    return { ok: false, error: 'That recipe code is incomplete or corrupted.' };
  }
}

export function sanitizeShortlist(items: unknown): GeneratedRoll[] {
  if (!Array.isArray(items)) return [];
  return items.filter(
    (it): it is GeneratedRoll =>
      Boolean(it && typeof it === 'object' && 'id' in it && 'masters' in it && 'roles' in it && 'studioTokens' in it),
  );
}
