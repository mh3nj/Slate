/**
 * Renders the live Telegram wallpaper layer (photo with edits, gradient, mesh, solid,
 * seamless SVG pattern, duotone, tint, dim, vignette, and grain) with resilient fallback.
 */

import { useMemo, useState } from 'react';
import { CURATED_PHOTO_WALLPAPERS } from '../data/wallpapers';
import { clamp, hexToCssRgba, isDarkColor, mix } from '../lib/color';
import type { Palette, Wallpaper, WallpaperPattern } from '../lib/types';
import {
  buildGradientCss,
  buildImageFilterCss,
  buildMeshLayersCss,
  buildPatternDataUrl,
  GRAIN_DATA_URL,
} from '../lib/wallpaper';

interface WallpaperBackdropProps {
  wallpaper: Wallpaper;
  palette: Palette;
  showOriginal?: boolean;
  className?: string;
}

function PatternLayer({ pattern }: { pattern?: WallpaperPattern }) {
  const url = useMemo(() => buildPatternDataUrl(pattern), [pattern]);
  if (!url || !pattern) return null;
  const baseTile =
    pattern.kind === 'dots'
      ? 24
      : pattern.kind === 'grid'
        ? 32
        : pattern.kind === 'diagonal'
          ? 24
          : pattern.kind === 'topo'
            ? 96
            : pattern.kind === 'geometric'
              ? 56
              : 128;
  const tileSize = Math.max(12, Math.round(baseTile * clamp(pattern.scale, 0.4, 3)));
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-[-25%] origin-center"
      style={{
        backgroundImage: `url("${url}")`,
        backgroundRepeat: 'repeat',
        backgroundSize: `${tileSize}px ${tileSize}px`,
        opacity: clamp(pattern.opacity, 0, 1),
        transform: pattern.rotation ? `rotate(${pattern.rotation}deg)` : undefined,
      }}
    />
  );
}

function GrainLayer({ amount }: { amount?: number }) {
  if (!amount || amount <= 0) return null;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 mix-blend-overlay"
      style={{
        backgroundImage: `url("${GRAIN_DATA_URL}")`,
        backgroundRepeat: 'repeat',
        opacity: clamp(amount / 100, 0, 0.55),
      }}
    />
  );
}

