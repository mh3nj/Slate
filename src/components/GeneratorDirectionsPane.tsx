/**
 * Searchable, collapsible selection board for the procedural generator:
 * Mood, World, Base Depth, Temperature, Time, Season, Aesthetic, Finish,
 * Color Families (tri-state Include / Avoid), and Telegram-specific styling.
 */

import { AlertTriangle, ChevronDown, ChevronRight, Lock, Search, Unlock, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useI18n } from '../lib/i18n';
import {
  AESTHETIC_OPTIONS,
  COLOR_FAMILIES,
  DEPTH_OPTIONS,
  FINISH_OPTIONS,
  MOOD_OPTIONS,
  SEASON_OPTIONS,
  TEMPERATURE_OPTIONS,
  TIME_OPTIONS,
  WORLD_OPTIONS,
  type DepthId,
  type TempId,
} from '../lib/generatorData';
import type {
  BubbleStyle,
  FilterCategoryKey,
  GeneratorConfig,
  PeerNameStyle,
  SurfaceDepthStyle,
  TextToneStyle,
} from '../lib/generatorEngine';

interface GeneratorDirectionsPaneProps {
  config: GeneratorConfig;
  conflicts: string[];
  categoryLocks: Partial<Record<FilterCategoryKey, boolean>>;
  onChangeConfig: (updater: (prev: GeneratorConfig) => GeneratorConfig) => void;
  onToggleCategoryLock: (key: FilterCategoryKey) => void;
  onRestoreRules: () => void;
}

function toggleInList<T extends string>(list: T[], id: T): T[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}

interface AccordionSectionProps {
  id: FilterCategoryKey;
  title: string;
  count: number;
  open: boolean;
  locked: boolean;
  onToggleOpen: () => void;
  onToggleLock: () => void;
  onClear?: () => void;
  children: React.ReactNode;
}

function AccordionSection({
  title,
  count,
  open,
  locked,
  onToggleOpen,
  onToggleLock,
  onClear,
  children,
}: AccordionSectionProps) {
  const { t } = useI18n();
  return (
    <section className="border-b border-[var(--st-border)] last:border-b-0">
      <div className="flex items-center justify-between gap-2 py-2.5">
        <button
          type="button"
          onClick={onToggleOpen}
          aria-expanded={open}
          className="flex items-center gap-1.5 text-start min-w-0 flex-1 bg-transparent border-0 p-0"
        >
          {open ? (
            <ChevronDown className="w-3.5 h-3.5 text-[var(--st-muted)] shrink-0" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-[var(--st-muted)] shrink-0 rtl:rotate-180" />
          )}
          <span className="text-xs font-semibold font-display truncate">{title}</span>
          {count > 0 && (
            <span className="text-[11px] font-mono-num text-[var(--st-accent)] shrink-0">
              · {count}
            </span>
          )}
        </button>
        <div className="flex items-center gap-1 shrink-0">
          {count > 0 && onClear && (
            <button
              type="button"
              onClick={onClear}
              aria-label={t('dir.clearAria', { title })}
              className="px-1.5 py-0.5 text-[10.5px] text-[var(--st-muted)] hover:text-[var(--st-text)] bg-transparent border-0"
            >
              {t('common.clear')}
            </button>
          )}
          <button
            type="button"
            onClick={onToggleLock}
            aria-pressed={locked}
            aria-label={locked ? t('dir.unlockAria', { title }) : t('dir.lockAria', { title })}
            title={locked ? t('dir.lockedTitle') : t('dir.lockTitle')}
            className={`p-1 rounded-[var(--st-r-xs)] bg-transparent border-0 ${
              locked ? 'text-[var(--st-accent)]' : 'text-[var(--st-muted)] hover:text-[var(--st-text)]'
            }`}
          >
            {locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
          </button>
        </div>
      </div>
      {open && <div className="pb-3.5 pt-0.5">{children}</div>}
    </section>
  );
}

interface TagGridProps<T extends string> {
  items: { id: T; label: string }[];
  prefix?: string;
  selected: T[];
  query: string;
  onToggle: (id: T) => void;
}

function TagGrid<T extends string>({ items, prefix, selected, query, onToggle }: TagGridProps<T>) {
  const { t, tOpt } = useI18n();
  const resolved = items.map((item) => ({
    ...item,
    display: prefix ? tOpt(prefix, item.id, item.label) : item.label,
  }));
  const filtered = query
    ? resolved.filter(
        (i) => i.display.toLowerCase().includes(query) || i.label.toLowerCase().includes(query),
      )
    : resolved;
  if (!filtered.length) return <p className="text-[11px] text-[var(--st-muted)]">{t('dir.noMatch')}</p>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {filtered.map((item) => {
        const active = selected.includes(item.id);
        return (
          <button
            key={item.id}
            type="button"
            aria-pressed={active}
            onClick={() => onToggle(item.id)}
            className={`px-2.5 py-1 text-[11.5px] font-medium rounded-[var(--st-r-xs)] border transition-colors whitespace-nowrap shrink-0 ${
              active
                ? 'border-[var(--st-accent)] bg-[var(--st-accent-soft)] text-[var(--st-text)]'
                : 'border-[var(--st-border)] bg-[var(--st-surface)] text-[var(--st-muted)] hover:text-[var(--st-text)] hover:bg-[var(--st-elevated)]'
            }`}
          >
            {item.display}
          </button>
        );
      })}
    </div>
  );
}

