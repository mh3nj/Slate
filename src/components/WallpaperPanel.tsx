/**
 * Wallpaper & Image Editor panel: curated photos, upload, full transform/crop/adjust/filter
 * controls, multi-stop gradients, mesh/aurora, seamless SVG patterns, and auto-match theme.
 */

import {
  Download,
  Eye,
  FlipHorizontal2,
  FlipVertical2,
  ImagePlus,
  Plus,
  RotateCcw,
  RotateCw,
  Trash2,
  Wand2,
} from 'lucide-react';
import { useRef, useState } from 'react';
import {
  CURATED_PHOTO_WALLPAPERS,
  GRADIENT_PRESETS,
  MESH_PRESETS,
} from '../data/wallpapers';
import { useI18n } from '../lib/i18n';
import { extractPaletteFromImage, slotsToMasters } from '../lib/paletteGen';
import { DEFAULT_IMAGE_EDITS, DEFAULT_PATTERN } from '../lib/project';
import type {
  HexColor,
  Masters,
  Palette,
  Wallpaper,
  WallpaperBlendMode,
  WallpaperImageEdits,
  WallpaperPattern,
} from '../lib/types';
import {
  buildGradientCss,
  buildMeshCss,
  buildThemeSyncedGradient,
  downloadWallpaper,
  FILTER_PRESETS,
  PATTERN_OPTIONS,
  readAndResizeImageFile,
} from '../lib/wallpaper';
import { slugify } from '../lib/export';
import { ColorPickerPopover } from './ColorPickerPopover';

interface WallpaperPanelProps {
  wallpaper: Wallpaper;
  masters: Masters;
  palette: Palette;
  themeName: string;
  recentColors: HexColor[];
  showOriginal: boolean;
  onToggleOriginal: (val: boolean) => void;
  onChangeWallpaper: (wp: Wallpaper, batchKey?: string) => void;
  onApplyMasters: (masters: Masters) => void;
}

type KindTab = 'image' | 'gradient' | 'mesh' | 'solid' | 'none';
type ImageSubTab = 'source' | 'adjust' | 'transform' | 'overlay';

const BLEND_MODES: { id: WallpaperBlendMode; label: string }[] = [
  { id: 'normal', label: 'Normal' },
  { id: 'multiply', label: 'Multiply' },
  { id: 'screen', label: 'Screen' },
  { id: 'overlay', label: 'Overlay' },
  { id: 'soft-light', label: 'Soft Light' },
];

function SliderRow({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-[var(--st-muted)]">{label}</span>
        <span dir="ltr" className="font-mono-num">
          {Number.isInteger(step) ? Math.round(value) : value.toFixed(2)}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="studio-range"
      />
    </label>
  );
}

function PatternControls({
  pattern,
  recentColors,
  onChange,
}: {
  pattern?: WallpaperPattern;
  recentColors: HexColor[];
  onChange: (p: WallpaperPattern) => void;
}) {
  const { t, tOpt } = useI18n();
  const active = pattern || DEFAULT_PATTERN;
  return (
    <div className="space-y-2.5 pt-3 border-t border-[var(--st-border)]">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold font-display">{t('wp.patternOverlay')}</span>
        {active.kind !== 'none' && (
          <ColorPickerPopover
            size="sm"
            compact
            label={t('wp.patternColor')}
            value={active.color}
            recentColors={recentColors}
            onChange={(color) => onChange({ ...active, color })}
          />
        )}
      </div>
      <div className="grid grid-cols-4 gap-1">
        {PATTERN_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange({ ...active, kind: opt.id })}
            className={`px-2 py-1 text-[11px] font-medium rounded-[var(--st-r-xs)] border transition-colors truncate ${
              active.kind === opt.id
                ? 'border-[var(--st-accent)] bg-[var(--st-accent-soft)] text-[var(--st-text)]'
                : 'border-[var(--st-border)] text-[var(--st-muted)] hover:text-[var(--st-text)]'
            }`}
          >
            {tOpt('pat', opt.id, opt.label)}
          </button>
        ))}
      </div>
      {active.kind !== 'none' && (
        <div className="space-y-2">
          <SliderRow
            label={t('wp.opacity')}
            value={Math.round(active.opacity * 100)}
            min={2}
            max={60}
            unit="%"
            onChange={(v) => onChange({ ...active, opacity: v / 100 })}
          />
          <SliderRow
            label={t('wp.scale')}
            value={active.scale}
            min={0.5}
            max={2.4}
            step={0.05}
            unit="x"
            onChange={(v) => onChange({ ...active, scale: v })}
          />
          <SliderRow
            label={t('wp.rotation')}
            value={active.rotation}
            min={0}
            max={180}
            unit="°"
            onChange={(v) => onChange({ ...active, rotation: v })}
          />
        </div>
      )}
    </div>
  );
}

