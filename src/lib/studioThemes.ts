/**
 * Slate — pure Studio Theme & Visibility preference logic (CRUD, validation, CSS variables).
 */

import { clamp, ensureContrast, hexToCssRgba, isDarkColor, pickReadableText, shiftContrast, shiftTemperature } from './color';
import type { HexColor, StudioTheme, StudioThemeTokens, VisibilityPrefs } from './types';

export const DEFAULT_VISIBILITY_PREFS: VisibilityPrefs = {
  fontScale: 100,
  contrastBoost: 100,
  saturation: 100,
  warmth: 0,
  density: 'comfortable',
  radius: 'balanced',
  cursorDots: 'auto',
  logoDisplay: 'lockup',
  logoColorMode: 'theme',
  customLogoMark: '#71D5BD',
  customLogoType: '#ECEFF5',
  customLogoSvg: null,
};

export interface StudioThemeTokenDef {
  key: keyof StudioThemeTokens;
  label: string;
  group: 'Surfaces' | 'Text' | 'Brand' | 'Semantic';
}

export const STUDIO_TOKEN_DEFS: StudioThemeTokenDef[] = [
  { key: 'bg', label: 'Stage Canvas', group: 'Surfaces' },
  { key: 'sidebar', label: 'Sidebar', group: 'Surfaces' },
  { key: 'surface', label: 'Panel Surface', group: 'Surfaces' },
  { key: 'elevated', label: 'Elevated', group: 'Surfaces' },
  { key: 'input', label: 'Input Field', group: 'Surfaces' },
  { key: 'border', label: 'Divider / Border', group: 'Surfaces' },
  { key: 'text', label: 'Primary Text', group: 'Text' },
  { key: 'textMuted', label: 'Muted Text', group: 'Text' },
  { key: 'accent', label: 'Accent', group: 'Brand' },
  { key: 'accentText', label: 'Text on Accent', group: 'Brand' },
  { key: 'logoMark', label: 'Logo Mark', group: 'Brand' },
  { key: 'logoType', label: 'Logo Type', group: 'Brand' },
  { key: 'positive', label: 'Positive', group: 'Semantic' },
  { key: 'warning', label: 'Warning', group: 'Semantic' },
  { key: 'destructive', label: 'Destructive', group: 'Semantic' },
];

export function validateStudioThemeName(
  name: string,
  allThemes: StudioTheme[],
  editingId?: string,
): string | null {
  const trimmed = name.trim();
  if (!trimmed) return 'Enter a theme name before saving.';
  if (trimmed.length > 48) return 'Theme name must be 48 characters or fewer.';
  const conflict = allThemes.find(
    (t) => t.name.trim().toLowerCase() === trimmed.toLowerCase() && t.id !== editingId,
  );
  if (conflict) return `A theme named "${conflict.name}" already exists.`;
  return null;
}

export function createStudioThemeDraft(base: StudioTheme, suggestedName?: string): StudioTheme {
  return {
    id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: suggestedName !== undefined ? suggestedName : `${base.name} Copy`,
    family: 'Custom',
    mode: base.mode,
    source: 'custom',
    builtIn: false,
    description: base.description || 'Custom workspace theme.',
    tokens: { ...base.tokens },
    telegramMasters: base.telegramMasters ? { ...base.telegramMasters } : undefined,
    updatedAt: Date.now(),
  };
}

