/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Slate — Telegram Theme Studio
 * Upgraded from https://github.com/mh3nj/slate and https://github.com/mh3nj/mh3nj-themes (MIT).
 */

import {
  Check,
  Crosshair,
  Download,
  Eye,
  Info,
  Layers,
  Menu,
  Monitor,
  Redo2,
  RotateCcw,
  Save,
  Smartphone,
  Undo2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AboutModal } from './components/AboutModal';
import { AntigravityDots } from './components/AntigravityDots';
import { ColorsPanel } from './components/ColorsPanel';
import { ExportModal } from './components/ExportModal';
import { GeneratorView } from './components/GeneratorView';
import { LanguageMenu } from './components/LanguageMenu';
import { LibraryView } from './components/LibraryView';
import { buildFaviconDataUrl, SlateLogo } from './components/SlateLogo';
import { StudioThemesView } from './components/StudioThemesView';
import { TelegramPreview } from './components/TelegramPreview';
import { WallpaperPanel } from './components/WallpaperPanel';
import { BUILTIN_STUDIO_THEMES } from './data/mh3njThemes';
import { useHistoryState } from './hooks/useHistoryState';
import type { GeneratedRoll, GeneratorConfig, GeneratorTarget, SavedRecipe } from './lib/generatorEngine';
import { useI18n, type TranslationKey } from './lib/i18n';
import { CLASSIC_PRESETS } from './lib/masters';
import { applyGlobalAdjust, DEFAULT_ADJUST, emptyProject, normalizeProject } from './lib/project';
import { deriveFullPalette } from './lib/semantic';
import { storage } from './lib/storage';
import {
  buildStudioCssVars,
  deleteCustomStudioTheme,
  resolveLogoColors,
  saveCustomStudioTheme,
} from './lib/studioThemes';
import type {
  Adjust,
  ColorBlindMode,
  HexColor,
  LibraryItem,
  Masters,
  PreviewScenario,
  PreviewViewMode,
  Project,
  StudioTheme,
  VisibilityPrefs,
  Wallpaper,
  WorkspaceTab,
} from './lib/types';

const NAV_ITEMS: { id: WorkspaceTab; labelKey: TranslationKey }[] = [
  { id: 'colors', labelKey: 'nav.colors' },
  { id: 'generator', labelKey: 'nav.generator' },
  { id: 'wallpaper', labelKey: 'nav.wallpaper' },
  { id: 'studio', labelKey: 'nav.studio' },
  { id: 'library', labelKey: 'nav.library' },
];

