/**
 * Telegram Theme Library & Presets view:
 * Manage saved projects (add, preview, apply, apply & save, edit, duplicate, delete, export),
 * browse 7 Slate classics + all 34 mh3nj-themes, and import .slate.json / .attheme / .tdesktop-theme / VS Code JSON.
 */

import {
  Check,
  Copy,
  Download,
  Eye,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { isDarkColor } from '../lib/color';
import { parseAtthemeText, slugify } from '../lib/export';
import { parseTdesktopThemeText, parseVscodeThemeJson } from '../lib/exportExtra';
import { CLASSIC_PRESETS, DEFAULT_MASTERS } from '../lib/masters';
import { emptyProject, normalizeProject } from '../lib/project';
import type { LibraryItem, Masters, Project, StudioTheme } from '../lib/types';
import { useI18n } from '../lib/i18n';
import { downloadBlob } from '../lib/zip';

interface LibraryViewProps {
  library: LibraryItem[];
  currentProject: Project;
  builtInStudioThemes: StudioTheme[];
  previewProject: Project | null;
  onSaveCurrent: () => void;
  onNewProject: () => void;
  onPreviewProject: (proj: Project | null) => void;
  onApplyProject: (proj: Project, openEditor?: boolean) => void;
  onApplyAndSaveProject: (proj: Project) => void;
  onDuplicateItem: (item: LibraryItem) => void;
  onDeleteItem: (key: string) => void;
  onImportProject: (proj: Project) => void;
}

type LibTab = 'saved' | 'presets' | 'mh3nj';

function ChatSwatchCard({ masters }: { masters: Masters }) {
  return (
    <div
      className="h-24 w-full rounded-t-[var(--st-r-sm)] overflow-hidden flex border-b"
      style={{ backgroundColor: masters.masterBg, borderColor: masters.masterDivider }}
      aria-hidden="true"
    >
      <div
        className="w-[34%] p-2 space-y-1.5 border-e"
        style={{ backgroundColor: masters.masterChatList, borderColor: masters.masterDivider }}
      >
        <div className="h-2.5 w-full rounded-full" style={{ backgroundColor: masters.masterSurface }} />
        <div className="h-4 w-full rounded-[4px]" style={{ backgroundColor: masters.masterAccent, opacity: 0.9 }} />
        <div className="h-3 w-4/5 rounded-[3px]" style={{ backgroundColor: masters.masterSurface }} />
      </div>
      <div className="flex-1 p-2.5 flex flex-col justify-center gap-1.5">
        <div
          className="h-4 w-3/4 rounded-lg rounded-es-sm"
          style={{ backgroundColor: masters.masterBubbleIn }}
        />
        <div
          className="h-4 w-2/3 rounded-lg rounded-ee-sm self-end"
          style={{ backgroundColor: masters.masterBubbleOut }}
        />
        <div className="flex items-center gap-1 mt-1">
          {[masters.masterPeer1, masters.masterPeer2, masters.masterPeer3, masters.masterPeer4, masters.masterPeer5].map(
            (c, i) => (
              <span key={i} className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c }} />
            ),
          )}
        </div>
      </div>
    </div>
  );
}

