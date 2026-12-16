/**
 * Slate — wallpaper rendering, seamless SVG patterns, filter presets, and high-res canvas export.
 */

import { clamp, hexToCssRgba, isDarkColor, mix, parseHex } from './color';
import type {
  HexColor,
  Masters,
  Palette,
  Wallpaper,
  WallpaperFilterPreset,
  WallpaperImage,
  WallpaperImageEdits,
  WallpaperPattern,
  WallpaperPatternKind,
} from './types';
import { base64ToUint8Array, downloadBlob } from './zip';

export const FILTER_PRESETS: { id: WallpaperFilterPreset; label: string }[] = [
  { id: 'none', label: 'Original' },
  { id: 'matte', label: 'Matte' },
  { id: 'vivid', label: 'Vivid' },
  { id: 'noir', label: 'Noir' },
  { id: 'faded', label: 'Faded' },
  { id: 'warm', label: 'Warm' },
  { id: 'cool', label: 'Cool' },
  { id: 'duotone', label: 'Duotone' },
];

export const PATTERN_OPTIONS: { id: WallpaperPatternKind; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'dots', label: 'Dots' },
  { id: 'grid', label: 'Grid' },
  { id: 'diagonal', label: 'Lines' },
  { id: 'topo', label: 'Waves' },
  { id: 'geometric', label: 'Tiles' },
  { id: 'doodles', label: 'Doodles' },
];