export default function App() {
  const { t } = useI18n();
  const initialPrefs = useMemo(() => storage.loadWorkspacePrefs(), []);
  // Telegram theme project with batched undo/redo
  const {
    value: project,
    set: setProject,
    undo,
    redo,
    replace: replaceProject,
    canUndo,
    canRedo,
  } = useHistoryState<Project>(() => storage.loadCurrentProject() || emptyProject('Slate Mint'));

  const [library, setLibrary] = useState<LibraryItem[]>(() => storage.loadLibrary());
  const [recentColors, setRecentColors] = useState<HexColor[]>(() => storage.loadRecentColors());

  // Studio UI themes (Slate Dark/Light + 34 mh3nj-themes + custom user themes)
  const [customStudioThemes, setCustomStudioThemes] = useState<StudioTheme[]>(() =>
    storage.loadCustomStudioThemes(),
  );
  const [activeStudioThemeId, setActiveStudioThemeId] = useState<string>(() =>
    storage.loadActiveStudioThemeId(),
  );
  const [sessionAppliedStudioTheme, setSessionAppliedStudioTheme] = useState<StudioTheme | null>(null);
  const [previewStudioTheme, setPreviewStudioTheme] = useState<StudioTheme | null>(null);
  const [visibility, setVisibility] = useState<VisibilityPrefs>(() => storage.loadVisibilityPrefs());

  // Generator persisted recipes & starred shortlist
  const [savedRecipes, setSavedRecipes] = useState<SavedRecipe[]>(() => storage.loadGeneratorRecipes());
  const [generatorShortlist, setGeneratorShortlist] = useState<GeneratedRoll[]>(() => storage.loadGeneratorShortlist());

  // Live non-destructive Telegram preview override (from Library)
  const [previewProject, setPreviewProject] = useState<Project | null>(null);

  // Workspace navigation & stage controls (hydrated from localStorage)
  const [activeTab, setActiveTab] = useState<WorkspaceTab>(initialPrefs.activeTab);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobilePane, setMobilePane] = useState<'editor' | 'preview'>('preview');
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1024 : false,
  );
  const [viewMode, setViewMode] = useState<PreviewViewMode>(initialPrefs.viewMode);
  const [scenario, setScenario] = useState<PreviewScenario>(initialPrefs.scenario);
  const [zoom, setZoom] = useState<number>(initialPrefs.zoom);
  const [inspectMode, setInspectMode] = useState<boolean>(false);
  const [colorBlind, setColorBlind] = useState<ColorBlindMode>(initialPrefs.colorBlind);
  const [showOriginalWallpaper, setShowOriginalWallpaper] = useState<boolean>(false);
  const [focusedSemanticKey, setFocusedSemanticKey] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState<boolean>(false);
  const [aboutOpen, setAboutOpen] = useState<boolean>(false);
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 2400);
  }, []);

  const recordRecentColor = useCallback((hex: HexColor) => {
    const clean = hex.toUpperCase();
    setRecentColors((prev) => {
      if (prev[0] === clean) return prev;
      const next = [clean, ...prev.filter((c) => c !== clean)].slice(0, 12);
      storage.saveRecentColors(next);
      return next;
    });
  }, []);

  // Persist current project (debounced + immediate flush on pagehide/beforeunload)
  const projectRef = useRef(project);
  projectRef.current = project;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      storage.saveCurrentProject(project);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [project]);

  useEffect(() => {
    const flush = () => {
      storage.saveCurrentProject(projectRef.current);
    };
    window.addEventListener('pagehide', flush);
    window.addEventListener('beforeunload', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      window.removeEventListener('beforeunload', flush);
    };
  }, []);

  useEffect(() => {
    storage.saveWorkspacePrefs({ activeTab, viewMode, scenario, zoom, colorBlind });
  }, [activeTab, viewMode, scenario, zoom, colorBlind]);

  useEffect(() => {
    storage.saveLibrary(library);
  }, [library]);

  useEffect(() => {
    storage.saveCustomStudioThemes(customStudioThemes);
  }, [customStudioThemes]);

  useEffect(() => {
    storage.saveActiveStudioThemeId(activeStudioThemeId);
  }, [activeStudioThemeId]);

  useEffect(() => {
    storage.saveVisibilityPrefs(visibility);
  }, [visibility]);

  useEffect(() => {
    storage.saveGeneratorRecipes(savedRecipes);
  }, [savedRecipes]);

  useEffect(() => {
    storage.saveGeneratorShortlist(generatorShortlist);
  }, [generatorShortlist]);

  // Keyboard shortcuts for Undo / Redo
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo]);

  useEffect(() => {
    const onResize = () => setIsMobileViewport(window.innerWidth < 1024);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Resolve active vs previewed Studio theme
  const storedStudioTheme = useMemo(() => {
    if (sessionAppliedStudioTheme && sessionAppliedStudioTheme.id === activeStudioThemeId) {
      return sessionAppliedStudioTheme;
    }
    return (
      customStudioThemes.find((t) => t.id === activeStudioThemeId) ||
      BUILTIN_STUDIO_THEMES.find((t) => t.id === activeStudioThemeId) ||
      BUILTIN_STUDIO_THEMES[0]
    );
  }, [customStudioThemes, activeStudioThemeId, sessionAppliedStudioTheme]);

  const displayedStudioTheme = previewStudioTheme || storedStudioTheme;

  // Derive live Telegram palette
  const effectiveProject = previewProject || project;
  const effectiveMasters = useMemo(
    () => applyGlobalAdjust(effectiveProject.masters, effectiveProject.adjust),
    [effectiveProject.masters, effectiveProject.adjust],
  );

  const derivedPalette = useMemo(
    () => deriveFullPalette(effectiveMasters, effectiveProject.overrides),
    [effectiveMasters, effectiveProject.overrides],
  );

  // Sync CSS custom properties, dark class, and live SVG favicon to document root
  const studioCssVars = useMemo(
    () => buildStudioCssVars(displayedStudioTheme, visibility, effectiveMasters.masterAccent),
    [displayedStudioTheme, visibility, effectiveMasters.masterAccent],
  );

  useEffect(() => {
    const root = document.documentElement;
    for (const [k, v] of Object.entries(studioCssVars)) {
      root.style.setProperty(k, v);
    }
    root.classList.toggle('dark', displayedStudioTheme.mode === 'dark');

    // Update live reactive SVG favicon
    const { mark } = resolveLogoColors(displayedStudioTheme, visibility, effectiveMasters.masterAccent);
    const href = buildFaviconDataUrl(mark, displayedStudioTheme.tokens.sidebar);
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = href;
  }, [studioCssVars, displayedStudioTheme, visibility, effectiveMasters.masterAccent]);

  // Telegram project mutation handlers
  const handleChangeMaster = useCallback(
    (key: string, hex: HexColor) => {
      setProject((prev) => ({ ...prev, masters: { ...prev.masters, [key]: hex } }), `m-${key}`);
      recordRecentColor(hex);
    },
    [setProject, recordRecentColor],
  );

  const handleChangeOverride = useCallback(
    (key: string, hex: HexColor) => {
      setProject((prev) => ({ ...prev, overrides: { ...prev.overrides, [key]: hex } }), `o-${key}`);
      recordRecentColor(hex);
    },
    [setProject, recordRecentColor],
  );

  const handleResetOverride = useCallback(
    (key: string) => {
      setProject((prev) => {
        const next = { ...prev.overrides };
        delete next[key];
        return { ...prev, overrides: next };
      });
    },
    [setProject],
  );

  const handleResetAllOverrides = useCallback(() => {
    setProject((prev) => ({ ...prev, overrides: {} }));
    notify(t('toast.overridesCleared'));
  }, [setProject, notify, t]);

  const handleApplyOverrides = useCallback(
    (patch: Record<string, HexColor>) => {
      setProject((prev) => ({ ...prev, overrides: { ...prev.overrides, ...patch } }));
      notify(t('toast.contrastUpdated', { count: Object.keys(patch).length }));
    },
    [setProject, notify, t],
  );

  const handleChangeAdjust = useCallback(
    (adjust: Adjust) => {
      setProject((prev) => ({ ...prev, adjust }), 'global-adjust');
    },
    [setProject],
  );

  const handleBakeAdjust = useCallback(() => {
    setProject((prev) => ({
      ...prev,
      masters: applyGlobalAdjust(prev.masters, prev.adjust),
      adjust: { ...DEFAULT_ADJUST },
    }));
    notify(t('toast.lensBaked'));
  }, [setProject, notify, t]);

  const handleInvertPolarity = useCallback(() => {
    import('./lib/project').then(({ invertMastersPolarity }) => {
      setProject((prev) => ({
        ...prev,
        masters: invertMastersPolarity(prev.masters),
        overrides: {},
      }));
      notify(t('toast.polarityInverted'));
    });
  }, [setProject, notify, t]);

  const handleChangeWallpaper = useCallback(
    (wallpaper: Wallpaper, batchKey?: string) => {
      setProject((prev) => ({ ...prev, wallpaper }), batchKey);
    },
    [setProject],
  );

  const saveProjectToLibrary = useCallback(
    (proj: Project) => {
      const normalized = normalizeProject(proj);
      setLibrary((prev) => {
        const existing = prev.find((i) => i.name.trim().toLowerCase() === normalized.name.trim().toLowerCase());
        if (existing) {
          const updated: LibraryItem = { ...normalized, key: existing.key, savedAt: Date.now() };
          return [updated, ...prev.filter((i) => i.key !== existing.key)];
        }
        const entry: LibraryItem = {
          ...normalized,
          key: `tg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          savedAt: Date.now(),
        };
        return [entry, ...prev];
      });
      notify(t('toast.savedLibrary', { name: normalized.name }));
    },
    [notify, t],
  );

  const handleApplyPaletteMasters = useCallback(
    (masters: Masters, alsoSave = false) => {
      const next: Project = {
        ...project,
        masters: { ...masters },
        overrides: {},
        adjust: { ...DEFAULT_ADJUST },
      };
      setProject(next);
      if (alsoSave) saveProjectToLibrary(next);
      else notify(t('toast.appliedExtracted'));
    },
    [project, setProject, saveProjectToLibrary, notify, t],
  );

  const handleQuickPresetSelect = (presetId: string) => {
    const classic = CLASSIC_PRESETS.find((p) => p.id === presetId);
    if (classic) {
      setProject((prev) => ({
        ...prev,
        name: classic.label,
        masters: { ...classic.masters },
        overrides: {},
        adjust: { ...DEFAULT_ADJUST },
      }));
      notify(t('toast.loadedPreset', { name: classic.label }));
      return;
    }
    const mh = BUILTIN_STUDIO_THEMES.find((t) => t.id === presetId && t.telegramMasters);
    if (mh && mh.telegramMasters) {
      setProject((prev) => ({
        ...prev,
        name: mh.name,
        masters: { ...mh.telegramMasters! },
        overrides: {},
        adjust: { ...DEFAULT_ADJUST },
      }));
      notify(t('toast.loadedTheme', { name: mh.name }));
    }
  };

  // Studio Theme handlers
  const handleApplyStudioTheme = useCallback((theme: StudioTheme) => {
    setPreviewStudioTheme(null);
    setActiveStudioThemeId(theme.id);
    const isStored =
      BUILTIN_STUDIO_THEMES.some((t) => t.id === theme.id) ||
      customStudioThemes.some((t) => t.id === theme.id);
    setSessionAppliedStudioTheme(isStored ? null : theme);
  }, [customStudioThemes]);

  const handleSaveStudioTheme = useCallback(
    (draft: StudioTheme) => {
      const res = saveCustomStudioTheme(customStudioThemes, draft, BUILTIN_STUDIO_THEMES);
      if (!res.ok) return res;
      setCustomStudioThemes(res.nextCustom);
      return { ok: true as const, saved: res.saved };
    },
    [customStudioThemes],
  );

  const handleApplyAndSaveStudioTheme = useCallback(
    (draft: StudioTheme) => {
      const res = saveCustomStudioTheme(customStudioThemes, draft, BUILTIN_STUDIO_THEMES);
      if (!res.ok) return res;
      setCustomStudioThemes(res.nextCustom);
      setActiveStudioThemeId(res.saved.id);
      setSessionAppliedStudioTheme(null);
      setPreviewStudioTheme(null);
      notify(t('toast.appliedSavedStudio', { name: res.saved.name }));
      return { ok: true as const, saved: res.saved };
    },
    [customStudioThemes, notify, t],
  );

  const handleDeleteStudioTheme = useCallback(
    (id: string) => {
      const { nextCustom, nextActiveId } = deleteCustomStudioTheme(
        customStudioThemes,
        id,
        activeStudioThemeId,
      );
      setCustomStudioThemes(nextCustom);
      setActiveStudioThemeId(nextActiveId);
      if (previewStudioTheme?.id === id) setPreviewStudioTheme(null);
      notify(t('toast.deletedStudio'));
    },
    [customStudioThemes, activeStudioThemeId, previewStudioTheme, notify, t],
  );

  const handleInspectKey = useCallback((semanticKey: string) => {
    setFocusedSemanticKey(semanticKey);
    setActiveTab('colors');
    setMobilePane('editor');
    setInspectMode(false);
  }, []);

  const handleSaveGeneratorRecipe = useCallback((name: string, cfg: GeneratorConfig) => {
    const entry: SavedRecipe = {
      id: `rec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      config: cfg,
      createdAt: Date.now(),
    };
    setSavedRecipes((prev) => [entry, ...prev]);
  }, []);

  const handleDeleteGeneratorRecipe = useCallback(
    (id: string) => {
      setSavedRecipes((prev) => prev.filter((r) => r.id !== id));
      notify(t('toast.deletedRecipe'));
    },
    [notify, t],
  );

  const handleApplyGeneratedRoll = useCallback(
    (roll: GeneratedRoll, target: GeneratorTarget, alsoSave: boolean, pairWallpaper: boolean) => {
      const cleanName = roll.name.trim() || t('gen.generatedFallback');
      if (target === 'telegram' || target === 'both') {
        const nextProj: Project = {
          ...project,
          name: cleanName,
          masters: { ...roll.masters },
          overrides: {},
          adjust: { ...DEFAULT_ADJUST },
          wallpaper: pairWallpaper && roll.wallpaper ? roll.wallpaper : project.wallpaper,
        };
        setProject(nextProj);
        if (alsoSave) saveProjectToLibrary(nextProj);
      }

      if (target === 'studio' || target === 'both') {
        let studioName = cleanName;
        const existingNames = new Set(
          [...BUILTIN_STUDIO_THEMES, ...customStudioThemes].map((t) => t.name.trim().toLowerCase()),
        );
        if (alsoSave && existingNames.has(studioName.toLowerCase())) {
          let n = 2;
          while (existingNames.has(`${studioName} ${n}`.toLowerCase())) n++;
          studioName = `${studioName} ${n}`;
        }
        const studioDraft: StudioTheme = {
          id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: studioName,
          family: t('studio.familyGenerated'),
          mode: roll.mode,
          source: 'custom',
          builtIn: false,
          description: roll.isWild
            ? t('gen.descWild')
            : t('gen.descSeeded', { code: roll.code }),
          tokens: { ...roll.studioTokens },
          telegramMasters: { ...roll.masters },
          updatedAt: Date.now(),
        };
        if (alsoSave) {
          const res = saveCustomStudioTheme(customStudioThemes, studioDraft, BUILTIN_STUDIO_THEMES);
          if (res.ok) {
            setCustomStudioThemes(res.nextCustom);
            setActiveStudioThemeId(res.saved.id);
            setSessionAppliedStudioTheme(null);
            setPreviewStudioTheme(null);
          }
        } else {
          handleApplyStudioTheme(studioDraft);
        }
      }

      if (!alsoSave) {
        const scope =
          target === 'both'
            ? t('gen.scopeBoth')
            : target === 'studio'
              ? t('gen.scopeStudio')
              : t('gen.scopeTelegram');
        notify(t('toast.appliedScope', { name: cleanName, scope }));
      } else if (target === 'studio') {
        notify(t('toast.appliedSavedStudioShort', { name: cleanName }));
      } else if (target === 'both') {
        notify(t('toast.appliedSavedBoth', { name: cleanName }));
      }
    },
    [project, setProject, saveProjectToLibrary, customStudioThemes, handleApplyStudioTheme, notify, t],
  );

  const isSplitStage = activeTab === 'colors' || activeTab === 'wallpaper';
  const isPreviewBannerVisible = Boolean(previewStudioTheme || previewProject);

  return (
    <div
      className="studio-shell h-screen w-full flex flex-col overflow-hidden"
      data-studio-theme={displayedStudioTheme.id}
      data-studio-mode={displayedStudioTheme.mode}
    >
      {/* Top Bar — 3-zone contract: [Brand] — [Nav links] — [Utilities + Primary CTA] */}
      <header className="studio-chrome h-14 px-3 sm:px-6 border-b flex items-center justify-between gap-2 sm:gap-8 shrink-0 z-30">
        {/* Zone 1: Reactive Brand Wordmark */}
        <button
          type="button"
          onClick={() => {
            setActiveTab('colors');
            setMobileMenuOpen(false);
          }}
          aria-label={t('brand.homeAria')}
          className="inline-flex items-center whitespace-nowrap shrink-0 bg-transparent border-0 p-0"
        >
          <span className="hidden sm:inline-flex">
            <SlateLogo
              variant={visibility.logoDisplay}
              height={22}
              customSvg={visibility.customLogoSvg}
            />
          </span>
          <span className="inline-flex sm:hidden">
            <SlateLogo
              variant={visibility.logoDisplay === 'mark' ? 'mark' : 'lockup'}
              height={18}
              customSvg={visibility.customLogoSvg}
            />
          </span>
        </button>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav aria-label={t('nav.aria')} className="hidden md:flex items-center gap-5 lg:gap-6">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  setActiveTab(item.id);
                  if (item.id !== 'wallpaper') setShowOriginalWallpaper(false);
                }}
                className={`relative py-1.5 text-sm font-medium whitespace-nowrap shrink-0 bg-transparent border-0 transition-colors ${
                  active ? 'text-[var(--st-text)]' : 'text-[var(--st-muted)] hover:text-[var(--st-text)]'
                }`}
              >
                {t(item.labelKey)}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[13px] h-[2px]"
                    style={{ backgroundColor: 'var(--st-accent)' }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Language menu, About button, Export CTA (+ mobile menu toggle) */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <LanguageMenu />
          <button
            type="button"
            data-testid="about-btn"
            onClick={() => setAboutOpen(true)}
            aria-label={t('about.buttonAria')}
            title={t('about.buttonTitle')}
            className="studio-btn studio-btn-ghost !p-2"
          >
            <Info className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setExportOpen(true)}
            className="studio-btn studio-btn-primary text-xs sm:text-sm !px-2.5 sm:!px-3.5"
          >
            <Download className="w-3.5 h-3.5" />
            {t('nav.export')}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((o) => !o)}
            aria-label={mobileMenuOpen ? t('nav.closeMenu') : t('nav.openMenu')}
            aria-expanded={mobileMenuOpen}
            className="studio-btn studio-btn-ghost md:hidden !p-2"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Mobile navigation sheet */}
      {mobileMenuOpen && (
        <nav
          aria-label={t('nav.mobileAria')}
          className="md:hidden studio-chrome border-b px-4 py-2 flex items-center gap-1 overflow-x-auto shrink-0 z-20"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                  if (item.id !== 'wallpaper') setShowOriginalWallpaper(false);
                }}
                className={`px-3 py-2 text-xs font-medium rounded-[var(--st-r-sm)] whitespace-nowrap shrink-0 ${
                  active ? 'bg-[var(--st-accent-soft)] text-[var(--st-text)]' : 'text-[var(--st-muted)]'
                }`}
              >
                {t(item.labelKey)}
              </button>
            );
          })}
        </nav>
      )}

      {/* Non-destructive live preview banner */}
      {isPreviewBannerVisible && (
        <div
          role="status"
          className="px-4 sm:px-6 py-2 border-b border-[var(--st-border)] bg-[var(--st-elevated)] flex flex-wrap items-center justify-between gap-2 text-xs shrink-0 z-20"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Eye className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--st-accent)' }} />
            <span className="truncate font-medium">
              {previewStudioTheme
                ? t('banner.previewStudio', { name: previewStudioTheme.name })
                : t('banner.previewTelegram', { name: previewProject?.name ?? '' })}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {previewStudioTheme && (
              <>
                <button
                  type="button"
                  onClick={() => handleApplyStudioTheme(previewStudioTheme)}
                  className="studio-btn text-[11px] !py-1 !px-2.5"
                >
                  <Check className="w-3 h-3" /> {t('common.apply')}
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewStudioTheme(null)}
                  className="studio-btn text-[11px] !py-1 !px-2.5"
                >
                  <RotateCcw className="w-3 h-3" /> {t('common.revert')}
                </button>
              </>
            )}
            {previewProject && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    replaceProject(normalizeProject(previewProject));
                    setPreviewProject(null);
                    setActiveTab('colors');
                  }}
                  className="studio-btn text-[11px] !py-1 !px-2.5"
                >
                  <Check className="w-3 h-3" /> {t('common.apply')}
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewProject(null)}
                  className="studio-btn text-[11px] !py-1 !px-2.5"
                >
                  <RotateCcw className="w-3 h-3" /> {t('common.revert')}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-h-0 overflow-hidden">
        {isSplitStage && (
          <>
            {/* Workspace Toolbar */}
            <div className="studio-chrome px-3 sm:px-4 py-2 border-b flex items-center justify-between gap-3 overflow-x-auto thin-scroll shrink-0">
              {/* Left: Project name, preset switcher, undo/redo, save */}
              <div className="flex items-center gap-1.5 shrink-0">
                <input
                  type="text"
                  value={project.name}
                  onChange={(e) => setProject((prev) => ({ ...prev, name: e.target.value }), 'proj-name')}
                  aria-label={t('toolbar.themeNameAria')}
                  className="studio-input px-2.5 py-1 text-xs font-medium w-32 sm:w-44"
                />
                <select
                  aria-label={t('toolbar.presetsAria')}
                  value=""
                  onChange={(e) => {
                    if (e.target.value) handleQuickPresetSelect(e.target.value);
                  }}
                  className="studio-input px-2 py-1 text-xs hidden sm:block max-w-[140px]"
                >
                  <option value="">{t('toolbar.presetsPlaceholder')}</option>
                  <optgroup label={t('toolbar.presetsClassics')}>
                    {CLASSIC_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label={t('toolbar.presetsMh3nj')}>
                    {BUILTIN_STUDIO_THEMES.filter((item) => item.source === 'mh3nj-themes').map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </optgroup>
                </select>
                <button
                  type="button"
                  disabled={!canUndo}
                  onClick={undo}
                  aria-label={t('toolbar.undo')}
                  title={t('toolbar.undoTitle')}
                  className="studio-btn studio-btn-ghost !p-1.5"
                >
                  <Undo2 className="w-3.5 h-3.5 rtl:scale-x-[-1]" />
                </button>
                <button
                  type="button"
                  disabled={!canRedo}
                  onClick={redo}
                  aria-label={t('toolbar.redo')}
                  title={t('toolbar.redoTitle')}
                  className="studio-btn studio-btn-ghost !p-1.5"
                >
                  <Redo2 className="w-3.5 h-3.5 rtl:scale-x-[-1]" />
                </button>
                <button
                  type="button"
                  onClick={() => saveProjectToLibrary(project)}
                  aria-label={t('toolbar.saveAria')}
                  className="studio-btn text-xs !py-1 !px-2.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{t('common.save')}</span>
                </button>
              </div>

              {/* End: Mobile pane toggle on narrow screens; desktop stage controls */}
              <div className="flex items-center gap-1.5 shrink-0">
                <div className="inline-flex lg:hidden p-0.5 rounded-[var(--st-r-sm)] bg-[var(--st-input)] border border-[var(--st-border)]">
                  <button
                    type="button"
                    onClick={() => setMobilePane('editor')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-[var(--st-r-xs)] ${
                      mobilePane === 'editor' ? 'bg-[var(--st-elevated)] text-[var(--st-text)]' : 'text-[var(--st-muted)]'
                    }`}
                  >
                    {t('common.controls')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobilePane('preview')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-[var(--st-r-xs)] ${
                      mobilePane === 'preview' ? 'bg-[var(--st-elevated)] text-[var(--st-text)]' : 'text-[var(--st-muted)]'
                    }`}
                  >
                    {t('common.preview')}
                  </button>
                </div>

                {/* Desktop frame mode */}
                <div className="hidden lg:inline-flex p-0.5 rounded-[var(--st-r-sm)] bg-[var(--st-input)] border border-[var(--st-border)]">
                  {(
                    [
                      ['both', t('common.both'), Layers],
                      ['mobile', t('common.mobile'), Smartphone],
                      ['desktop', t('common.desktop'), Monitor],
                    ] as const
                  ).map(([id, label, Icon]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setViewMode(id)}
                      aria-pressed={viewMode === id}
                      className={`px-2 py-1 text-[11.5px] font-medium rounded-[var(--st-r-xs)] inline-flex items-center gap-1 whitespace-nowrap ${
                        viewMode === id ? 'bg-[var(--st-elevated)] text-[var(--st-text)]' : 'text-[var(--st-muted)] hover:text-[var(--st-text)]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {label}
                    </button>
                  ))}
                </div>

                <select
                  aria-label={t('toolbar.scenarioAria')}
                  value={scenario}
                  onChange={(e) => setScenario(e.target.value as PreviewScenario)}
                  className="studio-input px-2 py-1 text-[11.5px] hidden md:block"
                >
                  <option value="chat">{t('toolbar.scenarioChat')}</option>
                  <option value="group">{t('toolbar.scenarioGroup')}</option>
                  <option value="media">{t('toolbar.scenarioMedia')}</option>
                  <option value="empty">{t('toolbar.scenarioEmpty')}</option>
                </select>

                <button
                  type="button"
                  onClick={() => {
                    setInspectMode((m) => !m);
                    setMobilePane('preview');
                  }}
                  aria-pressed={inspectMode}
                  title={t('toolbar.inspectTitle')}
                  className={`studio-btn text-[11.5px] !py-1 !px-2 hidden md:inline-flex ${
                    inspectMode ? 'border-[var(--st-accent)] text-[var(--st-accent)] bg-[var(--st-accent-soft)]' : ''
                  }`}
                >
                  <Crosshair className="w-3.5 h-3.5" />
                  {t('toolbar.inspect')}
                </button>

                <select
                  aria-label={t('toolbar.visionAria')}
                  value={colorBlind}
                  onChange={(e) => setColorBlind(e.target.value as ColorBlindMode)}
                  className="studio-input px-2 py-1 text-[11.5px] hidden xl:block"
                >
                  <option value="none">{t('toolbar.visionNormal')}</option>
                  <option value="protanopia">{t('toolbar.visionProtanopia')}</option>
                  <option value="deuteranopia">{t('toolbar.visionDeuteranopia')}</option>
                  <option value="tritanopia">{t('toolbar.visionTritanopia')}</option>
                  <option value="achromatopsia">{t('toolbar.visionAchromatopsia')}</option>
                </select>

                <select
                  aria-label={t('toolbar.zoomAria')}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  dir="ltr"
                  className="studio-input px-2 py-1 text-[11.5px] font-mono-num hidden lg:block"
                >
                  <option value={80}>80%</option>
                  <option value={90}>90%</option>
                  <option value={100}>100%</option>
                  <option value={112}>112%</option>
                </select>
              </div>
            </div>

            {/* Split Workspace: Sidebar Editor + Live Stage */}
            <div className="flex-1 flex min-h-0 overflow-hidden">
              <aside
                aria-label={t('workspace.controlsAria')}
                className={`studio-chrome w-full lg:w-[336px] xl:w-[356px] lg:border-e flex-col min-h-0 shrink-0 ${
                  mobilePane === 'editor' ? 'flex' : 'hidden lg:flex'
                }`}
              >
                {activeTab === 'colors' && (
                  <ColorsPanel
                    masters={effectiveProject.masters}
                    overrides={effectiveProject.overrides}
                    palette={derivedPalette}
                    adjust={effectiveProject.adjust}
                    recentColors={recentColors}
                    focusedSemanticKey={focusedSemanticKey}
                    onChangeMaster={handleChangeMaster}
                    onChangeOverride={handleChangeOverride}
                    onResetOverride={handleResetOverride}
                    onResetAllOverrides={handleResetAllOverrides}
                    onApplyOverrides={handleApplyOverrides}
                    onChangeAdjust={handleChangeAdjust}
                    onBakeAdjust={handleBakeAdjust}
                    onInvertPolarity={handleInvertPolarity}
                    onClearFocusedKey={() => setFocusedSemanticKey(null)}
                  />
                )}
                {activeTab === 'wallpaper' && (
                  <WallpaperPanel
                    wallpaper={project.wallpaper}
                    masters={effectiveMasters}
                    palette={derivedPalette}
                    themeName={project.name}
                    recentColors={recentColors}
                    showOriginal={showOriginalWallpaper}
                    onToggleOriginal={setShowOriginalWallpaper}
                    onChangeWallpaper={handleChangeWallpaper}
                    onApplyMasters={(m) => handleApplyPaletteMasters(m, false)}
                  />
                )}
              </aside>

              <section
                aria-label={t('workspace.stageAria')}
                className={`stage-canvas relative flex-1 min-w-0 min-h-0 overflow-hidden ${
                  mobilePane === 'preview' ? 'flex' : 'hidden lg:flex'
                }`}
              >
                <AntigravityDots themeKey={displayedStudioTheme.id} mode={visibility.cursorDots} />
                <TelegramPreview
                  palette={derivedPalette}
                  wallpaper={effectiveProject.wallpaper}
                  themeName={effectiveProject.name}
                  viewMode={isMobileViewport ? 'mobile' : viewMode}
                  scenario={scenario}
                  zoom={zoom}
                  inspectMode={inspectMode}
                  colorBlind={colorBlind}
                  showOriginalWallpaper={showOriginalWallpaper}
                  onInspectKey={handleInspectKey}
                />
              </section>
            </div>
          </>
        )}

        {activeTab === 'generator' && (
          <GeneratorView
            currentWallpaper={project.wallpaper}
            recentColors={recentColors}
            savedRecipes={savedRecipes}
            shortlist={generatorShortlist}
            isMobileViewport={isMobileViewport}
            cursorDotsMode={visibility.cursorDots}
            onSaveRecipe={handleSaveGeneratorRecipe}
            onDeleteRecipe={handleDeleteGeneratorRecipe}
            onUpdateShortlist={setGeneratorShortlist}
            onPreviewStudioTheme={setPreviewStudioTheme}
            onApplyRoll={handleApplyGeneratedRoll}
            onNotify={notify}
          />
        )}

        {activeTab === 'studio' && (
          <StudioThemesView
            builtInThemes={BUILTIN_STUDIO_THEMES}
            customThemes={customStudioThemes}
            activeTheme={storedStudioTheme}
            previewTheme={previewStudioTheme}
            visibility={visibility}
            recentColors={recentColors}
            onPreviewTheme={setPreviewStudioTheme}
            onApplyTheme={handleApplyStudioTheme}
            onSaveTheme={handleSaveStudioTheme}
            onApplyAndSaveTheme={handleApplyAndSaveStudioTheme}
            onDeleteTheme={handleDeleteStudioTheme}
            onUpdateVisibility={setVisibility}
            onSendToTelegram={(name, masters) => {
              setProject((prev) => ({
                ...prev,
                name,
                masters: { ...masters },
                overrides: {},
                adjust: { ...DEFAULT_ADJUST },
              }));
              setActiveTab('colors');
              setMobilePane('preview');
              notify(t('toast.loadedIntoEditor', { name }));
            }}
          />
        )}

        {activeTab === 'library' && (
          <LibraryView
            library={library}
            currentProject={project}
            builtInStudioThemes={BUILTIN_STUDIO_THEMES}
            previewProject={previewProject}
            onSaveCurrent={() => saveProjectToLibrary(project)}
            onNewProject={() => {
              replaceProject(emptyProject(t('common.untitledTheme')));
              setActiveTab('colors');
              notify(t('toast.freshTheme'));
            }}
            onPreviewProject={(proj) => {
              setPreviewProject(proj);
              if (proj) {
                setActiveTab('colors');
                setMobilePane('preview');
              }
            }}
            onApplyProject={(proj, openEditor) => {
              replaceProject(normalizeProject(proj));
              setPreviewProject(null);
              if (openEditor) setActiveTab('colors');
              notify(t('toast.appliedName', { name: proj.name }));
            }}
            onApplyAndSaveProject={(proj) => {
              const norm = normalizeProject(proj);
              replaceProject(norm);
              setPreviewProject(null);
              saveProjectToLibrary(norm);
            }}
            onDuplicateItem={(item) => {
              const copy = normalizeProject({ ...item, name: t('common.copySuffix', { name: item.name }) });
              saveProjectToLibrary(copy);
            }}
            onDeleteItem={(key) => {
              setLibrary((prev) => prev.filter((i) => i.key !== key));
              notify(t('toast.deletedSaved'));
            }}
            onImportProject={(proj) => {
              replaceProject(normalizeProject(proj));
              setActiveTab('colors');
              notify(t('toast.importedName', { name: proj.name }));
            }}
          />
        )}
      </main>

      {/* Export Modal */}
      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        project={project}
        palette={derivedPalette}
        stageBg={displayedStudioTheme.tokens.bg}
        onNotify={notify}
      />

      {/* About Modal */}
      <AboutModal open={aboutOpen} onClose={() => setAboutOpen(false)} />

      {/* Quiet Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-16 left-1/2 -translate-x-1/2 z-50 px-3.5 py-2 rounded-[var(--st-r-sm)] border border-[var(--st-border)] bg-[var(--st-elevated)] text-xs font-medium shadow-xl pointer-events-none"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
