/**
 * Full Studio Theme & Eye-Comfort Manager:
 * Browse Slate Dark/Light + all 34 imported mh3nj-themes + custom themes,
 * with Add, Edit, Delete, Preview, Apply, Save, Apply & Save, Import VS Code JSON,
 * Visibility/Comfort sliders, and reactive logo controls.
 */

import {
  Check,
  Copy,
  Eye,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Search,
  Send,
  SlidersHorizontal,
  Trash2,
  Upload,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { contrastRatio } from '../lib/color';
import { parseVscodeThemeJson } from '../lib/exportExtra';
import {
  createStudioThemeDraft,
  DEFAULT_VISIBILITY_PREFS,
  STUDIO_TOKEN_DEFS,
} from '../lib/studioThemes';
import type {
  CursorDotsMode,
  HexColor,
  LogoColorMode,
  LogoDisplayMode,
  Masters,
  StudioTheme,
  StudioThemeTokens,
  UiDensity,
  UiRadiusScale,
  VisibilityPrefs,
} from '../lib/types';
import { useI18n } from '../lib/i18n';
import { ColorPickerPopover } from './ColorPickerPopover';
import { SlateLogo } from './SlateLogo';

interface StudioThemesViewProps {
  builtInThemes: StudioTheme[];
  customThemes: StudioTheme[];
  activeTheme: StudioTheme;
  previewTheme: StudioTheme | null;
  visibility: VisibilityPrefs;
  recentColors: HexColor[];
  onPreviewTheme: (theme: StudioTheme | null) => void;
  onApplyTheme: (theme: StudioTheme) => void;
  onSaveTheme: (draft: StudioTheme) => { ok: true; saved: StudioTheme } | { ok: false; error: string };
  onApplyAndSaveTheme: (draft: StudioTheme) => { ok: true; saved: StudioTheme } | { ok: false; error: string };
  onDeleteTheme: (id: string) => void;
  onUpdateVisibility: (prefs: VisibilityPrefs) => void;
  onSendToTelegram: (name: string, masters: Masters) => void;
}

type FilterMode = 'all' | 'dark' | 'light' | 'custom';
type InspectorTab = 'editor' | 'visibility';

function ThemeMiniPreview({ theme }: { theme: StudioTheme }) {
  const t = theme.tokens;
  return (
    <div
      className="h-24 w-full rounded-t-[var(--st-r-sm)] overflow-hidden flex border-b"
      style={{ backgroundColor: t.bg, borderColor: t.border }}
      aria-hidden="true"
    >
      {/* Mini sidebar */}
      <div
        className="w-[34%] p-2 flex flex-col justify-between border-e"
        style={{ backgroundColor: t.sidebar, borderColor: t.border }}
      >
        <div className="flex items-center gap-1.5">
          <SlateLogo variant="mark" height={12} markColor={t.logoMark || t.accent} />
          <span className="h-1.5 w-10 rounded-full" style={{ backgroundColor: t.logoType || t.text, opacity: 0.85 }} />
        </div>
        <div className="space-y-1.5">
          <div className="h-2 w-full rounded-[2px]" style={{ backgroundColor: t.elevated }} />
          <div className="h-2 w-4/5 rounded-[2px]" style={{ backgroundColor: t.surface }} />
          <div className="h-2 w-3/5 rounded-[2px]" style={{ backgroundColor: t.surface }} />
        </div>
      </div>
      {/* Mini stage */}
      <div className="flex-1 p-2.5 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="h-1.5 w-16 rounded-full" style={{ backgroundColor: t.textMuted, opacity: 0.55 }} />
          <span className="h-3.5 w-10 rounded-[3px]" style={{ backgroundColor: t.accent }} />
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <div
            className="h-9 rounded-[4px] border p-1.5 space-y-1"
            style={{ backgroundColor: t.surface, borderColor: t.border }}
          >
            <div className="h-1.5 w-3/4 rounded-full" style={{ backgroundColor: t.text, opacity: 0.85 }} />
            <div className="h-1.5 w-1/2 rounded-full" style={{ backgroundColor: t.textMuted, opacity: 0.6 }} />
          </div>
          <div
            className="h-9 rounded-[4px] border p-1.5 flex items-end gap-1"
            style={{ backgroundColor: t.surface, borderColor: t.border }}
          >
            <span className="h-2.5 flex-1 rounded-[2px]" style={{ backgroundColor: t.positive }} />
            <span className="h-2.5 flex-1 rounded-[2px]" style={{ backgroundColor: t.warning }} />
            <span className="h-2.5 flex-1 rounded-[2px]" style={{ backgroundColor: t.destructive }} />
          </div>
        </div>
      </div>
    </div>
  );
}

export function StudioThemesView({
  builtInThemes,
  customThemes,
  activeTheme,
  previewTheme,
  visibility,
  recentColors,
  onPreviewTheme,
  onApplyTheme,
  onSaveTheme,
  onApplyAndSaveTheme,
  onDeleteTheme,
  onUpdateVisibility,
  onSendToTelegram,
}: StudioThemesViewProps) {
  const { t, tOpt, tMsg } = useI18n();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterMode>('all');
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('editor');
  const [draft, setDraft] = useState<StudioTheme>(() => ({ ...activeTheme, tokens: { ...activeTheme.tokens } }));
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [svgError, setSvgError] = useState<string | null>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const svgRef = useRef<HTMLInputElement>(null);

  const allThemes = useMemo(() => [...customThemes, ...builtInThemes], [customThemes, builtInThemes]);

  const filteredThemes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allThemes.filter((item) => {
      if (filter === 'custom' && item.builtIn) return false;
      if (filter === 'dark' && item.mode !== 'dark') return false;
      if (filter === 'light' && item.mode !== 'light') return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.family.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.source.toLowerCase().includes(q)
      );
    });
  }, [allThemes, filter, query]);

  const isPreviewingDraft = previewTheme?.id === draft.id && previewTheme === draft;
  const isEditingExistingCustom = !draft.builtIn && customThemes.some((item) => item.id === draft.id);

  const notify = (msg: string) => {
    setSaveNotice(msg);
    setSaveError(null);
    window.setTimeout(() => setSaveNotice((prev) => (prev === msg ? null : prev)), 2200);
  };

  const openForEdit = (theme: StudioTheme) => {
    setSaveError(null);
    setSaveNotice(null);
    setInspectorTab('editor');
    if (theme.builtIn) {
      setDraft(createStudioThemeDraft(theme, t('common.customSuffix', { name: theme.name })));
    } else {
      setDraft({ ...theme, tokens: { ...theme.tokens } });
    }
  };

  const handleAddNew = () => {
    setSaveError(null);
    setSaveNotice(null);
    setInspectorTab('editor');
    const created = createStudioThemeDraft(activeTheme, '');
    setDraft(created);
    onPreviewTheme(created);
  };

  const updateDraftToken = (key: keyof StudioThemeTokens, hex: HexColor) => {
    setDraft((prev) => {
      const next: StudioTheme = {
        ...prev,
        builtIn: false,
        source: 'custom',
        tokens: { ...prev.tokens, [key]: hex },
      };
      if (previewTheme && (previewTheme.id === prev.id || previewTheme === prev)) {
        onPreviewTheme(next);
      }
      return next;
    });
  };

  const handleSave = () => {
    const res = onSaveTheme(draft);
    if (!res.ok) {
      setSaveError(tMsg(res.error));
      return;
    }
    setDraft(res.saved);
    notify(t('toast.savedStudio', { name: res.saved.name }));
  };

  const handleApplyAndSave = () => {
    const res = onApplyAndSaveTheme(draft);
    if (!res.ok) {
      setSaveError(tMsg(res.error));
      return;
    }
    setDraft(res.saved);
    notify(t('toast.appliedSavedStudio', { name: res.saved.name }));
  };

  const handleImportVscode = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportError(null);
    try {
      const text = await file.text();
      const baseName = file.name.replace(/\.json$/i, '');
      const { studioTheme } = parseVscodeThemeJson(text, baseName);
      setDraft(studioTheme);
      setInspectorTab('editor');
      onPreviewTheme(studioTheme);
      notify(t('toast.loadedVscode', { name: studioTheme.name }));
    } catch {
      setImportError(t('studio.errVscode'));
    }
  };

  const handleUploadCustomSvg = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setSvgError(null);
    try {
      const text = await file.text();
      const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
      const svg = doc.querySelector('svg');
      if (!svg) throw new Error(t('studio.errSvgRoot'));
      const pathEls = Array.from(svg.querySelectorAll('path'));
      const paths = pathEls.map((p) => p.getAttribute('d') || '').filter((d) => d.trim().length > 0);
      if (paths.length === 0) {
        throw new Error(t('studio.errSvgPath'));
      }
      const viewBox =
        svg.getAttribute('viewBox') ||
        `0 0 ${parseFloat(svg.getAttribute('width') || '100') || 100} ${parseFloat(svg.getAttribute('height') || '100') || 100}`;
      onUpdateVisibility({ ...visibility, customLogoSvg: { viewBox, paths: paths.slice(0, 24) } });
    } catch (err) {
      setSvgError(err instanceof Error ? err.message : t('studio.errSvgParse'));
    }
  };

  const textContrast = contrastRatio(draft.tokens.text, draft.tokens.surface);
  const mutedContrast = contrastRatio(draft.tokens.textMuted, draft.tokens.surface);
  const accentContrast = contrastRatio(draft.tokens.accent, draft.tokens.bg);

  return (
    <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
      {/* Left/Main Browser */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
        <div className="p-4 sm:px-6 border-b border-[var(--st-border)] bg-[var(--st-sidebar)] space-y-3 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-lg font-bold tracking-tight">{t('studio.title')}</h1>
              <p className="text-xs text-[var(--st-muted)] mt-0.5">
                {t('studio.subtitle', { count: allThemes.length })}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input ref={importRef} type="file" accept=".json,application/json" onChange={handleImportVscode} className="hidden" />
              <button type="button" onClick={() => importRef.current?.click()} className="studio-btn text-xs">
                <Upload className="w-3.5 h-3.5" />
                {t('studio.importJson')}
              </button>
              <button type="button" onClick={handleAddNew} className="studio-btn studio-btn-primary text-xs">
                <Plus className="w-3.5 h-3.5" />
                {t('studio.addTheme')}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="w-3.5 h-3.5 text-[var(--st-muted)] absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('studio.searchPlaceholder')}
                aria-label={t('studio.searchAria')}
                className="studio-input w-full ps-8 pe-2.5 py-1.5 text-xs"
              />
            </div>
            <div
              role="tablist"
              aria-label={t('studio.filterAria')}
              className="inline-flex p-0.5 rounded-[var(--st-r-sm)] bg-[var(--st-input)] border border-[var(--st-border)]"
            >
              {(
                [
                  ['all', t('studio.filterAll', { count: allThemes.length })],
                  ['dark', t('common.dark')],
                  ['light', t('common.light')],
                  ['custom', t('studio.filterCustom', { count: customThemes.length })],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  role="tab"
                  type="button"
                  aria-selected={filter === id}
                  onClick={() => setFilter(id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-[var(--st-r-xs)] whitespace-nowrap ${
                    filter === id ? 'bg-[var(--st-elevated)] text-[var(--st-text)]' : 'text-[var(--st-muted)] hover:text-[var(--st-text)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          {importError && (
            <p className="text-xs" style={{ color: 'var(--st-destructive)' }}>
              {importError}
            </p>
          )}
        </div>

        {/* Theme Grid */}
        <div className="flex-1 overflow-y-auto thin-scroll p-4 sm:p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredThemes.map((theme) => {
              const isActive = activeTheme.id === theme.id;
              const isPreviewed = previewTheme?.id === theme.id;
              const confirming = confirmDeleteId === theme.id;
              const familyLabel =
                theme.family === 'Generated'
                  ? t('studio.familyGenerated')
                  : theme.family === 'Custom'
                    ? t('studio.familyCustom')
                    : theme.family;
              const sourceLabel =
                theme.source === 'mh3nj-themes'
                  ? t('studio.sourceMh3nj')
                  : theme.source === 'slate'
                    ? t('studio.sourceSlate')
                    : t('studio.sourceCustom');

              return (
                <article
                  key={theme.id}
                  className="rounded-[var(--st-r-md)] border bg-[var(--st-surface)] flex flex-col transition-colors"
                  style={{
                    borderColor: isActive || isPreviewed ? 'var(--st-accent)' : 'var(--st-border)',
                  }}
                >
                  <ThemeMiniPreview theme={theme} />
                  <div className="p-3.5 flex-1 flex flex-col gap-2">
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <h2 className="font-display text-sm font-semibold truncate">{theme.name}</h2>
                        {isActive && (
                          <span className="text-[11px] font-medium shrink-0" style={{ color: 'var(--st-accent)' }}>
                            {t('common.active')}
                          </span>
                        )}
                        {!isActive && isPreviewed && (
                          <span className="text-[11px] font-medium shrink-0" style={{ color: 'var(--st-warning)' }}>
                            {t('common.previewing')}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[var(--st-muted)] mt-0.5">
                        {familyLabel} · {theme.mode === 'dark' ? t('common.dark') : t('common.light')} · {sourceLabel}
                      </p>
                      <p className="text-xs text-[var(--st-muted)] mt-1.5 line-clamp-2 leading-relaxed">
                        {theme.description}
                      </p>
                    </div>

                    {confirming ? (
                      <div className="mt-auto pt-2 border-t border-[var(--st-border)] flex items-center justify-between gap-2">
                        <span className="text-[11.5px]" style={{ color: 'var(--st-destructive)' }}>
                          {t('studio.deleteConfirm')}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="studio-btn text-[11px] !py-1 !px-2"
                          >
                            {t('common.cancel')}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteTheme(theme.id);
                              setConfirmDeleteId(null);
                              if (draft.id === theme.id) setDraft(activeTheme);
                            }}
                            className="studio-btn studio-btn-danger text-[11px] !py-1 !px-2"
                          >
                            {t('common.confirmDelete')}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-auto pt-2 border-t border-[var(--st-border)] flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onPreviewTheme(isPreviewed ? null : theme)}
                          aria-label={
                            isPreviewed
                              ? t('studio.stopPreviewAria', { name: theme.name })
                              : t('studio.previewAria', { name: theme.name })
                          }
                          className={`studio-btn text-[11px] !py-1 !px-2 ${
                            isPreviewed ? 'border-[var(--st-accent)] text-[var(--st-accent)]' : ''
                          }`}
                        >
                          <Eye className="w-3 h-3" />
                          {isPreviewed ? t('common.stop') : t('common.preview')}
                        </button>
                        <button
                          type="button"
                          onClick={() => onApplyTheme(theme)}
                          aria-label={t('studio.applyAria', { name: theme.name })}
                          className={`studio-btn text-[11px] !py-1 !px-2.5 ${
                            isActive
                              ? 'border-[var(--st-accent)] bg-[var(--st-accent-soft)] text-[var(--st-text)] font-semibold'
                              : 'hover:border-[var(--st-accent)]'
                          }`}
                        >
                          {isActive && <Check className="w-3 h-3" />}
                          {isActive ? t('common.applied') : t('common.apply')}
                        </button>
                        <button
                          type="button"
                          onClick={() => openForEdit(theme)}
                          aria-label={t('studio.editAria', { name: theme.name })}
                          className="studio-btn text-[11px] !py-1 !px-2"
                          title={theme.builtIn ? t('studio.editBuiltInTitle') : t('studio.editCustomTitle')}
                        >
                          <Pencil className="w-3 h-3" />
                          {t('common.edit')}
                        </button>
                        {theme.telegramMasters && (
                          <button
                            type="button"
                            onClick={() => onSendToTelegram(theme.name, theme.telegramMasters!)}
                            aria-label={t('studio.toChatAria', { name: theme.name })}
                            title={t('studio.toChatTitle')}
                            className="studio-btn text-[11px] !py-1 !px-2 ms-auto"
                          >
                            <Send className="w-3 h-3" />
                            {t('studio.toChat')}
                          </button>
                        )}
                        {!theme.builtIn && (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(theme.id)}
                            aria-label={t('studio.deleteAria', { name: theme.name })}
                            className="studio-btn studio-btn-danger text-[11px] !py-1 !px-2"
                            title={t('studio.deleteTitle')}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {filteredThemes.length === 0 && (
            <div className="py-16 text-center space-y-2">
              <p className="text-sm font-medium">{t('studio.emptyTitle')}</p>
              <p className="text-xs text-[var(--st-muted)]">
                {t('studio.emptyDesc')}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Right Studio Editor & Visibility Panel */}
      <aside
        aria-label={t('studio.inspectorAria')}
        className="w-full lg:w-[348px] xl:w-[372px] border-t lg:border-t-0 lg:border-s border-[var(--st-border)] bg-[var(--st-sidebar)] flex flex-col min-h-0 shrink-0 max-h-[55vh] lg:max-h-none"
      >
        <div className="p-3 border-b border-[var(--st-border)] shrink-0">
          <div
            role="tablist"
            aria-label={t('studio.inspectorTabsAria')}
            className="grid grid-cols-2 gap-1 p-1 rounded-[var(--st-r-sm)] bg-[var(--st-input)] border border-[var(--st-border)]"
          >
            <button
              role="tab"
              type="button"
              aria-selected={inspectorTab === 'editor'}
              onClick={() => setInspectorTab('editor')}
              className={`px-2 py-1.5 text-xs font-medium rounded-[var(--st-r-xs)] inline-flex items-center justify-center gap-1.5 ${
                inspectorTab === 'editor' ? 'bg-[var(--st-elevated)] text-[var(--st-text)]' : 'text-[var(--st-muted)]'
              }`}
            >
              <Pencil className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t('studio.tabEditor')}</span>
            </button>
            <button
              role="tab"
              type="button"
              aria-selected={inspectorTab === 'visibility'}
              onClick={() => setInspectorTab('visibility')}
              className={`px-2 py-1.5 text-xs font-medium rounded-[var(--st-r-xs)] inline-flex items-center justify-center gap-1.5 ${
                inspectorTab === 'visibility' ? 'bg-[var(--st-elevated)] text-[var(--st-text)]' : 'text-[var(--st-muted)]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t('studio.tabVisibility')}</span>
            </button>
          </div>
        </div>

        {inspectorTab === 'editor' ? (
          <>
            <div className="flex-1 overflow-y-auto thin-scroll p-3.5 space-y-4">
              <div className="space-y-2.5">
                <label className="block space-y-1">
                  <span className="text-[11px] font-medium text-[var(--st-muted)]">{t('studio.themeName')}</span>
                  <input
                    type="text"
                    value={draft.name}
                    onChange={(e) => {
                      setSaveError(null);
                      setDraft((prev) => ({ ...prev, name: e.target.value }));
                    }}
                    placeholder={t('studio.themeNamePlaceholder')}
                    className="studio-input w-full px-2.5 py-1.5 text-xs"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] font-medium text-[var(--st-muted)]">{t('studio.notes')}</span>
                  <input
                    type="text"
                    value={draft.description}
                    onChange={(e) => setDraft((prev) => ({ ...prev, description: e.target.value }))}
                    placeholder={t('studio.notesPlaceholder')}
                    className="studio-input w-full px-2.5 py-1.5 text-xs"
                  />
                </label>
                {draft.builtIn && (
                  <p className="text-[11px] text-[var(--st-muted)]">
                    {t('studio.builtInNote')}
                  </p>
                )}
              </div>

              {/* Live Contrast Strip */}
              <div className="grid grid-cols-3 gap-2 py-2 border-y border-[var(--st-border)] text-[11px]">
                <div>
                  <div className="text-[var(--st-muted)]">{t('studio.contrastBody')}</div>
                  <div dir="ltr" className="font-mono-num font-semibold" style={{ color: textContrast >= 4.5 ? 'var(--st-positive)' : 'var(--st-destructive)' }}>
                    {textContrast.toFixed(1)}:1
                  </div>
                </div>
                <div>
                  <div className="text-[var(--st-muted)]">{t('studio.contrastMuted')}</div>
                  <div dir="ltr" className="font-mono-num font-semibold" style={{ color: mutedContrast >= 4.5 ? 'var(--st-positive)' : mutedContrast >= 3 ? 'var(--st-warning)' : 'var(--st-destructive)' }}>
                    {mutedContrast.toFixed(1)}:1
                  </div>
                </div>
                <div>
                  <div className="text-[var(--st-muted)]">{t('studio.contrastAccent')}</div>
                  <div dir="ltr" className="font-mono-num font-semibold" style={{ color: accentContrast >= 3 ? 'var(--st-positive)' : 'var(--st-warning)' }}>
                    {accentContrast.toFixed(1)}:1
                  </div>
                </div>
              </div>

              {/* Token pickers grouped */}
              {(['Surfaces', 'Text', 'Brand', 'Semantic'] as const).map((group) => (
                <section key={group} className="space-y-1.5">
                  <h3 className="text-xs font-semibold font-display text-[var(--st-muted)]">{tOpt('sg', group, group)}</h3>
                  <div className="space-y-1">
                    {STUDIO_TOKEN_DEFS.filter((d) => d.group === group).map((def) => {
                      const label = tOpt('st', def.key, def.label);
                      return (
                        <div key={def.key} className="flex items-center justify-between gap-2 py-0.5">
                          <span className="text-xs truncate">{label}</span>
                          <ColorPickerPopover
                            size="sm"
                            label={label}
                            value={draft.tokens[def.key]}
                            recentColors={recentColors}
                            contrastAgainst={
                              def.key === 'text' || def.key === 'textMuted' ? draft.tokens.surface : undefined
                            }
                            onChange={(hex) => updateDraftToken(def.key, hex)}
                          />
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>

            {/* Editor Action Footer */}
            <div className="p-3 border-t border-[var(--st-border)] space-y-2 shrink-0">
              {saveError && (
                <p role="alert" className="text-[11px]" style={{ color: 'var(--st-destructive)' }}>
                  {saveError}
                </p>
              )}
              {saveNotice && (
                <p role="status" className="text-[11px]" style={{ color: 'var(--st-positive)' }}>
                  {saveNotice}
                </p>
              )}
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onPreviewTheme(isPreviewingDraft ? null : draft)}
                  className={`studio-btn text-xs !py-1.5 ${
                    isPreviewingDraft ? 'border-[var(--st-accent)] text-[var(--st-accent)] bg-[var(--st-accent-soft)]' : ''
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  {isPreviewingDraft ? t('common.stopPreview') : t('common.preview')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onApplyTheme(draft);
                    notify(t('toast.appliedSession', { name: draft.name || t('studio.draftFallback') }));
                  }}
                  className="studio-btn text-xs !py-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  {t('common.apply')}
                </button>
                <button type="button" onClick={handleSave} className="studio-btn text-xs !py-1.5">
                  <Save className="w-3.5 h-3.5" />
                  {t('common.save')}
                </button>
                <button type="button" onClick={handleApplyAndSave} className="studio-btn studio-btn-primary text-xs !py-1.5">
                  <Save className="w-3.5 h-3.5" />
                  {t('common.applyAndSave')}
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    const dup = createStudioThemeDraft(
                      draft,
                      t('common.copySuffix', { name: draft.name || t('studio.themeFallback') }),
                    );
                    setDraft(dup);
                  }}
                  className="text-[11px] text-[var(--st-muted)] hover:text-[var(--st-text)] inline-flex items-center gap-1"
                >
                  <Copy className="w-3 h-3" /> {t('common.duplicate')}
                </button>
                {isEditingExistingCustom && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteTheme(draft.id);
                      setDraft(activeTheme);
                    }}
                    className="text-[11px] inline-flex items-center gap-1"
                    style={{ color: 'var(--st-destructive)' }}
                  >
                    <Trash2 className="w-3 h-3" /> {t('studio.deleteTheme')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onPreviewTheme(null);
                    setDraft({ ...activeTheme, tokens: { ...activeTheme.tokens } });
                    setSaveError(null);
                  }}
                  className="text-[11px] text-[var(--st-muted)] hover:text-[var(--st-text)] inline-flex items-center gap-1 ms-auto"
                >
                  <RotateCcw className="w-3 h-3" /> {t('studio.resetDraft')}
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 overflow-y-auto thin-scroll p-3.5 space-y-4">
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold font-display">{t('studio.eyeComfort')}</h3>
                <button
                  type="button"
                  onClick={() => onUpdateVisibility({ ...DEFAULT_VISIBILITY_PREFS, customLogoSvg: visibility.customLogoSvg })}
                  className="text-[11px] text-[var(--st-muted)] hover:text-[var(--st-text)] inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" /> {t('common.reset')}
                </button>
              </div>

              {(
                [
                  ['fontScale', t('studio.fontScale'), 90, 120, '%'],
                  ['contrastBoost', t('studio.contrastBoost'), 100, 125, '%'],
                  ['saturation', t('studio.chromeSat'), 0, 130, '%'],
                  ['warmth', t('studio.warmTint'), 0, 25, ''],
                ] as const
              ).map(([field, label, min, max, unit]) => (
                <label key={field} className="block space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[var(--st-muted)]">{label}</span>
                    <span className="font-mono-num" dir="ltr">
                      {visibility[field]}
                      {unit}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={min}
                    max={max}
                    value={visibility[field]}
                    onChange={(e) => onUpdateVisibility({ ...visibility, [field]: Number(e.target.value) })}
                    className="studio-range"
                  />
                </label>
              ))}

              <div className="space-y-1">
                <span className="text-[11px] text-[var(--st-muted)]">{t('studio.density')}</span>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      ['compact', t('studio.densityCompact')],
                      ['comfortable', t('studio.densityComfortable')],
                      ['spacious', t('studio.densitySpacious')],
                    ] as [UiDensity, string][]
                  ).map(([d, label]) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => onUpdateVisibility({ ...visibility, density: d })}
                      className={`px-2 py-1.5 text-[11px] font-medium rounded-[var(--st-r-xs)] border truncate ${
                        visibility.density === d
                          ? 'border-[var(--st-accent)] bg-[var(--st-accent-soft)]'
                          : 'border-[var(--st-border)] text-[var(--st-muted)]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] text-[var(--st-muted)]">{t('studio.radius')}</span>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      ['sharp', t('studio.radiusSharp')],
                      ['balanced', t('studio.radiusBalanced')],
                      ['soft', t('studio.radiusSoft')],
                    ] as [UiRadiusScale, string][]
                  ).map(([r, label]) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => onUpdateVisibility({ ...visibility, radius: r })}
                      className={`px-2 py-1.5 text-[11px] font-medium rounded-[var(--st-r-xs)] border truncate ${
                        visibility.radius === r
                          ? 'border-[var(--st-accent)] bg-[var(--st-accent-soft)]'
                          : 'border-[var(--st-border)] text-[var(--st-muted)]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] text-[var(--st-muted)]">{t('studio.cursorDots')}</span>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      ['auto', t('studio.cursorDotsAuto')],
                      ['on', t('studio.cursorDotsOn')],
                      ['off', t('studio.cursorDotsOff')],
                    ] as [CursorDotsMode, string][]
                  ).map(([m, label]) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => onUpdateVisibility({ ...visibility, cursorDots: m })}
                      className={`px-2 py-1.5 text-[11px] font-medium rounded-[var(--st-r-xs)] border truncate ${
                        visibility.cursorDots === m
                          ? 'border-[var(--st-accent)] bg-[var(--st-accent-soft)]'
                          : 'border-[var(--st-border)] text-[var(--st-muted)]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] leading-relaxed text-[var(--st-muted)]">{t('studio.cursorDotsHint')}</p>
              </div>
            </section>

            <section className="space-y-3 pt-3 border-t border-[var(--st-border)]">
              <h3 className="text-xs font-semibold font-display">{t('studio.reactiveLogo')}</h3>
              <div className="p-4 rounded-[var(--st-r-sm)] border border-[var(--st-border)] bg-[var(--st-surface)] flex items-center justify-center">
                <SlateLogo
                  variant={visibility.logoDisplay}
                  height={28}
                  customSvg={visibility.customLogoSvg}
                />
              </div>

              <div className="space-y-1">
                <span className="text-[11px] text-[var(--st-muted)]">{t('studio.headerLockup')}</span>
                <div className="grid grid-cols-2 gap-1">
                  {(
                    [
                      ['lockup', t('studio.logoLockup')],
                      ['mark', t('studio.logoMark')],
                    ] as [LogoDisplayMode, string][]
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onUpdateVisibility({ ...visibility, logoDisplay: id })}
                      className={`px-2 py-1.5 text-[11px] font-medium rounded-[var(--st-r-xs)] border ${
                        visibility.logoDisplay === id
                          ? 'border-[var(--st-accent)] bg-[var(--st-accent-soft)]'
                          : 'border-[var(--st-border)] text-[var(--st-muted)]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] text-[var(--st-muted)]">{t('studio.logoReactivity')}</span>
                <div className="grid grid-cols-2 gap-1">
                  {(
                    [
                      ['theme', t('studio.logoModeTheme')],
                      ['telegram', t('studio.logoModeTelegram')],
                      ['mono', t('studio.logoModeMono')],
                      ['custom', t('studio.logoModeCustom')],
                    ] as [LogoColorMode, string][]
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onUpdateVisibility({ ...visibility, logoColorMode: id })}
                      className={`px-2 py-1.5 text-[11px] font-medium rounded-[var(--st-r-xs)] border ${
                        visibility.logoColorMode === id
                          ? 'border-[var(--st-accent)] bg-[var(--st-accent-soft)]'
                          : 'border-[var(--st-border)] text-[var(--st-muted)]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {visibility.logoColorMode === 'custom' && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs">{t('studio.customMarkColor')}</span>
                    <ColorPickerPopover
                      size="sm"
                      label={t('studio.customMarkLabel')}
                      value={visibility.customLogoMark}
                      recentColors={recentColors}
                      onChange={(customLogoMark) => onUpdateVisibility({ ...visibility, customLogoMark })}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs">{t('studio.customTypeColor')}</span>
                    <ColorPickerPopover
                      size="sm"
                      label={t('studio.customTypeLabel')}
                      value={visibility.customLogoType}
                      recentColors={recentColors}
                      onChange={(customLogoType) => onUpdateVisibility({ ...visibility, customLogoType })}
                    />
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-[var(--st-border)] space-y-1.5">
                <input ref={svgRef} type="file" accept=".svg,image/svg+xml" onChange={handleUploadCustomSvg} className="hidden" />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => svgRef.current?.click()}
                    className="studio-btn flex-1 text-xs !py-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {t('studio.loadSvg')}
                  </button>
                  {visibility.customLogoSvg && (
                    <button
                      type="button"
                      onClick={() => onUpdateVisibility({ ...visibility, customLogoSvg: null })}
                      className="studio-btn text-xs !py-1.5"
                    >
                      {t('common.restore')}
                    </button>
                  )}
                </div>
                <p className="text-[10.5px] text-[var(--st-muted)]">
                  {t('studio.svgNote')}
                </p>
                {svgError && (
                  <p className="text-[11px]" style={{ color: 'var(--st-destructive)' }}>
                    {svgError}
                  </p>
                )}
              </div>
            </section>
          </div>
        )}
      </aside>
    </div>
  );
}
