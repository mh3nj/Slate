import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILTIN_STUDIO_THEMES } from '../data/mh3njThemes';
import { DEFAULT_MASTERS } from './masters';
import { deriveFullPalette, SEMANTIC_KEYS } from './semantic';
import {
  applyGlobalAdjust,
  auditPaletteContrast,
  buildContrastFixOverrides,
  invertMastersPolarity,
  normalizeProject,
} from './project';
import { generatePaletteSlots, slotsToMasters } from './paletteGen';
import {
  androidIntToHex,
  exportAtthemeText,
  exportTdesktopThemeText,
  parseAtthemeText,
  slugify,
  toAndroidColorInt,
} from './export';
import {
  exportCssVariablesText,
  exportTgiosThemeText,
  parseTdesktopThemeText,
  parseVscodeThemeJson,
} from './exportExtra';
import { buildZip } from './zip';
import {
  createStudioThemeDraft,
  deleteCustomStudioTheme,
  saveCustomStudioTheme,
  validateStudioThemeName,
} from './studioThemes';
import { isDarkColor } from './color';

test('imports all 34 mh3nj-themes plus Slate Dark & Light', () => {
  assert.equal(BUILTIN_STUDIO_THEMES.length, 36);
  const mh3nj = BUILTIN_STUDIO_THEMES.filter((t) => t.source === 'mh3nj-themes');
  assert.equal(mh3nj.length, 34);
  assert.ok(BUILTIN_STUDIO_THEMES.some((t) => t.id === 'slate-dark'));
  assert.ok(BUILTIN_STUDIO_THEMES.some((t) => t.id === 'slate-light'));
  assert.ok(BUILTIN_STUDIO_THEMES.some((t) => t.id === 'mh3nj-firouzeh-dark'));
  assert.ok(BUILTIN_STUDIO_THEMES.some((t) => t.id === 'mh3nj-kahroba-light'));
});

test('derives full semantic palette and applies global adjustments & contrast fixes', () => {
  const palette = deriveFullPalette(DEFAULT_MASTERS);
  assert.ok(SEMANTIC_KEYS.length >= 100);
  assert.ok(palette.bgPrimary);
  assert.ok(palette.bubbleOutBg);

  const shifted = applyGlobalAdjust(DEFAULT_MASTERS, { hue: 40, sat: 5, light: 2 });
  assert.notEqual(shifted.masterAccent, DEFAULT_MASTERS.masterAccent);

  const lowContrast = deriveFullPalette({ ...DEFAULT_MASTERS, masterTextMuted: '#1A2430' });
  const fixes = buildContrastFixOverrides(lowContrast);
  assert.ok(Object.keys(fixes).length > 0);
  const fixedPalette = deriveFullPalette({ ...DEFAULT_MASTERS, masterTextMuted: '#1A2430' }, fixes);
  const bad = auditPaletteContrast(fixedPalette).filter((item) => item.level === 'bad');
  assert.equal(bad.length, 0);
});

test('inverts dark masters to light and normalizes legacy 2-stop gradient projects', () => {
  const light = invertMastersPolarity(DEFAULT_MASTERS);
  assert.equal(isDarkColor(light.masterBg), false);
  assert.equal(isDarkColor(light.masterText), true);

  const legacy = normalizeProject({
    name: 'Legacy',
    wallpaper: { kind: 'gradient', stops: ['#000000', '#FFFFFF'], angle: 90 } as unknown as null,
  });
  assert.equal(legacy.wallpaper?.kind, 'gradient');
  if (legacy.wallpaper?.kind === 'gradient') {
    assert.equal(legacy.wallpaper.stops.length, 2);
    assert.equal(legacy.wallpaper.stops[0].color, '#000000');
    assert.equal(legacy.wallpaper.stops[1].position, 100);
  }
});

