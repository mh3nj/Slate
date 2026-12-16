/**
 * Fast, custom HSV + Hex + Alpha + EyeDropper color swatch popover.
 */

import { Check, Copy, Pipette, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  clamp,
  contrastRatio,
  hexToHsv,
  hsvToHex,
  isValidHex,
  normalizeHex,
  parseHex,
  rgbaToHex,
} from '../lib/color';
import { useI18n } from '../lib/i18n';
import type { HexColor } from '../lib/types';

interface ColorPickerPopoverProps {
  value: HexColor;
  onChange: (hex: HexColor) => void;
  label: string;
  allowAlpha?: boolean;
  contrastAgainst?: HexColor;
  recentColors?: HexColor[];
  onReset?: () => void;
  size?: 'sm' | 'md' | 'swatch';
  compact?: boolean;
  className?: string;
  ariaLabel?: string;
}

declare global {
  interface Window {
    EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> };
  }
}

export function ColorPickerPopover({
  value,
  onChange,
  label,
  allowAlpha = false,
  contrastAgainst,
  recentColors = [],
  onReset,
  size = 'md',
  compact = false,
  className = '',
  ariaLabel,
}: ColorPickerPopoverProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [hexDraft, setHexDraft] = useState(value.toUpperCase());
  const [copied, setCopied] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const svRef = useRef<HTMLDivElement>(null);
  const hueRef = useRef<number>(hexToHsv(value).h);

  const hsv = hexToHsv(value);
  if (hsv.s > 1 && hsv.v > 1) {
    hueRef.current = hsv.h;
  }
  const activeHue = hsv.s <= 1 || hsv.v <= 1 ? hueRef.current : hsv.h;
  const parsed = parseHex(value);
  const alphaPct = Math.round((parsed.a / 255) * 100);
  const ratio = contrastAgainst ? contrastRatio(value, contrastAgainst) : null;

  useEffect(() => {
    setHexDraft(value.toUpperCase());
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const updatePosition = () => {
      const el = triggerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const panelW = 248;
      const panelH = allowAlpha ? 336 : 304;
      let left = document.documentElement.dir === 'rtl' ? rect.right - panelW : rect.left;
      if (left + panelW > window.innerWidth - 12) left = window.innerWidth - panelW - 12;
      if (left < 12) left = 12;
      let top = rect.bottom + 8;
      if (top + panelH > window.innerHeight - 12) top = rect.top - panelH - 8;
      if (top < 12) top = 12;
      setPos({ top, left });
    };
    updatePosition();

    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (panelRef.current?.contains(target) || triggerRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, allowAlpha]);

  const updateSvFromPointer = (clientX: number, clientY: number) => {
    const box = svRef.current?.getBoundingClientRect();
    if (!box) return;
    const s = clamp(((clientX - box.left) / box.width) * 100, 0, 100);
    const v = clamp((1 - (clientY - box.top) / box.height) * 100, 0, 100);
    onChange(hsvToHex(activeHue, s, v, allowAlpha ? parsed.a : 255));
  };

  const handleSvPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    updateSvFromPointer(e.clientX, e.clientY);
  };

  const handleSvPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.buttons !== 1) return;
    updateSvFromPointer(e.clientX, e.clientY);
  };

  const handleHexChange = (raw: string) => {
    setHexDraft(raw.toUpperCase());
    if (isValidHex(raw)) {
      const norm = normalizeHex(raw, value);
      if (allowAlpha) {
        onChange(norm);
      } else {
        const p = parseHex(norm);
        onChange(rgbaToHex({ r: p.r, g: p.g, b: p.b, a: 255 }));
      }
    }
  };

  const handleCopy = () => {
    navigator.clipboard?.writeText(value.toUpperCase()).catch(() => undefined);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  };

  const handleEyeDropper = async () => {
    if (!window.EyeDropper) return;
    try {
      const res = await new window.EyeDropper().open();
      if (res?.sRGBHex) onChange(normalizeHex(res.sRGBHex, value));
    } catch {
      // User dismissed eyedropper
    }
  };

  const hueColor = hsvToHex(activeHue, 100, 100);

  return (
    <>
      {size === 'swatch' ? (
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-label={ariaLabel || t('picker.editAria', { label, value })}
          aria-expanded={open}
          title={`${label} · ${value.toUpperCase()}`}
          className={`group flex flex-col items-start gap-1.5 text-start w-full ${className}`}
        >
          <span
            className="checker-bg block w-full h-11 rounded-[var(--st-r-sm)] border border-[var(--st-border)] overflow-hidden transition-transform duration-150 group-hover:scale-[1.02]"
          >
            <span className="block w-full h-full" style={{ backgroundColor: value }} />
          </span>
          <span className="text-[11px] font-medium leading-tight text-[var(--st-text)] truncate w-full">
            {label}
          </span>
        </button>
      ) : (
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-label={ariaLabel || t('picker.editAria', { label, value })}
          aria-expanded={open}
          className={`inline-flex items-center gap-2 rounded-[var(--st-r-sm)] border border-[var(--st-border)] bg-[var(--st-input)] hover:bg-[var(--st-elevated)] transition-colors ${
            size === 'sm' ? 'px-1.5 py-1' : 'px-2 py-1.5'
          } ${className}`}
        >
          <span
            className={`checker-bg rounded-[4px] border border-black/20 shrink-0 overflow-hidden ${
              size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'
            }`}
          >
            <span className="block w-full h-full" style={{ backgroundColor: value }} />
          </span>
          {!compact && (
            <span dir="ltr" className="font-mono-num text-[11px] text-[var(--st-text)] uppercase tracking-tight">
              {value.toUpperCase()}
            </span>
          )}
        </button>
      )}

      {open &&
        createPortal(
          <div
            ref={panelRef}
            role="dialog"
            aria-label={t('picker.dialogAria', { label })}
            style={{ top: pos.top, left: pos.left }}
            className="fixed z-50 w-[248px] rounded-[var(--st-r-md)] border border-[var(--st-border)] bg-[var(--st-surface)] p-3 shadow-2xl text-[var(--st-text)]"
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-semibold truncate">{label}</span>
              {ratio !== null && (
                <span
                  className="font-mono-num text-[11px] shrink-0"
                  style={{
                    color:
                      ratio >= 4.5
                        ? 'var(--st-positive)'
                        : ratio >= 3
                          ? 'var(--st-warning)'
                          : 'var(--st-destructive)',
                  }}
                >
                  <span dir="ltr">{ratio.toFixed(1)}:1</span>{' '}
                  {ratio >= 4.5 ? t('common.contrastAA') : ratio >= 3 ? t('common.contrastLg') : t('common.contrastLow')}
                </span>
              )}
            </div>

            {/* Saturation / Value plane */}
            <div
              ref={svRef}
              dir="ltr"
              onPointerDown={handleSvPointerDown}
              onPointerMove={handleSvPointerMove}
              className="relative w-full h-36 rounded-[var(--st-r-sm)] border border-black/20 cursor-crosshair select-none touch-none mb-3"
              style={{
                backgroundColor: hueColor,
                backgroundImage:
                  'linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent)',
              }}
            >
              <span
                className="pointer-events-none absolute w-3.5 h-3.5 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.6)] -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${hsv.s}%`, top: `${100 - hsv.v}%`, backgroundColor: value }}
              />
            </div>

            {/* Hue slider */}
            <div className="mb-2.5">
              <input
                type="range"
                dir="ltr"
                aria-label={t('picker.hue')}
                min={0}
                max={359}
                value={Math.round(activeHue)}
                onChange={(e) => {
                  const h = Number(e.target.value);
                  hueRef.current = h;
                  onChange(hsvToHex(h, hsv.s, hsv.v, allowAlpha ? parsed.a : 255));
                }}
                className="w-full h-3 rounded-full appearance-none cursor-pointer border border-black/20"
                style={{
                  background:
                    'linear-gradient(to right, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)',
                }}
              />
            </div>

            {/* Alpha slider */}
            {allowAlpha && (
              <div className="mb-2.5 flex items-center gap-2">
                <input
                  type="range"
                  dir="ltr"
                  aria-label={t('picker.opacity')}
                  min={0}
                  max={100}
                  value={alphaPct}
                  onChange={(e) => {
                    const a = Math.round((Number(e.target.value) / 100) * 255);
                    onChange(rgbaToHex({ ...parsed, a }));
                  }}
                  className="studio-range flex-1"
                />
                <span dir="ltr" className="font-mono-num text-[11px] text-[var(--st-muted)] w-9 text-end">
                  {alphaPct}%
                </span>
              </div>
            )}

            {/* Hex input + actions */}
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                dir="ltr"
                aria-label={t('picker.hexAria')}
                value={hexDraft}
                onChange={(e) => handleHexChange(e.target.value)}
                onBlur={() => setHexDraft(value.toUpperCase())}
                className="studio-input font-mono-num text-xs px-2 py-1.5 w-full min-w-0 uppercase"
                spellCheck={false}
              />
              <button
                type="button"
                onClick={handleCopy}
                aria-label={t('picker.copyAria')}
                title={t('picker.copyTitle')}
                className="studio-btn studio-btn-ghost !p-1.5 border border-[var(--st-border)]"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
              {typeof window !== 'undefined' && Boolean(window.EyeDropper) && (
                <button
                  type="button"
                  onClick={handleEyeDropper}
                  aria-label={t('picker.eyedropperAria')}
                  title={t('picker.eyedropperTitle')}
                  className="studio-btn studio-btn-ghost !p-1.5 border border-[var(--st-border)]"
                >
                  <Pipette className="w-3.5 h-3.5" />
                </button>
              )}
              {onReset && (
                <button
                  type="button"
                  onClick={() => {
                    onReset();
                    setOpen(false);
                  }}
                  aria-label={t('picker.resetAria')}
                  title={t('picker.resetTitle')}
                  className="studio-btn studio-btn-ghost !p-1.5 border border-[var(--st-border)]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* RGB numeric readout */}
            <div dir="ltr" className="mt-2 grid grid-cols-3 gap-1.5 text-[11px] font-mono-num text-[var(--st-muted)]">
              <span>R {parsed.r}</span>
              <span>G {parsed.g}</span>
              <span>B {parsed.b}</span>
            </div>

            {/* Recent colors */}
            {recentColors.length > 0 && (
              <div className="mt-2.5 pt-2 border-t border-[var(--st-border)]">
                <div className="text-[11px] text-[var(--st-muted)] mb-1.5">{t('picker.recent')}</div>
                <div className="flex flex-wrap gap-1.5">
                  {recentColors.slice(0, 10).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => onChange(c)}
                      aria-label={t('picker.useRecentAria', { color: c })}
                      title={c}
                      className="w-4 h-4 rounded-[3px] border border-black/25 hover:scale-110 transition-transform"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>,
          document.body,
        )}
    </>
  );
}
