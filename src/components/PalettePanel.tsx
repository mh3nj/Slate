/**
 * Custom Palette Generator panel: seed color, 6 harmony rules, lockable swatches,
 * 50-950 tonal scale, mood presets, and image palette extraction.
 */

import {
  Check,
  Copy,
  Dices,
  Eye,
  ImagePlus,
  Lock,
  Save,
  Shuffle,
  Unlock,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { buildTonalScale, isDarkColor, pickReadableText } from '../lib/color';
import {
  extractPaletteFromImage,
  generatePaletteSlots,
  mastersToSlots,
  MOOD_PRESETS,
  randomSeedHex,
  slotsToMasters,
  type HarmonyRule,
  type PaletteLocks,
  type PaletteSlots,
  type SurfaceTintStrength,
} from '../lib/paletteGen';
import type { HexColor, Masters, Wallpaper } from '../lib/types';
import { readAndResizeImageFile } from '../lib/wallpaper';
import { ColorPickerPopover } from './ColorPickerPopover';

interface PalettePanelProps {
  currentMasters: Masters;
  wallpaper: Wallpaper;
  recentColors: HexColor[];
  onPreviewMasters: (masters: Masters | null) => void;
  onApplyMasters: (masters: Masters, alsoSave?: boolean) => void;
}

const HARMONY_OPTIONS: { id: HarmonyRule; label: string }[] = [
  { id: 'analogous', label: 'Analogous' },
  { id: 'monochromatic', label: 'Mono' },
  { id: 'complementary', label: 'Complement' },
  { id: 'splitComplementary', label: 'Split Comp' },
  { id: 'triadic', label: 'Triadic' },
  { id: 'tetradic', label: 'Tetradic' },
];

const TINT_OPTIONS: { id: SurfaceTintStrength; label: string }[] = [
  { id: 'neutral', label: 'Neutral' },
  { id: 'subtle', label: 'Subtle' },
  { id: 'tinted', label: 'Tinted' },
  { id: 'rich', label: 'Rich' },
];

const SLOT_META: { key: keyof PaletteSlots; label: string }[] = [
  { key: 'canvas', label: 'Canvas' },
  { key: 'surface', label: 'Surface' },
  { key: 'accent', label: 'Accent' },
  { key: 'bubbleOut', label: 'Outgoing' },
  { key: 'secondary', label: 'Secondary' },
];

export function PalettePanel({
  currentMasters,
  wallpaper,
  recentColors,
  onPreviewMasters,
  onApplyMasters,
}: PalettePanelProps) {
  const [seed, setSeed] = useState<HexColor>(currentMasters.masterAccent);
  const [mode, setMode] = useState<'dark' | 'light'>(() => (isDarkColor(currentMasters.masterBg) ? 'dark' : 'light'));
  const [rule, setRule] = useState<HarmonyRule>('analogous');
  const [tint, setTint] = useState<SurfaceTintStrength>('subtle');
  const [slots, setSlots] = useState<PaletteSlots>(() => mastersToSlots(currentMasters));
  const [locks, setLocks] = useState<PaletteLocks>({
    canvas: false,
    surface: false,
    accent: false,
    bubbleOut: false,
    secondary: false,
  });
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [extractedSwatches, setExtractedSwatches] = useState<HexColor[]>([]);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [extracting, setExtracting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const tonalScale = useMemo(() => buildTonalScale(slots.accent), [slots.accent]);

  const updateSlots = (next: PaletteSlots, nextMode = mode) => {
    setSlots(next);
    if (isPreviewing) {
      onPreviewMasters(slotsToMasters(next, nextMode));
    }
  };

  const handleGenerate = (randomizeSeed = false) => {
    const nextSeed = randomizeSeed && !locks.accent ? randomSeedHex() : seed;
    if (randomizeSeed && !locks.accent) setSeed(nextSeed);
    const next = generatePaletteSlots({
      seed: nextSeed,
      rule,
      mode,
      tint,
      current: slots,
      locks,
    });
    updateSlots(next);
  };

  const handleSeedChange = (hex: HexColor) => {
    setSeed(hex);
    const next = generatePaletteSlots({
      seed: hex,
      rule,
      mode,
      tint,
      current: slots,
      locks,
      rng: () => 0.5,
    });
    updateSlots(next);
  };

  const handleModeChange = (nextMode: 'dark' | 'light') => {
    setMode(nextMode);
    const next = generatePaletteSlots({
      seed,
      rule,
      mode: nextMode,
      tint,
      current: slots,
      locks,
      rng: () => 0.5,
    });
    setSlots(next);
    if (isPreviewing) onPreviewMasters(slotsToMasters(next, nextMode));
  };

  const handleRuleChange = (nextRule: HarmonyRule) => {
    setRule(nextRule);
    const next = generatePaletteSlots({
      seed,
      rule: nextRule,
      mode,
      tint,
      current: slots,
      locks,
      rng: () => 0.5,
    });
    updateSlots(next);
  };

  const handleTintChange = (nextTint: SurfaceTintStrength) => {
    setTint(nextTint);
    const next = generatePaletteSlots({
      seed,
      rule,
      mode,
      tint: nextTint,
      current: slots,
      locks,
      rng: () => 0.5,
    });
    updateSlots(next);
  };

  const togglePreview = () => {
    if (isPreviewing) {
      setIsPreviewing(false);
      onPreviewMasters(null);
    } else {
      setIsPreviewing(true);
      onPreviewMasters(slotsToMasters(slots, mode));
    }
  };

  const handleApply = (alsoSave = false) => {
    setIsPreviewing(false);
    onPreviewMasters(null);
    onApplyMasters(slotsToMasters(slots, mode), alsoSave);
  };

  const copyHex = (hex: string) => {
    navigator.clipboard?.writeText(hex.toUpperCase()).catch(() => undefined);
    setCopiedHex(hex);
    window.setTimeout(() => setCopiedHex(null), 1100);
  };

  const runExtraction = async (src: string) => {
    setExtracting(true);
    setExtractError(null);
    try {
      const res = await extractPaletteFromImage(src);
      setMode(res.mode);
      setSeed(res.slots.accent);
      setExtractedSwatches(res.swatches);
      updateSlots(res.slots, res.mode);
    } catch (err) {
      setExtractError(err instanceof Error ? err.message : 'Could not extract colors from image.');
    } finally {
      setExtracting(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await readAndResizeImageFile(file, 640);
      await runExtraction(dataUrl);
    } catch (err) {
      setExtractError(err instanceof Error ? err.message : 'Unsupported image.');
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex-1 overflow-y-auto thin-scroll p-3.5 space-y-5">
        {/* Seed & Mode */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold font-display">Seed & Harmony</h2>
            <div className="inline-flex p-0.5 rounded-[var(--st-r-sm)] bg-[var(--st-input)] border border-[var(--st-border)]">
              {(['dark', 'light'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => handleModeChange(m)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-[var(--st-r-xs)] capitalize ${
                    mode === m ? 'bg-[var(--st-elevated)] text-[var(--st-text)]' : 'text-[var(--st-muted)]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ColorPickerPopover
              label="Seed color"
              value={seed}
              recentColors={recentColors}
              onChange={handleSeedChange}
              className="flex-1"
            />
            <button
              type="button"
              onClick={() => handleGenerate(false)}
              className="studio-btn text-xs !py-1.5"
              title="Regenerate unlocked swatches from current seed"
            >
              <Shuffle className="w-3.5 h-3.5" />
              Generate
            </button>
            <button
              type="button"
              onClick={() => handleGenerate(true)}
              aria-label="Randomize seed and palette"
              title="Random seed"
              className="studio-btn !p-1.5"
            >
              <Dices className="w-4 h-4" />
            </button>
          </div>

          {/* Harmony rules */}
          <div className="grid grid-cols-3 gap-1">
            {HARMONY_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleRuleChange(opt.id)}
                className={`px-2 py-1.5 text-[11px] font-medium rounded-[var(--st-r-xs)] border transition-colors whitespace-nowrap ${
                  rule === opt.id
                    ? 'border-[var(--st-accent)] bg-[var(--st-accent-soft)] text-[var(--st-text)]'
                    : 'border-[var(--st-border)] bg-[var(--st-surface)] text-[var(--st-muted)] hover:text-[var(--st-text)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Surface tint */}
          <div className="space-y-1">
            <span className="text-[11px] text-[var(--st-muted)]">Surface tint</span>
            <div className="grid grid-cols-4 gap-1">
              {TINT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleTintChange(opt.id)}
                  className={`px-2 py-1 text-[11px] font-medium rounded-[var(--st-r-xs)] border transition-colors ${
                    tint === opt.id
                      ? 'border-[var(--st-accent)] bg-[var(--st-accent-dim)] text-[var(--st-text)]'
                      : 'border-[var(--st-border)] text-[var(--st-muted)] hover:text-[var(--st-text)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Generated 5-Slot Palette */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold font-display">Core Palette</h3>
            <span className="text-[11px] text-[var(--st-muted)]">Lock any role before generating</span>
          </div>
          <div className="space-y-1.5">
            {SLOT_META.map(({ key, label }) => {
              const hex = slots[key];
              const locked = locks[key];
              return (
                <div
                  key={key}
                  className="flex items-center gap-2 p-1.5 rounded-[var(--st-r-sm)] border border-[var(--st-border)] bg-[var(--st-surface)]"
                >
                  <ColorPickerPopover
                    size="sm"
                    compact
                    label={label}
                    value={hex}
                    recentColors={recentColors}
                    onChange={(nextHex) => updateSlots({ ...slots, [key]: nextHex })}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium leading-tight">{label}</div>
                    <div className="font-mono-num text-[10.5px] text-[var(--st-muted)]">{hex.toUpperCase()}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyHex(hex)}
                    aria-label={`Copy ${label} hex`}
                    className="p-1.5 text-[var(--st-muted)] hover:text-[var(--st-text)]"
                  >
                    {copiedHex === hex ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setLocks((prev) => ({ ...prev, [key]: !prev[key] }))}
                    aria-label={locked ? `Unlock ${label}` : `Lock ${label}`}
                    aria-pressed={locked}
                    className={`p-1.5 rounded-[var(--st-r-xs)] ${
                      locked ? 'text-[var(--st-accent)] bg-[var(--st-accent-soft)]' : 'text-[var(--st-muted)] hover:text-[var(--st-text)]'
                    }`}
                  >
                    {locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Tonal Scale */}
        <section className="space-y-1.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold font-display">Accent Tonal Scale</h3>
            <span className="text-[11px] text-[var(--st-muted)]">Click shade to use</span>
          </div>
          <div className="grid grid-cols-11 gap-0.5 rounded-[var(--st-r-sm)] overflow-hidden border border-[var(--st-border)]">
            {tonalScale.map(({ stop, hex }) => (
              <button
                key={stop}
                type="button"
                onClick={() => {
                  updateSlots({ ...slots, accent: hex });
                  copyHex(hex);
                }}
                title={`${stop} · ${hex}`}
                aria-label={`Set accent to shade ${stop} (${hex})`}
                className="h-9 flex items-end justify-center pb-1 text-[8.5px] font-mono-num hover:opacity-90 transition-opacity"
                style={{ backgroundColor: hex, color: pickReadableText(hex) }}
              >
                {stop === 50 || stop === 500 || stop === 900 ? stop : ''}
              </button>
            ))}
          </div>
        </section>

        {/* Extract from Image */}
        <section className="space-y-2 pt-3 border-t border-[var(--st-border)]">
          <h3 className="text-xs font-semibold font-display">Extract from Image</h3>
          <div className="flex items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              disabled={extracting}
              onClick={() => fileRef.current?.click()}
              className="studio-btn flex-1 text-xs !py-1.5"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              {extracting ? 'Sampling...' : 'Upload Photo'}
            </button>
            {wallpaper?.kind === 'image' && (
              <button
                type="button"
                disabled={extracting}
                onClick={() => runExtraction(wallpaper.src)}
                className="studio-btn flex-1 text-xs !py-1.5"
              >
                From Wallpaper
              </button>
            )}
          </div>
          {extractError && (
            <p className="text-[11px]" style={{ color: 'var(--st-destructive)' }}>
              {extractError}
            </p>
          )}
          {extractedSwatches.length > 0 && (
            <div className="flex items-center gap-1.5">
              {extractedSwatches.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => handleSeedChange(hex)}
                  aria-label={`Use extracted color ${hex} as seed`}
                  title={`Seed with ${hex}`}
                  className="h-6 flex-1 rounded-[var(--st-r-xs)] border border-[var(--st-border)]"
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          )}
        </section>

        {/* Mood Presets */}
        <section className="space-y-2 pt-3 border-t border-[var(--st-border)]">
          <h3 className="text-xs font-semibold font-display">Curated Moods</h3>
          <div className="grid grid-cols-2 gap-2">
            {MOOD_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setMode(preset.mode);
                  setSeed(preset.seed);
                  setRule(preset.rule);
                  setTint(preset.tint);
                  setSlots(preset.slots);
                  if (isPreviewing) onPreviewMasters(slotsToMasters(preset.slots, preset.mode));
                }}
                className="p-2 rounded-[var(--st-r-sm)] border border-[var(--st-border)] bg-[var(--st-surface)] hover:bg-[var(--st-elevated)] text-left transition-colors"
              >
                <div className="flex h-4 rounded-[3px] overflow-hidden mb-1.5 border border-black/15">
                  {Object.values(preset.slots).map((c, i) => (
                    <span key={i} className="flex-1" style={{ backgroundColor: c }} />
                  ))}
                </div>
                <div className="text-[11.5px] font-medium truncate">{preset.name}</div>
                <div className="text-[10px] text-[var(--st-muted)] capitalize">{preset.mode}</div>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Sticky Footer Action Bar */}
      <div className="p-3 border-t border-[var(--st-border)] bg-[var(--st-sidebar)] flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={togglePreview}
          aria-pressed={isPreviewing}
          className={`studio-btn text-xs !py-1.5 ${
            isPreviewing ? 'border-[var(--st-accent)] text-[var(--st-accent)] bg-[var(--st-accent-soft)]' : ''
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          {isPreviewing ? 'Stop' : 'Preview'}
        </button>
        <button
          type="button"
          onClick={() => handleApply(false)}
          className="studio-btn flex-1 text-xs !py-1.5"
        >
          Apply
        </button>
        <button
          type="button"
          onClick={() => handleApply(true)}
          className="studio-btn studio-btn-primary text-xs !py-1.5"
        >
          <Save className="w-3.5 h-3.5" />
          Apply & Save
        </button>
      </div>
    </div>
  );
}
