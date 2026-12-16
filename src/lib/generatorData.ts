/**
 * Slate — declarative catalog of moods, worlds, lighting, seasons, aesthetics,
 * finishes, temperatures, base depths, color families, harmonies, and offline namer.
 * Zero AI: every option contributes pure OKLCH color-science weights.
 */

export type GeneratorHarmony =
  | 'any'
  | 'monochromatic'
  | 'tight-analogous'
  | 'analogous'
  | 'complementary'
  | 'split-complementary'
  | 'double-split'
  | 'square'
  | 'triadic'
  | 'golden-ratio'
  | 'compound'
  | 'warm-cool-polar'
  | 'achromatic-pop';

export type ConcreteHarmony = Exclude<GeneratorHarmony, 'any'>;

export interface HueArc {
  center: number; // OKLCH hue 0..360
  spread: number; // +/- degrees
  weight?: number;
}

export interface TagModifier {
  id: string;
  label: string;
  hues?: HueArc[];
  /** Shift preferred chroma multiplier (default 1). */
  chromaMult?: number;
  /** Target chroma ceiling/floor hints. */
  chromaRange?: [number, number];
  /** Shift base lightness polarity preference (-1 dark .. +1 light). */
  polarityBias?: number;
  /** Shift surface tint saturation multiplier. */
  tintMult?: number;
  /** Shift temperature (-1 icy .. +1 toasty). */
  tempBias?: number;
  /** Preferred harmony hints. */
  harmonies?: ConcreteHarmony[];
  /** Preferred wallpaper style hint. */
  wallpaperHint?: 'gradient' | 'mesh' | 'solid' | 'pattern-mesh';
  /** Words for offline poetic theme naming. */
  adjectives?: string[];
  nouns?: string[];
}

