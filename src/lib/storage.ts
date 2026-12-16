/**
 * Slate — safe localStorage persistence with graceful quota handling.
 */

import { DEFAULT_VISIBILITY_PREFS } from './studioThemes';
import { normalizeProject } from './project';
import type {
  ColorBlindMode,
  CursorDotsMode,
  HexColor,
  LibraryItem,
  PreviewScenario,
  PreviewViewMode,
  Project,
  StudioTheme,
  VisibilityPrefs,
  WorkspaceTab,
} from './types';
import type { Locale } from './i18n/core';

import {
  DEFAULT_GENERATOR_CONFIG,
  EMPTY_ROLE_LOCKS,
  sanitizeShortlist,
  STANDARD_RULES,
  type FilterCategoryKey,
  type GeneratedRoll,
  type GeneratorConfig,
  type GeneratorTarget,
  type RoleLocks,
  type SavedRecipe,
} from './generatorEngine';

export interface WorkspacePrefs {
  activeTab: WorkspaceTab;
  viewMode: PreviewViewMode;
  scenario: PreviewScenario;
  zoom: number;
  colorBlind: ColorBlindMode;
}

export interface PersistedGeneratorState {
  config: GeneratorConfig;
  locks: RoleLocks;
  categoryLocks: Partial<Record<FilterCategoryKey, boolean>>;
  target: GeneratorTarget;
  previewMode: PreviewViewMode;
  history: GeneratedRoll[];
  historyIdx: number;
}

const VALID_LOCALES = new Set<string>(['en', 'fa', 'de', 'ko', 'zh', 'ja', 'ar']);
const VALID_TABS = new Set<string>(['colors', 'generator', 'wallpaper', 'studio', 'library']);
const VALID_VIEW_MODES = new Set<string>(['both', 'mobile', 'desktop']);
const VALID_SCENARIOS = new Set<string>(['chat', 'group', 'media', 'empty']);
const VALID_COLOR_BLIND = new Set<string>([
  'none',
  'protanopia',
  'deuteranopia',
  'tritanopia',
  'achromatopsia',
]);
const VALID_GEN_TARGETS = new Set<string>(['telegram', 'studio', 'both']);
const VALID_CAT_KEYS = new Set<string>([
  'moods',
  'worlds',
  'times',
  'seasons',
  'aesthetics',
  'finishes',
  'temperatures',
  'depths',
  'colors',
  'telegram',
]);

export const DEFAULT_WORKSPACE_PREFS: WorkspacePrefs = {
  activeTab: 'colors',
  viewMode: 'both',
  scenario: 'chat',
  zoom: 100,
  colorBlind: 'none',
};

const KEYS = {
  currentProject: 'slate:v2:current-project',
  library: 'slate:v2:library',
  activeStudioThemeId: 'slate:v2:studio-theme-id',
  customStudioThemes: 'slate:v2:studio-themes-custom',
  visibility: 'slate:v2:visibility',
  recentColors: 'slate:v2:recent-colors',
  generatorRecipes: 'slate:v2:generator-recipes',
  generatorShortlist: 'slate:v2:generator-shortlist',
  generatorState: 'slate:v2:generator-state',
  workspacePrefs: 'slate:v2:workspace-prefs',
  locale: 'slate:v2:locale',
} as const;

