/**
 * Slate — core domain types.
 */

export type HexColor = string;

/** Non-destructive global adjustment lens applied over all master colors. */
export interface Adjust {
  hue: number;
  sat: number;
  light: number;
  temp?: number;
  contrast?: number;
}

/** The 23 master controls that drive the entire Telegram theme. */
export interface Masters {
  masterBg: HexColor;
  masterSurface: HexColor;
  masterChatList: HexColor;
  masterHeader: HexColor;
  masterInput: HexColor;
  masterDivider: HexColor;
  masterText: HexColor;
  masterTextMuted: HexColor;
  masterAccent: HexColor;
  masterBubbleIn: HexColor;
  masterBubbleOut: HexColor;
  masterOnline: HexColor;
  masterDestructive: HexColor;
  masterPositive: HexColor;
  masterServiceBg: HexColor;
  masterPeer1: HexColor;
  masterPeer2: HexColor;
  masterPeer3: HexColor;
  masterPeer4: HexColor;
  masterPeer5: HexColor;
  masterPeer6: HexColor;
  masterPeer7: HexColor;
  masterPeer8: HexColor;
  [key: string]: HexColor;
}

export type WallpaperPatternKind =
  | 'none'
  | 'dots'
  | 'grid'
  | 'diagonal'
  | 'topo'
  | 'geometric'
  | 'doodles';

export interface WallpaperPattern {
  kind: WallpaperPatternKind;
  color: HexColor;
  opacity: number; // 0..1
  scale: number; // 0.5..2.5
  rotation: number; // 0..360
}

export type WallpaperBlendMode = 'normal' | 'multiply' | 'screen' | 'overlay' | 'soft-light';

export type WallpaperFilterPreset =
  | 'none'
  | 'matte'
  | 'vivid'
  | 'noir'
  | 'faded'
  | 'warm'
  | 'cool'
  | 'duotone';

export interface WallpaperImageEdits {
  brightness: number; // 50..160 (100 default)
  contrast: number; // 50..160 (100 default)
  saturation: number; // 0..200 (100 default)
  exposure: number; // -50..50 (0 default)
  temperature: number; // -50..50 (0 default)
  hue: number; // -180..180 (0 default)
  blur: number; // 0..24
  vignette: number; // 0..100
  grain: number; // 0..60
  dim: number; // 0..85 (dark/light readability scrim)
  tintColor: HexColor;
  tintOpacity: number; // 0..1
  blendMode: WallpaperBlendMode;
  preset: WallpaperFilterPreset;
  rotate: number; // 0 | 90 | 180 | 270
  straighten: number; // -45..45
  flipX: boolean;
  flipY: boolean;
  zoom: number; // 1..3
  panX: number; // -1..1
  panY: number; // -1..1
  tileScale: number; // 120..480
}

export interface WallpaperGradientStop {
  color: HexColor;
  position: number; // 0..100
}

export type WallpaperGradientType = 'linear' | 'radial' | 'conic';

export interface WallpaperMeshBlob {
  color: HexColor;
  x: number; // 0..100
  y: number; // 0..100
  radius: number; // 25..95
}

export type WallpaperImage = {
  kind: 'image';
  src: string; // dataUrl or bundled asset URL
  dataUrl?: string; // backward compatibility with original Slate exports
  mode: 'scale' | 'tile';
  blur?: number; // legacy field normalized into edits.blur
  edits: WallpaperImageEdits;
  pattern?: WallpaperPattern;
};

export type WallpaperGradient = {
  kind: 'gradient';
  gradientType: WallpaperGradientType;
  stops: WallpaperGradientStop[];
  angle: number;
  dim?: number;
  grain?: number;
  pattern?: WallpaperPattern;
};

export type WallpaperMesh = {
  kind: 'mesh';
  base: HexColor;
  blobs: WallpaperMeshBlob[];
  dim?: number;
  grain?: number;
  pattern?: WallpaperPattern;
};

export type WallpaperSolid = {
  kind: 'solid';
  color: HexColor;
  pattern?: WallpaperPattern;
};

export type Wallpaper =
  | WallpaperImage
  | WallpaperGradient
  | WallpaperMesh
  | WallpaperSolid
  | null;

/** A serializable Slate project — what gets saved, loaded and exported as JSON. */
export interface Project {
  name: string;
  masters: Masters;
  overrides: Record<string, HexColor>;
  wallpaper: Wallpaper;
  adjust: Adjust;
}

/** The fully derived semantic palette (semantic key -> hex). */
export type Palette = Record<string, HexColor>;

/** A stored Telegram theme library entry. */
export interface LibraryItem extends Project {
  key: string;
  savedAt: number;
}

/** Tokens driving Slate's own workspace UI chrome (not the Telegram theme being edited). */
export interface StudioThemeTokens {
  bg: HexColor;
  sidebar: HexColor;
  surface: HexColor;
  elevated: HexColor;
  input: HexColor;
  border: HexColor;
  text: HexColor;
  textMuted: HexColor;
  accent: HexColor;
  accentText: HexColor;
  positive: HexColor;
  warning: HexColor;
  destructive: HexColor;
  logoMark: HexColor;
  logoType: HexColor;
}

export interface StudioTheme {
  id: string;
  name: string;
  family: string;
  mode: 'dark' | 'light';
  source: 'slate' | 'mh3nj-themes' | 'custom';
  builtIn: boolean;
  description: string;
  tokens: StudioThemeTokens;
  telegramMasters?: Masters;
  updatedAt?: number;
}

export type LogoDisplayMode = 'lockup' | 'mark';
export type LogoColorMode = 'theme' | 'telegram' | 'mono' | 'custom';
export type UiDensity = 'compact' | 'comfortable' | 'spacious';
export type UiRadiusScale = 'sharp' | 'balanced' | 'soft';
export type CursorDotsMode = 'auto' | 'on' | 'off';

export interface VisibilityPrefs {
  fontScale: number; // 90..125
  contrastBoost: number; // 100..125
  saturation: number; // 0..130
  warmth: number; // 0..25
  density: UiDensity;
  radius: UiRadiusScale;
  cursorDots: CursorDotsMode;
  logoDisplay: LogoDisplayMode;
  logoColorMode: LogoColorMode;
  customLogoMark: HexColor;
  customLogoType: HexColor;
  customLogoSvg?: { viewBox: string; paths: string[] } | null;
}

export type WorkspaceTab = 'colors' | 'generator' | 'wallpaper' | 'studio' | 'library';
export type PreviewViewMode = 'both' | 'mobile' | 'desktop';
export type PreviewScenario = 'chat' | 'group' | 'media' | 'empty';
export type ColorBlindMode = 'none' | 'protanopia' | 'deuteranopia' | 'tritanopia' | 'achromatopsia';