export function LibraryView({
  library,
  currentProject,
  builtInStudioThemes,
  previewProject,
  onSaveCurrent,
  onNewProject,
  onPreviewProject,
  onApplyProject,
  onApplyAndSaveProject,
  onDuplicateItem,
  onDeleteItem,
  onImportProject,
}: LibraryViewProps) {
  const { t, locale } = useI18n();
  const [tab, setTab] = useState<LibTab>(library.length > 0 ? 'saved' : 'mh3nj');
  const [query, setQuery] = useState('');
  const [modeFilter, setModeFilter] = useState<'all' | 'dark' | 'light'>('all');
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const mh3njPresets = useMemo(
    () =>
      builtInStudioThemes
        .filter((t) => t.source === 'mh3nj-themes' && t.telegramMasters)
        .map((t) => ({
          id: t.id,
          name: t.name,
          family: t.family,
          mode: t.mode,
          description: t.description,
          masters: t.telegramMasters!,
        })),
    [builtInStudioThemes],
  );

  const q = query.trim().toLowerCase();

  const filteredSaved = useMemo(
    () =>
      library.filter((item) => {
        const mode = isDarkColor(item.masters.masterBg) ? 'dark' : 'light';
        if (modeFilter !== 'all' && mode !== modeFilter) return false;
        if (!q) return true;
        return item.name.toLowerCase().includes(q);
      }),
    [library, modeFilter, q],
  );

  const filteredClassics = useMemo(
    () =>
      CLASSIC_PRESETS.filter((p) => {
        if (modeFilter !== 'all' && p.mode !== modeFilter) return false;
        if (!q) return true;
        return p.label.toLowerCase().includes(q);
      }),
    [modeFilter, q],
  );

  const filteredMh3nj = useMemo(
    () =>
      mh3njPresets.filter((p) => {
        if (modeFilter !== 'all' && p.mode !== modeFilter) return false;
        if (!q) return true;
        return p.name.toLowerCase().includes(q) || p.family.toLowerCase().includes(q);
      }),
    [mh3njPresets, modeFilter, q],
  );

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportError(null);
    const name = file.name.replace(/\.(slate\.json|json|attheme|tdesktop-theme|tdesktop-palette|txt)$/i, '');
    try {
      const text = await file.text();
      if (file.name.endsWith('.attheme')) {
        const { semanticOverrides } = parseAtthemeText(text);
        if (Object.keys(semanticOverrides).length === 0) {
          throw new Error(t('lib.errAttheme'));
        }
        onImportProject({
          ...emptyProject(name),
          masters: {
            ...DEFAULT_MASTERS,
            ...(semanticOverrides.bgPrimary ? { masterBg: semanticOverrides.bgPrimary } : {}),
            ...(semanticOverrides.accentPrimary ? { masterAccent: semanticOverrides.accentPrimary } : {}),
            ...(semanticOverrides.bubbleInBg ? { masterBubbleIn: semanticOverrides.bubbleInBg } : {}),
            ...(semanticOverrides.bubbleOutBg ? { masterBubbleOut: semanticOverrides.bubbleOutBg } : {}),
            ...(semanticOverrides.headerBg ? { masterHeader: semanticOverrides.headerBg } : {}),
          },
          overrides: semanticOverrides,
        });
        return;
      }
      if (file.name.includes('tdesktop-theme') || file.name.includes('tdesktop-palette')) {
        const { masters, rawCount } = parseTdesktopThemeText(text);
        if (rawCount === 0) {
          throw new Error(t('lib.errTdesktop'));
        }
        const mergedMasters: Masters = { ...DEFAULT_MASTERS };
        for (const [k, v] of Object.entries(masters)) {
          if (typeof v === 'string') mergedMasters[k] = v;
        }
        onImportProject({
          ...emptyProject(name),
          masters: mergedMasters,
          overrides: {},
        });
        return;
      }
      if (file.name.endsWith('.json')) {
        const parsed = JSON.parse(text) as Record<string, unknown>;
        if (parsed.colors && typeof parsed.colors === 'object' && !parsed.masters) {
          const { masters, studioTheme } = parseVscodeThemeJson(text, name);
          onImportProject({ ...emptyProject(studioTheme.name), masters, overrides: {} });
          return;
        }
        onImportProject(normalizeProject(parsed as Partial<Project>));
        return;
      }
      throw new Error(t('lib.errFormat'));
    } catch (err) {
      setImportError(err instanceof Error ? err.message : t('lib.errImport'));
    }
  };

  const makePresetProject = (name: string, masters: Masters): Project => ({
    ...currentProject,
    name,
    masters: { ...masters },
    overrides: {},
    adjust: { hue: 0, sat: 0, light: 0, temp: 0, contrast: 0 },
  });

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <div className="p-4 sm:px-6 border-b border-[var(--st-border)] bg-[var(--st-sidebar)] space-y-3 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-lg font-bold tracking-tight">{t('lib.title')}</h1>
            <p className="text-xs text-[var(--st-muted)] mt-0.5">
              {t('lib.subtitle', {
                saved: library.length,
                classics: CLASSIC_PRESETS.length,
                mh3nj: mh3njPresets.length,
              })}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept=".json,.slate.json,.attheme,.tdesktop-theme,.tdesktop-palette,.txt"
              onChange={handleImportFile}
              className="hidden"
            />
            <button type="button" onClick={() => fileRef.current?.click()} className="studio-btn text-xs">
              <Upload className="w-3.5 h-3.5" />
              {t('lib.import')}
            </button>
            <button type="button" onClick={onNewProject} className="studio-btn text-xs">
              <Plus className="w-3.5 h-3.5" />
              {t('lib.addNew')}
            </button>
            <button type="button" onClick={onSaveCurrent} className="studio-btn studio-btn-primary text-xs">
              <Save className="w-3.5 h-3.5" />
              {t('lib.saveCurrent')}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="tablist"
            aria-label={t('lib.sectionsAria')}
            className="inline-flex p-0.5 rounded-[var(--st-r-sm)] bg-[var(--st-input)] border border-[var(--st-border)]"
          >
            {(
              [
                ['saved', t('lib.tabSaved', { count: library.length })],
                ['mh3nj', t('lib.tabMh3nj', { count: mh3njPresets.length })],
                ['presets', t('lib.tabClassics', { count: CLASSIC_PRESETS.length })],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                role="tab"
                type="button"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-[var(--st-r-xs)] whitespace-nowrap ${
                  tab === id ? 'bg-[var(--st-elevated)] text-[var(--st-text)]' : 'text-[var(--st-muted)] hover:text-[var(--st-text)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-[var(--st-muted)] absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('lib.filterPlaceholder')}
              aria-label={t('lib.filterAria')}
              className="studio-input w-full ps-8 pe-2.5 py-1.5 text-xs"
            />
          </div>

          <div className="inline-flex p-0.5 rounded-[var(--st-r-sm)] bg-[var(--st-input)] border border-[var(--st-border)]">
            {(['all', 'dark', 'light'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setModeFilter(m)}
                className={`px-2.5 py-1 text-xs font-medium rounded-[var(--st-r-xs)] whitespace-nowrap ${
                  modeFilter === m ? 'bg-[var(--st-elevated)] text-[var(--st-text)]' : 'text-[var(--st-muted)]'
                }`}
              >
                {m === 'all' ? t('common.all') : m === 'dark' ? t('common.dark') : t('common.light')}
              </button>
            ))}
          </div>
        </div>

        {importError && (
          <p role="alert" className="text-xs" style={{ color: 'var(--st-destructive)' }}>
            {importError}
          </p>
        )}
      </div>

      <div className="flex-1 overflow-y-auto thin-scroll p-4 sm:p-6">
        {tab === 'saved' && (
          <>
            {filteredSaved.length === 0 ? (
              <div className="py-16 text-center space-y-3 max-w-md mx-auto">
                <h2 className="font-display text-sm font-semibold">
                  {library.length === 0 ? t('lib.emptyTitle') : t('lib.emptyFilterTitle')}
                </h2>
                <p className="text-xs text-[var(--st-muted)] leading-relaxed">
                  {t('lib.emptyDesc')}
                </p>
                <div className="flex items-center justify-center gap-2 pt-1">
                  <button type="button" onClick={onSaveCurrent} className="studio-btn studio-btn-primary text-xs">
                    <Save className="w-3.5 h-3.5" />
                    {t('lib.saveCurrentBtn')}
                  </button>
                  <button type="button" onClick={() => setTab('mh3nj')} className="studio-btn text-xs">
                    {t('lib.browseMh3nj')}
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredSaved.map((item) => {
                  const isPreviewed = previewProject?.name === item.name && previewProject.masters === item.masters;
                  const confirming = confirmDeleteKey === item.key;
                  const mode = isDarkColor(item.masters.masterBg) ? t('common.dark') : t('common.light');
                  const overrideCnt = Object.keys(item.overrides || {}).length;
                  return (
                    <article
                      key={item.key}
                      className="rounded-[var(--st-r-md)] border bg-[var(--st-surface)] flex flex-col"
                      style={{ borderColor: isPreviewed ? 'var(--st-accent)' : 'var(--st-border)' }}
                    >
                      <ChatSwatchCard masters={item.masters} />
                      <div className="p-3 flex-1 flex flex-col gap-2">
                        <div>
                          <h3 className="font-display text-sm font-semibold truncate">{item.name}</h3>
                          <p className="text-[11px] text-[var(--st-muted)] mt-0.5 font-mono-num">
                            {t('lib.itemMeta', {
                              mode,
                              count: overrideCnt,
                              date: new Date(item.savedAt).toLocaleDateString(locale),
                            })}
                          </p>
                        </div>

                        {confirming ? (
                          <div className="mt-auto pt-2 border-t border-[var(--st-border)] flex items-center justify-between gap-2">
                            <span className="text-[11px]" style={{ color: 'var(--st-destructive)' }}>
                              {t('lib.deleteConfirm')}
                            </span>
                            <div className="flex items-center gap-1">
                              <button type="button" onClick={() => setConfirmDeleteKey(null)} className="studio-btn text-[11px] !py-1 !px-2">
                                {t('common.cancel')}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteItem(item.key);
                                  setConfirmDeleteKey(null);
                                }}
                                className="studio-btn studio-btn-danger text-[11px] !py-1 !px-2"
                              >
                                {t('common.delete')}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="mt-auto pt-2 border-t border-[var(--st-border)] flex flex-wrap items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onPreviewProject(isPreviewed ? null : item)}
                              className="studio-btn text-[11px] !py-1 !px-2"
                            >
                              <Eye className="w-3 h-3" />
                              {isPreviewed ? t('common.stop') : t('common.preview')}
                            </button>
                            <button
                              type="button"
                              onClick={() => onApplyProject(item, false)}
                              className="studio-btn text-[11px] !py-1 !px-2"
                            >
                              <Check className="w-3 h-3" />
                              {t('common.apply')}
                            </button>
                            <button
                              type="button"
                              onClick={() => onApplyProject(item, true)}
                              className="studio-btn text-[11px] !py-1 !px-2 hover:border-[var(--st-accent)]"
                            >
                              <Pencil className="w-3 h-3" />
                              {t('common.edit')}
                            </button>
                            <button
                              type="button"
                              onClick={() => onDuplicateItem(item)}
                              aria-label={t('lib.duplicateAria', { name: item.name })}
                              title={t('common.duplicate')}
                              className="studio-btn !p-1.5"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                downloadBlob(
                                  JSON.stringify(normalizeProject(item), null, 2),
                                  `${slugify(item.name)}.slate.json`,
                                  'application/json',
                                )
                              }
                              aria-label={t('lib.downloadJsonAria', { name: item.name })}
                              title={t('lib.downloadJsonTitle')}
                              className="studio-btn !p-1.5"
                            >
                              <Download className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKey(item.key)}
                              aria-label={t('lib.deleteAria', { name: item.name })}
                              title={t('common.delete')}
                              className="studio-btn studio-btn-danger !p-1.5 ms-auto"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}

        {tab === 'mh3nj' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredMh3nj.map((p) => {
              const proj = makePresetProject(p.name, p.masters);
              return (
                <article
                  key={p.id}
                  className="rounded-[var(--st-r-md)] border border-[var(--st-border)] bg-[var(--st-surface)] flex flex-col"
                >
                  <ChatSwatchCard masters={p.masters} />
                  <div className="p-3 flex-1 flex flex-col gap-2">
                    <div>
                      <h3 className="font-display text-sm font-semibold truncate">{p.name}</h3>
                      <p className="text-[11px] text-[var(--st-muted)] mt-0.5">
                        {p.family} · {p.mode === 'dark' ? t('common.dark') : t('common.light')}
                      </p>
                    </div>
                    <div className="mt-auto pt-2 border-t border-[var(--st-border)] flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onApplyProject(proj, true)}
                        className="studio-btn text-[11px] !py-1 !px-2 flex-1"
                      >
                        <Check className="w-3 h-3" />
                        {t('common.applyAndEdit')}
                      </button>
                      <button
                        type="button"
                        onClick={() => onApplyAndSaveProject(proj)}
                        className="studio-btn text-[11px] !py-1 !px-2 hover:border-[var(--st-accent)]"
                      >
                        <Save className="w-3 h-3" />
                        {t('common.applyAndSave')}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {tab === 'presets' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredClassics.map((p) => {
              const proj = makePresetProject(p.label, p.masters);
              return (
                <article
                  key={p.id}
                  className="rounded-[var(--st-r-md)] border border-[var(--st-border)] bg-[var(--st-surface)] flex flex-col"
                >
                  <ChatSwatchCard masters={p.masters} />
                  <div className="p-3 flex-1 flex flex-col gap-2">
                    <div>
                      <h3 className="font-display text-sm font-semibold truncate">{p.label}</h3>
                      <p className="text-[11px] text-[var(--st-muted)] mt-0.5">
                        {p.mode === 'dark' ? t('common.dark') : t('common.light')} · {t('lib.classicTag')}
                      </p>
                    </div>
                    <div className="mt-auto pt-2 border-t border-[var(--st-border)] flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onApplyProject(proj, true)}
                        className="studio-btn text-[11px] !py-1 !px-2 flex-1"
                      >
                        <Check className="w-3 h-3" />
                        {t('common.applyAndEdit')}
                      </button>
                      <button
                        type="button"
                        onClick={() => onApplyAndSaveProject(proj)}
                        className="studio-btn text-[11px] !py-1 !px-2 hover:border-[var(--st-accent)]"
                      >
                        <Save className="w-3 h-3" />
                        {t('common.applyAndSave')}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
