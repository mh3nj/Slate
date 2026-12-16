/**
 * Telegram Colors Editor panel: 23 Masters deck, 149+ semantic key inspector,
 * non-destructive global adjustments, polarity inverter, and WCAG contrast audit.
 */

import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Contrast,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Wand2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { contrastRatio, isDarkColor } from '../lib/color';
import { useI18n } from '../lib/i18n';
import { MASTER_DEFS, MASTER_GROUPS } from '../lib/masters';
import {
  auditPaletteContrast,
  buildContrastFixOverrides,
  CONTRAST_PAIRS,
  DEFAULT_ADJUST,
  hasActiveAdjust,
} from '../lib/project';
import { CATEGORY_DEFS, SEMANTIC_DEFS } from '../lib/semantic';
import type { Adjust, HexColor, Masters, Palette } from '../lib/types';
import { ColorPickerPopover } from './ColorPickerPopover';

interface ColorsPanelProps {
  masters: Masters;
  overrides: Record<string, HexColor>;
  palette: Palette;
  adjust: Adjust;
  recentColors: HexColor[];
  focusedSemanticKey?: string | null;
  onChangeMaster: (key: string, hex: HexColor) => void;
  onChangeOverride: (key: string, hex: HexColor) => void;
  onResetOverride: (key: string) => void;
  onResetAllOverrides: () => void;
  onApplyOverrides: (patch: Record<string, HexColor>) => void;
  onChangeAdjust: (adjust: Adjust) => void;
  onBakeAdjust: () => void;
  onInvertPolarity: () => void;
  onClearFocusedKey?: () => void;
}

type SubTab = 'masters' | 'all' | 'audit';