/** Build a seamless inline SVG data URI for the chosen Telegram-style wallpaper pattern. */
export function buildPatternDataUrl(pattern?: WallpaperPattern | null): string | null {
  if (!pattern || pattern.kind === 'none' || pattern.opacity <= 0) return null;
  const stroke = (pattern.color || '#FFFFFF').replace(/["<>]/g, '');
  let body = '';
  let size = 48;

  switch (pattern.kind) {
    case 'dots':
      size = 24;
      body = `<circle cx="12" cy="12" r="1.6" fill="${stroke}"/>`;
      break;
    case 'grid':
      size = 32;
      body = `<path d="M 32 0 L 0 0 0 32" fill="none" stroke="${stroke}" stroke-width="1"/>`;
      break;
    case 'diagonal':
      size = 24;
      body = `<path d="M-6 6l12-12M0 24L24 0M18 30l12-12" stroke="${stroke}" stroke-width="1" fill="none"/>`;
      break;
    case 'topo':
      size = 96;
      body = `<path d="M0 24 Q24 6 48 24 T96 24 M0 56 Q24 38 48 56 T96 56 M0 88 Q24 70 48 88 T96 88" fill="none" stroke="${stroke}" stroke-width="1.3"/>`;
      break;
    case 'geometric':
      size = 56;
      body = `<path d="M28 4 L52 28 L28 52 L4 28 Z M28 16 L40 28 L28 40 L16 28 Z" fill="none" stroke="${stroke}" stroke-width="1.1"/>`;
      break;
    case 'doodles':
      size = 128;
      body = [
        `<path d="M20 26c0-6 5-10 12-10s12 4 12 10-5 10-12 10c-2 0-4-.4-5.5-1L20 38l1.6-5.2C20.6 31 20 28.6 20 26z" fill="none" stroke="${stroke}" stroke-width="1.4" stroke-linejoin="round"/>`,
        `<path d="M84 22l22 8-10 5-3 10-9-23z" fill="none" stroke="${stroke}" stroke-width="1.4" stroke-linejoin="round"/>`,
        `<circle cx="96" cy="88" r="10" fill="none" stroke="${stroke}" stroke-width="1.4"/><circle cx="92.5" cy="85.5" r="1.2" fill="${stroke}"/><circle cx="99.5" cy="85.5" r="1.2" fill="${stroke}"/><path d="M92 91c1.5 2 6.5 2 8 0" fill="none" stroke="${stroke}" stroke-width="1.3" stroke-linecap="round"/>`,
        `<path d="M36 92c-5-4-11-9-11-14a6 6 0 0 1 11-3.2A6 6 0 0 1 47 78c0 5-6 10-11 14z" fill="none" stroke="${stroke}" stroke-width="1.4" stroke-linejoin="round"/>`,
        `<path d="M64 52l3 7 7 .6-5.3 4.6 1.6 7-6.3-3.8-6.3 3.8 1.6-7L54 59.6l7-.6z" fill="none" stroke="${stroke}" stroke-width="1.3" stroke-linejoin="round"/>`,
        `<circle cx="64" cy="112" r="2" fill="${stroke}"/><circle cx="14" cy="60" r="1.8" fill="${stroke}"/><circle cx="114" cy="54" r="1.8" fill="${stroke}"/>`,
      ].join('');
      break;
  }

  return `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${body}</svg>`,
  )}`;
}

export function buildImageFilterCss(edits: WallpaperImageEdits): string {
  const exposureMult = Math.pow(2, edits.exposure / 60);
  let brightness = (edits.brightness / 100) * exposureMult;
  let contrast = edits.contrast / 100;
  let saturate = edits.saturation / 100;
  let grayscale = 0;
  let sepia = 0;
  let hueRotate = edits.hue;

  if (edits.temperature > 0) {
    sepia += (edits.temperature / 50) * 0.28;
    hueRotate -= (edits.temperature / 50) * 6;
  } else if (edits.temperature < 0) {
    hueRotate += (-edits.temperature / 50) * 14;
    saturate *= 1 + (-edits.temperature / 50) * 0.1;
  }

  switch (edits.preset) {
    case 'matte':
      contrast *= 0.86;
      brightness *= 1.06;
      saturate *= 0.85;
      break;
    case 'vivid':
      contrast *= 1.14;
      saturate *= 1.32;
      break;
    case 'noir':
      grayscale = 1;
      contrast *= 1.24;
      brightness *= 0.94;
      break;
    case 'faded':
      contrast *= 0.8;
      brightness *= 1.1;
      saturate *= 0.65;
      sepia = Math.min(1, sepia + 0.12);
      break;
    case 'warm':
      sepia = Math.min(1, sepia + 0.24);
      saturate *= 1.14;
      brightness *= 1.03;
      break;
    case 'cool':
      hueRotate += 12;
      saturate *= 0.92;
      contrast *= 1.06;
      break;
    case 'duotone':
      grayscale = 1;
      contrast *= 1.22;
      break;
  }

  const parts = [
    `brightness(${clamp(brightness, 0.2, 2.5).toFixed(3)})`,
    `contrast(${clamp(contrast, 0.3, 2.5).toFixed(3)})`,
    `saturate(${clamp(saturate, 0, 3).toFixed(3)})`,
  ];
  if (grayscale > 0) parts.push(`grayscale(${grayscale})`);
  if (sepia > 0) parts.push(`sepia(${clamp(sepia, 0, 1).toFixed(3)})`);
  if (Math.abs(hueRotate) > 0.2) parts.push(`hue-rotate(${Math.round(hueRotate)}deg)`);
  if (edits.blur > 0) parts.push(`blur(${edits.blur}px)`);
  return parts.join(' ');
}

export function buildGradientCss(
  gradientType: 'linear' | 'radial' | 'conic',
  angle: number,
  stops: { color: HexColor; position: number }[],
): string {
  const sorted = [...stops].sort((a, b) => a.position - b.position);
  const stopStr = sorted.map((s) => `${s.color} ${clamp(s.position, 0, 100)}%`).join(', ');
  if (gradientType === 'radial') return `radial-gradient(circle at 50% 42%, ${stopStr})`;
  if (gradientType === 'conic') return `conic-gradient(from ${angle}deg at 50% 50%, ${stopStr})`;
  return `linear-gradient(${angle}deg, ${stopStr})`;
}

export function buildMeshLayersCss(blobs: { color: HexColor; x: number; y: number; radius: number }[]): string {
  return blobs
    .map(
      (b) =>
        `radial-gradient(ellipse ${b.radius}% ${b.radius}% at ${b.x}% ${b.y}%, ${hexToCssRgba(b.color, 0.9)} 0%, ${hexToCssRgba(b.color, 0)} 72%)`,
    )
    .join(', ');
}

export function buildMeshCss(base: HexColor, blobs: { color: HexColor; x: number; y: number; radius: number }[]): string {
  return `${buildMeshLayersCss(blobs)}, ${base}`;
}

/** Build a synchronized 4-stop Telegram gradient derived from the active masters. */
export function buildThemeSyncedGradient(masters: Masters) {
  const dark = isDarkColor(masters.masterBg);
  return {
    kind: 'gradient' as const,
    gradientType: 'linear' as const,
    angle: 145,
    stops: dark
      ? [
          { color: masters.masterBg, position: 0 },
          { color: mix(masters.masterBg, masters.masterAccent, 0.22), position: 38 },
          { color: mix(masters.masterBg, masters.masterBubbleOut, 0.45), position: 72 },
          { color: mix(masters.masterBg, '#000000', 0.25), position: 100 },
        ]
      : [
          { color: masters.masterBg, position: 0 },
          { color: mix(masters.masterBg, masters.masterAccent, 0.14), position: 42 },
          { color: mix(masters.masterBg, masters.masterBubbleOut, 0.52), position: 76 },
          { color: mix(masters.masterBg, '#FFFFFF', 0.35), position: 100 },
        ],
    dim: 0,
    grain: 6,
  };
}

/** Subtle SVG turbulence data URI for lightweight grain overlay in previews. */
export const GRAIN_DATA_URL =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="140" height="140"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch"/></filter><rect width="140" height="140" filter="url(#n)" opacity="0.55"/></svg>',
  );

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load wallpaper image.'));
    img.src = src;
  });
}

function drawPatternToCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  pattern: WallpaperPattern,
): Promise<void> {
  const url = buildPatternDataUrl(pattern);
  if (!url) return Promise.resolve();
  return loadImage(url)
    .then((img) => {
      const tile = document.createElement('canvas');
      const s = Math.max(12, Math.round(img.width * pattern.scale));
      tile.width = s;
      tile.height = s;
      const tctx = tile.getContext('2d');
      if (!tctx) return;
      tctx.drawImage(img, 0, 0, s, s);
      const pat = ctx.createPattern(tile, 'repeat');
      if (!pat) return;
      ctx.save();
      ctx.globalAlpha = clamp(pattern.opacity, 0, 1);
      if (pattern.rotation) {
        ctx.translate(w / 2, h / 2);
        ctx.rotate((pattern.rotation * Math.PI) / 180);
        ctx.translate(-w, -h);
        ctx.fillStyle = pat;
        ctx.fillRect(0, 0, w * 2, h * 2);
      } else {
        ctx.fillStyle = pat;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.restore();
    })
    .catch(() => undefined);
}

function drawGrain(ctx: CanvasRenderingContext2D, w: number, h: number, amount: number): void {
  if (amount <= 0) return;
  const tile = document.createElement('canvas');
  tile.width = 96;
  tile.height = 96;
  const tctx = tile.getContext('2d');
  if (!tctx) return;
  const imgData = tctx.createImageData(96, 96);
  const d = imgData.data;
  const alpha = Math.round(clamp(amount / 100, 0, 0.5) * 90);
  let seed = 1337;
  for (let i = 0; i < d.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    const v = seed & 255;
    d[i] = v;
    d[i + 1] = v;
    d[i + 2] = v;
    d[i + 3] = alpha;
  }
  tctx.putImageData(imgData, 0, 0);
  const pat = ctx.createPattern(tile, 'repeat');
  if (!pat) return;
  ctx.save();
  ctx.globalCompositeOperation = 'overlay';
  ctx.fillStyle = pat;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/**
 * Rasterize any Wallpaper (image with edits, multi-stop gradient, mesh, solid, + pattern)
 * into a data URL at the requested resolution.
 */
export async function rasterizeWallpaper(
  wallpaper: Wallpaper,
  palette: Palette,
  w = 1920,
  h = 1080,
  mime: 'image/jpeg' | 'image/png' = 'image/jpeg',
): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const baseBg = palette.bgPrimary || '#0E1621';
  ctx.fillStyle = baseBg;
  ctx.fillRect(0, 0, w, h);

  if (!wallpaper) {
    const grad = ctx.createLinearGradient(0, 0, w * 0.4, h);
    grad.addColorStop(0, baseBg);
    grad.addColorStop(1, mix(baseBg, palette.accentPrimary || '#71D5BD', 0.08));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  } else if (wallpaper.kind === 'solid') {
    ctx.fillStyle = wallpaper.color;
    ctx.fillRect(0, 0, w, h);
    if (wallpaper.pattern) await drawPatternToCanvas(ctx, w, h, wallpaper.pattern);
  } else if (wallpaper.kind === 'gradient') {
    const sorted = [...wallpaper.stops].sort((a, b) => a.position - b.position);
    let grad: CanvasGradient;
    if (wallpaper.gradientType === 'radial') {
      grad = ctx.createRadialGradient(w / 2, h * 0.42, 0, w / 2, h * 0.42, Math.max(w, h) * 0.65);
    } else if (wallpaper.gradientType === 'conic' && typeof ctx.createConicGradient === 'function') {
      grad = ctx.createConicGradient(((wallpaper.angle - 90) * Math.PI) / 180, w / 2, h / 2);
    } else {
      const rad = ((wallpaper.angle - 90) * Math.PI) / 180;
      const dist = Math.abs(w * Math.cos(rad)) + Math.abs(h * Math.sin(rad));
      const x1 = w / 2 - (Math.cos(rad) * dist) / 2;
      const y1 = h / 2 - (Math.sin(rad) * dist) / 2;
      const x2 = w / 2 + (Math.cos(rad) * dist) / 2;
      const y2 = h / 2 + (Math.sin(rad) * dist) / 2;
      grad = ctx.createLinearGradient(x1, y1, x2, y2);
    }
    for (const s of sorted) grad.addColorStop(clamp(s.position / 100, 0, 1), s.color);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    if (wallpaper.dim) {
      ctx.fillStyle = hexToCssRgba(isDarkColor(baseBg) ? '#000000' : '#FFFFFF', wallpaper.dim / 100);
      ctx.fillRect(0, 0, w, h);
    }
    if (wallpaper.pattern) await drawPatternToCanvas(ctx, w, h, wallpaper.pattern);
    if (wallpaper.grain) drawGrain(ctx, w, h, wallpaper.grain);
  } else if (wallpaper.kind === 'mesh') {
    ctx.fillStyle = wallpaper.base;
    ctx.fillRect(0, 0, w, h);
    const diag = Math.hypot(w, h) * 0.72;
    for (const b of wallpaper.blobs) {
      const bx = (b.x / 100) * w;
      const by = (b.y / 100) * h;
      const r = (b.radius / 100) * diag;
      const g = ctx.createRadialGradient(bx, by, 0, bx, by, r);
      g.addColorStop(0, hexToCssRgba(b.color, 0.92));
      g.addColorStop(1, hexToCssRgba(b.color, 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
    if (wallpaper.dim) {
      ctx.fillStyle = hexToCssRgba(isDarkColor(baseBg) ? '#000000' : '#FFFFFF', wallpaper.dim / 100);
      ctx.fillRect(0, 0, w, h);
    }
    if (wallpaper.pattern) await drawPatternToCanvas(ctx, w, h, wallpaper.pattern);
    if (wallpaper.grain) drawGrain(ctx, w, h, wallpaper.grain);
  } else if (wallpaper.kind === 'image') {
    await drawEditedImage(ctx, wallpaper, palette, w, h);
  }

  return mime === 'image/png' ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.92);
}

async function drawEditedImage(
  ctx: CanvasRenderingContext2D,
  wallpaper: WallpaperImage,
  palette: Palette,
  w: number,
  h: number,
): Promise<void> {
  const { edits } = wallpaper;
  const img = await loadImage(wallpaper.src);

  ctx.save();
  ctx.filter = buildImageFilterCss(edits);

  if (wallpaper.mode === 'tile') {
    const scale = clamp(edits.tileScale || 240, 80, 640);
    const ratio = img.naturalHeight / (img.naturalWidth || 1);
    const tile = document.createElement('canvas');
    tile.width = scale;
    tile.height = Math.max(40, Math.round(scale * ratio));
    const tctx = tile.getContext('2d');
    if (tctx) {
      tctx.drawImage(img, 0, 0, tile.width, tile.height);
      const pat = ctx.createPattern(tile, 'repeat');
      if (pat) {
        ctx.fillStyle = pat;
        ctx.fillRect(-edits.blur * 2, -edits.blur * 2, w + edits.blur * 4, h + edits.blur * 4);
      }
    }
  } else {
    const totalDeg = edits.rotate + edits.straighten;
    const rad = (totalDeg * Math.PI) / 180;
    const swapped = Math.abs(edits.rotate % 180) === 90;
    const iw = swapped ? img.naturalHeight : img.naturalWidth;
    const ih = swapped ? img.naturalWidth : img.naturalHeight;
    const coverScale = Math.max(w / (iw || 1), h / (ih || 1));
    const blurPad = edits.blur > 0 ? 1 + (edits.blur * 4) / Math.min(w, h) : 1;
    const straightenPad = Math.abs(Math.cos(rad)) + Math.abs(Math.sin(rad)) * Math.max(w / h, h / w);
    const finalScale = coverScale * clamp(edits.zoom, 1, 3) * blurPad * (edits.straighten ? Math.min(straightenPad, 1.55) : 1);

    ctx.translate(w / 2 + edits.panX * w * 0.35, h / 2 + edits.panY * h * 0.35);
    ctx.rotate(rad);
    ctx.scale(edits.flipX ? -finalScale : finalScale, edits.flipY ? -finalScale : finalScale);
    ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  }
  ctx.restore();

  // Duotone tint mapped to active Telegram theme bg & accent
  if (edits.preset === 'duotone') {
    const dark = isDarkColor(palette.bgPrimary || '#0E1621');
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = palette.accentPrimary || '#71D5BD';
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = dark ? 'lighten' : 'screen';
    ctx.fillStyle = mix(palette.bgPrimary || '#0E1621', '#000000', dark ? 0.1 : 0.75);
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // Color tint overlay
  if (edits.tintOpacity > 0) {
    ctx.save();
    ctx.globalCompositeOperation = edits.blendMode === 'normal' ? 'source-over' : edits.blendMode;
    const { r, g, b } = parseHex(edits.tintColor);
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${clamp(edits.tintOpacity, 0, 1)})`;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // Readability dim overlay
  if (edits.dim > 0) {
    const dimBase = isDarkColor(palette.bgPrimary || '#0E1621') ? '#000000' : '#FFFFFF';
    ctx.fillStyle = hexToCssRgba(dimBase, edits.dim / 100);
    ctx.fillRect(0, 0, w, h);
  }

  // Vignette
  if (edits.vignette > 0) {
    const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.28, w / 2, h / 2, Math.hypot(w, h) * 0.56);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, `rgba(0,0,0,${clamp((edits.vignette / 100) * 0.82, 0, 0.85)})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);
  }

  if (wallpaper.pattern) await drawPatternToCanvas(ctx, w, h, wallpaper.pattern);
  if (edits.grain > 0) drawGrain(ctx, w, h, edits.grain);
}

export async function downloadWallpaper(
  wallpaper: Wallpaper,
  palette: Palette,
  baseName: string,
  width: number,
  height: number,
  format: 'png' | 'jpeg' = 'png',
): Promise<boolean> {
  const mime = format === 'png' ? 'image/png' : 'image/jpeg';
  const dataUrl = await rasterizeWallpaper(wallpaper, palette, width, height, mime);
  if (!dataUrl) return false;
  const ext = format === 'png' ? 'png' : 'jpg';
  downloadBlob(base64ToUint8Array(dataUrl), `${baseName}-wallpaper-${width}x${height}.${ext}`, mime);
  return true;
}

/** Downscale an uploaded image file cleanly to fit maxSide (keeps storage lightweight and fast). */
export function readAndResizeImageFile(file: File, maxSide = 1920): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported or corrupted image file.'));
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        const cw = Math.max(1, Math.round(img.naturalWidth * scale));
        const ch = Math.max(1, Math.round(img.naturalHeight * scale));
        const canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, cw, ch);
        resolve(canvas.toDataURL('image/jpeg', 0.9));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
