/**
 * Color Rules & Wheel pane:
 * Master "Break all color rules (totally random)" checkbox, live OKLCH color wheel,
 * 13 harmony geometries, 8 granular color-science toggles, chaos slider, and wallpaper style.
 */

import { HARMONY_OPTIONS, type GeneratorHarmony } from '../lib/generatorData';
import {
  BROKEN_RULES,
  RULE_BOOL_KEYS,
  STANDARD_RULES,
  type AngleTolerance,
  type ContrastLevel,
  type GeneratedRoll,
  type GeneratorConfig,
  type GeneratorRules,
  type WallpaperPairStyle,
} from '../lib/generatorEngine';
import { ColorWheelSvg } from './ColorWheelSvg';
import { useI18n } from '../lib/i18n';
import type { TranslationKey } from '../lib/i18n/en';

interface GeneratorRulesPaneProps {
  config: GeneratorConfig;
  activeRoll: GeneratedRoll;
  onChangeConfig: (updater: (prev: GeneratorConfig) => GeneratorConfig) => void;
}

const RULE_ITEMS: { key: keyof GeneratorRules; labelKey: TranslationKey; descKey: TranslationKey }[] = [
  {
    key: 'harmonyGeometry',
    labelKey: 'rules.harmonyGeometry',
    descKey: 'rules.harmonyGeometryDesc',
  },
  {
    key: 'hueShiftedShading',
    labelKey: 'rules.hueShiftedShading',
    descKey: 'rules.hueShiftedShadingDesc',
  },
  {
    key: 'proportion603010',
    labelKey: 'rules.proportion603010',
    descKey: 'rules.proportion603010Desc',
  },
  {
    key: 'contrastGuard',
    labelKey: 'rules.contrastGuard',
    descKey: 'rules.contrastGuardDesc',
  },
  {
    key: 'antiMud',
    labelKey: 'rules.antiMud',
    descKey: 'rules.antiMudDesc',
  },
  {
    key: 'semanticSafety',
    labelKey: 'rules.semanticSafety',
    descKey: 'rules.semanticSafetyDesc',
  },
  {
    key: 'temperatureUnity',
    labelKey: 'rules.temperatureUnity',
    descKey: 'rules.temperatureUnityDesc',
  },
  {
    key: 'colorBlindSafe',
    labelKey: 'rules.colorBlindSafe',
    descKey: 'rules.colorBlindSafeDesc',
  },
];