test('palette generator respects locked slots and expands to 23 masters', () => {
  const current = {
    canvas: '#101010',
    surface: '#1A1A1A',
    accent: '#FF0066',
    bubbleOut: '#441122',
    secondary: '#00CCAA',
  };
  const next = generatePaletteSlots({
    seed: '#3390EC',
    rule: 'triadic',
    mode: 'dark',
    tint: 'subtle',
    current,
    locks: { accent: true, canvas: true },
    rng: () => 0.5,
  });
  assert.equal(next.accent, '#FF0066');
  assert.equal(next.canvas, '#101010');
  assert.notEqual(next.secondary, current.secondary);

  const masters = slotsToMasters(next, 'dark');
  assert.equal(masters.masterAccent, '#FF0066');
  assert.ok(masters.masterPeer8);
});

test('exporters, importers, and ZIP builder produce valid outputs', () => {
  const palette = deriveFullPalette(DEFAULT_MASTERS);
  assert.equal(slugify('My Cool Theme!'), 'my-cool-theme');

  const androidInt = toAndroidColorInt('#71D5BD');
  assert.equal(androidIntToHex(androidInt), '#71D5BD');

  const attheme = exportAtthemeText(palette);
  assert.ok(attheme.includes('windowBackgroundWhite='));
  const parsedAt = parseAtthemeText(attheme);
  assert.ok(Object.keys(parsedAt.semanticOverrides).length > 20);

  const td = exportTdesktopThemeText(palette);
  assert.ok(td.includes('windowBg:'));
  const parsedTd = parseTdesktopThemeText(`brand: #71D5BD;\nwindowBg: #0E1621;\nactiveButtonBg: brand;\n`);
  assert.equal(parsedTd.masters.masterAccent, '#71D5BD');
  assert.equal(parsedTd.masters.masterBg, '#0E1621');

  const ios = exportTgiosThemeText(palette, 'Slate Mint');
  assert.ok(ios.includes('basedOn: night'));
  assert.ok(ios.includes('outgoingBubble:'));

  const css = exportCssVariablesText(palette, 'Slate Mint');
  assert.ok(css.includes('--tg-accent-primary:'));

  const vs = parseVscodeThemeJson(
    JSON.stringify({
      name: 'Test VS',
      type: 'dark',
      colors: {
        'editor.background': '#1D2228',
        'editor.foreground': '#F0F4F8',
        'activityBar.activeBorder': '#E89B5A',
      },
    }),
  );
  assert.equal(vs.studioTheme.name, 'Test VS');
  assert.equal(vs.studioTheme.tokens.bg, '#1D2228');

  const zip = buildZip([{ name: 'colors.tdesktop-theme', data: new TextEncoder().encode(td) }]);
  assert.equal(zip[0], 0x50); // 'P'
  assert.equal(zip[1], 0x4b); // 'K'
});

test('studio theme CRUD validates names, saves edits, and deletes cleanly', () => {
  const base = BUILTIN_STUDIO_THEMES[0];
  assert.equal(createStudioThemeDraft(base, '').name, '');
  assert.equal(createStudioThemeDraft(base).name, 'Slate Dark Copy');
  assert.ok(validateStudioThemeName('', BUILTIN_STUDIO_THEMES));
  assert.ok(validateStudioThemeName('Slate Dark', BUILTIN_STUDIO_THEMES));

  const draft = createStudioThemeDraft(base, 'My Night');
  const res = saveCustomStudioTheme([], draft, BUILTIN_STUDIO_THEMES);
  assert.equal(res.ok, true);
  if (!res.ok) return;
  assert.equal(res.nextCustom.length, 1);

  const updated = saveCustomStudioTheme(
    res.nextCustom,
    { ...res.saved, description: 'Updated' },
    BUILTIN_STUDIO_THEMES,
  );
  assert.equal(updated.ok, true);
  if (!updated.ok) return;
  assert.equal(updated.nextCustom.length, 1);
  assert.equal(updated.nextCustom[0].description, 'Updated');

  const del = deleteCustomStudioTheme(updated.nextCustom, res.saved.id, res.saved.id);
  assert.equal(del.nextCustom.length, 0);
  assert.equal(del.nextActiveId, 'slate-dark');
});