function InlineChoice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { id: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="text-[11px] text-[var(--st-muted)]">{label}</div>
      <div className="flex flex-wrap gap-1">
        {options.map((opt) => {
          const active = value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(opt.id)}
              className={`px-2 py-1 text-[11px] font-medium rounded-[var(--st-r-xs)] border transition-colors whitespace-nowrap ${
                active
                  ? 'border-[var(--st-accent)] bg-[var(--st-accent-dim)] text-[var(--st-text)]'
                  : 'border-[var(--st-border)] bg-transparent text-[var(--st-muted)] hover:text-[var(--st-text)]'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function GeneratorDirectionsPane({
  config,
  conflicts,
  categoryLocks,
  onChangeConfig,
  onToggleCategoryLock,
  onRestoreRules,
}: GeneratorDirectionsPaneProps) {
  const { t, tOpt, tMsg } = useI18n();
  const [search, setSearch] = useState('');
  const [openMap, setOpenMap] = useState<Record<string, boolean>>({
    moods: true,
    worlds: true,
    depths: true,
    temperatures: true,
    times: false,
    seasons: false,
    aesthetics: false,
    finishes: false,
    colors: true,
    telegram: false,
  });

  const q = search.trim().toLowerCase();
  const isOpen = (key: string) => (q ? true : Boolean(openMap[key]));
  const toggleOpen = (key: string) => setOpenMap((prev) => ({ ...prev, [key]: !prev[key] }));

  const telegramCount = useMemo(() => {
    let n = 0;
    if (config.bubbleStyle !== 'any') n++;
    if (config.surfaceDepth !== 'any') n++;
    if (config.peerStyle !== 'any') n++;
    if (config.textTone !== 'any') n++;
    return n;
  }, [config.bubbleStyle, config.surfaceDepth, config.peerStyle, config.textTone]);

  const cycleColorFamily = (id: string) => {
    onChangeConfig((prev) => {
      const isInc = prev.includeColors.includes(id);
      const isAvoid = prev.avoidColors.includes(id);
      if (!isInc && !isAvoid) {
        return { ...prev, includeColors: [...prev.includeColors, id] };
      }
      if (isInc) {
        return {
          ...prev,
          includeColors: prev.includeColors.filter((x) => x !== id),
          avoidColors: [...prev.avoidColors, id],
        };
      }
      return { ...prev, avoidColors: prev.avoidColors.filter((x) => x !== id) };
    });
  };

  const allExpanded = Object.values(openMap).every(Boolean);
  const toggleAll = () => {
    const next = !allExpanded;
    setOpenMap({
      moods: next,
      worlds: next,
      depths: next,
      temperatures: next,
      times: next,
      seasons: next,
      aesthetics: next,
      finishes: next,
      colors: next,
      telegram: next,
    });
  };

  return (
    <div className="px-4 py-3 space-y-2">
      {/* Search + Expand all */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1 min-w-0">
          <Search className="w-3.5 h-3.5 text-[var(--st-muted)] absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('dir.searchPlaceholder')}
            aria-label={t('dir.searchAria')}
            className="studio-input w-full ps-8 pe-7 py-1.5 text-xs"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label={t('dir.clearSearchAria')}
              className="absolute end-2 top-1/2 -translate-y-1/2 text-[var(--st-muted)] hover:text-[var(--st-text)] bg-transparent border-0 p-0"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={toggleAll}
          className="text-[11px] font-medium text-[var(--st-muted)] hover:text-[var(--st-text)] whitespace-nowrap shrink-0 bg-transparent border-0 px-1 py-1"
        >
          {allExpanded ? t('dir.collapseAll') : t('dir.expandAll')}
        </button>
      </div>

      <p className="text-[11px] text-[var(--st-muted)] leading-relaxed">
        {t('dir.intro')}
      </p>

      {/* Notice when all color rules are broken */}
      {config.rules.breakAllRules && (
        <div className="p-2.5 rounded-[var(--st-r-sm)] border border-[var(--st-border)] bg-[var(--st-elevated)] flex items-start justify-between gap-2 text-[11px]">
          <div className="flex items-start gap-2 min-w-0">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: 'var(--st-warning)' }} />
            <span className="text-[var(--st-text)] leading-snug">
              {t('dir.breakNotice')}
            </span>
          </div>
          <button
            type="button"
            onClick={onRestoreRules}
            className="text-[11px] font-medium whitespace-nowrap shrink-0 bg-transparent border-0 p-0 underline"
            style={{ color: 'var(--st-accent)' }}
          >
            {t('dir.restoreRules')}
          </button>
        </div>
      )}

      {/* Live conflict hint */}
      {conflicts.length > 0 && !config.rules.breakAllRules && (
        <div
          role="note"
          className="p-2.5 rounded-[var(--st-r-sm)] border border-[var(--st-border)] bg-[var(--st-elevated)] space-y-1 text-[11px]"
        >
          {conflicts.map((msg, i) => (
            <div key={i} className="flex items-start gap-2">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: 'var(--st-warning)' }} />
              <span className="leading-snug text-[var(--st-text)]">{tMsg(msg)}</span>
            </div>
          ))}
        </div>
      )}

      {/* Accordions */}
      <div className={config.rules.breakAllRules ? 'opacity-55 transition-opacity' : ''}>
        <AccordionSection
          id="moods"
          title={t('dir.moods')}
          count={config.moods.length}
          open={isOpen('moods')}
          locked={Boolean(categoryLocks.moods)}
          onToggleOpen={() => toggleOpen('moods')}
          onToggleLock={() => onToggleCategoryLock('moods')}
          onClear={() => onChangeConfig((p) => ({ ...p, moods: [] }))}
        >
          <TagGrid
            items={MOOD_OPTIONS}
            prefix="opt.mood"
            selected={config.moods}
            query={q}
            onToggle={(id) => onChangeConfig((p) => ({ ...p, moods: toggleInList(p.moods, id) }))}
          />
        </AccordionSection>

        <AccordionSection
          id="worlds"
          title={t('dir.worlds')}
          count={config.worlds.length}
          open={isOpen('worlds')}
          locked={Boolean(categoryLocks.worlds)}
          onToggleOpen={() => toggleOpen('worlds')}
          onToggleLock={() => onToggleCategoryLock('worlds')}
          onClear={() => onChangeConfig((p) => ({ ...p, worlds: [] }))}
        >
          <TagGrid
            items={WORLD_OPTIONS}
            prefix="opt.world"
            selected={config.worlds}
            query={q}
            onToggle={(id) => onChangeConfig((p) => ({ ...p, worlds: toggleInList(p.worlds, id) }))}
          />
        </AccordionSection>

        <AccordionSection
          id="depths"
          title={t('dir.depths')}
          count={config.depths.length}
          open={isOpen('depths')}
          locked={Boolean(categoryLocks.depths)}
          onToggleOpen={() => toggleOpen('depths')}
          onToggleLock={() => onToggleCategoryLock('depths')}
          onClear={() => onChangeConfig((p) => ({ ...p, depths: [] }))}
        >
          <TagGrid<DepthId>
            items={DEPTH_OPTIONS}
            prefix="opt.depth"
            selected={config.depths}
            query={q}
            onToggle={(id) => onChangeConfig((p) => ({ ...p, depths: toggleInList(p.depths, id) }))}
          />
        </AccordionSection>

        <AccordionSection
          id="temperatures"
          title={t('dir.temperatures')}
          count={config.temperatures.length}
          open={isOpen('temperatures')}
          locked={Boolean(categoryLocks.temperatures)}
          onToggleOpen={() => toggleOpen('temperatures')}
          onToggleLock={() => onToggleCategoryLock('temperatures')}
          onClear={() => onChangeConfig((p) => ({ ...p, temperatures: [] }))}
        >
          <TagGrid<TempId>
            items={TEMPERATURE_OPTIONS}
            prefix="opt.temp"
            selected={config.temperatures}
            query={q}
            onToggle={(id) => onChangeConfig((p) => ({ ...p, temperatures: toggleInList(p.temperatures, id) }))}
          />
        </AccordionSection>

        <AccordionSection
          id="colors"
          title={t('dir.colors')}
          count={config.includeColors.length + config.avoidColors.length}
          open={isOpen('colors')}
          locked={Boolean(categoryLocks.colors)}
          onToggleOpen={() => toggleOpen('colors')}
          onToggleLock={() => onToggleCategoryLock('colors')}
          onClear={() => onChangeConfig((p) => ({ ...p, includeColors: [], avoidColors: [] }))}
        >
          <p className="text-[10.5px] text-[var(--st-muted)] mb-2">
            {t('dir.colorsHint')}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {COLOR_FAMILIES.map((fam) => ({
              ...fam,
              display: tOpt('opt.color', fam.id, fam.label),
            }))
              .filter(
                (f) => !q || f.display.toLowerCase().includes(q) || f.label.toLowerCase().includes(q),
              )
              .map((fam) => {
                const inc = config.includeColors.includes(fam.id);
                const avoid = config.avoidColors.includes(fam.id);
                const stateText = inc
                  ? t('dir.colorIncluded')
                  : avoid
                    ? t('dir.colorAvoided')
                    : t('dir.colorNeutral');
                return (
                  <button
                    key={fam.id}
                    type="button"
                    onClick={() => cycleColorFamily(fam.id)}
                    aria-label={`${fam.display} (${stateText})`}
                    aria-pressed={inc || avoid}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11.5px] font-medium rounded-[var(--st-r-xs)] border transition-colors whitespace-nowrap ${
                      inc
                        ? 'border-[var(--st-accent)] bg-[var(--st-accent-soft)] text-[var(--st-text)]'
                        : avoid
                          ? 'border-[var(--st-destructive)] text-[var(--st-destructive)] line-through opacity-85 bg-transparent'
                          : 'border-[var(--st-border)] bg-[var(--st-surface)] text-[var(--st-muted)] hover:text-[var(--st-text)]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="w-2.5 h-2.5 rounded-[3px] shrink-0 border border-black/20"
                      style={{ backgroundColor: fam.swatch }}
                    />
                    <span>{fam.display}</span>
                    {inc && <span className="font-mono-num text-[10px]">+</span>}
                    {avoid && <span className="font-mono-num text-[10px] no-underline">−</span>}
                  </button>
                );
              })}
          </div>
        </AccordionSection>

        <AccordionSection
          id="times"
          title={t('dir.times')}
          count={config.times.length}
          open={isOpen('times')}
          locked={Boolean(categoryLocks.times)}
          onToggleOpen={() => toggleOpen('times')}
          onToggleLock={() => onToggleCategoryLock('times')}
          onClear={() => onChangeConfig((p) => ({ ...p, times: [] }))}
        >
          <TagGrid
            items={TIME_OPTIONS}
            prefix="opt.time"
            selected={config.times}
            query={q}
            onToggle={(id) => onChangeConfig((p) => ({ ...p, times: toggleInList(p.times, id) }))}
          />
        </AccordionSection>

        <AccordionSection
          id="seasons"
          title={t('dir.seasons')}
          count={config.seasons.length}
          open={isOpen('seasons')}
          locked={Boolean(categoryLocks.seasons)}
          onToggleOpen={() => toggleOpen('seasons')}
          onToggleLock={() => onToggleCategoryLock('seasons')}
          onClear={() => onChangeConfig((p) => ({ ...p, seasons: [] }))}
        >
          <TagGrid
            items={SEASON_OPTIONS}
            prefix="opt.season"
            selected={config.seasons}
            query={q}
            onToggle={(id) => onChangeConfig((p) => ({ ...p, seasons: toggleInList(p.seasons, id) }))}
          />
        </AccordionSection>

        <AccordionSection
          id="aesthetics"
          title={t('dir.aesthetics')}
          count={config.aesthetics.length}
          open={isOpen('aesthetics')}
          locked={Boolean(categoryLocks.aesthetics)}
          onToggleOpen={() => toggleOpen('aesthetics')}
          onToggleLock={() => onToggleCategoryLock('aesthetics')}
          onClear={() => onChangeConfig((p) => ({ ...p, aesthetics: [] }))}
        >
          <TagGrid
            items={AESTHETIC_OPTIONS}
            prefix="opt.aesthetic"
            selected={config.aesthetics}
            query={q}
            onToggle={(id) => onChangeConfig((p) => ({ ...p, aesthetics: toggleInList(p.aesthetics, id) }))}
          />
        </AccordionSection>

        <AccordionSection
          id="finishes"
          title={t('dir.finishes')}
          count={config.finishes.length}
          open={isOpen('finishes')}
          locked={Boolean(categoryLocks.finishes)}
          onToggleOpen={() => toggleOpen('finishes')}
          onToggleLock={() => onToggleCategoryLock('finishes')}
          onClear={() => onChangeConfig((p) => ({ ...p, finishes: [] }))}
        >
          <TagGrid
            items={FINISH_OPTIONS}
            prefix="opt.finish"
            selected={config.finishes}
            query={q}
            onToggle={(id) => onChangeConfig((p) => ({ ...p, finishes: toggleInList(p.finishes, id) }))}
          />
        </AccordionSection>

        <AccordionSection
          id="telegram"
          title={t('dir.telegram')}
          count={telegramCount}
          open={isOpen('telegram')}
          locked={Boolean(categoryLocks.telegram)}
          onToggleOpen={() => toggleOpen('telegram')}
          onToggleLock={() => onToggleCategoryLock('telegram')}
          onClear={() =>
            onChangeConfig((p) => ({
              ...p,
              bubbleStyle: 'any',
              surfaceDepth: 'any',
              peerStyle: 'any',
              textTone: 'any',
            }))
          }
        >
          <div className="space-y-3">
            <InlineChoice<BubbleStyle>
              label={t('dir.tgBubble')}
              value={config.bubbleStyle}
              options={[
                { id: 'any', label: t('common.any') },
                { id: 'soft', label: t('dir.tgBubbleSoft') },
                { id: 'bold', label: t('dir.tgBubbleBold') },
                { id: 'neutral', label: t('dir.tgBubbleNeutral') },
                { id: 'contrast', label: t('dir.tgBubbleContrast') },
                { id: 'secondary', label: t('dir.tgBubbleSecondary') },
              ]}
              onChange={(v) => onChangeConfig((p) => ({ ...p, bubbleStyle: v }))}
            />
            <InlineChoice<SurfaceDepthStyle>
              label={t('dir.tgDepth')}
              value={config.surfaceDepth}
              options={[
                { id: 'any', label: t('common.any') },
                { id: 'flat', label: t('dir.tgDepthFlat') },
                { id: 'layered', label: t('dir.tgDepthLayered') },
                { id: 'high', label: t('dir.tgDepthHigh') },
              ]}
              onChange={(v) => onChangeConfig((p) => ({ ...p, surfaceDepth: v }))}
            />
            <InlineChoice<PeerNameStyle>
              label={t('dir.tgPeers')}
              value={config.peerStyle}
              options={[
                { id: 'any', label: t('common.any') },
                { id: 'harmonized', label: t('dir.tgPeersHarmonized') },
                { id: 'vivid', label: t('dir.tgPeersVivid') },
                { id: 'mono', label: t('dir.tgPeersMono') },
              ]}
              onChange={(v) => onChangeConfig((p) => ({ ...p, peerStyle: v }))}
            />
            <InlineChoice<TextToneStyle>
              label={t('dir.tgText')}
              value={config.textTone}
              options={[
                { id: 'any', label: t('common.any') },
                { id: 'crisp', label: t('dir.tgTextCrisp') },
                { id: 'tinted', label: t('dir.tgTextTinted') },
                { id: 'warm-eye', label: t('dir.tgTextWarmEye') },
              ]}
              onChange={(v) => onChangeConfig((p) => ({ ...p, textTone: v }))}
            />
          </div>
        </AccordionSection>
      </div>
    </div>
  );
}