export const MOOD_OPTIONS: TagModifier[] = [
  { id: 'calm', label: 'Calm', hues: [{ center: 205, spread: 32 }, { center: 165, spread: 24 }], chromaMult: 0.78, tempBias: -0.25, harmonies: ['analogous', 'tight-analogous'], adjectives: ['Calm', 'Quiet', 'Still'] },
  { id: 'cozy', label: 'Cozy', hues: [{ center: 55, spread: 28 }, { center: 35, spread: 22 }], chromaMult: 0.85, polarityBias: -0.25, tempBias: 0.55, harmonies: ['analogous', 'warm-cool-polar'], adjectives: ['Cozy', 'Mellow', 'Warm'] },
  { id: 'focused', label: 'Focused', hues: [{ center: 230, spread: 30 }, { center: 180, spread: 25 }], chromaMult: 0.72, tintMult: 0.75, harmonies: ['monochromatic', 'achromatic-pop'], adjectives: ['Clear', 'Steady', 'Focused'] },
  { id: 'minimal', label: 'Minimal', chromaMult: 0.55, tintMult: 0.45, harmonies: ['monochromatic', 'achromatic-pop', 'tight-analogous'], wallpaperHint: 'solid', adjectives: ['Pure', 'Clean', 'Spare'] },
  { id: 'playful', label: 'Playful', hues: [{ center: 330, spread: 35 }, { center: 160, spread: 35 }, { center: 75, spread: 25 }], chromaMult: 1.25, polarityBias: 0.35, harmonies: ['triadic', 'split-complementary', 'square'], wallpaperHint: 'pattern-mesh', adjectives: ['Bright', 'Lively', 'Sunny'] },
  { id: 'energetic', label: 'Energetic', hues: [{ center: 38, spread: 28 }, { center: 15, spread: 22 }, { center: 250, spread: 25 }], chromaMult: 1.32, harmonies: ['complementary', 'triadic', 'split-complementary'], adjectives: ['Vivid', 'Electric', 'Brisk'] },
  { id: 'dramatic', label: 'Dramatic', hues: [{ center: 20, spread: 26 }, { center: 285, spread: 30 }], chromaMult: 1.08, polarityBias: -0.75, harmonies: ['complementary', 'warm-cool-polar', 'achromatic-pop'], wallpaperHint: 'gradient', adjectives: ['Deep', 'Velvet', 'Shadow'] },
  { id: 'moody', label: 'Moody', hues: [{ center: 250, spread: 35 }, { center: 305, spread: 28 }, { center: 190, spread: 25 }], chromaMult: 0.74, polarityBias: -0.65, tempBias: -0.2, harmonies: ['analogous', 'split-complementary'], adjectives: ['Moody', 'Hazy', 'Brooding'] },
  { id: 'romantic', label: 'Romantic', hues: [{ center: 355, spread: 26 }, { center: 325, spread: 24 }, { center: 25, spread: 18 }], chromaMult: 0.88, tempBias: 0.25, harmonies: ['analogous', 'compound'], wallpaperHint: 'mesh', adjectives: ['Blush', 'Soft', 'Tender'] },
  { id: 'nostalgic', label: 'Nostalgic', hues: [{ center: 68, spread: 28 }, { center: 38, spread: 24 }, { center: 155, spread: 24 }], chromaMult: 0.72, tempBias: 0.4, harmonies: ['compound', 'split-complementary'], adjectives: ['Faded', 'Vintage', 'Golden'] },
  { id: 'futuristic', label: 'Futuristic', hues: [{ center: 215, spread: 26 }, { center: 265, spread: 28 }, { center: 185, spread: 20 }], chromaMult: 1.18, polarityBias: -0.6, tempBias: -0.45, harmonies: ['complementary', 'split-complementary', 'triadic'], wallpaperHint: 'mesh', adjectives: ['Orbital', 'Signal', 'Hyper'] },
  { id: 'crisp', label: 'Crisp', hues: [{ center: 220, spread: 28 }, { center: 195, spread: 24 }], chromaMult: 0.92, polarityBias: 0.4, tempBias: -0.4, tintMult: 0.65, harmonies: ['tight-analogous', 'achromatic-pop'], adjectives: ['Crisp', 'Fresh', 'Sharp'] },
  { id: 'luxurious', label: 'Luxurious', hues: [{ center: 80, spread: 18 }, { center: 155, spread: 18 }, { center: 310, spread: 22 }], chromaMult: 0.82, polarityBias: -0.55, harmonies: ['achromatic-pop', 'warm-cool-polar', 'split-complementary'], adjectives: ['Gilded', 'Noir', 'Satin'] },
  { id: 'serene', label: 'Serene', hues: [{ center: 175, spread: 30 }, { center: 235, spread: 25 }, { center: 135, spread: 22 }], chromaMult: 0.7, polarityBias: 0.15, harmonies: ['analogous', 'monochromatic'], adjectives: ['Serene', 'Gentle', 'Breezy'] },
  { id: 'dreamy', label: 'Dreamy', hues: [{ center: 295, spread: 32 }, { center: 240, spread: 28 }, { center: 345, spread: 24 }], chromaMult: 0.84, tintMult: 1.25, harmonies: ['analogous', 'golden-ratio', 'compound'], wallpaperHint: 'mesh', adjectives: ['Dreamy', 'Cloud', 'Misty'] },
  { id: 'gritty', label: 'Gritty', hues: [{ center: 55, spread: 24 }, { center: 30, spread: 20 }, { center: 120, spread: 20 }], chromaMult: 0.58, polarityBias: -0.45, tintMult: 0.7, harmonies: ['achromatic-pop', 'monochromatic'], adjectives: ['Raw', 'Ashen', 'Gravel'] },
  { id: 'bold', label: 'Bold', chromaMult: 1.3, tintMult: 1.1, harmonies: ['complementary', 'square', 'triadic'], adjectives: ['Bold', 'Strike', 'High'] },
];

