/**
 * Reactive Slate SVG logo mark and logotype (vectorized from mh3nj/slate).
 * Automatically adapts to --st-logo-mark and --st-logo-type CSS variables.
 */

import {
  SLATE_MARK_D,
  SLATE_MARK_VIEWBOX,
  SLATE_TYPE_D,
  SLATE_TYPE_VIEWBOX,
} from '../data/logoPaths';
import type { LogoDisplayMode } from '../lib/types';

interface SlateLogoProps {
  variant?: LogoDisplayMode;
  height?: number;
  markColor?: string;
  typeColor?: string;
  customSvg?: { viewBox: string; paths: string[] } | null;
  className?: string;
}

export function SlateLogo({
  variant = 'lockup',
  height = 24,
  markColor = 'var(--st-logo-mark)',
  typeColor = 'var(--st-logo-type)',
  customSvg,
  className = '',
}: SlateLogoProps) {
  const typeHeight = Math.round(height * 0.66);
  const typeWidth = Math.round(typeHeight * (420 / 72));

  return (
    <span
      dir="ltr"
      className={`inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0 ${className}`}
    >
      {customSvg && customSvg.paths.length > 0 ? (
        <svg
          width={height}
          height={height}
          viewBox={customSvg.viewBox}
          aria-hidden="true"
          className="shrink-0 transition-colors duration-150"
          style={{ color: markColor }}
        >
          {customSvg.paths.map((d, i) => (
            <path key={i} d={d} fill="currentColor" fillRule="evenodd" />
          ))}
        </svg>
      ) : (
        <svg
          width={height}
          height={height}
          viewBox={SLATE_MARK_VIEWBOX}
          aria-hidden="true"
          className="shrink-0 transition-colors duration-150"
        >
          <path d={SLATE_MARK_D} fill={markColor} fillRule="evenodd" />
        </svg>
      )}
      {variant === 'lockup' && (
        <svg
          width={typeWidth}
          height={typeHeight}
          viewBox={SLATE_TYPE_VIEWBOX}
          aria-hidden="true"
          className="shrink-0 transition-colors duration-150"
        >
          <path d={SLATE_TYPE_D} fill={typeColor} fillRule="evenodd" />
        </svg>
      )}
      <span className="sr-only">Slate</span>
    </span>
  );
}

/** Generate a tiny live SVG favicon data URI tinted to the active logo mark color. */
export function buildFaviconDataUrl(markColor: string, bgColor: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240"><rect width="240" height="240" rx="56" fill="${bgColor}"/><g transform="translate(20 20)"><path d="${SLATE_MARK_D}" fill="${markColor}" fill-rule="evenodd"/></g></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
