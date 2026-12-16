/**
 * Full-width procedural Generator Studio:
 * Zero-AI OKLCH engine with stackable directions, granular color-theory rules +
 * "Break all color rules (totally random)" mode, roll history, starred shortlist,
 * Batch ×6, "More Like This", quick nudges, reproducible seed codes, photo extraction,
 * saved filter recipes, paired wallpapers, and Telegram / Studio / Both targeting.
 */

import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Dices,
  Eye,
  GitBranch,
  ImagePlus,
  LayoutGrid,
  Layers,
  Lock,
  Monitor,
  RotateCcw,
  Save,
  Shuffle,
  Smartphone,
  Star,
  Trash2,
  Unlock,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { buildTonalScale, pickReadableText } from '../lib/color';
import { HARMONY_OPTIONS } from '../lib/generatorData';
import {
  applyRolesToRoll,
  countActiveRules,
  countActiveSelections,
  decodeRecipeCode,
  DEFAULT_GENERATOR_CONFIG,
  detectConflicts,
  EMPTY_ROLE_LOCKS,
  generateBatch,
  generateRoll,
  mastersToStudioTokens,
  nudgeRoll,
  RULE_BOOL_KEYS,
  STANDARD_RULES,
  surpriseConfig,
  type FilterCategoryKey,
  type GeneratedRoll,
  type GeneratorConfig,
  type GeneratorTarget,
  type NudgeAction,
  type RoleKey,
  type RoleLocks,
  type SavedRecipe,
} from '../lib/generatorEngine';
import { extractPaletteFromImage, MOOD_PRESETS, slotsToMasters } from '../lib/paletteGen';
import { deriveFullPalette } from '../lib/semantic';
import type {
  CursorDotsMode,
  HexColor,
  PreviewScenario,
  PreviewViewMode,
  StudioTheme,
  Wallpaper,
} from '../lib/types';
import { readAndResizeImageFile } from '../lib/wallpaper';
import { useI18n } from '../lib/i18n';
import type { TranslationKey } from '../lib/i18n/en';
import { storage, type PersistedGeneratorState } from '../lib/storage';
import { AntigravityDots } from './AntigravityDots';
import { ColorPickerPopover } from './ColorPickerPopover';
import { GeneratorDirectionsPane } from './GeneratorDirectionsPane';
import { GeneratorMiniCard } from './GeneratorMiniCard';
import { GeneratorRulesPane } from './GeneratorRulesPane';
import { TelegramPreview } from './TelegramPreview';

interface GeneratorViewProps {
  currentWallpaper: Wallpaper;
  recentColors: HexColor[];
  savedRecipes: SavedRecipe[];
  shortlist: GeneratedRoll[];
  isMobileViewport: boolean;
  cursorDotsMode?: CursorDotsMode;
  onSaveRecipe: (name: string, config: GeneratorConfig) => void;
  onDeleteRecipe: (id: string) => void;
  onUpdateShortlist: (updater: (prev: GeneratedRoll[]) => GeneratedRoll[]) => void;
  onPreviewStudioTheme: (theme: StudioTheme | null) => void;
  onApplyRoll: (roll: GeneratedRoll, target: GeneratorTarget, alsoSave: boolean, pairWallpaper: boolean) => void;
  onNotify: (msg: string) => void;
}

type LeftTab = 'directions' | 'rules' | 'recipes';
type StageTab = 'stage' | 'batch' | 'shortlist';

const ROLE_META: { key: RoleKey; labelKey: TranslationKey }[] = [
  { key: 'canvas', labelKey: 'gen.roleCanvas' },
  { key: 'surface', labelKey: 'gen.roleSurface' },
  { key: 'text', labelKey: 'gen.roleText' },
  { key: 'bubbleIn', labelKey: 'gen.roleBubbleIn' },
  { key: 'bubbleOut', labelKey: 'gen.roleBubbleOut' },
  { key: 'accent', labelKey: 'gen.roleAccent' },
  { key: 'secondary', labelKey: 'gen.roleSecondary' },
];

const NUDGE_BUTTONS: { action: NudgeAction; labelKey: TranslationKey }[] = [
  { action: 'warmer', labelKey: 'gen.nudgeWarmer' },
  { action: 'cooler', labelKey: 'gen.nudgeCooler' },
  { action: 'softer', labelKey: 'gen.nudgeSofter' },
  { action: 'punchier', labelKey: 'gen.nudgePunchier' },
  { action: 'darker', labelKey: 'gen.nudgeDarker' },
  { action: 'lighter', labelKey: 'gen.nudgeLighter' },
  { action: 'more-contrast', labelKey: 'gen.nudgeContrast' },
  { action: 'dreamier', labelKey: 'gen.nudgeDreamier' },
  { action: 'swap-accents', labelKey: 'gen.nudgeSwap' },
];

function rollToStudioTheme(
  roll: GeneratedRoll,
  copy: { family: string; fallbackName: string; descWild: string; descSeeded: string },
): StudioTheme {
  return {
    id: `gen-studio-${roll.seedNum}`,
    name: roll.name.trim() || copy.fallbackName,
    family: copy.family,
    mode: roll.mode,
    source: 'custom',
    builtIn: false,
    description: roll.isWild ? copy.descWild : copy.descSeeded,
    tokens: roll.studioTokens,
    telegramMasters: roll.masters,
    updatedAt: Date.now(),
  };
}

function StudioMiniStrip({ roll }: { roll: GeneratedRoll }) {
  const { t: tr } = useI18n();
  const t = roll.studioTokens;
  return (
    <div
      className="mx-auto mb-3 w-full max-w-[680px] rounded-[var(--st-r-md)] border overflow-hidden shrink-0"
      style={{ backgroundColor: t.bg, borderColor: t.border, color: t.text }}
      aria-label={tr('gen.studioStripAria')}
    >
      <div
        className="px-3 py-1.5 flex items-center justify-between text-[11px]"
        style={{ backgroundColor: t.sidebar, borderBottom: `1px solid ${t.border}` }}
      >
        <div className="flex items-center gap-2 font-display font-semibold">
          <span className="w-2.5 h-2.5 rounded-[3px] inline-block" style={{ backgroundColor: t.logoMark }} />
          <span style={{ color: t.logoType }}>{tr('gen.studioStripTitle')}</span>
        </div>
        <span className="text-[10.5px]" style={{ color: t.textMuted }}>
          {roll.mode === 'dark' ? tr('gen.studioStripDark') : tr('gen.studioStripLight')}
        </span>
      </div>
      <div className="p-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-2">
          <span className="px-2 py-1 rounded-[var(--st-r-xs)] border" style={{ backgroundColor: t.surface, borderColor: t.border }}>
            {tr('gen.studioStripSurface')}
          </span>
          <span className="px-2 py-1 rounded-[var(--st-r-xs)] border" style={{ backgroundColor: t.input, borderColor: t.border, color: t.textMuted }}>
            {tr('gen.studioStripInput')}
          </span>
          <span style={{ color: t.textMuted }}>{tr('gen.studioStripMuted')}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="px-2 py-0.5 text-[10.5px] font-medium" style={{ color: t.positive }}>{tr('gen.studioStripPass')}</span>
          <span className="px-2 py-0.5 text-[10.5px] font-medium" style={{ color: t.warning }}>{tr('gen.studioStripWarn')}</span>
          <span className="px-2 py-0.5 text-[10.5px] font-medium" style={{ color: t.destructive }}>{tr('gen.studioStripAlert')}</span>
          <span
            className="px-2.5 py-1 rounded-[var(--st-r-xs)] font-semibold"
            style={{ backgroundColor: t.accent, color: t.accentText }}
          >
            {tr('gen.studioStripPrimary')}
          </span>
        </div>
      </div>
    </div>
  );
}