export const WORLD_OPTIONS: TagModifier[] = [
  { id: 'forest', label: 'Forest', hues: [{ center: 145, spread: 26 }, { center: 125, spread: 20 }, { center: 75, spread: 16, weight: 0.5 }], chromaMult: 0.86, polarityBias: -0.3, nouns: ['Pine', 'Moss', 'Canopy', 'Fern'] },
  { id: 'ocean', label: 'Ocean', hues: [{ center: 220, spread: 26 }, { center: 195, spread: 22 }], chromaMult: 0.96, tempBias: -0.45, nouns: ['Tide', 'Cove', 'Abyss', 'Reef'] },
  { id: 'desert', label: 'Desert', hues: [{ center: 58, spread: 24 }, { center: 38, spread: 20 }], chromaMult: 0.82, tempBias: 0.65, nouns: ['Dune', 'Mesa', 'Sands', 'Mirage'] },
  { id: 'alpine', label: 'Alpine', hues: [{ center: 230, spread: 24 }, { center: 195, spread: 18 }, { center: 155, spread: 16, weight: 0.5 }], chromaMult: 0.76, tempBias: -0.5, nouns: ['Ridge', 'Frost', 'Peak', 'Glacier'] },
  { id: 'coffeehouse', label: 'Coffeehouse', hues: [{ center: 52, spread: 22 }, { center: 68, spread: 18 }], chromaMult: 0.68, polarityBias: -0.35, tempBias: 0.6, nouns: ['Roast', 'Espresso', 'Cedar', 'Crema'] },
  { id: 'library', label: 'Library', hues: [{ center: 42, spread: 22 }, { center: 148, spread: 18, weight: 0.6 }, { center: 72, spread: 16, weight: 0.6 }], chromaMult: 0.66, polarityBias: -0.25, tempBias: 0.35, nouns: ['Folio', 'Study', 'Oak', 'Parchment'] },
  { id: 'rainy-night', label: 'Rainy Night', hues: [{ center: 238, spread: 26 }, { center: 205, spread: 22 }, { center: 65, spread: 16, weight: 0.45 }], chromaMult: 0.84, polarityBias: -0.8, tempBias: -0.35, nouns: ['Rain', 'Pavement', 'Drizzle', 'Harbor'] },
  { id: 'neon-city', label: 'Neon City', hues: [{ center: 325, spread: 26 }, { center: 205, spread: 22 }, { center: 285, spread: 22 }], chromaMult: 1.38, polarityBias: -0.85, wallpaperHint: 'mesh', nouns: ['Arcade', 'Skyline', 'Pulse', 'Metro'] },
  { id: 'terracotta', label: 'Terracotta', hues: [{ center: 38, spread: 20 }, { center: 55, spread: 18 }, { center: 155, spread: 18, weight: 0.4 }], chromaMult: 0.86, tempBias: 0.55, nouns: ['Clay', 'Kiln', 'Ochre', 'Courtyard'] },
  { id: 'botanical', label: 'Botanical', hues: [{ center: 142, spread: 24 }, { center: 168, spread: 20 }, { center: 25, spread: 18, weight: 0.4 }], chromaMult: 0.88, polarityBias: 0.15, nouns: ['Sage', 'Petal', 'Leaf', 'Meadow'] },
  { id: 'paper-ink', label: 'Paper & Ink', hues: [{ center: 245, spread: 24 }, { center: 80, spread: 20, weight: 0.5 }], chromaMult: 0.52, polarityBias: 0.7, tintMult: 0.5, nouns: ['Ink', 'Press', 'Vellum', 'Draft'] },
  { id: 'volcanic', label: 'Volcanic', hues: [{ center: 28, spread: 18 }, { center: 48, spread: 16 }], chromaMult: 1.05, polarityBias: -0.85, tintMult: 0.55, nouns: ['Basalt', 'Ember', 'Obsidian', 'Caldera'] },
  { id: 'aurora', label: 'Aurora', hues: [{ center: 165, spread: 24 }, { center: 295, spread: 24 }, { center: 205, spread: 20 }], chromaMult: 1.15, polarityBias: -0.75, wallpaperHint: 'mesh', nouns: ['Aurora', 'Borealis', 'Zenith', 'Drift'] },
  { id: 'pastel-bakery', label: 'Pastel Bakery', hues: [{ center: 355, spread: 24 }, { center: 78, spread: 22 }, { center: 168, spread: 20 }], chromaMult: 0.78, polarityBias: 0.78, tempBias: 0.25, nouns: ['Macaron', 'Cream', 'Brioche', 'Sugar'] },
  { id: 'deep-space', label: 'Deep Space', hues: [{ center: 262, spread: 28 }, { center: 230, spread: 22 }, { center: 308, spread: 20, weight: 0.6 }], chromaMult: 0.96, polarityBias: -0.92, wallpaperHint: 'mesh', nouns: ['Nebula', 'Cosmos', 'Quasar', 'Void'] },
];