export function WallpaperBackdrop({
  wallpaper,
  palette,
  showOriginal = false,
  className = '',
}: WallpaperBackdropProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const dark = isDarkColor(palette.bgPrimary || '#0E1621');

  const fallbackBg = useMemo(
    () => `linear-gradient(160deg, ${palette.bgPrimary}, ${mix(palette.bgPrimary, palette.accentPrimary, 0.08)})`,
    [palette.bgPrimary, palette.accentPrimary],
  );

  if (!wallpaper) {
    return (
      <div
        key="none"
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
        style={{ backgroundColor: palette.bgPrimary, backgroundImage: fallbackBg }}
      />
    );
  }

  if (wallpaper.kind === 'solid') {
    return (
      <div
        key="solid"
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
        style={{ backgroundColor: wallpaper.color }}
      >
        {!showOriginal && <PatternLayer pattern={wallpaper.pattern} />}
      </div>
    );
  }

  if (wallpaper.kind === 'gradient') {
    return (
      <div
        key="gradient"
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
        style={{
          backgroundColor: palette.bgPrimary,
          backgroundImage: buildGradientCss(wallpaper.gradientType, wallpaper.angle, wallpaper.stops),
        }}
      >
        {!showOriginal && wallpaper.dim ? (
          <div
            className="absolute inset-0"
            style={{ backgroundColor: hexToCssRgba(dark ? '#000000' : '#FFFFFF', wallpaper.dim / 100) }}
          />
        ) : null}
        {!showOriginal && <PatternLayer pattern={wallpaper.pattern} />}
        {!showOriginal && <GrainLayer amount={wallpaper.grain} />}
      </div>
    );
  }

  if (wallpaper.kind === 'mesh') {
    return (
      <div
        key="mesh"
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
        style={{
          backgroundColor: wallpaper.base,
          backgroundImage: buildMeshLayersCss(wallpaper.blobs),
        }}
      >
        {!showOriginal && wallpaper.dim ? (
          <div
            className="absolute inset-0"
            style={{ backgroundColor: hexToCssRgba(dark ? '#000000' : '#FFFFFF', wallpaper.dim / 100) }}
          />
        ) : null}
        {!showOriginal && <PatternLayer pattern={wallpaper.pattern} />}
        {!showOriginal && <GrainLayer amount={wallpaper.grain} />}
      </div>
    );
  }

  // Image wallpaper with non-destructive live edits
  const { edits } = wallpaper;
  const curatedFallback = CURATED_PHOTO_WALLPAPERS.find((w) => w.src === wallpaper.src)?.fallbackGradient;
  const isBroken = failedSrc === wallpaper.src;
  const totalDeg = showOriginal ? 0 : edits.rotate + edits.straighten;
  const blurPad = showOriginal ? 1 : edits.blur > 0 ? 1 + edits.blur * 0.014 : 1;
  const straightenPad = showOriginal ? 1 : edits.straighten ? 1.25 : 1;
  const scaleX = (showOriginal ? 1 : clamp(edits.zoom, 1, 3) * blurPad * straightenPad) * (!showOriginal && edits.flipX ? -1 : 1);
  const scaleY = (showOriginal ? 1 : clamp(edits.zoom, 1, 3) * blurPad * straightenPad) * (!showOriginal && edits.flipY ? -1 : 1);
  const tx = showOriginal ? 0 : edits.panX * 32;
  const ty = showOriginal ? 0 : edits.panY * 32;

  return (
    <div
      key="image"
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      style={{ backgroundColor: palette.bgPrimary, backgroundImage: curatedFallback || fallbackBg }}
    >
      {!isBroken && wallpaper.mode === 'tile' ? (
        <div
          className="absolute inset-[-12%]"
          style={{
            backgroundImage: `url("${wallpaper.src}")`,
            backgroundRepeat: 'repeat',
            backgroundSize: `${clamp(edits.tileScale || 240, 80, 640)}px auto`,
            filter: showOriginal ? 'none' : buildImageFilterCss(edits),
          }}
        />
      ) : !isBroken ? (
        <img
          src={wallpaper.src}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(wallpaper.src)}
          className="absolute inset-0 w-full h-full object-cover select-none"
          style={{
            filter: showOriginal ? 'none' : buildImageFilterCss(edits),
            transform: `translate(${tx}%, ${ty}%) rotate(${totalDeg}deg) scale(${scaleX}, ${scaleY})`,
            transformOrigin: 'center center',
          }}
        />
      ) : null}

      {/* Duotone theme-linked grade */}
      {!showOriginal && edits.preset === 'duotone' && (
        <>
          <div
            className="absolute inset-0 mix-blend-multiply"
            style={{ backgroundColor: palette.accentPrimary }}
          />
          <div
            className="absolute inset-0"
            style={{
              backgroundColor: mix(palette.bgPrimary, '#000000', dark ? 0.1 : 0.72),
              mixBlendMode: dark ? 'lighten' : 'screen',
            }}
          />
        </>
      )}

      {/* Tint overlay */}
      {!showOriginal && edits.tintOpacity > 0 && (
        <div
          className="absolute inset-0"
          style={{
            backgroundColor: hexToCssRgba(edits.tintColor, clamp(edits.tintOpacity, 0, 1)),
            mixBlendMode: edits.blendMode,
          }}
        />
      )}

      {/* Readability dim */}
      {!showOriginal && edits.dim > 0 && (
        <div
          className="absolute inset-0"
          style={{ backgroundColor: hexToCssRgba(dark ? '#000000' : '#FFFFFF', edits.dim / 100) }}
        />
      )}

      {/* Vignette */}
      {!showOriginal && edits.vignette > 0 && (
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(circle, rgba(0,0,0,0) 42%, rgba(0,0,0,${clamp((edits.vignette / 100) * 0.82, 0, 0.85)}) 100%)`,
          }}
        />
      )}

      {!showOriginal && <PatternLayer pattern={wallpaper.pattern} />}
      {!showOriginal && <GrainLayer amount={edits.grain} />}
    </div>
  );
}