function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): boolean {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export const storage = {
  loadCurrentProject(): Project | null {
    const raw = safeGet(KEYS.currentProject);
    if (!raw) return null;
    try {
      return normalizeProject(JSON.parse(raw) as Partial<Project>);
    } catch {
      return null;
    }
  },

  saveCurrentProject(project: Project): boolean {
    const ok = safeSet(KEYS.currentProject, JSON.stringify(project));
    if (ok) return true;
    // If an uploaded high-res image exceeded quota, save without the large inline data URL
    if (project.wallpaper?.kind === 'image' && project.wallpaper.src.startsWith('data:')) {
      return safeSet(
        KEYS.currentProject,
        JSON.stringify({ ...project, wallpaper: null }),
      );
    }
    return false;
  },

  loadLibrary(): LibraryItem[] {
    const raw = safeGet(KEYS.library);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .map((item) => {
          const obj = item as Partial<LibraryItem>;
          const norm = normalizeProject(obj);
          return {
            ...norm,
            key: typeof obj.key === 'string' && obj.key ? obj.key : `tg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            savedAt: typeof obj.savedAt === 'number' ? obj.savedAt : Date.now(),
          };
        })
        .sort((a, b) => b.savedAt - a.savedAt);
    } catch {
      return [];
    }
  },

  saveLibrary(items: LibraryItem[]): boolean {
    return safeSet(KEYS.library, JSON.stringify(items));
  },

  loadActiveStudioThemeId(): string {
    return safeGet(KEYS.activeStudioThemeId) || 'slate-dark';
  },

  saveActiveStudioThemeId(id: string): boolean {
    return safeSet(KEYS.activeStudioThemeId, id);
  },

  loadCustomStudioThemes(): StudioTheme[] {
    const raw = safeGet(KEYS.customStudioThemes);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as StudioTheme[]) : [];
    } catch {
      return [];
    }
  },

  saveCustomStudioThemes(themes: StudioTheme[]): boolean {
    return safeSet(KEYS.customStudioThemes, JSON.stringify(themes));
  },

  loadVisibilityPrefs(): VisibilityPrefs {
    const raw = safeGet(KEYS.visibility);
    if (!raw) return { ...DEFAULT_VISIBILITY_PREFS };
    try {
      const parsed = JSON.parse(raw) as Partial<VisibilityPrefs>;
      const prefs = { ...DEFAULT_VISIBILITY_PREFS, ...parsed };
      if (prefs.cursorDots !== 'auto' && prefs.cursorDots !== 'on' && prefs.cursorDots !== 'off') {
        prefs.cursorDots = 'auto' as CursorDotsMode;
      }
      return prefs;
    } catch {
      return { ...DEFAULT_VISIBILITY_PREFS };
    }
  },

  saveVisibilityPrefs(prefs: VisibilityPrefs): boolean {
    return safeSet(KEYS.visibility, JSON.stringify(prefs));
  },

  loadRecentColors(): HexColor[] {
    const raw = safeGet(KEYS.recentColors);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as HexColor[]).slice(0, 12) : [];
    } catch {
      return [];
    }
  },

  saveRecentColors(colors: HexColor[]): boolean {
    return safeSet(KEYS.recentColors, JSON.stringify(colors.slice(0, 12)));
  },

  loadGeneratorRecipes(): SavedRecipe[] {
    const raw = safeGet(KEYS.generatorRecipes);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as SavedRecipe[]) : [];
    } catch {
      return [];
    }
  },

  saveGeneratorRecipes(recipes: SavedRecipe[]): boolean {
    return safeSet(KEYS.generatorRecipes, JSON.stringify(recipes.slice(0, 40)));
  },

  loadGeneratorShortlist(): GeneratedRoll[] {
    const raw = safeGet(KEYS.generatorShortlist);
    if (!raw) return [];
    try {
      return sanitizeShortlist(JSON.parse(raw));
    } catch {
      return [];
    }
  },

  saveGeneratorShortlist(items: GeneratedRoll[]): boolean {
    return safeSet(KEYS.generatorShortlist, JSON.stringify(items.slice(0, 24)));
  },

  loadLocale(): Locale {
    const raw = safeGet(KEYS.locale);
    return raw && VALID_LOCALES.has(raw) ? (raw as Locale) : 'en';
  },

  saveLocale(locale: Locale): boolean {
    return safeSet(KEYS.locale, locale);
  },

  loadWorkspacePrefs(): WorkspacePrefs {
    const defaultView: PreviewViewMode =
      typeof window !== 'undefined' && window.innerWidth < 1180 ? 'mobile' : 'both';
    const raw = safeGet(KEYS.workspacePrefs);
    if (!raw) return { ...DEFAULT_WORKSPACE_PREFS, viewMode: defaultView };
    try {
      const parsed = JSON.parse(raw) as Partial<WorkspacePrefs>;
      const zoom =
        typeof parsed.zoom === 'number' && Number.isFinite(parsed.zoom) && parsed.zoom >= 60 && parsed.zoom <= 160
          ? parsed.zoom
          : 100;
      return {
        activeTab: parsed.activeTab && VALID_TABS.has(parsed.activeTab) ? parsed.activeTab : 'colors',
        viewMode: parsed.viewMode && VALID_VIEW_MODES.has(parsed.viewMode) ? parsed.viewMode : defaultView,
        scenario: parsed.scenario && VALID_SCENARIOS.has(parsed.scenario) ? parsed.scenario : 'chat',
        zoom,
        colorBlind:
          parsed.colorBlind && VALID_COLOR_BLIND.has(parsed.colorBlind) ? parsed.colorBlind : 'none',
      };
    } catch {
      return { ...DEFAULT_WORKSPACE_PREFS, viewMode: defaultView };
    }
  },

  saveWorkspacePrefs(prefs: WorkspacePrefs): boolean {
    return safeSet(KEYS.workspacePrefs, JSON.stringify(prefs));
  },

  loadGeneratorState(): PersistedGeneratorState | null {
    const raw = safeGet(KEYS.generatorState);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as Partial<PersistedGeneratorState>;
      if (!parsed || typeof parsed !== 'object') return null;
      const rawCfg = (parsed.config ?? {}) as Partial<GeneratorConfig>;
      const config: GeneratorConfig = {
        ...DEFAULT_GENERATOR_CONFIG,
        ...rawCfg,
        moods: Array.isArray(rawCfg.moods) ? rawCfg.moods.filter((x): x is string => typeof x === 'string') : [],
        worlds: Array.isArray(rawCfg.worlds) ? rawCfg.worlds.filter((x): x is string => typeof x === 'string') : [],
        times: Array.isArray(rawCfg.times) ? rawCfg.times.filter((x): x is string => typeof x === 'string') : [],
        seasons: Array.isArray(rawCfg.seasons) ? rawCfg.seasons.filter((x): x is string => typeof x === 'string') : [],
        aesthetics: Array.isArray(rawCfg.aesthetics) ? rawCfg.aesthetics.filter((x): x is string => typeof x === 'string') : [],
        finishes: Array.isArray(rawCfg.finishes) ? rawCfg.finishes.filter((x): x is string => typeof x === 'string') : [],
        temperatures: Array.isArray(rawCfg.temperatures) ? rawCfg.temperatures : [],
        depths: Array.isArray(rawCfg.depths) ? rawCfg.depths : [],
        includeColors: Array.isArray(rawCfg.includeColors) ? rawCfg.includeColors.filter((x): x is string => typeof x === 'string') : [],
        avoidColors: Array.isArray(rawCfg.avoidColors) ? rawCfg.avoidColors.filter((x): x is string => typeof x === 'string') : [],
        pinnedSeed: typeof rawCfg.pinnedSeed === 'string' ? rawCfg.pinnedSeed : null,
        pairWallpaper: typeof rawCfg.pairWallpaper === 'boolean' ? rawCfg.pairWallpaper : true,
        rules: {
          ...STANDARD_RULES,
          ...(rawCfg.rules && typeof rawCfg.rules === 'object' ? rawCfg.rules : {}),
        },
      };
      const rawLocks = (parsed.locks ?? {}) as Partial<RoleLocks>;
      const locks: RoleLocks = { ...EMPTY_ROLE_LOCKS };
      for (const key of Object.keys(EMPTY_ROLE_LOCKS) as Array<keyof RoleLocks>) {
        if (typeof rawLocks[key] === 'boolean') locks[key] = rawLocks[key]!;
      }
      const categoryLocks: Partial<Record<FilterCategoryKey, boolean>> = {};
      if (parsed.categoryLocks && typeof parsed.categoryLocks === 'object') {
        for (const [k, v] of Object.entries(parsed.categoryLocks)) {
          if (VALID_CAT_KEYS.has(k) && typeof v === 'boolean') {
            categoryLocks[k as FilterCategoryKey] = v;
          }
        }
      }
      const history = sanitizeShortlist(parsed.history).slice(0, 16);
      const rawIdx = typeof parsed.historyIdx === 'number' && Number.isInteger(parsed.historyIdx) ? parsed.historyIdx : history.length - 1;
      const historyIdx = history.length === 0 ? -1 : Math.max(0, Math.min(history.length - 1, rawIdx));
      return {
        config,
        locks,
        categoryLocks,
        target: parsed.target && VALID_GEN_TARGETS.has(parsed.target) ? parsed.target : 'telegram',
        previewMode:
          parsed.previewMode && VALID_VIEW_MODES.has(parsed.previewMode)
            ? (parsed.previewMode as PreviewViewMode)
            : 'mobile',
        history,
        historyIdx,
      };
    } catch {
      return null;
    }
  },

  saveGeneratorState(state: PersistedGeneratorState): boolean {
    const trimmedHistory = state.history.slice(-16);
    const offset = state.history.length - trimmedHistory.length;
    const adjustedIdx =
      trimmedHistory.length === 0
        ? -1
        : Math.max(0, Math.min(trimmedHistory.length - 1, state.historyIdx - offset));
    const payload: PersistedGeneratorState = {
      ...state,
      history: trimmedHistory,
      historyIdx: adjustedIdx,
    };
    if (safeSet(KEYS.generatorState, JSON.stringify(payload))) return true;
    // Quota fallback: strip inline image data URLs from cached roll history
    const light: PersistedGeneratorState = {
      ...payload,
      history: trimmedHistory.map((roll) =>
        roll.wallpaper?.kind === 'image' && roll.wallpaper.src.startsWith('data:')
          ? { ...roll, wallpaper: null }
          : roll,
      ),
    };
    if (safeSet(KEYS.generatorState, JSON.stringify(light))) return true;
    // Final fallback: keep config/locks without roll history
    return safeSet(KEYS.generatorState, JSON.stringify({ ...light, history: [], historyIdx: -1 }));
  },
};