export const TIME_OPTIONS: TagModifier[] = [
  { id: 'dawn', label: 'Dawn', hues: [{ center: 30, spread: 24 }, { center: 335, spread: 24 }, { center: 245, spread: 20, weight: 0.6 }], polarityBias: 0.2, tempBias: 0.2, nouns: ['Dawn', 'Daybreak'] },
  { id: 'midday', label: 'Midday', hues: [{ center: 235, spread: 24 }, { center: 90, spread: 18, weight: 0.5 }], polarityBias: 0.75, chromaMult: 1.05, nouns: ['Noon', 'Zenith'] },
  { id: 'golden-hour', label: 'Golden Hour', hues: [{ center: 65, spread: 22 }, { center: 40, spread: 20 }], tempBias: 0.7, chromaMult: 1.05, nouns: ['Sunset', 'Amber'] },
  { id: 'dusk', label: 'Dusk', hues: [{ center: 290, spread: 28 }, { center: 245, spread: 22 }, { center: 25, spread: 20, weight: 0.55 }], polarityBias: -0.35, nouns: ['Dusk', 'Twilight'] },
  { id: 'midnight', label: 'Midnight', hues: [{ center: 255, spread: 28 }, { center: 225, spread: 22 }], polarityBias: -0.88, tempBias: -0.35, nouns: ['Midnight', 'Nocturne'] },
  { id: 'overcast', label: 'Overcast', hues: [{ center: 225, spread: 30 }], chromaMult: 0.58, tempBias: -0.2, nouns: ['Slate', 'Mist'] },
  { id: 'candlelight', label: 'Candlelight', hues: [{ center: 60, spread: 18 }, { center: 42, spread: 16 }], polarityBias: -0.55, tempBias: 0.75, nouns: ['Lantern', 'Hearth'] },
  { id: 'neon-glow', label: 'Neon Glow', hues: [{ center: 325, spread: 30 }, { center: 190, spread: 28 }], chromaMult: 1.4, polarityBias: -0.75, nouns: ['Glow', 'Beam'] },
  { id: 'fluorescent', label: 'Fluorescent', hues: [{ center: 180, spread: 24 }, { center: 145, spread: 22 }], chromaMult: 1.15, tempBias: -0.45, nouns: ['Prism', 'Tube'] },
  { id: 'starlight', label: 'Starlight', hues: [{ center: 250, spread: 24 }, { center: 210, spread: 22 }], chromaMult: 0.72, polarityBias: -0.82, tintMult: 0.85, nouns: ['Starlight', 'Astral'] },
];

export const SEASON_OPTIONS: TagModifier[] = [
  { id: 'spring', label: 'Spring', hues: [{ center: 148, spread: 24 }, { center: 350, spread: 22 }, { center: 95, spread: 18 }], chromaMult: 1.0, polarityBias: 0.45, adjectives: ['Spring', 'Bloom'] },
  { id: 'summer', label: 'Summer', hues: [{ center: 215, spread: 24 }, { center: 70, spread: 24 }, { center: 35, spread: 22 }], chromaMult: 1.18, polarityBias: 0.35, tempBias: 0.3, adjectives: ['Sunlit', 'Coastal'] },
  { id: 'autumn', label: 'Autumn', hues: [{ center: 45, spread: 22 }, { center: 28, spread: 18 }, { center: 78, spread: 18 }], chromaMult: 0.86, tempBias: 0.55, adjectives: ['Autumn', 'Rust', 'Maple'] },
  { id: 'winter', label: 'Winter', hues: [{ center: 235, spread: 24 }, { center: 210, spread: 20 }], chromaMult: 0.68, tempBias: -0.6, adjectives: ['Winter', 'Frosted'] },
  { id: 'tropical', label: 'Tropical', hues: [{ center: 175, spread: 24 }, { center: 145, spread: 22 }, { center: 25, spread: 22 }], chromaMult: 1.25, adjectives: ['Lagoon', 'Tropic'] },
  { id: 'nordic', label: 'Nordic', hues: [{ center: 225, spread: 24 }, { center: 185, spread: 22 }, { center: 145, spread: 18, weight: 0.5 }], chromaMult: 0.64, tempBias: -0.35, tintMult: 0.85, adjectives: ['Nordic', 'Fjord'] },
  { id: 'arid', label: 'Arid', hues: [{ center: 62, spread: 22 }, { center: 44, spread: 18 }], chromaMult: 0.72, tempBias: 0.5, adjectives: ['Canyon', 'Dry'] },
  { id: 'misty', label: 'Misty', hues: [{ center: 198, spread: 28 }, { center: 162, spread: 22 }], chromaMult: 0.62, tempBias: -0.25, adjectives: ['Misty', 'Silver'] },
];

