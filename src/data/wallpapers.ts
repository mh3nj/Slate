/**
 * Curated built-in wallpapers (generated high-res photos + gradient & mesh presets).
 */

import type { WallpaperGradient, WallpaperMesh } from '../lib/types';

export interface CuratedPhotoWallpaper {
  id: string;
  name: string;
  mood: string;
  src: string;
  fallbackGradient: string;
}

export const CURATED_PHOTO_WALLPAPERS: CuratedPhotoWallpaper[] = [
  {
    id: 'alpine-dusk',
    name: 'Alpine Dusk',
    mood: 'Dark slate',
    src: '/src/assets/images/wallpaper_alpine_dusk_1797386766227.jpg',
    fallbackGradient: 'linear-gradient(160deg, #1b2430 0%, #314257 50%, #10161e 100%)',
  },
  {
    id: 'desert-dunes',
    name: 'Desert Dunes',
    mood: 'Warm amber',
    src: '/src/assets/images/wallpaper_desert_dunes_1797386767570.jpg',
    fallbackGradient: 'linear-gradient(155deg, #f3d7b2 0%, #b87c4b 55%, #5a341b 100%)',
  },
  {
    id: 'botanical-fern',
    name: 'Botanical Fern',
    mood: 'Deep pine',
    src: '/src/assets/images/wallpaper_botanical_fern_1797386768519.jpg',
    fallbackGradient: 'linear-gradient(165deg, #132119 0%, #264234 55%, #0c140f 100%)',
  },
  {
    id: 'abstract-glass',
    name: 'Fluted Glass',
    mood: 'Cool daylight',
    src: '/src/assets/images/wallpaper_abstract_glass_1797386781196.jpg',
    fallbackGradient: 'linear-gradient(145deg, #d7eaec 0%, #9ec3c9 50%, #e8f1f2 100%)',
  },
];

export interface GradientPreset {
  id: string;
  name: string;
  wallpaper: WallpaperGradient;
}

export const GRADIENT_PRESETS: GradientPreset[] = [
  {
    id: 'midnight-tide',
    name: 'Midnight Tide',
    wallpaper: {
      kind: 'gradient',
      gradientType: 'linear',
      angle: 145,
      stops: [
        { color: '#0C1520', position: 0 },
        { color: '#14293D', position: 52 },
        { color: '#0E1C28', position: 100 },
      ],
      dim: 0,
      grain: 6,
    },
  },
  {
    id: 'mint-ink',
    name: 'Slate Mint',
    wallpaper: {
      kind: 'gradient',
      gradientType: 'linear',
      angle: 135,
      stops: [
        { color: '#0B1316', position: 0 },
        { color: '#153130', position: 55 },
        { color: '#0E1C22', position: 100 },
      ],
      dim: 0,
      grain: 8,
    },
  },
  {
    id: 'warm-parchment',
    name: 'Warm Linen',
    wallpaper: {
      kind: 'gradient',
      gradientType: 'linear',
      angle: 160,
      stops: [
        { color: '#F5EFE6', position: 0 },
        { color: '#E8DEC9', position: 55 },
        { color: '#F0E8DA', position: 100 },
      ],
      dim: 0,
      grain: 5,
    },
  },
  {
    id: 'telegram-classic',
    name: 'Meadow',
    wallpaper: {
      kind: 'gradient',
      gradientType: 'linear',
      angle: 140,
      stops: [
        { color: '#DBDDBB', position: 0 },
        { color: '#6BA587', position: 42 },
        { color: '#D5D88D', position: 72 },
        { color: '#88B884', position: 100 },
      ],
      dim: 0,
      grain: 4,
    },
  },
  {
    id: 'ember-dusk',
    name: 'Ember Dusk',
    wallpaper: {
      kind: 'gradient',
      gradientType: 'linear',
      angle: 150,
      stops: [
        { color: '#1C1414', position: 0 },
        { color: '#3E221F', position: 48 },
        { color: '#1A1318', position: 100 },
      ],
      dim: 0,
      grain: 6,
    },
  },
  {
    id: 'firouzeh-mist',
    name: 'Firouzeh Mist',
    wallpaper: {
      kind: 'gradient',
      gradientType: 'radial',
      angle: 120,
      stops: [
        { color: '#2F5252', position: 0 },
        { color: '#1E3434', position: 58 },
        { color: '#132222', position: 100 },
      ],
      dim: 0,
      grain: 6,
    },
  },
];

export interface MeshPreset {
  id: string;
  name: string;
  wallpaper: WallpaperMesh;
}

export const MESH_PRESETS: MeshPreset[] = [
  {
    id: 'aurora-teal',
    name: 'Aurora Teal',
    wallpaper: {
      kind: 'mesh',
      base: '#0B1218',
      blobs: [
        { color: '#1F5C58', x: 18, y: 22, radius: 62 },
        { color: '#1B3E66', x: 82, y: 18, radius: 58 },
        { color: '#2E6F64', x: 68, y: 78, radius: 66 },
        { color: '#16273B', x: 22, y: 80, radius: 54 },
      ],
      dim: 8,
      grain: 8,
    },
  },
  {
    id: 'persian-silk',
    name: 'Persian Silk',
    wallpaper: {
      kind: 'mesh',
      base: '#19292A',
      blobs: [
        { color: '#386868', x: 20, y: 25, radius: 64 },
        { color: '#8F4D46', x: 80, y: 30, radius: 55 },
        { color: '#27494B', x: 70, y: 82, radius: 62 },
        { color: '#5A4A36', x: 24, y: 76, radius: 50 },
      ],
      dim: 12,
      grain: 8,
    },
  },
  {
    id: 'morning-frost',
    name: 'Morning Frost',
    wallpaper: {
      kind: 'mesh',
      base: '#EAEFF2',
      blobs: [
        { color: '#C6DFE6', x: 18, y: 20, radius: 64 },
        { color: '#D7E2D0', x: 80, y: 24, radius: 58 },
        { color: '#E8DCD1', x: 72, y: 78, radius: 62 },
        { color: '#C9D6E8', x: 25, y: 78, radius: 56 },
      ],
      dim: 0,
      grain: 4,
    },
  },
  {
    id: 'saffron-night',
    name: 'Saffron Night',
    wallpaper: {
      kind: 'mesh',
      base: '#161214',
      blobs: [
        { color: '#5C3A1E', x: 22, y: 20, radius: 60 },
        { color: '#6E2B32', x: 82, y: 26, radius: 56 },
        { color: '#3A2838', x: 66, y: 80, radius: 64 },
        { color: '#4B3922', x: 20, y: 76, radius: 54 },
      ],
      dim: 10,
      grain: 8,
    },
  },
];