export function ColorsPanel({
  masters,
  overrides,
  palette,
  adjust,
  recentColors,
  focusedSemanticKey,
  onChangeMaster,
  onChangeOverride,
  onResetOverride,
  onResetAllOverrides,
  onApplyOverrides,
  onChangeAdjust,
  onBakeAdjust,
  onInvertPolarity,
  onClearFocusedKey,
}: ColorsPanelProps) {
  const { t, tOpt } = useI18n();
  const [subTab, setSubTab] = useState<SubTab>('masters');
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [adjustOpen, setAdjustOpen] = useState(false);
  const focusedRef = useRef<HTMLDivElement | null>(null);

  const overrideCount = Object.keys(overrides).length;
  const auditItems = useMemo(() => auditPaletteContrast(palette), [palette]);
  const failingCount = useMemo(() => auditItems.filter((i) => i.level === 'bad').length, [auditItems]);
  const adjustActive = hasActiveAdjust(adjust);
  const dark = isDarkColor(masters.masterBg);

  useEffect(() => {
    if (!focusedSemanticKey) return;
    setSubTab('all');
    setCategoryFilter('all');
    setQuery(focusedSemanticKey);
    window.setTimeout(() => {
      focusedRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  }, [focusedSemanticKey]);

  const filteredMasters = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return MASTER_DEFS;
    return MASTER_DEFS.filter((m) => {
      const loc = tOpt('m', m.key, m.label).toLowerCase();
      return (
        loc.includes(q) ||
        m.label.toLowerCase().includes(q) ||
        m.key.toLowerCase().includes(q) ||
        m.hint.toLowerCase().includes(q)
      );
    });
  }, [query, tOpt]);

  const filteredSemantics = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SEMANTIC_DEFS.filter(([key, cat, label]) => {
      if (categoryFilter === 'modified' && !(key in overrides)) return false;
      if (categoryFilter === 'low') {
        const bgKey = CONTRAST_PAIRS[key];
        if (!bgKey || !palette[bgKey] || contrastRatio(palette[key], palette[bgKey]) >= 4.5) return false;
      }
      if (categoryFilter !== 'all' && categoryFilter !== 'modified' && categoryFilter !== 'low' && cat !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return key.toLowerCase().includes(q) || label.toLowerCase().includes(q) || cat.toLowerCase().includes(q);
    });
  }, [query, categoryFilter, overrides, palette]);

  const handleFixAllContrast = () => {
    const fixes = buildContrastFixOverrides(palette);
    if (Object.keys(fixes).length > 0) {
      onApplyOverrides(fixes);
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Sub-navigation segmented tabs */}
      <div className="p-3 pb-2 border-b border-[var(--st-border)] space-y-2.5 shrink-0">
        <div
          role="tablist"
          aria-label={t('colors.tabsAria')}
          className="grid grid-cols-3 gap-1 p-1 rounded-[var(--st-r-sm)] bg-[var(--st-input)] border border-[var(--st-border)]"
        >
          <button
            role="tab"
            type="button"
            aria-selected={subTab === 'masters'}
            onClick={() => {
              setSubTab('masters');
              if (focusedSemanticKey && onClearFocusedKey) {
                setQuery('');
                onClearFocusedKey();
              }
            }}
            className={`px-2 py-1.5 text-xs font-medium rounded-[var(--st-r-xs)] transition-colors whitespace-nowrap truncate ${
              subTab === 'masters'
                ? 'bg-[var(--st-elevated)] text-[var(--st-text)]'
                : 'text-[var(--st-muted)] hover:text-[var(--st-text)]'
            }`}
          >
            {t('colors.tabMasters', { count: MASTER_DEFS.length })}
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={subTab === 'all'}
            onClick={() => setSubTab('all')}
            className={`px-2 py-1.5 text-xs font-medium rounded-[var(--st-r-xs)] transition-colors whitespace-nowrap truncate ${
              subTab === 'all'
                ? 'bg-[var(--st-elevated)] text-[var(--st-text)]'
                : 'text-[var(--st-muted)] hover:text-[var(--st-text)]'
            }`}
          >
            {t('colors.tabAll', { count: SEMANTIC_DEFS.length })}
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={subTab === 'audit'}
            onClick={() => setSubTab('audit')}
            className={`px-2 py-1.5 text-xs font-medium rounded-[var(--st-r-xs)] transition-colors whitespace-nowrap truncate ${
              subTab === 'audit'
                ? 'bg-[var(--st-elevated)] text-[var(--st-text)]'
                : 'text-[var(--st-muted)] hover:text-[var(--st-text)]'
            }`}
          >
            {failingCount > 0 ? t('colors.tabAuditFail', { count: failingCount }) : t('colors.tabAudit')}
          </button>
        </div>

        {/* Search input */}
        {subTab !== 'audit' && (
          <div className="relative flex items-center">
            <Search className="w-3.5 h-3.5 text-[var(--st-muted)] absolute start-2.5 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (onClearFocusedKey) onClearFocusedKey();
              }}
              placeholder={
                subTab === 'masters'
                  ? t('colors.filterMastersPlaceholder')
                  : t('colors.searchSemanticPlaceholder')
              }
              aria-label={
                subTab === 'masters'
                  ? t('colors.filterMastersAria')
                  : t('colors.searchSemanticAria')
              }
              className="studio-input w-full ps-8 pe-2.5 py-1.5 text-xs"
            />
          </div>
        )}

        {/* Quick actions row */}
        {subTab === 'masters' && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onInvertPolarity}
              className="studio-btn flex-1 text-xs !py-1.5"
              title={t('colors.invertTitle')}
            >
              <Contrast className="w-3.5 h-3.5" />
              {dark ? t('colors.makeLight') : t('colors.makeDark')}
            </button>
            <button
              type="button"
              onClick={() => setAdjustOpen((o) => !o)}
              aria-expanded={adjustOpen}
              className={`studio-btn flex-1 text-xs !py-1.5 ${
                adjustActive ? 'border-[var(--st-accent)] text-[var(--st-accent)]' : ''
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {t('colors.adjust')}
              {adjustActive ? ' *' : ''}
              {adjustOpen ? (
                <ChevronDown className="w-3 h-3" />
              ) : (
                <ChevronRight className="w-3 h-3 rtl:rotate-180" />
              )}
            </button>
          </div>
        )}

        {subTab === 'all' && (
          <div className="flex items-center gap-1.5">
            <select
              aria-label={t('colors.categoryAria')}
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="studio-input flex-1 text-xs px-2 py-1.5 min-w-0"
            >
              <option value="all">{t('colors.catAll', { count: SEMANTIC_DEFS.length })}</option>
              <option value="modified">{t('colors.catModified', { count: overrideCount })}</option>
              <option value="low">{t('colors.catLow')}</option>
              {CATEGORY_DEFS.map((c) => (
                <option key={c.id} value={c.id}>
                  {tOpt('sc', c.id, c.label)}
                </option>
              ))}
            </select>
            {overrideCount > 0 && (
              <button
                type="button"
                onClick={onResetAllOverrides}
                className="studio-btn text-xs !py-1.5 !px-2"
                title={t('colors.resetAllTitle')}
                aria-label={t('colors.resetAllAria')}
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto thin-scroll p-3 space-y-4">
        {subTab === 'masters' && (
          <>
            {/* Collapsible Global Adjustments */}
            {adjustOpen && (
              <div className="p-3 rounded-[var(--st-r-sm)] border border-[var(--st-border)] bg-[var(--st-surface)] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">{t('colors.globalLens')}</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={!adjustActive}
                      onClick={() => onChangeAdjust({ ...DEFAULT_ADJUST })}
                      className="text-[11px] text-[var(--st-muted)] hover:text-[var(--st-text)] disabled:opacity-40"
                    >
                      {t('common.reset')}
                    </button>
                    <button
                      type="button"
                      disabled={!adjustActive}
                      onClick={onBakeAdjust}
                      className="text-[11px] font-semibold disabled:opacity-40"
                      style={{ color: 'var(--st-accent)' }}
                    >
                      {t('colors.bake')}
                    </button>
                  </div>
                </div>
                {(
                  [
                    ['hue', t('colors.hue'), -180, 180, '°'],
                    ['sat', t('colors.saturation'), -50, 50, '%'],
                    ['light', t('colors.lightness'), -30, 30, '%'],
                    ['temp', t('colors.temperature'), -30, 30, ''],
                    ['contrast', t('colors.contrast'), -25, 25, '%'],
                  ] as const
                ).map(([field, label, min, max, unit]) => {
                  const val = adjust[field] || 0;
                  return (
                    <label key={field} className="block space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[var(--st-muted)]">{label}</span>
                        <span dir="ltr" className="font-mono-num">
                          {val > 0 ? `+${val}` : val}
                          {unit}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={min}
                        max={max}
                        value={val}
                        onChange={(e) => onChangeAdjust({ ...adjust, [field]: Number(e.target.value) })}
                        className="studio-range"
                      />
                    </label>
                  );
                })}
              </div>
            )}

            {/* Grouped Master Swatches */}
            {MASTER_GROUPS.map((group) => {
              const items = filteredMasters.filter((m) => m.group === group.id);
              if (items.length === 0) return null;
              const groupLabel = tOpt('mg', group.id, group.label);
              return (
                <section key={group.id} aria-label={groupLabel}>
                  <h3 className="text-xs font-semibold text-[var(--st-muted)] mb-2 font-display">
                    {groupLabel}
                  </h3>
                  <div className="grid grid-cols-4 gap-2">
                    {items.map((m) => (
                      <ColorPickerPopover
                        key={m.key}
                        size="swatch"
                        label={tOpt('m', m.key, m.label)}
                        value={masters[m.key]}
                        recentColors={recentColors}
                        contrastAgainst={
                          m.key === 'masterText' || m.key === 'masterTextMuted'
                            ? masters.masterSurface
                            : m.key === 'masterAccent'
                              ? masters.masterBg
                              : undefined
                        }
                        onChange={(hex) => onChangeMaster(m.key, hex)}
                      />
                    ))}
                  </div>
                </section>
              );
            })}

            {filteredMasters.length === 0 && (
              <div className="py-8 text-center text-xs text-[var(--st-muted)]">
                {t('colors.noMastersMatch', { query })}
              </div>
            )}
          </>
        )}

        {subTab === 'all' && (
          <div className="divide-y divide-[var(--st-border)]">
            {filteredSemantics.map(([key, , label]) => {
              const value = palette[key] || '#000000';
              const isOverridden = key in overrides;
              const bgKey = CONTRAST_PAIRS[key];
              const bgHex = bgKey ? palette[bgKey] : undefined;
              const ratio = bgHex ? contrastRatio(value, bgHex) : null;
              const isFocused = focusedSemanticKey === key;

              return (
                <div
                  key={key}
                  ref={isFocused ? focusedRef : undefined}
                  className={`py-2 flex items-center justify-between gap-2 ${
                    isFocused ? 'bg-[var(--st-accent-dim)] -mx-2 px-2 rounded-[var(--st-r-xs)]' : ''
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-xs font-medium truncate">
                      <span className="truncate">{label}</span>
                      {isOverridden && (
                        <span className="text-[10px] font-mono-num" style={{ color: 'var(--st-accent)' }}>
                          {t('colors.edited')}
                        </span>
                      )}
                    </div>
                    <div
                      dir="ltr"
                      className="flex items-center gap-1.5 text-[10.5px] font-mono-num text-[var(--st-muted)] truncate rtl:justify-end"
                    >
                      <span className="truncate">{key}</span>
                      {ratio !== null && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span
                            style={{
                              color:
                                ratio >= 4.5
                                  ? 'var(--st-positive)'
                                  : ratio >= 3
                                    ? 'var(--st-warning)'
                                    : 'var(--st-destructive)',
                            }}
                          >
                            {ratio.toFixed(1)}:1
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {isOverridden && (
                      <button
                        type="button"
                        onClick={() => onResetOverride(key)}
                        aria-label={t('colors.resetItemAria', { label })}
                        title={t('colors.resetDerivedTitle')}
                        className="p-1 text-[var(--st-muted)] hover:text-[var(--st-text)]"
                      >
                        <RotateCcw className="w-3 h-3" />
                      </button>
                    )}
                    <ColorPickerPopover
                      size="sm"
                      allowAlpha
                      label={label}
                      value={value}
                      contrastAgainst={bgHex}
                      recentColors={recentColors}
                      onReset={isOverridden ? () => onResetOverride(key) : undefined}
                      onChange={(hex) => onChangeOverride(key, hex)}
                    />
                  </div>
                </div>
              );
            })}
            {filteredSemantics.length === 0 && (
              <div className="py-8 text-center text-xs text-[var(--st-muted)]">
                {t('colors.noSemanticMatch')}
              </div>
            )}
          </div>
        )}

        {subTab === 'audit' && (
          <div className="space-y-3">
            <div className="p-3 rounded-[var(--st-r-sm)] border border-[var(--st-border)] bg-[var(--st-surface)]">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {failingCount === 0 ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: 'var(--st-positive)' }} />
                  ) : (
                    <AlertTriangle className="w-4 h-4 shrink-0" style={{ color: 'var(--st-warning)' }} />
                  )}
                  <span className="text-xs font-semibold font-display">
                    {failingCount === 0
                      ? t('colors.auditAllPass')
                      : t('colors.auditFailCount', { count: failingCount })}
                  </span>
                </div>
                <span className="font-mono-num text-[11px] text-[var(--st-muted)] shrink-0">
                  {t('colors.auditPairs', { count: auditItems.length })}
                </span>
              </div>
              <p className="mt-1.5 text-[11.5px] text-[var(--st-muted)] leading-relaxed">
                {t('colors.auditDesc')}
              </p>
              {failingCount > 0 && (
                <button
                  type="button"
                  onClick={handleFixAllContrast}
                  className="studio-btn studio-btn-primary w-full mt-2.5 text-xs !py-1.5"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  {t('colors.autoFix')}
                </button>
              )}
            </div>

            <div className="divide-y divide-[var(--st-border)]">
              {auditItems.map((item) => (
                <button
                  key={item.fgKey}
                  type="button"
                  onClick={() => {
                    setSubTab('all');
                    setCategoryFilter('all');
                    setQuery(item.fgKey);
                  }}
                  className="w-full py-2 flex items-center justify-between gap-2 text-start hover:bg-[var(--st-elevated)] -mx-1 px-1 rounded"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-7 h-6 rounded-[4px] border border-[var(--st-border)] flex items-center justify-center text-[11px] font-bold shrink-0"
                      style={{ backgroundColor: item.bg, color: item.fg }}
                    >
                      Aa
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-mono-num truncate">
                        <span dir="ltr" className="inline-block">{item.fgKey}</span>
                      </div>
                      <div className="text-[10.5px] text-[var(--st-muted)] truncate">
                        {t('colors.onBg', { key: item.bgKey })}
                      </div>
                    </div>
                  </div>
                  <span
                    dir="ltr"
                    className="font-mono-num text-[11px] font-medium shrink-0"
                    style={{
                      color:
                        item.level === 'good'
                          ? 'var(--st-positive)'
                          : item.level === 'ok'
                            ? 'var(--st-warning)'
                            : 'var(--st-destructive)',
                    }}
                  >
                    {item.ratio.toFixed(1)}:1{' '}
                    {item.level === 'good'
                      ? t('common.contrastAA')
                      : item.level === 'ok'
                        ? t('common.contrastLg')
                        : t('common.contrastLow')}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