export const AESTHETIC_OPTIONS: TagModifier[] = [
  { id: 'swiss', label: 'Swiss Editorial', hues: [{ center: 26, spread: 14 }, { center: 255, spread: 16, weight: 0.6 }], chromaMult: 1.1, polarityBias: 0.55, tintMult: 0.25, harmonies: ['achromatic-pop'], wallpaperHint: 'solid', adjectives: ['Swiss', 'Grid'] },
  { id: 'bauhaus', label: 'Bauhaus', hues: [{ center: 28, spread: 14 }, { center: 260, spread: 14 }, { center: 88, spread: 14 }], chromaMult: 1.18, tintMult: 0.35, harmonies: ['triadic', 'split-complementary'], adjectives: ['Bauhaus', 'Primary'] },
  { id: 'seventies', label: '70s Warm', hues: [{ center: 55, spread: 20 }, { center: 82, spread: 16 }, { center: 125, spread: 16 }], chromaMult: 0.82, tempBias: 0.6, harmonies: ['compound', 'triadic'], adjectives: ['Retro', 'Groove'] },
  { id: 'eighties', label: '80s Synth', hues: [{ center: 332, spread: 22 }, { center: 205, spread: 20 }, { center: 292, spread: 18 }], chromaMult: 1.38, polarityBias: -0.78, harmonies: ['split-complementary', 'triadic'], wallpaperHint: 'gradient', adjectives: ['Synth', 'Cassette'] },
  { id: 'nineties', label: '90s OS', hues: [{ center: 195, spread: 18 }, { center: 258, spread: 18 }], chromaMult: 0.74, tintMult: 0.3, polarityBias: 0.3, harmonies: ['monochromatic', 'achromatic-pop'], wallpaperHint: 'solid', adjectives: ['Classic', 'System'] },
  { id: 'brutalist', label: 'Brutalist', hues: [{ center: 30, spread: 16 }, { center: 95, spread: 16 }], chromaMult: 0.95, tintMult: 0.2, harmonies: ['achromatic-pop', 'complementary'], wallpaperHint: 'solid', adjectives: ['Concrete', 'Mono'] },
  { id: 'wabi-sabi', label: 'Wabi-Sabi', hues: [{ center: 82, spread: 22 }, { center: 138, spread: 20 }, { center: 52, spread: 18 }], chromaMult: 0.54, tempBias: 0.2, tintMult: 0.75, harmonies: ['tight-analogous', 'analogous'], adjectives: ['Kyoto', 'Stone', 'Tea'] },
  { id: 'cyberpunk', label: 'Cyberpunk', hues: [{ center: 338, spread: 20 }, { center: 198, spread: 18 }, { center: 98, spread: 14, weight: 0.7 }], chromaMult: 1.42, polarityBias: -0.88, harmonies: ['complementary', 'triadic'], wallpaperHint: 'pattern-mesh', adjectives: ['Cyber', 'Chrome'] },
  { id: 'solarpunk', label: 'Solarpunk', hues: [{ center: 148, spread: 22 }, { center: 85, spread: 20 }, { center: 188, spread: 18 }], chromaMult: 1.08, polarityBias: 0.35, tempBias: 0.2, harmonies: ['analogous', 'split-complementary'], adjectives: ['Solar', 'Verdant'] },
  { id: 'art-deco', label: 'Art Deco', hues: [{ center: 82, spread: 14 }, { center: 182, spread: 18 }], chromaMult: 0.92, polarityBias: -0.68, harmonies: ['warm-cool-polar', 'complementary'], wallpaperHint: 'pattern-mesh', adjectives: ['Deco', 'Brass'] },
  { id: 'frosted', label: 'Frosted Glass', hues: [{ center: 225, spread: 26 }, { center: 265, spread: 24 }], chromaMult: 0.76, polarityBias: 0.4, tintMult: 1.1, harmonies: ['analogous', 'tight-analogous'], wallpaperHint: 'mesh', adjectives: ['Frosted', 'Glass'] },
  { id: 'e-ink', label: 'E-Ink', chromaMult: 0.14, chromaRange: [0.005, 0.04], polarityBias: 0.85, tintMult: 0.25, tempBias: 0.12, harmonies: ['monochromatic'], wallpaperHint: 'solid', adjectives: ['Paper', 'Reader'] },
  { id: 'oled-minimal', label: 'OLED Minimal', chromaMult: 0.88, polarityBias: -1, tintMult: 0.2, harmonies: ['achromatic-pop', 'monochromatic'], wallpaperHint: 'solid', adjectives: ['Carbon', 'Pitch'] },
  { id: 'vaporwave', label: 'Vaporwave', hues: [{ center: 338, spread: 22 }, { center: 200, spread: 20 }, { center: 295, spread: 20 }], chromaMult: 1.12, tintMult: 1.25, harmonies: ['triadic', 'split-complementary'], wallpaperHint: 'gradient', adjectives: ['Vapor', 'Mirage'] },
];