export function saveCustomStudioTheme(
  customThemes: StudioTheme[],
  draft: StudioTheme,
  allBuiltIns: StudioTheme[],
): { ok: true; nextCustom: StudioTheme[]; saved: StudioTheme } | { ok: false; error: string } {
  const all = [...allBuiltIns, ...customThemes];
  const isExistingCustom = !draft.builtIn && customThemes.some((t) => t.id === draft.id);
  const error = validateStudioThemeName(draft.name, all, isExistingCustom ? draft.id : undefined);
  if (error) return { ok: false, error };

  const mode: 'dark' | 'light' = isDarkColor(draft.tokens.bg) ? 'dark' : 'light';
  const saved: StudioTheme = {
    ...draft,
    id: isExistingCustom ? draft.id : `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: draft.name.trim(),
    description: draft.description.trim() || 'Custom workspace theme.',
    mode,
    source: 'custom',
    builtIn: false,
    tokens: {
      ...draft.tokens,
      accentText: draft.tokens.accentText || pickReadableText(draft.tokens.accent),
    },
    updatedAt: Date.now(),
  };

  const nextCustom = isExistingCustom
    ? customThemes.map((t) => (t.id === saved.id ? saved : t))
    : [saved, ...customThemes];

  return { ok: true, nextCustom, saved };
}

export function deleteCustomStudioTheme(
  customThemes: StudioTheme[],
  id: string,
  activeId: string,
  fallbackId = 'slate-dark',
): { nextCustom: StudioTheme[]; nextActiveId: string } {
  const nextCustom = customThemes.filter((t) => t.id !== id);
  const nextActiveId = activeId === id ? fallbackId : activeId;
  return { nextCustom, nextActiveId };
}

export function resolveLogoColors(
  theme: StudioTheme,
  prefs: VisibilityPrefs,
  telegramAccent?: HexColor,
): { mark: HexColor; type: HexColor } {
  const bg = theme.tokens.sidebar;
  const baseType = theme.tokens.logoType || theme.tokens.text;
  const baseMark = theme.tokens.logoMark || theme.tokens.accent;

  switch (prefs.logoColorMode) {
    case 'telegram':
      return {
        mark: ensureContrast(telegramAccent || baseMark, bg, 2.8),
        type: baseType,
      };
    case 'mono':
      return {
        mark: baseType,
        type: baseType,
      };
    case 'custom':
      return {
        mark: prefs.customLogoMark || baseMark,
        type: prefs.customLogoType || baseType,
      };
    case 'theme':
    default:
      return { mark: baseMark, type: baseType };
  }
}

export function buildStudioCssVars(
  theme: StudioTheme,
  prefs: VisibilityPrefs,
  telegramAccent?: HexColor,
): Record<string, string> {
  const t = theme.tokens;
  const cDelta = clamp((prefs.contrastBoost - 100) * 1.1, 0, 35);
  const wDelta = clamp(prefs.warmth * 0.9, 0, 24);
  const tune = (hex: HexColor, isText = false): HexColor => {
    let out = hex;
    if (wDelta && !isText) out = shiftTemperature(out, wDelta);
    if (cDelta) out = shiftContrast(out, cDelta);
    return out;
  };

  const bg = tune(t.bg);
  const sidebar = tune(t.sidebar);
  const surface = tune(t.surface);
  const elevated = tune(t.elevated);
  const input = tune(t.input);
  const border = tune(t.border);
  const text = ensureContrast(tune(t.text, true), surface, cDelta > 10 ? 7 : 4.5);
  const textMuted = ensureContrast(tune(t.textMuted, true), surface, cDelta > 10 ? 5.2 : 4.5);
  const accent = t.accent;
  const accentText = pickReadableText(accent);
  const logo = resolveLogoColors(theme, prefs, telegramAccent);

  const radiusMap = {
    sharp: { xs: '2px', sm: '4px', md: '6px', lg: '10px' },
    balanced: { xs: '5px', sm: '8px', md: '12px', lg: '16px' },
    soft: { xs: '8px', sm: '12px', md: '16px', lg: '22px' },
  }[prefs.radius];

  const padMap = {
    compact: { controlY: '5px', controlX: '10px', gap: '8px', panel: '12px' },
    comfortable: { controlY: '7px', controlX: '13px', gap: '12px', panel: '16px' },
    spacious: { controlY: '9px', controlX: '16px', gap: '16px', panel: '20px' },
  }[prefs.density];

  const satFilter = prefs.saturation !== 100 ? `saturate(${clamp(prefs.saturation, 0, 140)}%)` : 'none';

  return {
    '--st-bg': bg,
    '--st-sidebar': sidebar,
    '--st-surface': surface,
    '--st-elevated': elevated,
    '--st-input': input,
    '--st-border': border,
    '--st-text': text,
    '--st-muted': textMuted,
    '--st-accent': accent,
    '--st-accent-text': accentText,
    '--st-accent-soft': hexToCssRgba(accent, theme.mode === 'dark' ? 0.16 : 0.12),
    '--st-accent-dim': hexToCssRgba(accent, theme.mode === 'dark' ? 0.08 : 0.06),
    '--st-positive': t.positive,
    '--st-warning': t.warning,
    '--st-destructive': t.destructive,
    '--st-logo-mark': logo.mark,
    '--st-logo-type': logo.type,
    '--st-font-scale': `${clamp(prefs.fontScale, 90, 125) / 100}`,
    '--st-base-size': `${(13.5 * clamp(prefs.fontScale, 90, 125)) / 100}px`,
    '--st-ui-filter': satFilter,
    '--st-r-xs': radiusMap.xs,
    '--st-r-sm': radiusMap.sm,
    '--st-r-md': radiusMap.md,
    '--st-r-lg': radiusMap.lg,
    '--st-pad-y': padMap.controlY,
    '--st-pad-x': padMap.controlX,
    '--st-gap': padMap.gap,
    '--st-panel-pad': padMap.panel,
  };
}