export function GeneratorRulesPane({ config, activeRoll, onChangeConfig }: GeneratorRulesPaneProps) {
  const { t, tOpt } = useI18n();
  const { rules } = config;
  const fallbackHarmony = HARMONY_OPTIONS.find((h) => h.id === activeRoll.harmonyUsed) || HARMONY_OPTIONS[0];
  const activeHarmonyMeta =
    activeRoll.isWild
      ? { label: t('gen.rulesBroken'), shortDesc: t('rules.wildDesc') }
      : activeRoll.harmonyUsed === 'random'
        ? { label: t('gen.freeHues'), shortDesc: t('rules.freeDesc') }
        : {
            label: tOpt('opt.harmony', fallbackHarmony.id, fallbackHarmony.label),
            shortDesc: tOpt('opt.harmonyDesc', fallbackHarmony.id, fallbackHarmony.shortDesc),
          };

  const handleToggleBreakAll = (checked: boolean) => {
    onChangeConfig((prev) => ({
      ...prev,
      rules: checked ? { ...BROKEN_RULES } : { ...STANDARD_RULES, contrastLevel: prev.rules.contrastLevel },
    }));
  };

  const handleToggleRule = (key: keyof GeneratorRules, checked: boolean) => {
    onChangeConfig((prev) => {
      const next: GeneratorRules = {
        ...prev.rules,
        [key]: checked,
        breakAllRules: false,
      };
      const anyOn = RULE_BOOL_KEYS.some((k) => Boolean(next[k]));
      if (!anyOn) next.breakAllRules = true;
      return { ...prev, rules: next };
    });
  };

  const setHarmony = (harmony: GeneratorHarmony) => {
    onChangeConfig((prev) => ({
      ...prev,
      harmony,
      rules: prev.rules.breakAllRules
        ? { ...prev.rules, breakAllRules: false, harmonyGeometry: true }
        : prev.rules,
    }));
  };

  return (
    <div className="px-4 py-3.5 space-y-5">
      {/* Master Break Rules checkbox */}
      <label
        className={`flex items-start gap-2.5 p-3 rounded-[var(--st-r-sm)] border cursor-pointer transition-colors ${
          rules.breakAllRules
            ? 'border-[var(--st-warning)] bg-[var(--st-elevated)]'
            : 'border-[var(--st-border)] bg-[var(--st-surface)] hover:bg-[var(--st-elevated)]'
        }`}
      >
        <input
          type="checkbox"
          checked={rules.breakAllRules}
          onChange={(e) => handleToggleBreakAll(e.target.checked)}
          className="mt-0.5 w-4 h-4 shrink-0 accent-[var(--st-accent)] cursor-pointer"
        />
        <span className="min-w-0">
          <span className="block text-xs font-semibold font-display">
            {t('rules.breakAllTitle')}
          </span>
          <span className="block text-[11px] text-[var(--st-muted)] leading-snug mt-0.5">
            {t('rules.breakAllDesc')}
          </span>
        </span>
      </label>

      {/* Live OKLCH Wheel + active rule readout */}
      <section className="flex items-center gap-4 pb-4 border-b border-[var(--st-border)]">
        <ColorWheelSvg
          nodes={activeRoll.wheelNodes}
          avoidColors={rules.breakAllRules ? [] : config.avoidColors}
          showHarmonyLines={rules.harmonyGeometry}
          isWild={activeRoll.isWild}
          size={128}
        />
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="text-xs font-semibold font-display">{activeHarmonyMeta.label}</div>
          <p className="text-[11px] text-[var(--st-muted)] leading-snug">{activeHarmonyMeta.shortDesc}</p>
          <div className="text-[11px] font-mono-num text-[var(--st-text)] pt-0.5">
            {t('rules.contrastReadout', { text: activeRoll.textContrast, accent: activeRoll.accentContrast })}
          </div>
          {config.avoidColors.length > 0 && !rules.breakAllRules && (
            <div className="text-[10.5px] text-[var(--st-muted)]">
              {t('rules.avoidedArcsNote')}
            </div>
          )}
        </div>
      </section>

      {/* Harmony Geometry Grid */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold font-display">{t('rules.harmonyHeading')}</h3>
          <div className="inline-flex p-0.5 rounded-[var(--st-r-sm)] bg-[var(--st-input)] border border-[var(--st-border)]">
            {(['strict', 'loose'] as AngleTolerance[]).map((tol) => (
              <button
                key={tol}
                type="button"
                aria-pressed={rules.angleTolerance === tol}
                disabled={rules.breakAllRules || !rules.harmonyGeometry}
                onClick={() => onChangeConfig((p) => ({ ...p, rules: { ...p.rules, angleTolerance: tol } }))}
                className={`px-2 py-0.5 text-[10.5px] font-medium rounded-[var(--st-r-xs)] disabled:opacity-40 ${
                  rules.angleTolerance === tol ? 'bg-[var(--st-elevated)] text-[var(--st-text)]' : 'text-[var(--st-muted)]'
                }`}
              >
                {tol === 'strict' ? t('rules.tolStrict') : t('rules.tolLoose')}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-1">
          {HARMONY_OPTIONS.map((opt) => {
            const active = config.harmony === opt.id && rules.harmonyGeometry && !rules.breakAllRules;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                title={tOpt('opt.harmonyDesc', opt.id, opt.shortDesc)}
                onClick={() => setHarmony(opt.id)}
                className={`px-2 py-1.5 text-[11px] font-medium rounded-[var(--st-r-xs)] border transition-colors whitespace-nowrap truncate ${
                  opt.id === 'any' ? 'col-span-3' : ''
                } ${
                  active
                    ? 'border-[var(--st-accent)] bg-[var(--st-accent-soft)] text-[var(--st-text)]'
                    : 'border-[var(--st-border)] bg-[var(--st-surface)] text-[var(--st-muted)] hover:text-[var(--st-text)]'
                }`}
              >
                {tOpt('opt.harmony', opt.id, opt.label)}
              </button>
            );
          })}
        </div>
      </section>

      {/* Granular Rule Checkboxes */}
      <section className="space-y-2.5 pt-4 border-t border-[var(--st-border)]">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold font-display">{t('rules.individualHeading')}</h3>
          <span className="text-[10.5px] text-[var(--st-muted)]">{t('rules.individualHint')}</span>
        </div>
        <div className="divide-y divide-[var(--st-border)]">
          {RULE_ITEMS.map((item) => {
            const checked = !rules.breakAllRules && Boolean(rules[item.key]);
            return (
              <div key={item.key} className="py-2">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => handleToggleRule(item.key, e.target.checked)}
                    className="mt-0.5 w-3.5 h-3.5 shrink-0 accent-[var(--st-accent)] cursor-pointer"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11.5px] font-medium leading-tight">{t(item.labelKey)}</span>
                    <span className="block text-[10.5px] text-[var(--st-muted)] leading-snug mt-0.5">{t(item.descKey)}</span>
                  </span>
                </label>

                {item.key === 'contrastGuard' && checked && (
                  <div className="mt-2 ms-6 grid grid-cols-4 gap-1">
                    {(
                      [
                        ['soft', t('rules.contrastSoft')],
                        ['aa', t('rules.contrastAA')],
                        ['aaa', t('rules.contrastAAA')],
                        ['eye-comfort', t('rules.contrastComfort')],
                      ] as [ContrastLevel, string][]
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={rules.contrastLevel === id}
                        onClick={() => onChangeConfig((p) => ({ ...p, rules: { ...p.rules, contrastLevel: id } }))}
                        className={`px-1.5 py-1 text-[10.5px] font-medium rounded-[var(--st-r-xs)] border whitespace-nowrap truncate ${
                          rules.contrastLevel === id
                            ? 'border-[var(--st-accent)] bg-[var(--st-accent-dim)] text-[var(--st-text)]'
                            : 'border-[var(--st-border)] text-[var(--st-muted)] hover:text-[var(--st-text)]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Chaos / Variation slider */}
      <section className="space-y-1.5 pt-4 border-t border-[var(--st-border)]">
        <div className="flex items-center justify-between text-xs">
          <label htmlFor="gen-chaos-range" className="font-semibold font-display">
            {t('rules.chaosHeading')}
          </label>
          <span className="font-mono-num text-[11px] text-[var(--st-muted)]" dir="ltr">
            {rules.breakAllRules ? t('rules.chaosRandom') : `${rules.chaos}%`}
          </span>
        </div>
        <input
          id="gen-chaos-range"
          type="range"
          min={0}
          max={100}
          step={1}
          disabled={rules.breakAllRules}
          value={rules.breakAllRules ? 100 : rules.chaos}
          onChange={(e) => onChangeConfig((p) => ({ ...p, rules: { ...p.rules, chaos: Number(e.target.value) } }))}
          className="studio-range disabled:opacity-40"
        />
        <div className="flex justify-between text-[10px] text-[var(--st-muted)]">
          <span>{t('rules.chaosTextbook')}</span>
          <span>{t('rules.chaosBalanced')}</span>
          <span>{t('rules.chaosWild')}</span>
        </div>
      </section>

      {/* Paired Wallpaper Style */}
      <section className="space-y-2 pt-4 border-t border-[var(--st-border)]">
        <h3 className="text-xs font-semibold font-display">{t('rules.wpStyleHeading')}</h3>
        <div className="grid grid-cols-3 gap-1">
          {(
            [
              ['auto', t('rules.wpAuto')],
              ['mesh', t('rules.wpMesh')],
              ['pattern-mesh', t('rules.wpPatternMesh')],
              ['gradient', t('rules.wpGradient')],
              ['solid', t('rules.wpSolid')],
            ] as [WallpaperPairStyle, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={config.wallpaperStyle === id}
              onClick={() => onChangeConfig((p) => ({ ...p, wallpaperStyle: id, pairWallpaper: true }))}
              className={`px-2 py-1.5 text-[11px] font-medium rounded-[var(--st-r-xs)] border whitespace-nowrap truncate ${
                config.wallpaperStyle === id
                  ? 'border-[var(--st-accent)] bg-[var(--st-accent-dim)] text-[var(--st-text)]'
                  : 'border-[var(--st-border)] text-[var(--st-muted)] hover:text-[var(--st-text)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