export const FINISH_OPTIONS: TagModifier[] = [
  { id: 'pastel', label: 'Pastel', chromaMult: 0.68, chromaRange: [0.055, 0.12], polarityBias: 0.55 },
  { id: 'muted', label: 'Muted', chromaMult: 0.58, chromaRange: [0.04, 0.105] },
  { id: 'dusty', label: 'Dusty', chromaMult: 0.62, chromaRange: [0.045, 0.11], tempBias: 0.12 },
  { id: 'earthy', label: 'Earthy', hues: [{ center: 58, spread: 28 }, { center: 135, spread: 24 }, { center: 35, spread: 22 }], chromaMult: 0.66, chromaRange: [0.05, 0.12], tempBias: 0.3 },
  { id: 'balanced', label: 'Balanced', chromaMult: 1.0, chromaRange: [0.1, 0.18] },
  { id: 'vibrant', label: 'Vibrant', chromaMult: 1.32, chromaRange: [0.15, 0.25] },
  { id: 'jewel', label: 'Jewel-Tone', chromaMult: 1.18, chromaRange: [0.13, 0.22], polarityBias: -0.35 },
  { id: 'neon', label: 'Neon', chromaMult: 1.55, chromaRange: [0.2, 0.31], polarityBias: -0.65 },
  { id: 'monochrome', label: 'Monochrome', chromaMult: 0.12, chromaRange: [0.0, 0.03], tintMult: 0.15, harmonies: ['monochromatic'] },
  { id: 'sepia', label: 'Sepia', hues: [{ center: 62, spread: 16 }], chromaMult: 0.52, chromaRange: [0.035, 0.085], tempBias: 0.65, harmonies: ['monochromatic', 'tight-analogous'] },
];

export type TempId = 'icy' | 'cool' | 'balanced' | 'warm' | 'toasty' | 'split';

export const TEMPERATURE_OPTIONS: { id: TempId; label: string; tempBias: number; hues?: HueArc[] }[] = [
  { id: 'icy', label: 'Icy', tempBias: -0.95, hues: [{ center: 225, spread: 34 }] },
  { id: 'cool', label: 'Cool', tempBias: -0.5, hues: [{ center: 215, spread: 60 }] },
  { id: 'balanced', label: 'Balanced', tempBias: 0 },
  { id: 'warm', label: 'Warm', tempBias: 0.5, hues: [{ center: 55, spread: 58 }] },
  { id: 'toasty', label: 'Toasty', tempBias: 0.95, hues: [{ center: 46, spread: 34 }] },
  { id: 'split', label: 'Split Warm/Cool', tempBias: 0 },
];

export type DepthId =
  | 'oled'
  | 'deep-night'
  | 'charcoal'
  | 'soft-dark'
  | 'dusk-dim'
  | 'warm-paper'
  | 'crisp-light'
  | 'pure-white';

export interface DepthSpec {
  id: DepthId;
  label: string;
  mode: 'dark' | 'light';
  canvasL: [number, number];
  surfaceDelta: number;
  tintScale: number;
  warmBias?: number;
}

export const DEPTH_OPTIONS: DepthSpec[] = [
  { id: 'oled', label: 'OLED Black', mode: 'dark', canvasL: [0.06, 0.11], surfaceDelta: 0.065, tintScale: 0.35 },
  { id: 'deep-night', label: 'Deep Night', mode: 'dark', canvasL: [0.13, 0.18], surfaceDelta: 0.055, tintScale: 0.9 },
  { id: 'charcoal', label: 'Charcoal', mode: 'dark', canvasL: [0.19, 0.24], surfaceDelta: 0.05, tintScale: 0.55 },
  { id: 'soft-dark', label: 'Soft Dark', mode: 'dark', canvasL: [0.23, 0.28], surfaceDelta: 0.048, tintScale: 0.8 },
  { id: 'dusk-dim', label: 'Dim / Dusk', mode: 'dark', canvasL: [0.27, 0.33], surfaceDelta: 0.05, tintScale: 1.05 },
  { id: 'warm-paper', label: 'Warm Paper', mode: 'light', canvasL: [0.92, 0.96], surfaceDelta: 0.032, tintScale: 0.65, warmBias: 0.55 },
  { id: 'crisp-light', label: 'Crisp Light', mode: 'light', canvasL: [0.94, 0.975], surfaceDelta: 0.025, tintScale: 0.45 },
  { id: 'pure-white', label: 'Pure White', mode: 'light', canvasL: [0.97, 0.995], surfaceDelta: -0.02, tintScale: 0.15 },
];