export function GeneratorView({
  currentWallpaper,
  recentColors,
  savedRecipes,
  shortlist,
  isMobileViewport,
  cursorDotsMode = 'auto',
  onSaveRecipe,
  onDeleteRecipe,
  onUpdateShortlist,
  onPreviewStudioTheme,
  onApplyRoll,
  onNotify,
}: GeneratorViewProps) {
  const { t, tOpt, tMsg } = useI18n();
  const [savedState] = useState<PersistedGeneratorState | null>(() => storage.loadGeneratorState());
  const [config, setConfig] = useState<GeneratorConfig>(
    () => savedState?.config ?? { ...DEFAULT_GENERATOR_CONFIG, rules: { ...STANDARD_RULES } },
  );
  const [locks, setLocks] = useState<RoleLocks>(() => savedState?.locks ?? { ...EMPTY_ROLE_LOCKS });
  const [categoryLocks, setCategoryLocks] = useState<Partial<Record<FilterCategoryKey, boolean>>>(
    () => savedState?.categoryLocks ?? {},
  );

  const [history, setHistory] = useState<GeneratedRoll[]>(() =>
    savedState && savedState.history.length > 0
      ? savedState.history
      : [generateRoll({ ...DEFAULT_GENERATOR_CONFIG, rules: { ...STANDARD_RULES } }, { seedNum: 202607 })],
  );
  const [historyIdx, setHistoryIdx] = useState(() =>
    savedState && savedState.history.length > 0
      ? Math.max(0, Math.min(savedState.history.length - 1, savedState.historyIdx))
      : 0,
  );
  const [batch, setBatch] = useState<GeneratedRoll[]>([]);

  const [leftTab, setLeftTab] = useState<LeftTab>('directions');
  const [stageTab, setStageTab] = useState<StageTab>('stage');
  const [target, setTarget] = useState<GeneratorTarget>(() => savedState?.target ?? 'telegram');
  const [previewMode, setPreviewMode] = useState<PreviewViewMode>(() => savedState?.previewMode ?? 'mobile');
  const [scenario, setScenario] = useState<PreviewScenario>('chat');
  const [mobilePane, setMobilePane] = useState<'controls' | 'preview'>('controls');
  const [liveStudioPreview, setLiveStudioPreview] = useState(false);

  // Recipes & seed state
  const [codeInput, setCodeInput] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [recipeName, setRecipeName] = useState('');
  const [recipeError, setRecipeError] = useState<string | null>(null);
  const [confirmDeleteRecipeId, setConfirmDeleteRecipeId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [extractedSwatches, setExtractedSwatches] = useState<HexColor[]>([]);
  const [extracting, setExtracting] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const persistRef = useRef<PersistedGeneratorState | null>(null);

  // Debounced persist of full generator state + immediate flush on tab leave / page hide
  useEffect(() => {
    const next: PersistedGeneratorState = {
      config,
      locks,
      categoryLocks,
      target,
      previewMode,
      history,
      historyIdx,
    };
    persistRef.current = next;
    const timer = window.setTimeout(() => {
      storage.saveGeneratorState(next);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [config, locks, categoryLocks, target, previewMode, history, historyIdx]);

  useEffect(() => {
    const flush = () => {
      if (persistRef.current) {
        storage.saveGeneratorState(persistRef.current);
      }
    };
    window.addEventListener('pagehide', flush);
    window.addEventListener('beforeunload', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      window.removeEventListener('beforeunload', flush);
      flush();
    };
  }, []);

  const activeRoll = history[historyIdx] || history[0];
  const conflicts = useMemo(() => detectConflicts(config), [config]);
  const selectionCount = useMemo(() => countActiveSelections(config), [config]);
  const activeRuleCount = useMemo(() => countActiveRules(config.rules), [config.rules]);
  const tonalScale = useMemo(() => buildTonalScale(activeRoll.roles.accent), [activeRoll.roles.accent]);
  const derivedPalette = useMemo(() => deriveFullPalette(activeRoll.masters), [activeRoll.masters]);
  const isStarred = useMemo(
    () => shortlist.some((item) => item.id === activeRoll.id || item.code === activeRoll.code),
    [shortlist, activeRoll.id, activeRoll.code],
  );

  const makeStudioTheme = useCallback(
    (roll: GeneratedRoll) =>
      rollToStudioTheme(roll, {
        family: t('studio.familyGenerated'),
        fallbackName: t('gen.generatedStudioFallback'),
        descWild: t('gen.descWild'),
        descSeeded: t('gen.descSeeded', { code: roll.code }),
      }),
    [t],
  );

  // Keep live studio preview synced when toggled on
  useEffect(() => {
    if (liveStudioPreview) {
      onPreviewStudioTheme(makeStudioTheme(activeRoll));
    }
  }, [liveStudioPreview, activeRoll, onPreviewStudioTheme, makeStudioTheme]);

  // Clear live studio preview on unmount if we started it
  useEffect(() => {
    return () => {
      onPreviewStudioTheme(null);
    };
  }, [onPreviewStudioTheme]);

  const pushRoll = useCallback((roll: GeneratedRoll) => {
    setHistory((prev) => {
      const sliced = prev.slice(0, historyIdx + 1);
      const next = [...sliced, roll].slice(-40);
      setHistoryIdx(next.length - 1);
      return next;
    });
  }, [historyIdx]);

  const replaceActiveRoll = useCallback((roll: GeneratedRoll) => {
    setHistory((prev) => prev.map((item, i) => (i === historyIdx ? roll : item)));
  }, [historyIdx]);

  const handleGenerate = useCallback(
    (overrideCfg?: GeneratorConfig, mutateFrom?: GeneratedRoll) => {
      const cfg = overrideCfg || config;
      const roll = generateRoll(cfg, {
        currentRoles: activeRoll.roles,
        locks,
        mutateFrom: mutateFrom?.roles,
        mutateStrength: mutateFrom ? 0.26 : undefined,
      });
      pushRoll(roll);
      if (isMobileViewport && !mutateFrom) {
        setMobilePane('preview');
      }
    },
    [config, activeRoll.roles, locks, pushRoll, isMobileViewport],
  );

  const handleGenerateBatch = useCallback(
    (mutateFrom?: GeneratedRoll) => {
      const nextBatch = generateBatch(config, 6, {
        currentRoles: activeRoll.roles,
        locks,
        mutateFrom: mutateFrom?.roles,
        mutateStrength: mutateFrom ? 0.28 : undefined,
      });
      setBatch(nextBatch);
      setStageTab('batch');
      if (isMobileViewport) setMobilePane('preview');
    },
    [config, activeRoll.roles, locks, isMobileViewport],
  );

  const handleSurpriseFilters = () => {
    const nextCfg = surpriseConfig(config, categoryLocks);
    setConfig(nextCfg);
    if (!nextCfg.rules.breakAllRules) {
      handleGenerate(nextCfg);
    }
    onNotify(t('toast.rolledDirections'));
  };

  const handleResetFilters = () => {
    setConfig((prev) => ({
      ...DEFAULT_GENERATOR_CONFIG,
      pairWallpaper: prev.pairWallpaper,
      rules: prev.rules.breakAllRules ? { ...STANDARD_RULES } : prev.rules,
    }));
    onNotify(t('toast.clearedDirections'));
  };

  // Spacebar shortcut to roll rapidly when not focused in a form field
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A'].includes(el.tagName)) return;
      if (el?.isContentEditable) return;
      e.preventDefault();
      handleGenerate();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleGenerate]);

  const toggleStar = (roll: GeneratedRoll) => {
    onUpdateShortlist((prev) => {
      const exists = prev.some((x) => x.id === roll.id || x.code === roll.code);
      if (exists) {
        onNotify(t('toast.removedShortlist', { name: roll.name }));
        return prev.filter((x) => x.id !== roll.id && x.code !== roll.code);
      }
      onNotify(t('toast.savedShortlist', { name: roll.name }));
      return [roll, ...prev];
    });
  };

  const copyText = (text: string, key: string, label: string) => {
    navigator.clipboard?.writeText(text).catch(() => undefined);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((c) => (c === key ? null : c)), 1200);
    onNotify(t('toast.copiedLabel', { label }));
  };

  const handleLoadCode = (e: React.FormEvent) => {
    e.preventDefault();
    const res = decodeRecipeCode(codeInput);
    if (!res.ok) {
      setCodeError(tMsg(res.error));
      return;
    }
    setCodeError(null);
    setConfig(res.config);
    const nextLocks: RoleLocks = { ...EMPTY_ROLE_LOCKS };
    if (res.lockedRoles) {
      for (const k of Object.keys(res.lockedRoles) as RoleKey[]) {
        nextLocks[k] = true;
      }
    }
    setLocks(nextLocks);
    const roll = generateRoll(res.config, {
      seedNum: res.seedNum,
      currentRoles: res.lockedRoles,
      locks: nextLocks,
    });
    pushRoll(roll);
    setStageTab('stage');
    onNotify(t('toast.loadedRecipe', { name: roll.name }));
  };

  const handleSaveRecipeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = recipeName.trim();
    if (!trimmed) {
      setRecipeError(t('gen.errRecipeEmpty'));
      return;
    }
    if (savedRecipes.some((r) => r.name.trim().toLowerCase() === trimmed.toLowerCase())) {
      setRecipeError(t('gen.errRecipeExists', { name: trimmed }));
      return;
    }
    setRecipeError(null);
    onSaveRecipe(trimmed, config);
    setRecipeName('');
    onNotify(t('toast.savedRecipe', { name: trimmed }));
  };

  const runPhotoExtract = async (src: string) => {
    setExtracting(true);
    setExtractError(null);
    try {
      const res = await extractPaletteFromImage(src);
      setExtractedSwatches(res.swatches);
      setConfig((prev) => ({ ...prev, pinnedSeed: res.slots.accent }));
      const masters = slotsToMasters(res.slots, res.mode);
      const isDark = res.mode === 'dark';
      const synthetic: GeneratedRoll = {
        ...activeRoll,
        id: `roll-img-${Date.now()}`,
        name: t('gen.photoPaletteName'),
        mode: res.mode,
        isWild: false,
        roles: {
          canvas: masters.masterBg,
          surface: masters.masterSurface,
          text: masters.masterText,
          bubbleIn: masters.masterBubbleIn,
          bubbleOut: masters.masterBubbleOut,
          accent: masters.masterAccent,
          secondary: masters.masterOnline,
        },
        masters,
        studioTokens: mastersToStudioTokens(masters, isDark, false),
      };
      pushRoll(applyRolesToRoll(synthetic, synthetic.roles, config));
      onNotify(t('toast.extractedSeed'));
    } catch (err) {
      setExtractError(err instanceof Error ? tMsg(err.message) : t('gen.errSampleImage'));
    } finally {
      setExtracting(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const url = await readAndResizeImageFile(file, 640);
      await runPhotoExtract(url);
    } catch (err) {
      setExtractError(err instanceof Error ? tMsg(err.message) : t('gen.errUnsupportedImage'));
    }
  };

  const handleNudge = (action: NudgeAction) => {
    pushRoll(nudgeRoll(activeRoll, action, locks, config));
  };

  const fallbackHarmony =
    HARMONY_OPTIONS.find((h) => h.id === activeRoll.harmonyUsed)?.label || activeRoll.harmonyUsed;
  const harmonyLabel = activeRoll.isWild
    ? t('gen.totallyRandom')
    : activeRoll.harmonyUsed === 'random'
      ? t('gen.freeHues')
      : tOpt('opt.harmony', activeRoll.harmonyUsed, fallbackHarmony);

  const canBack = historyIdx > 0;
  const canForward = historyIdx < history.length - 1;

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      {/* Top Generator Action Strip — single crisp row */}
      <div className="studio-chrome px-3 sm:px-5 py-2 border-b flex items-center justify-between gap-2 overflow-x-auto thin-scroll shrink-0">
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => handleGenerate()}
            className="studio-btn studio-btn-primary text-xs !py-1.5 !px-3.5"
            title={t('gen.generateTitle')}
          >
            <Shuffle className="w-3.5 h-3.5" />
            {t('gen.generate')}
          </button>
          <button
            type="button"
            onClick={() => handleGenerateBatch()}
            className="studio-btn text-xs !py-1.5"
            title={t('gen.batchTitle')}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t('gen.batch')}</span>
            <span className="sm:hidden">{t('gen.batchShort')}</span>
          </button>

          <div className="hidden sm:inline-flex items-center border-s border-[var(--st-border)] ps-2 ms-0.5 gap-0.5">
            <button
              type="button"
              disabled={!canBack}
              onClick={() => setHistoryIdx((i) => Math.max(0, i - 1))}
              aria-label={t('gen.prevRoll')}
              title={t('gen.prevRoll')}
              className="studio-btn studio-btn-ghost !p-1.5"
            >
              <ChevronLeft className="w-3.5 h-3.5 rtl:rotate-180" />
            </button>
            <span className="text-[11px] font-mono-num text-[var(--st-muted)] px-1 min-w-[44px] text-center" dir="ltr">
              {historyIdx + 1} / {history.length}
            </span>
            <button
              type="button"
              disabled={!canForward}
              onClick={() => setHistoryIdx((i) => Math.min(history.length - 1, i + 1))}
              aria-label={t('gen.nextRoll')}
              title={t('gen.nextRoll')}
              className="studio-btn studio-btn-ghost !p-1.5"
            >
              <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
            </button>
          </div>
        </div>

        {/* Center/Right options */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Mobile pane toggle */}
          <div className="inline-flex lg:hidden p-0.5 rounded-[var(--st-r-sm)] bg-[var(--st-input)] border border-[var(--st-border)]">
            <button
              type="button"
              onClick={() => setMobilePane('controls')}
              className={`px-2.5 py-1 text-xs font-medium rounded-[var(--st-r-xs)] whitespace-nowrap ${
                mobilePane === 'controls' ? 'bg-[var(--st-elevated)] text-[var(--st-text)]' : 'text-[var(--st-muted)]'
              }`}
            >
              {t('common.controls')}
            </button>
            <button
              type="button"
              onClick={() => setMobilePane('preview')}
              className={`px-2.5 py-1 text-xs font-medium rounded-[var(--st-r-xs)] whitespace-nowrap ${
                mobilePane === 'preview' ? 'bg-[var(--st-elevated)] text-[var(--st-text)]' : 'text-[var(--st-muted)]'
              }`}
            >
              {t('common.preview')}
            </button>
          </div>

          {/* Target switch */}
          <div
            className="hidden md:inline-flex p-0.5 rounded-[var(--st-r-sm)] bg-[var(--st-input)] border border-[var(--st-border)]"
            role="group"
            aria-label={t('gen.targetAria')}
          >
            {(
              [
                ['telegram', t('gen.targetTelegram')],
                ['studio', t('gen.targetStudio')],
                ['both', t('gen.targetBoth')],
              ] as [GeneratorTarget, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={target === id}
                onClick={() => setTarget(id)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-[var(--st-r-xs)] whitespace-nowrap ${
                  target === id ? 'bg-[var(--st-elevated)] text-[var(--st-text)]' : 'text-[var(--st-muted)] hover:text-[var(--st-text)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <label className="hidden xl:inline-flex items-center gap-1.5 text-[11.5px] text-[var(--st-muted)] hover:text-[var(--st-text)] cursor-pointer whitespace-nowrap select-none">
            <input
              type="checkbox"
              checked={config.pairWallpaper}
              onChange={(e) => setConfig((p) => ({ ...p, pairWallpaper: e.target.checked }))}
              className="w-3.5 h-3.5 accent-[var(--st-accent)] cursor-pointer"
            />
            {t('gen.pairWallpaper')}
          </label>

          <button
            type="button"
            onClick={handleSurpriseFilters}
            className="hidden sm:inline-flex studio-btn text-xs !py-1.5"
            title={t('gen.surpriseTitle')}
            aria-label={t('gen.surprise')}
          >
            <Dices className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">{t('gen.surprise')}</span>
          </button>

          {(selectionCount > 0 || config.rules.breakAllRules) && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="hidden sm:inline-flex studio-btn studio-btn-ghost text-xs !py-1.5 !px-2 text-[var(--st-muted)]"
              title={t('gen.resetFiltersTitle')}
              aria-label={t('gen.resetFiltersTitle')}
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Main 2-Column Split */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Pane: Selection Board / Rules / Recipes */}
        <aside
          aria-label={t('gen.controlsAria')}
          className={`studio-chrome w-full lg:w-[440px] xl:w-[488px] lg:border-e flex-col min-h-0 shrink-0 ${
            mobilePane === 'controls' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {/* Left sub-tabs */}
          <div className="px-4 pt-2 border-b border-[var(--st-border)] flex items-center gap-5 shrink-0" role="tablist">
            {(
              [
                [
                  'directions',
                  selectionCount ? t('gen.tabDirectionsCount', { count: selectionCount }) : t('gen.tabDirections'),
                ],
                [
                  'rules',
                  config.rules.breakAllRules
                    ? t('gen.tabRulesBroken')
                    : t('gen.tabRulesCount', { active: activeRuleCount, total: RULE_BOOL_KEYS.length }),
                ],
                [
                  'recipes',
                  savedRecipes.length ? t('gen.tabRecipesCount', { count: savedRecipes.length }) : t('gen.tabRecipes'),
                ],
              ] as [LeftTab, string][]
            ).map(([id, label]) => {
              const active = leftTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setLeftTab(id)}
                  className={`relative pb-2.5 pt-1 text-xs font-medium whitespace-nowrap bg-transparent border-0 transition-colors ${
                    active ? 'text-[var(--st-text)]' : 'text-[var(--st-muted)] hover:text-[var(--st-text)]'
                  }`}
                >
                  {label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-px h-[2px]"
                      style={{
                        backgroundColor:
                          id === 'rules' && config.rules.breakAllRules ? 'var(--st-warning)' : 'var(--st-accent)',
                      }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Mobile-only quick Target & Pair Wallpaper row */}
          <div className="flex md:hidden items-center justify-between gap-2 px-4 py-2 border-b border-[var(--st-border)] text-[11px] shrink-0">
            <select
              aria-label={t('gen.targetMobileAria')}
              value={target}
              onChange={(e) => setTarget(e.target.value as GeneratorTarget)}
              className="studio-input px-2 py-1 text-[11px]"
            >
              <option value="telegram">{t('gen.targetMobileTelegram')}</option>
              <option value="studio">{t('gen.targetMobileStudio')}</option>
              <option value="both">{t('gen.targetMobileBoth')}</option>
            </select>
            <label className="inline-flex items-center gap-1.5 text-[var(--st-muted)]">
              <input
                type="checkbox"
                checked={config.pairWallpaper}
                onChange={(e) => setConfig((p) => ({ ...p, pairWallpaper: e.target.checked }))}
                className="w-3.5 h-3.5 accent-[var(--st-accent)]"
              />
              {t('gen.pairWallpaper')}
            </label>
          </div>

          <div className="flex-1 overflow-y-auto thin-scroll">
            {leftTab === 'directions' && (
              <GeneratorDirectionsPane
                config={config}
                conflicts={conflicts}
                categoryLocks={categoryLocks}
                onChangeConfig={setConfig}
                onToggleCategoryLock={(key) =>
                  setCategoryLocks((prev) => ({ ...prev, [key]: !prev[key] }))
                }
                onRestoreRules={() => setConfig((p) => ({ ...p, rules: { ...STANDARD_RULES } }))}
              />
            )}

            {leftTab === 'rules' && (
              <GeneratorRulesPane
                config={config}
                activeRoll={activeRoll}
                onChangeConfig={setConfig}
              />
            )}

            {leftTab === 'recipes' && (
              <div className="px-4 py-3.5 space-y-5">
                {/* Reproducible Recipe Code */}
                <section className="space-y-2">
                  <h3 className="text-xs font-semibold font-display">{t('gen.shareCodeTitle')}</h3>
                  <p className="text-[11px] text-[var(--st-muted)] leading-snug">
                    {t('gen.shareCodeDesc')}
                  </p>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      readOnly
                      dir="ltr"
                      value={activeRoll.code}
                      aria-label={t('gen.currentCodeAria')}
                      className="studio-input flex-1 min-w-0 px-2.5 py-1.5 text-[11px] font-mono-num"
                    />
                    <button
                      type="button"
                      onClick={() => copyText(activeRoll.code, 'code', t('gen.recipeCodeLabel'))}
                      className="studio-btn text-xs !py-1.5"
                    >
                      {copiedKey === 'code' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {t('common.copy')}
                    </button>
                  </div>
                  <form onSubmit={handleLoadCode} className="space-y-1.5 pt-1">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        dir="ltr"
                        value={codeInput}
                        onChange={(e) => {
                          setCodeInput(e.target.value);
                          if (codeError) setCodeError(null);
                        }}
                        placeholder={t('gen.pasteCodePlaceholder')}
                        aria-label={t('gen.pasteCodeAria')}
                        className="studio-input flex-1 min-w-0 px-2.5 py-1.5 text-[11px] font-mono-num"
                      />
                      <button type="submit" className="studio-btn text-xs !py-1.5">
                        {t('common.load')}
                      </button>
                    </div>
                    {codeError && (
                      <p role="alert" className="text-[11px]" style={{ color: 'var(--st-destructive)' }}>
                        {codeError}
                      </p>
                    )}
                  </form>
                </section>

                {/* Pin Starting Seed */}
                <section className="space-y-2 pt-4 border-t border-[var(--st-border)]">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold font-display">{t('gen.pinAccentTitle')}</h3>
                    {config.pinnedSeed && (
                      <button
                        type="button"
                        onClick={() => setConfig((p) => ({ ...p, pinnedSeed: null }))}
                        className="text-[11px] text-[var(--st-muted)] hover:text-[var(--st-text)] bg-transparent border-0 p-0"
                      >
                        {t('gen.unpin')}
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <ColorPickerPopover
                      label={t('gen.pinnedAccentLabel')}
                      value={config.pinnedSeed || activeRoll.roles.accent}
                      recentColors={recentColors}
                      onChange={(hex) => setConfig((p) => ({ ...p, pinnedSeed: hex }))}
                      className="flex-1"
                    />
                    <span className="text-[11px] text-[var(--st-muted)] shrink-0">
                      {config.pinnedSeed ? t('gen.pinned') : t('common.optional')}
                    </span>
                  </div>
                </section>

                {/* Extract from Photo */}
                <section className="space-y-2 pt-4 border-t border-[var(--st-border)]">
                  <h3 className="text-xs font-semibold font-display">{t('gen.seedPhotoTitle')}</h3>
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={extracting}
                      onClick={() => photoInputRef.current?.click()}
                      className="studio-btn flex-1 text-xs !py-1.5"
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                      {extracting ? t('gen.sampling') : t('gen.uploadPhoto')}
                    </button>
                    {currentWallpaper?.kind === 'image' && (
                      <button
                        type="button"
                        disabled={extracting}
                        onClick={() => runPhotoExtract(currentWallpaper.src)}
                        className="studio-btn flex-1 text-xs !py-1.5"
                      >
                        {t('gen.fromWallpaper')}
                      </button>
                    )}
                  </div>
                  {extractError && (
                    <p role="alert" className="text-[11px]" style={{ color: 'var(--st-destructive)' }}>
                      {extractError}
                    </p>
                  )}
                  {extractedSwatches.length > 0 && (
                    <div className="flex items-center gap-1.5">
                      {extractedSwatches.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => setConfig((p) => ({ ...p, pinnedSeed: hex }))}
                          aria-label={t('gen.pinSwatchAria', { hex })}
                          title={t('gen.pinSwatchTitle', { hex })}
                          className="h-6 flex-1 rounded-[var(--st-r-xs)] border border-black/20"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  )}
                </section>

                {/* Saved Filter Recipes */}
                <section className="space-y-2.5 pt-4 border-t border-[var(--st-border)]">
                  <h3 className="text-xs font-semibold font-display">{t('gen.savedRecipesTitle')}</h3>
                  <form onSubmit={handleSaveRecipeSubmit} className="space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={recipeName}
                        onChange={(e) => {
                          setRecipeName(e.target.value);
                          if (recipeError) setRecipeError(null);
                        }}
                        placeholder={t('gen.recipeNamePlaceholder')}
                        aria-label={t('gen.recipeNameAria')}
                        className="studio-input flex-1 min-w-0 px-2.5 py-1.5 text-xs"
                      />
                      <button type="submit" className="studio-btn text-xs !py-1.5">
                        <Save className="w-3.5 h-3.5" />
                        {t('common.save')}
                      </button>
                    </div>
                    {recipeError && (
                      <p role="alert" className="text-[11px]" style={{ color: 'var(--st-destructive)' }}>
                        {recipeError}
                      </p>
                    )}
                  </form>
                  {savedRecipes.length === 0 ? (
                    <p className="text-[11px] text-[var(--st-muted)]">
                      {t('gen.noRecipes')}
                    </p>
                  ) : (
                    <div className="divide-y divide-[var(--st-border)] border-t border-[var(--st-border)]">
                      {savedRecipes.map((rec) => {
                        const selN = countActiveSelections(rec.config);
                        const confirming = confirmDeleteRecipeId === rec.id;
                        return (
                          <div key={rec.id} className="py-2 flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setConfig(rec.config);
                                handleGenerate(rec.config);
                                onNotify(t('toast.loadedRecipe', { name: rec.name }));
                              }}
                              className="min-w-0 flex-1 text-start bg-transparent border-0 p-0"
                            >
                              <div className="text-xs font-medium truncate">{rec.name}</div>
                              <div className="text-[10.5px] text-[var(--st-muted)] font-mono-num">
                                {selN === 1 ? t('gen.recipeSelectionOne') : t('gen.recipeSelections', { count: selN })} ·{' '}
                                {rec.config.rules.breakAllRules
                                  ? t('gen.recipeRandom')
                                  : t('gen.recipeRulesCount', { count: countActiveRules(rec.config.rules) })}
                              </div>
                            </button>
                            <div className="flex items-center gap-1 shrink-0">
                              {confirming ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onDeleteRecipe(rec.id);
                                      setConfirmDeleteRecipeId(null);
                                    }}
                                    className="studio-btn studio-btn-danger text-[10.5px] !py-1 !px-2"
                                  >
                                    {t('common.delete')}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteRecipeId(null)}
                                    className="studio-btn text-[10.5px] !py-1 !px-2"
                                  >
                                    {t('common.cancel')}
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteRecipeId(rec.id)}
                                  aria-label={t('gen.deleteRecipeAria', { name: rec.name })}
                                  className="p-1.5 text-[var(--st-muted)] hover:text-[var(--st-destructive)] bg-transparent border-0"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* Quick Curated Starting Moods */}
                <section className="space-y-2 pt-4 border-t border-[var(--st-border)]">
                  <h3 className="text-xs font-semibold font-display">{t('gen.curatedMoods')}</h3>
                  <div className="grid grid-cols-2 gap-1.5">
                    {MOOD_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          const masters = slotsToMasters(preset.slots, preset.mode);
                          const synthetic: GeneratedRoll = {
                            ...activeRoll,
                            id: `roll-preset-${preset.id}-${Date.now()}`,
                            name: preset.name,
                            mode: preset.mode,
                            isWild: false,
                            roles: {
                              canvas: masters.masterBg,
                              surface: masters.masterSurface,
                              text: masters.masterText,
                              bubbleIn: masters.masterBubbleIn,
                              bubbleOut: masters.masterBubbleOut,
                              accent: masters.masterAccent,
                              secondary: masters.masterOnline,
                            },
                            masters,
                            studioTokens: mastersToStudioTokens(masters, preset.mode === 'dark', false),
                          };
                          setConfig((p) => ({ ...p, pinnedSeed: preset.seed }));
                          pushRoll(applyRolesToRoll(synthetic, synthetic.roles, config));
                        }}
                        className="p-2 rounded-[var(--st-r-sm)] border border-[var(--st-border)] bg-[var(--st-surface)] hover:bg-[var(--st-elevated)] text-start"
                      >
                        <div className="flex h-3 rounded-[2px] overflow-hidden mb-1.5">
                          {Object.values(preset.slots).map((c, i) => (
                            <span key={i} className="flex-1" style={{ backgroundColor: c }} />
                          ))}
                        </div>
                        <div className="text-[11px] font-medium truncate">{preset.name}</div>
                      </button>
                    ))}
                  </div>
                </section>
              </div>
            )}
          </div>
        </aside>

        {/* Right Pane: Active Roll + Swatches + Stage / Batch / Shortlist + History */}
        <section
          aria-label={t('gen.previewAria')}
          className={`flex-1 min-w-0 flex-col min-h-0 overflow-hidden bg-[var(--st-bg)] ${
            mobilePane === 'preview' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {/* Roll Header Strip */}
          <div className="px-3 sm:px-5 py-2 border-b border-[var(--st-border)] bg-[var(--st-sidebar)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <input
                type="text"
                value={activeRoll.name}
                onChange={(e) => replaceActiveRoll({ ...activeRoll, name: e.target.value })}
                aria-label={t('gen.themeNameAria')}
                className="studio-input px-2.5 py-1 text-xs sm:text-sm font-semibold font-display min-w-0 flex-1 sm:flex-none sm:w-52"
              />
              <div className="hidden md:flex items-center gap-1.5 text-[11px] text-[var(--st-muted)] font-mono-num truncate">
                <span style={activeRoll.isWild ? { color: 'var(--st-warning)' } : undefined}>
                  {activeRoll.isWild ? t('gen.rulesBrokenRandom') : harmonyLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span>{activeRoll.mode === 'dark' ? t('common.dark') : t('common.light')}</span>
                <span aria-hidden="true">·</span>
                <span dir="ltr">{activeRoll.textContrast}:1</span>
              </div>
              <div className="flex sm:hidden items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => handleGenerateBatch(activeRoll)}
                  className="studio-btn text-[11.5px] !p-1.5"
                  aria-label={t('gen.moreLikeThis')}
                  title={t('gen.moreLikeThisTitle')}
                >
                  <GitBranch className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-pressed={isStarred}
                  onClick={() => toggleStar(activeRoll)}
                  aria-label={isStarred ? t('gen.unstarAria') : t('gen.starAria')}
                  className={`studio-btn text-[11.5px] !p-1.5 ${
                    isStarred ? 'border-[var(--st-accent)] text-[var(--st-accent)] bg-[var(--st-accent-soft)]' : ''
                  }`}
                >
                  <Star className={`w-3.5 h-3.5 ${isStarred ? 'fill-current' : ''}`} />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => handleGenerateBatch(activeRoll)}
                className="hidden sm:inline-flex studio-btn text-[11.5px] !py-1 !px-2.5"
                title={t('gen.moreLikeThisTitle')}
              >
                <GitBranch className="w-3.5 h-3.5" />
                {t('gen.moreLikeThis')}
              </button>
              <button
                type="button"
                aria-pressed={isStarred}
                onClick={() => toggleStar(activeRoll)}
                aria-label={isStarred ? t('gen.unstarAria') : t('gen.starAria')}
                className={`hidden sm:inline-flex studio-btn text-[11.5px] !py-1 !px-2 ${
                  isStarred ? 'border-[var(--st-accent)] text-[var(--st-accent)] bg-[var(--st-accent-soft)]' : ''
                }`}
              >
                <Star className={`w-3.5 h-3.5 ${isStarred ? 'fill-current' : ''}`} />
                <span className="hidden xl:inline">{isStarred ? t('common.saved') : t('gen.star')}</span>
              </button>

              <div className="inline-flex w-full sm:w-auto p-0.5 rounded-[var(--st-r-sm)] bg-[var(--st-input)] border border-[var(--st-border)]">
                {(
                  [
                    ['stage', t('gen.stageTabStage')],
                    ['batch', batch.length ? t('gen.stageTabBatchCount', { count: batch.length }) : t('gen.stageTabBatch')],
                    ['shortlist', t('gen.stageTabShortlist', { count: shortlist.length })],
                  ] as [StageTab, string][]
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={stageTab === id}
                    onClick={() => {
                      if (id === 'batch' && batch.length === 0) handleGenerateBatch();
                      else setStageTab(id);
                    }}
                    className={`flex-1 sm:flex-none px-2 py-1 text-[11px] font-medium rounded-[var(--st-r-xs)] whitespace-nowrap ${
                      stageTab === id ? 'bg-[var(--st-elevated)] text-[var(--st-text)]' : 'text-[var(--st-muted)] hover:text-[var(--st-text)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 7 Lockable Role Swatches + Tonal Scale + Nudges */}
          <div className="px-4 sm:px-5 py-2.5 border-b border-[var(--st-border)] bg-[var(--st-surface)] space-y-2 shrink-0">
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
              {ROLE_META.map(({ key, labelKey }) => {
                const label = t(labelKey);
                const hex = activeRoll.roles[key];
                const locked = locks[key];
                const fg = pickReadableText(hex);
                return (
                  <div
                    key={key}
                    className="rounded-[var(--st-r-xs)] border border-[var(--st-border)] overflow-hidden flex flex-col min-w-0"
                  >
                    <div
                      className="relative h-9 w-full overflow-hidden"
                      style={{ backgroundColor: hex, color: fg }}
                    >
                      <ColorPickerPopover
                        compact
                        size="sm"
                        label={t('gen.editRole', { label })}
                        value={hex}
                        recentColors={recentColors}
                        onChange={(nextHex) =>
                          replaceActiveRoll(applyRolesToRoll(activeRoll, { ...activeRoll.roles, [key]: nextHex }, config))
                        }
                        className="!w-full !h-full !p-0 !border-0 !bg-transparent !rounded-none opacity-0"
                      />
                      <button
                        type="button"
                        aria-pressed={locked}
                        aria-label={locked ? t('gen.unlockRole', { label }) : t('gen.lockRole', { label })}
                        title={locked ? t('gen.lockedRoleTitle', { label }) : t('gen.lockRole', { label })}
                        onClick={() => setLocks((prev) => ({ ...prev, [key]: !prev[key] }))}
                        className={`absolute top-1 end-1 p-0.5 rounded-[4px] transition-opacity ${
                          locked ? 'opacity-100 border' : 'opacity-40 hover:opacity-95 border border-transparent'
                        }`}
                        style={{
                          color: fg,
                          backgroundColor: locked ? (fg === '#F4F6FA' ? 'rgba(0,0,0,0.52)' : 'rgba(255,255,255,0.72)') : 'transparent',
                          borderColor: locked ? (fg === '#F4F6FA' ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.3)') : 'transparent',
                        }}
                      >
                        {locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText(hex.toUpperCase(), key, t('gen.roleHexLabel', { label }))}
                      className="px-1.5 py-1 text-start bg-[var(--st-sidebar)] hover:bg-[var(--st-elevated)] border-0 min-w-0"
                      title={t('gen.copyHexTitle', { hex: hex.toUpperCase() })}
                    >
                      <div className="text-[10px] font-medium truncate leading-tight">{label}</div>
                      <div className="text-[9.5px] font-mono-num text-[var(--st-muted)] truncate">
                        {copiedKey === key ? (
                          t('common.copied')
                        ) : (
                          <span dir="ltr" className="inline-block">
                            {hex.toUpperCase()}
                          </span>
                        )}
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Accent Tonal Scale + Nudge strip */}
            <div className="flex flex-wrap items-center gap-2">
              <div
                className="flex h-3.5 w-36 sm:w-44 rounded-[3px] overflow-hidden border border-[var(--st-border)] shrink-0"
                aria-label={t('gen.tonalScaleAria')}
              >
                {tonalScale.map(({ stop, hex }) => (
                  <button
                    key={stop}
                    type="button"
                    title={t('gen.tonalStopTitle', { stop, hex })}
                    aria-label={t('gen.tonalStopAria', { stop })}
                    onClick={() =>
                      replaceActiveRoll(applyRolesToRoll(activeRoll, { ...activeRoll.roles, accent: hex }, config))
                    }
                    className="flex-1 border-0 p-0 hover:opacity-80"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
              <div className="flex items-center gap-1 overflow-x-auto thin-scroll flex-1 min-w-0">
                {NUDGE_BUTTONS.map((btn) => (
                  <button
                    key={btn.action}
                    type="button"
                    onClick={() => handleNudge(btn.action)}
                    className="px-2 py-0.5 text-[10.5px] font-medium rounded-[var(--st-r-xs)] border border-[var(--st-border)] text-[var(--st-muted)] hover:text-[var(--st-text)] hover:bg-[var(--st-elevated)] whitespace-nowrap shrink-0 bg-transparent"
                  >
                    {t(btn.labelKey)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Viewport Content: Stage / Batch / Shortlist */}
          <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
            {stageTab === 'stage' && (
              <div className="stage-canvas relative flex-1 min-w-0 min-h-0 overflow-hidden flex flex-col">
                <AntigravityDots mode={cursorDotsMode} />
                <div className="relative z-10 flex-1 min-h-0 overflow-y-auto thin-scroll p-3 sm:p-4 flex flex-col">
                  {/* Inline stage bar */}
                  <div className="flex items-center justify-between gap-2 mb-2 shrink-0">
                    <div className="hidden lg:inline-flex p-0.5 rounded-[var(--st-r-sm)] bg-[var(--st-sidebar)] border border-[var(--st-border)]">
                      {(
                        [
                          ['mobile', t('common.mobile'), Smartphone],
                          ['desktop', t('common.desktop'), Monitor],
                          ['both', t('common.both'), Layers],
                        ] as const
                      ).map(([id, label, Icon]) => (
                        <button
                          key={id}
                          type="button"
                          aria-pressed={previewMode === id}
                          onClick={() => setPreviewMode(id)}
                          className={`px-2 py-1 text-[11px] font-medium rounded-[var(--st-r-xs)] inline-flex items-center gap-1 whitespace-nowrap ${
                            previewMode === id ? 'bg-[var(--st-elevated)] text-[var(--st-text)]' : 'text-[var(--st-muted)]'
                          }`}
                        >
                          <Icon className="w-3 h-3" />
                          {label}
                        </button>
                      ))}
                    </div>
                    <span className="text-[11px] text-[var(--st-muted)] lg:hidden">
                      {activeRoll.isWild ? (
                        t('gen.rulesBrokenRandom')
                      ) : (
                        <>
                          {harmonyLabel} · <span dir="ltr">{activeRoll.textContrast}:1</span>
                        </>
                      )}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="hidden xl:inline text-[11px] text-[var(--st-muted)]">
                        {t('gen.pressSpace')}
                      </span>
                      <select
                        aria-label={t('gen.scenarioAria')}
                        value={scenario}
                        onChange={(e) => setScenario(e.target.value as PreviewScenario)}
                        className="studio-input px-2 py-1 text-[11px]"
                      >
                        <option value="chat">{t('toolbar.scenarioChat')}</option>
                        <option value="group">{t('toolbar.scenarioGroup')}</option>
                        <option value="media">{t('toolbar.scenarioMedia')}</option>
                        <option value="empty">{t('toolbar.scenarioEmpty')}</option>
                      </select>
                    </div>
                  </div>

                  {(target === 'studio' || target === 'both') && <StudioMiniStrip roll={activeRoll} />}

                  <div className="flex-1 min-h-0 flex items-stretch justify-center">
                    <TelegramPreview
                      palette={derivedPalette}
                      wallpaper={config.pairWallpaper ? activeRoll.wallpaper : currentWallpaper}
                      themeName={activeRoll.name}
                      viewMode={isMobileViewport ? 'mobile' : previewMode}
                      scenario={scenario}
                      zoom={isMobileViewport ? 86 : previewMode === 'both' ? 72 : previewMode === 'desktop' ? 78 : target === 'telegram' ? 78 : 66}
                      inspectMode={false}
                      colorBlind="none"
                    />
                  </div>
                </div>
              </div>
            )}

            {stageTab === 'batch' && (
              <div className="flex-1 min-h-0 overflow-y-auto thin-scroll p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <p className="text-xs text-[var(--st-muted)]">
                    {t('gen.batchHint')}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleGenerateBatch()}
                    className="studio-btn text-xs !py-1 !px-2.5 shrink-0"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    {t('gen.rollMore')}
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5" data-testid="generator-batch-grid">
                  {batch.map((item, idx) => (
                    <GeneratorMiniCard
                      key={`${item.id}-${idx}`}
                      roll={item}
                      isActive={activeRoll.code === item.code}
                      isStarred={shortlist.some((s) => s.id === item.id || s.code === item.code)}
                      onSelect={() => {
                        pushRoll(item);
                        setStageTab('stage');
                      }}
                      onToggleStar={() => toggleStar(item)}
                      onMoreLikeThis={() => handleGenerateBatch(item)}
                      onCopyCode={() => copyText(item.code, item.id, t('gen.recipeCodeLabel'))}
                    />
                  ))}
                </div>
              </div>
            )}

            {stageTab === 'shortlist' && (
              <div className="flex-1 min-h-0 overflow-y-auto thin-scroll p-4 sm:p-5">
                {shortlist.length === 0 ? (
                  <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center gap-2.5 px-6">
                    <p className="text-sm font-semibold font-display">{t('gen.shortlistEmptyTitle')}</p>
                    <p className="text-xs text-[var(--st-muted)] max-w-sm">
                      {t('gen.shortlistEmptyDesc')}
                    </p>
                    <button
                      type="button"
                      onClick={() => toggleStar(activeRoll)}
                      className="studio-btn text-xs !py-1.5 mt-1"
                    >
                      <Star className="w-3.5 h-3.5" />
                      {t('gen.starCurrent')}
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5" data-testid="generator-shortlist-grid">
                    {shortlist.map((item, idx) => (
                      <GeneratorMiniCard
                        key={`${item.id}-${idx}`}
                        roll={item}
                        isActive={activeRoll.code === item.code}
                        isStarred
                        onSelect={() => {
                          pushRoll(item);
                          setStageTab('stage');
                        }}
                        onToggleStar={() => toggleStar(item)}
                        onMoreLikeThis={() => handleGenerateBatch(item)}
                        onCopyCode={() => copyText(item.code, item.id, t('gen.recipeCodeLabel'))}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Bottom Roll History Filmstrip */}
          <div className="px-4 py-1.5 border-t border-[var(--st-border)] bg-[var(--st-sidebar)] flex items-center gap-2 shrink-0 overflow-x-auto thin-scroll">
            <span className="text-[10.5px] text-[var(--st-muted)] whitespace-nowrap shrink-0">{t('gen.history')}</span>
            <div className="flex items-center gap-1.5">
              {history.map((item, idx) => {
                const current = idx === historyIdx;
                const colors = [item.roles.canvas, item.roles.surface, item.roles.bubbleOut, item.roles.accent, item.roles.secondary];
                return (
                  <button
                    key={`${item.id}-${idx}`}
                    type="button"
                    onClick={() => setHistoryIdx(idx)}
                    aria-label={t('gen.jumpRollAria', { index: idx + 1, name: item.name })}
                    aria-current={current ? 'true' : undefined}
                    title={`#${idx + 1} · ${item.name}`}
                    className={`w-11 h-5 rounded-[3px] overflow-hidden flex border p-0 shrink-0 transition-opacity ${
                      current ? 'border-[var(--st-accent)] opacity-100 ring-1 ring-[var(--st-accent)]' : 'border-[var(--st-border)] opacity-70 hover:opacity-100'
                    }`}
                  >
                    {colors.map((c, i) => (
                      <span key={i} className="flex-1 h-full" style={{ backgroundColor: c }} />
                    ))}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Apply Footer */}
          <div className="px-4 sm:px-5 py-2.5 border-t border-[var(--st-border)] bg-[var(--st-sidebar)] flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="text-[11px] text-[var(--st-muted)] truncate hidden sm:block">
              {t('gen.targetLabel')}{' '}
              <span className="text-[var(--st-text)] font-medium">
                {target === 'both' ? t('gen.scopeBoth') : target === 'studio' ? t('gen.scopeStudio') : t('gen.scopeTelegram')}
              </span>
              {target !== 'studio' && config.pairWallpaper && ` ${t('gen.includesWallpaper')}`}
            </div>
            <div className="flex items-center gap-1.5 ms-auto">
              {(target === 'studio' || target === 'both') && (
                <button
                  type="button"
                  aria-pressed={liveStudioPreview}
                  onClick={() => {
                    const next = !liveStudioPreview;
                    setLiveStudioPreview(next);
                    if (!next) onPreviewStudioTheme(null);
                    else onPreviewStudioTheme(makeStudioTheme(activeRoll));
                  }}
                  className={`studio-btn text-xs !py-1.5 ${
                    liveStudioPreview ? 'border-[var(--st-accent)] text-[var(--st-accent)] bg-[var(--st-accent-soft)]' : ''
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  {liveStudioPreview ? t('common.stop') : (
                    <>
                      {t('common.preview')}<span className="hidden sm:inline"> {t('gen.previewStudio')}</span>
                    </>
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setLiveStudioPreview(false);
                  onApplyRoll(activeRoll, target, false, config.pairWallpaper);
                }}
                className="studio-btn text-xs !py-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                {t('common.apply')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setLiveStudioPreview(false);
                  onApplyRoll(activeRoll, target, true, config.pairWallpaper);
                }}
                className="studio-btn text-xs !py-1.5 border-[var(--st-accent)] text-[var(--st-accent)]"
              >
                <Save className="w-3.5 h-3.5" />
                {t('common.applyAndSave')}
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