export function WallpaperPanel({
  wallpaper,
  masters,
  palette,
  themeName,
  recentColors,
  showOriginal,
  onToggleOriginal,
  onChangeWallpaper,
  onApplyMasters,
}: WallpaperPanelProps) {
  const { t, tOpt } = useI18n();
  const [imgTab, setImgTab] = useState<ImageSubTab>('source');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [matching, setMatching] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [failedThumbs, setFailedThumbs] = useState<Record<string, boolean>>({});
  const fileRef = useRef<HTMLInputElement>(null);

  const activeKind: KindTab = wallpaper ? wallpaper.kind : 'none';
  const existingPattern = wallpaper && 'pattern' in wallpaper ? wallpaper.pattern : undefined;

  const switchKind = (kind: KindTab) => {
    onToggleOriginal(false);
    if (kind === 'none') {
      onChangeWallpaper(null);
      return;
    }
    if (kind === 'solid') {
      onChangeWallpaper({ kind: 'solid', color: masters.masterBg, pattern: existingPattern });
      return;
    }
    if (kind === 'gradient') {
      onChangeWallpaper({ ...buildThemeSyncedGradient(masters), pattern: existingPattern });
      return;
    }
    if (kind === 'mesh') {
      onChangeWallpaper({ ...MESH_PRESETS[0].wallpaper, pattern: existingPattern });
      return;
    }
    if (kind === 'image') {
      if (wallpaper?.kind === 'image') return;
      onChangeWallpaper({
        kind: 'image',
        src: CURATED_PHOTO_WALLPAPERS[0].src,
        mode: 'scale',
        edits: { ...DEFAULT_IMAGE_EDITS, tintColor: masters.masterAccent },
        pattern: existingPattern,
      });
    }
  };

  const updateImageEdits = (patch: Partial<WallpaperImageEdits>, batchKey?: string) => {
    if (wallpaper?.kind !== 'image') return;
    onChangeWallpaper({ ...wallpaper, edits: { ...wallpaper.edits, ...patch } }, batchKey);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);
    try {
      const dataUrl = await readAndResizeImageFile(file, 1920);
      onChangeWallpaper({
        kind: 'image',
        src: dataUrl,
        mode: 'scale',
        edits: { ...DEFAULT_IMAGE_EDITS, tintColor: masters.masterAccent },
        pattern: existingPattern,
      });
      setImgTab('adjust');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : t('wp.errLoad'));
    }
  };

  const handleAutoMatchTheme = async () => {
    if (wallpaper?.kind !== 'image') return;
    setMatching(true);
    setUploadError(null);
    try {
      const res = await extractPaletteFromImage(wallpaper.src);
      onApplyMasters(slotsToMasters(res.slots, res.mode));
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : t('wp.errSample'));
    } finally {
      setMatching(false);
    }
  };

  const handleQuickDownload = async (w: number, h: number) => {
    setExporting(true);
    try {
      await downloadWallpaper(wallpaper, palette, slugify(themeName), w, h, 'png');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Kind Selector */}
      <div className="p-3 pb-2 border-b border-[var(--st-border)] space-y-2 shrink-0">
        <div
          role="tablist"
          aria-label={t('wp.typeAria')}
          className="grid grid-cols-5 gap-1 p-1 rounded-[var(--st-r-sm)] bg-[var(--st-input)] border border-[var(--st-border)]"
        >
          {(
            [
              ['image', t('wp.kindImage')],
              ['gradient', t('wp.kindGradient')],
              ['mesh', t('wp.kindMesh')],
              ['solid', t('wp.kindSolid')],
              ['none', t('wp.kindNone')],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              role="tab"
              type="button"
              aria-selected={activeKind === id}
              onClick={() => switchKind(id)}
              className={`px-1 py-1.5 text-[11px] font-medium rounded-[var(--st-r-xs)] transition-colors whitespace-nowrap truncate ${
                activeKind === id
                  ? 'bg-[var(--st-elevated)] text-[var(--st-text)]'
                  : 'text-[var(--st-muted)] hover:text-[var(--st-text)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Image Editor Sub-tabs */}
        {wallpaper?.kind === 'image' && (
          <div className="grid grid-cols-4 gap-1">
            {(
              [
                ['source', t('wp.subSource')],
                ['adjust', t('wp.subAdjust')],
                ['transform', t('wp.subTransform')],
                ['overlay', t('wp.subOverlay')],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setImgTab(id)}
                className={`px-1.5 py-1 text-[11px] font-medium rounded-[var(--st-r-xs)] border transition-colors truncate ${
                  imgTab === id
                    ? 'border-[var(--st-accent)] bg-[var(--st-accent-soft)] text-[var(--st-text)]'
                    : 'border-[var(--st-border)] text-[var(--st-muted)] hover:text-[var(--st-text)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Scrollable Editor Body */}
      <div className="flex-1 overflow-y-auto thin-scroll p-3.5 space-y-4">
        {!wallpaper && (
          <div className="py-10 text-center space-y-2">
            <p className="text-xs font-medium">{t('wp.disabledTitle')}</p>
            <p className="text-[11.5px] text-[var(--st-muted)]">
              {t('wp.disabledDesc')}
            </p>
          </div>
        )}

        {/* IMAGE MODE */}
        {wallpaper?.kind === 'image' && (
          <>
            {imgTab === 'source' && (
              <div className="space-y-3">
                <input ref={fileRef} type="file" accept="image/*" onChange={handleUpload} className="hidden" />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="studio-btn studio-btn-primary flex-1 text-xs !py-2"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    {t('wp.uploadImage')}
                  </button>
                  <button
                    type="button"
                    disabled={matching}
                    onClick={handleAutoMatchTheme}
                    className="studio-btn text-xs !py-2"
                    title={t('wp.matchTitle')}
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    {matching ? t('wp.matching') : t('wp.matchTheme')}
                  </button>
                </div>

                {uploadError && (
                  <p className="text-[11px]" style={{ color: 'var(--st-destructive)' }}>
                    {uploadError}
                  </p>
                )}

                <div className="space-y-1.5">
                  <span className="text-xs font-semibold font-display">{t('wp.curated')}</span>
                  <div className="grid grid-cols-2 gap-2">
                    {CURATED_PHOTO_WALLPAPERS.map((item) => {
                      const active = wallpaper.src === item.src;
                      const broken = failedThumbs[item.id];
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() =>
                            onChangeWallpaper({
                              ...wallpaper,
                              src: item.src,
                              edits: { ...DEFAULT_IMAGE_EDITS, tintColor: masters.masterAccent },
                            })
                          }
                          className={`group rounded-[var(--st-r-sm)] overflow-hidden border text-start transition-colors ${
                            active ? 'border-[var(--st-accent)]' : 'border-[var(--st-border)] hover:border-[var(--st-muted)]'
                          }`}
                        >
                          <div
                            className="aspect-[16/10] w-full overflow-hidden"
                            style={{ background: item.fallbackGradient }}
                          >
                            {!broken && (
                              <img
                                src={item.src}
                                alt={item.name}
                                referrerPolicy="no-referrer"
                                onError={() => setFailedThumbs((p) => ({ ...p, [item.id]: true }))}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                              />
                            )}
                          </div>
                          <div className="px-2 py-1.5 bg-[var(--st-surface)]">
                            <div className="text-[11.5px] font-medium truncate">{item.name}</div>
                            <div className="text-[10px] text-[var(--st-muted)]">{item.mood}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Filter Presets */}
                <div className="space-y-1.5 pt-2 border-t border-[var(--st-border)]">
                  <span className="text-xs font-semibold font-display">{t('wp.colorGrade')}</span>
                  <div className="grid grid-cols-4 gap-1">
                    {FILTER_PRESETS.map((fp) => (
                      <button
                        key={fp.id}
                        type="button"
                        onClick={() => updateImageEdits({ preset: fp.id })}
                        className={`px-1.5 py-1.5 text-[11px] font-medium rounded-[var(--st-r-xs)] border transition-colors truncate ${
                          wallpaper.edits.preset === fp.id
                            ? 'border-[var(--st-accent)] bg-[var(--st-accent-soft)] text-[var(--st-text)]'
                            : 'border-[var(--st-border)] text-[var(--st-muted)] hover:text-[var(--st-text)]'
                        }`}
                      >
                        {tOpt('flt', fp.id, fp.label)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {imgTab === 'adjust' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold font-display">{t('wp.lightAndColor')}</span>
                  <button
                    type="button"
                    onClick={() =>
                      updateImageEdits({
                        brightness: 100,
                        contrast: 100,
                        saturation: 100,
                        exposure: 0,
                        temperature: 0,
                        hue: 0,
                        blur: 0,
                        vignette: 0,
                        grain: 0,
                      })
                    }
                    className="text-[11px] text-[var(--st-muted)] hover:text-[var(--st-text)] inline-flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" /> {t('common.reset')}
                  </button>
                </div>
                <SliderRow label={t('wp.exposure')} value={wallpaper.edits.exposure} min={-45} max={45} onChange={(v) => updateImageEdits({ exposure: v }, 'wp-exp')} />
                <SliderRow label={t('wp.brightness')} value={wallpaper.edits.brightness} min={50} max={160} unit="%" onChange={(v) => updateImageEdits({ brightness: v }, 'wp-bri')} />
                <SliderRow label={t('wp.contrast')} value={wallpaper.edits.contrast} min={50} max={160} unit="%" onChange={(v) => updateImageEdits({ contrast: v }, 'wp-con')} />
                <SliderRow label={t('wp.saturation')} value={wallpaper.edits.saturation} min={0} max={200} unit="%" onChange={(v) => updateImageEdits({ saturation: v }, 'wp-sat')} />
                <SliderRow label={t('wp.temperature')} value={wallpaper.edits.temperature} min={-50} max={50} onChange={(v) => updateImageEdits({ temperature: v }, 'wp-tmp')} />
                <SliderRow label={t('wp.hueShift')} value={wallpaper.edits.hue} min={-180} max={180} unit="°" onChange={(v) => updateImageEdits({ hue: v }, 'wp-hue')} />

                <div className="pt-2 border-t border-[var(--st-border)] space-y-3">
                  <span className="text-xs font-semibold font-display block">{t('wp.opticsTexture')}</span>
                  <SliderRow label={t('wp.blur')} value={wallpaper.edits.blur} min={0} max={24} unit="px" onChange={(v) => updateImageEdits({ blur: v }, 'wp-blr')} />
                  <SliderRow label={t('wp.vignette')} value={wallpaper.edits.vignette} min={0} max={100} unit="%" onChange={(v) => updateImageEdits({ vignette: v }, 'wp-vig')} />
                  <SliderRow label={t('wp.filmGrain')} value={wallpaper.edits.grain} min={0} max={60} unit="%" onChange={(v) => updateImageEdits({ grain: v }, 'wp-grn')} />
                </div>
              </div>
            )}

            {imgTab === 'transform' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold font-display">{t('wp.framingFit')}</span>
                  <button
                    type="button"
                    onClick={() =>
                      updateImageEdits({ rotate: 0, straighten: 0, flipX: false, flipY: false, zoom: 1, panX: 0, panY: 0 })
                    }
                    className="text-[11px] text-[var(--st-muted)] hover:text-[var(--st-text)] inline-flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" /> {t('common.reset')}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {(['scale', 'tile'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => onChangeWallpaper({ ...wallpaper, mode: m })}
                      className={`px-2 py-1.5 text-xs font-medium rounded-[var(--st-r-sm)] border ${
                        wallpaper.mode === m
                          ? 'border-[var(--st-accent)] bg-[var(--st-accent-soft)]'
                          : 'border-[var(--st-border)] text-[var(--st-muted)]'
                      }`}
                    >
                      {m === 'scale' ? t('wp.fillFrame') : t('wp.tileRepeat')}
                    </button>
                  ))}
                </div>

                {wallpaper.mode === 'scale' ? (
                  <>
                    <div className="grid grid-cols-4 gap-1.5">
                      <button
                        type="button"
                        aria-label={t('wp.rotateLeftAria')}
                        onClick={() => updateImageEdits({ rotate: (wallpaper.edits.rotate + 270) % 360 })}
                        className="studio-btn !p-2"
                        title={t('wp.rotateLeftTitle')}
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={t('wp.rotateRightAria')}
                        onClick={() => updateImageEdits({ rotate: (wallpaper.edits.rotate + 90) % 360 })}
                        className="studio-btn !p-2"
                        title={t('wp.rotateRightTitle')}
                      >
                        <RotateCw className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={t('wp.flipXAria')}
                        aria-pressed={wallpaper.edits.flipX}
                        onClick={() => updateImageEdits({ flipX: !wallpaper.edits.flipX })}
                        className={`studio-btn !p-2 ${wallpaper.edits.flipX ? 'border-[var(--st-accent)] text-[var(--st-accent)]' : ''}`}
                        title={t('wp.flipXTitle')}
                      >
                        <FlipHorizontal2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={t('wp.flipYAria')}
                        aria-pressed={wallpaper.edits.flipY}
                        onClick={() => updateImageEdits({ flipY: !wallpaper.edits.flipY })}
                        className={`studio-btn !p-2 ${wallpaper.edits.flipY ? 'border-[var(--st-accent)] text-[var(--st-accent)]' : ''}`}
                        title={t('wp.flipYTitle')}
                      >
                        <FlipVertical2 className="w-4 h-4" />
                      </button>
                    </div>
                    <SliderRow label={t('wp.straighten')} value={wallpaper.edits.straighten} min={-45} max={45} unit="°" onChange={(v) => updateImageEdits({ straighten: v }, 'wp-str')} />
                    <SliderRow label={t('wp.zoomCrop')} value={wallpaper.edits.zoom} min={1} max={3} step={0.05} unit="x" onChange={(v) => updateImageEdits({ zoom: v }, 'wp-zm')} />
                    <SliderRow label={t('wp.posX')} value={Math.round(wallpaper.edits.panX * 100)} min={-100} max={100} unit="%" onChange={(v) => updateImageEdits({ panX: v / 100 }, 'wp-px')} />
                    <SliderRow label={t('wp.posY')} value={Math.round(wallpaper.edits.panY * 100)} min={-100} max={100} unit="%" onChange={(v) => updateImageEdits({ panY: v / 100 }, 'wp-py')} />
                  </>
                ) : (
                  <SliderRow label={t('wp.tileSize')} value={wallpaper.edits.tileScale} min={100} max={480} unit="px" onChange={(v) => updateImageEdits({ tileScale: v }, 'wp-ts')} />
                )}
              </div>
            )}

            {imgTab === 'overlay' && (
              <div className="space-y-3">
                <SliderRow label={t('wp.readabilityDim')} value={wallpaper.edits.dim} min={0} max={85} unit="%" onChange={(v) => updateImageEdits({ dim: v }, 'wp-dim')} />
                <div className="space-y-2 pt-2 border-t border-[var(--st-border)]">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold font-display">{t('wp.colorTint')}</span>
                    <ColorPickerPopover
                      size="sm"
                      label={t('wp.tintColorLabel')}
                      value={wallpaper.edits.tintColor}
                      recentColors={recentColors}
                      onChange={(tintColor) => updateImageEdits({ tintColor })}
                    />
                  </div>
                  <SliderRow
                    label={t('wp.tintStrength')}
                    value={Math.round(wallpaper.edits.tintOpacity * 100)}
                    min={0}
                    max={85}
                    unit="%"
                    onChange={(v) => updateImageEdits({ tintOpacity: v / 100 }, 'wp-tint')}
                  />
                  <label className="block space-y-1">
                    <span className="text-[11px] text-[var(--st-muted)]">{t('wp.blendMode')}</span>
                    <select
                      value={wallpaper.edits.blendMode}
                      onChange={(e) => updateImageEdits({ blendMode: e.target.value as WallpaperBlendMode })}
                      className="studio-input w-full px-2 py-1.5 text-xs"
                    >
                      {BLEND_MODES.map((bm) => (
                        <option key={bm.id} value={bm.id}>
                          {tOpt('bld', bm.id, bm.label)}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <PatternControls
                  pattern={wallpaper.pattern}
                  recentColors={recentColors}
                  onChange={(pattern) => onChangeWallpaper({ ...wallpaper, pattern })}
                />
              </div>
            )}
          </>
        )}

        {/* GRADIENT MODE */}
        {wallpaper?.kind === 'gradient' && (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="grid grid-cols-3 gap-1 flex-1">
                {(
                  [
                    ['linear', t('wp.gradLinear')],
                    ['radial', t('wp.gradRadial')],
                    ['conic', t('wp.gradConic')],
                  ] as const
                ).map(([gt, label]) => (
                  <button
                    key={gt}
                    type="button"
                    onClick={() => onChangeWallpaper({ ...wallpaper, gradientType: gt })}
                    className={`px-2 py-1.5 text-[11px] font-medium rounded-[var(--st-r-xs)] border truncate ${
                      wallpaper.gradientType === gt
                        ? 'border-[var(--st-accent)] bg-[var(--st-accent-soft)]'
                        : 'border-[var(--st-border)] text-[var(--st-muted)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => onChangeWallpaper({ ...buildThemeSyncedGradient(masters), pattern: wallpaper.pattern })}
                className="studio-btn text-[11px] !py-1.5 !px-2"
                title={t('wp.syncTitle')}
              >
                <Wand2 className="w-3 h-3" /> {t('wp.sync')}
              </button>
            </div>

            {wallpaper.gradientType !== 'radial' && (
              <SliderRow
                label={t('wp.angle')}
                value={wallpaper.angle}
                min={0}
                max={360}
                unit="°"
                onChange={(angle) => onChangeWallpaper({ ...wallpaper, angle }, 'wp-ang')}
              />
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold font-display">
                  {t('wp.colorStops', { count: wallpaper.stops.length })}
                </span>
                {wallpaper.stops.length < 4 && (
                  <button
                    type="button"
                    onClick={() =>
                      onChangeWallpaper({
                        ...wallpaper,
                        stops: [...wallpaper.stops, { color: masters.masterAccent, position: 50 }],
                      })
                    }
                    className="text-[11px] font-medium inline-flex items-center gap-1"
                    style={{ color: 'var(--st-accent)' }}
                  >
                    <Plus className="w-3 h-3" /> {t('wp.addStop')}
                  </button>
                )}
              </div>
              {wallpaper.stops.map((stop, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <ColorPickerPopover
                    size="sm"
                    compact
                    label={t('wp.stopLabel', { index: idx + 1 })}
                    value={stop.color}
                    recentColors={recentColors}
                    onChange={(color) => {
                      const next = wallpaper.stops.map((s, i) => (i === idx ? { ...s, color } : s));
                      onChangeWallpaper({ ...wallpaper, stops: next }, `wp-st-${idx}`);
                    }}
                  />
                  <input
                    type="range"
                    aria-label={t('wp.stopPosAria', { index: idx + 1 })}
                    min={0}
                    max={100}
                    value={stop.position}
                    onChange={(e) => {
                      const pos = Number(e.target.value);
                      const next = wallpaper.stops.map((s, i) => (i === idx ? { ...s, position: pos } : s));
                      onChangeWallpaper({ ...wallpaper, stops: next }, `wp-sp-${idx}`);
                    }}
                    className="studio-range flex-1"
                  />
                  <span dir="ltr" className="font-mono-num text-[10.5px] text-[var(--st-muted)] w-8 text-end">
                    {stop.position}%
                  </span>
                  {wallpaper.stops.length > 2 && (
                    <button
                      type="button"
                      aria-label={t('wp.removeStopAria', { index: idx + 1 })}
                      onClick={() =>
                        onChangeWallpaper({
                          ...wallpaper,
                          stops: wallpaper.stops.filter((_, i) => i !== idx),
                        })
                      }
                      className="p-1 text-[var(--st-muted)] hover:text-[var(--st-destructive)]"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <SliderRow label={t('wp.readabilityDim')} value={wallpaper.dim || 0} min={0} max={70} unit="%" onChange={(dim) => onChangeWallpaper({ ...wallpaper, dim }, 'wp-gdim')} />
            <SliderRow label={t('wp.filmGrain')} value={wallpaper.grain || 0} min={0} max={45} unit="%" onChange={(grain) => onChangeWallpaper({ ...wallpaper, grain }, 'wp-ggrn')} />

            <div className="space-y-1.5 pt-2 border-t border-[var(--st-border)]">
              <span className="text-xs font-semibold font-display">{t('wp.gradientPresets')}</span>
              <div className="grid grid-cols-3 gap-1.5">
                {GRADIENT_PRESETS.map((gp) => (
                  <button
                    key={gp.id}
                    type="button"
                    onClick={() => onChangeWallpaper({ ...gp.wallpaper, pattern: wallpaper.pattern })}
                    className="rounded-[var(--st-r-sm)] overflow-hidden border border-[var(--st-border)] hover:border-[var(--st-accent)] text-start"
                  >
                    <div
                      className="h-10 w-full"
                      style={{ background: buildGradientCss(gp.wallpaper.gradientType, gp.wallpaper.angle, gp.wallpaper.stops) }}
                    />
                    <div className="px-1.5 py-1 text-[10px] truncate bg-[var(--st-surface)]">{gp.name}</div>
                  </button>
                ))}
              </div>
            </div>

            <PatternControls
              pattern={wallpaper.pattern}
              recentColors={recentColors}
              onChange={(pattern) => onChangeWallpaper({ ...wallpaper, pattern })}
            />
          </div>
        )}

        {/* MESH / AURORA MODE */}
        {wallpaper?.kind === 'mesh' && (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold font-display">{t('wp.baseCanvas')}</span>
              <ColorPickerPopover
                size="sm"
                label={t('wp.meshBaseLabel')}
                value={wallpaper.base}
                recentColors={recentColors}
                onChange={(base) => onChangeWallpaper({ ...wallpaper, base })}
              />
            </div>

            <div className="space-y-2.5">
              {wallpaper.blobs.map((blob, idx) => (
                <div
                  key={idx}
                  className="p-2 rounded-[var(--st-r-sm)] border border-[var(--st-border)] bg-[var(--st-surface)] space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium">{t('wp.glowPoint', { index: idx + 1 })}</span>
                    <ColorPickerPopover
                      size="sm"
                      label={t('wp.glowPoint', { index: idx + 1 })}
                      value={blob.color}
                      recentColors={recentColors}
                      onChange={(color) => {
                        const blobs = wallpaper.blobs.map((b, i) => (i === idx ? { ...b, color } : b));
                        onChangeWallpaper({ ...wallpaper, blobs }, `wp-mb-${idx}`);
                      }}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <SliderRow
                      label="X"
                      value={blob.x}
                      min={0}
                      max={100}
                      onChange={(x) => {
                        const blobs = wallpaper.blobs.map((b, i) => (i === idx ? { ...b, x } : b));
                        onChangeWallpaper({ ...wallpaper, blobs }, `wp-mbx-${idx}`);
                      }}
                    />
                    <SliderRow
                      label="Y"
                      value={blob.y}
                      min={0}
                      max={100}
                      onChange={(y) => {
                        const blobs = wallpaper.blobs.map((b, i) => (i === idx ? { ...b, y } : b));
                        onChangeWallpaper({ ...wallpaper, blobs }, `wp-mby-${idx}`);
                      }}
                    />
                    <SliderRow
                      label={t('wp.size')}
                      value={blob.radius}
                      min={25}
                      max={95}
                      onChange={(radius) => {
                        const blobs = wallpaper.blobs.map((b, i) => (i === idx ? { ...b, radius } : b));
                        onChangeWallpaper({ ...wallpaper, blobs }, `wp-mbr-${idx}`);
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <SliderRow label={t('wp.readabilityDim')} value={wallpaper.dim || 0} min={0} max={70} unit="%" onChange={(dim) => onChangeWallpaper({ ...wallpaper, dim }, 'wp-mdim')} />
            <SliderRow label={t('wp.filmGrain')} value={wallpaper.grain || 0} min={0} max={45} unit="%" onChange={(grain) => onChangeWallpaper({ ...wallpaper, grain }, 'wp-mgrn')} />

            <div className="space-y-1.5 pt-2 border-t border-[var(--st-border)]">
              <span className="text-xs font-semibold font-display">{t('wp.meshPresets')}</span>
              <div className="grid grid-cols-2 gap-1.5">
                {MESH_PRESETS.map((mp) => (
                  <button
                    key={mp.id}
                    type="button"
                    onClick={() => onChangeWallpaper({ ...mp.wallpaper, pattern: wallpaper.pattern })}
                    className="rounded-[var(--st-r-sm)] overflow-hidden border border-[var(--st-border)] hover:border-[var(--st-accent)] text-start"
                  >
                    <div className="h-10 w-full" style={{ background: buildMeshCss(mp.wallpaper.base, mp.wallpaper.blobs) }} />
                    <div className="px-2 py-1 text-[10.5px] truncate bg-[var(--st-surface)]">{mp.name}</div>
                  </button>
                ))}
              </div>
            </div>

            <PatternControls
              pattern={wallpaper.pattern}
              recentColors={recentColors}
              onChange={(pattern) => onChangeWallpaper({ ...wallpaper, pattern })}
            />
          </div>
        )}

        {/* SOLID MODE */}
        {wallpaper?.kind === 'solid' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold font-display">{t('wp.solidFill')}</span>
              <ColorPickerPopover
                label={t('wp.solidColorLabel')}
                value={wallpaper.color}
                recentColors={recentColors}
                onChange={(color) => onChangeWallpaper({ ...wallpaper, color })}
              />
            </div>
            <PatternControls
              pattern={wallpaper.pattern}
              recentColors={recentColors}
              onChange={(pattern) => onChangeWallpaper({ ...wallpaper, pattern })}
            />
          </div>
        )}
      </div>

      {/* Footer Actions */}
      {wallpaper && (
        <div className="p-3 border-t border-[var(--st-border)] bg-[var(--st-sidebar)] flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onToggleOriginal(!showOriginal)}
            aria-pressed={showOriginal}
            className={`studio-btn text-xs !py-1.5 ${
              showOriginal ? 'border-[var(--st-accent)] text-[var(--st-accent)] bg-[var(--st-accent-soft)]' : ''
            }`}
            title={t('wp.compareTitle')}
          >
            <Eye className="w-3.5 h-3.5" />
            {t('wp.compare')}
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => handleQuickDownload(1920, 1080)}
            className="studio-btn flex-1 text-xs !py-1.5"
            title={t('wp.downloadDesktopTitle')}
          >
            <Download className="w-3.5 h-3.5" />
            {t('common.desktop')}
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => handleQuickDownload(1080, 2340)}
            className="studio-btn flex-1 text-xs !py-1.5"
            title={t('wp.downloadMobileTitle')}
          >
            <Download className="w-3.5 h-3.5" />
            {t('common.mobile')}
          </button>
        </div>
      )}
    </div>
  );
}