export interface ColorFamilyDef {
  id: string;
  label: string;
  hue: number; // OKLCH hue 0..360
  spread: number;
  swatch: string;
}

export const COLOR_FAMILIES: ColorFamilyDef[] = [
  { id: 'red', label: 'Red', hue: 26, spread: 16, swatch: '#E04848' },
  { id: 'orange', label: 'Orange', hue: 50, spread: 15, swatch: '#E87B35' },
  { id: 'amber', label: 'Amber', hue: 76, spread: 15, swatch: '#DDA32A' },
  { id: 'yellow', label: 'Yellow', hue: 102, spread: 15, swatch: '#D6C83A' },
  { id: 'green', label: 'Green', hue: 142, spread: 20, swatch: '#47B36B' },
  { id: 'teal', label: 'Teal', hue: 178, spread: 16, swatch: '#2FB3A3' },
  { id: 'cyan', label: 'Cyan', hue: 208, spread: 16, swatch: '#2EAED6' },
  { id: 'blue', label: 'Blue', hue: 248, spread: 20, swatch: '#4682E8' },
  { id: 'indigo', label: 'Indigo', hue: 278, spread: 16, swatch: '#6F63E0' },
  { id: 'violet', label: 'Violet', hue: 306, spread: 16, swatch: '#A25AD8' },
  { id: 'pink', label: 'Pink', hue: 336, spread: 16, swatch: '#DC5FB0' },
  { id: 'rose', label: 'Rose', hue: 3, spread: 15, swatch: '#DE5272' },
];

export interface HarmonyDef {
  id: GeneratorHarmony;
  label: string;
  shortDesc: string;
  /** Hue offsets in degrees relative to accent hue: [secondary, tertiary/bubble, bgTint]. */
  offsets: [number, number, number];
}

export const HARMONY_OPTIONS: HarmonyDef[] = [
  { id: 'any', label: 'Any Rule', shortDesc: 'Engine picks a fitting wheel harmony each roll.', offsets: [0, 0, 0] },
  { id: 'monochromatic', label: 'Mono', shortDesc: 'Single hue shaped across lightness and chroma.', offsets: [4, -4, 0] },
  { id: 'tight-analogous', label: 'Tight Analog', shortDesc: 'Close neighboring hues within 18° for calm unity.', offsets: [16, -14, 8] },
  { id: 'analogous', label: 'Analogous', shortDesc: 'Side-by-side neighbors (30°) that blend effortlessly.', offsets: [32, -28, 12] },
  { id: 'complementary', label: 'Complement', shortDesc: 'Direct opposite accent (180°) for crisp tension.', offsets: [180, 16, 180] },
  { id: 'split-complementary', label: 'Split Comp', shortDesc: 'Base paired with two hues flanking its opposite.', offsets: [150, 210, 180] },
  { id: 'double-split', label: 'Tetradic', shortDesc: 'Four balanced hues forming a rectangle (60°/180°).', offsets: [60, 240, 180] },
  { id: 'square', label: 'Square', shortDesc: 'Four evenly spaced hues at 90° around the wheel.', offsets: [90, 180, 270] },
  { id: 'triadic', label: 'Triadic', shortDesc: 'Three hues spaced 120° apart for lively balance.', offsets: [120, 240, 12] },
  { id: 'golden-ratio', label: 'Golden Ratio', shortDesc: '137.5° golden-angle steps found in nature.', offsets: [137.5, 275, -24] },
  { id: 'compound', label: 'Compound', shortDesc: 'Warm/cool mix blending analogous and complement.', offsets: [30, 160, 200] },
  { id: 'warm-cool-polar', label: 'Warm / Cool', shortDesc: 'Opposite thermal poles for canvas and accent.', offsets: [165, 22, 195] },
  { id: 'achromatic-pop', label: 'Neutral + Pop', shortDesc: 'Near-neutral surfaces anchoring one crisp accent.', offsets: [18, 0, 0] },
];

export const CONCRETE_HARMONIES: ConcreteHarmony[] = HARMONY_OPTIONS
  .filter((h) => h.id !== 'any')
  .map((h) => h.id as ConcreteHarmony);

const HUE_NAMES: { max: number; light: string[]; dark: string[] }[] = [
  { max: 18, light: ['Rose', 'Berry'], dark: ['Crimson', 'Garnet'] },
  { max: 40, light: ['Coral', 'Peach'], dark: ['Rust', 'Terracotta'] },
  { max: 66, light: ['Apricot', 'Honey'], dark: ['Copper', 'Sienna'] },
  { max: 94, light: ['Butter', 'Marigold'], dark: ['Amber', 'Ochre'] },
  { max: 122, light: ['Pear', 'Citron'], dark: ['Olive', 'Lichen'] },
  { max: 162, light: ['Mint', 'Sage'], dark: ['Pine', 'Emerald'] },
  { max: 194, light: ['Seafoam', 'Aqua'], dark: ['Teal', 'Jade'] },
  { max: 224, light: ['Sky', 'Glacier'], dark: ['Cerulean', 'Fjord'] },
  { max: 262, light: ['Periwinkle', 'Azure'], dark: ['Cobalt', 'Abyss'] },
  { max: 292, light: ['Iris', 'Wisteria'], dark: ['Indigo', 'Twilight'] },
  { max: 322, light: ['Lilac', 'Orchid'], dark: ['Plum', 'Amethyst'] },
  { max: 360, light: ['Blush', 'Peony'], dark: ['Magenta', 'Mulberry'] },
];

const FALLBACK_ADJ = ['Quiet', 'Soft', 'Deep', 'Crisp', 'Still', 'Velvet', 'Lucid', 'Gentle', 'Faint', 'Brisk'];
const FALLBACK_NOUN = ['Slate', 'Drift', 'Glow', 'Veil', 'Ink', 'Shade', 'Mist', 'Tone', 'Echo', 'Dusk'];

export function pickHueWord(hue: number, isDark: boolean, rng: () => number): string {
  const h = ((hue % 360) + 360) % 360;
  const bucket = HUE_NAMES.find((b) => h <= b.max) || HUE_NAMES[0];
  const pool = isDark ? bucket.dark : bucket.light;
  return pool[Math.floor(rng() * pool.length)];
}

export function composeThemeName(
  tags: TagModifier[],
  accentHue: number,
  isDark: boolean,
  isWild: boolean,
  rng: () => number,
): string {
  if (isWild) {
    const wildAdj = ['Unbound', 'Wild', 'Rogue', 'Freeform', 'Stray', 'Chaotic', 'Untamed', 'Raw'];
    const wildNoun = ['Mix', 'Clash', 'Spark', 'Signal', 'Prism', 'Riff', 'Roll', 'Jolt'];
    const a = wildAdj[Math.floor(rng() * wildAdj.length)];
    const h = pickHueWord(accentHue, isDark, rng);
    const n = wildNoun[Math.floor(rng() * wildNoun.length)];
    return `${a} ${h} ${n}`;
  }
  const adjs = tags.flatMap((t) => t.adjectives || []);
  const nouns = tags.flatMap((t) => t.nouns || []);
  const hueWord = pickHueWord(accentHue, isDark, rng);
  const adj = (adjs.length ? adjs : FALLBACK_ADJ)[Math.floor(rng() * (adjs.length || FALLBACK_ADJ.length))];
  const noun = (nouns.length ? nouns : FALLBACK_NOUN)[Math.floor(rng() * (nouns.length || FALLBACK_NOUN.length))];

  const parts = [adj, hueWord, noun].filter((w, i, arr) => arr.indexOf(w) === i);
  if (parts.length === 3 && rng() < 0.35) {
    return `${parts[0]} ${parts[2]}`;
  }
  return parts.join(' ');
}

export function allModifierMaps() {
  const map = new Map<string, TagModifier>();
  for (const list of [MOOD_OPTIONS, WORLD_OPTIONS, TIME_OPTIONS, SEASON_OPTIONS, AESTHETIC_OPTIONS, FINISH_OPTIONS]) {
    for (const item of list) map.set(item.id, item);
  }
  return map;
}
