import test from 'node:test';
import assert from 'node:assert/strict';
import { contrastRatio, isValidHex } from './color';
import { angularDistance, ensureOklchContrast, hexToOklch, oklchToHex } from './oklch';
import {
  BROKEN_RULES,
  countActiveRules,
  countActiveSelections,
  decodeRecipeCode,
  DEFAULT_GENERATOR_CONFIG,
  detectConflicts,
  encodeRecipeCode,
  generateBatch,
  generateRoll,
  nudgeRoll,
  STANDARD_RULES,
  surpriseConfig,
  type GeneratorConfig,
} from './generatorEngine';
import { COLOR_FAMILIES } from './generatorData';
import { buildMeshCss, buildPatternDataUrl } from './wallpaper';

test('OKLCH round-trip preserves valid sRGB hex colors and gamut clipping', () => {
  const samples = ['#0A0C11', '#FFFFFF', '#71D5BD', '#E04848', '#2563EB', '#DDA32A', '#8B5CF6'];
  for (const hex of samples) {
    const ok = hexToOklch(hex);
    const back = oklchToHex(ok.L, ok.C, ok.h);
    assert.ok(isValidHex(back));
    const backOk = hexToOklch(back);
    assert.ok(Math.abs(ok.L - backOk.L) < 0.015, `L mismatch for ${hex}`);
  }
  // Extreme out-of-gamut chroma should still produce valid 6-digit hex
  const clipped = oklchToHex(0.75, 0.9, 145);
  assert.match(clipped, /^#[0-9A-F]{6}$/);

  const readable = ensureOklchContrast(0.2, 0.12, 240, '#0E1218', 4.8, true);
  assert.ok(contrastRatio(readable, '#0E1218') >= 4.5);
});

test('generator is deterministic for identical config and seedNum', () => {
  const cfg: GeneratorConfig = {
    ...DEFAULT_GENERATOR_CONFIG,
    moods: ['cozy', 'calm'],
    worlds: ['forest'],
    depths: ['deep-night'],
    harmony: 'split-complementary',
  };
  const a = generateRoll(cfg, { seedNum: 424242 });
  const b = generateRoll(cfg, { seedNum: 424242 });
  assert.deepEqual(a.masters, b.masters);
  assert.deepEqual(a.studioTokens, b.studioTokens);
  assert.equal(a.name, b.name);
  assert.equal(a.code, b.code);
  assert.equal(a.harmonyUsed, 'split-complementary');
  assert.equal(a.mode, 'dark');
});

test('recipe codes encode and decode faithfully and reject invalid input', () => {
  const cfg: GeneratorConfig = {
    ...DEFAULT_GENERATOR_CONFIG,
    moods: ['dreamy'],
    worlds: ['aurora'],
    depths: ['oled'],
    avoidColors: ['yellow'],
    harmony: 'golden-ratio',
    pinnedSeed: '#4BA3E3',
    rules: { ...STANDARD_RULES, contrastLevel: 'eye-comfort', chaos: 40 },
  };
  const code = encodeRecipeCode(cfg, 987654);
  assert.ok(code.startsWith('SLT-'));
  const decoded = decodeRecipeCode(code);
  assert.equal(decoded.ok, true);
  if (decoded.ok) {
    assert.equal(decoded.seedNum, 987654);
    assert.deepEqual(decoded.config.moods, ['dreamy']);
    assert.deepEqual(decoded.config.avoidColors, ['yellow']);
    assert.equal(decoded.config.harmony, 'golden-ratio');
    assert.equal(decoded.config.pinnedSeed, '#4BA3E3');
    assert.equal(decoded.config.rules.contrastLevel, 'eye-comfort');
    assert.equal(decoded.config.rules.chaos, 40);
    const r1 = generateRoll(cfg, { seedNum: 987654 });
    const r2 = generateRoll(decoded.config, { seedNum: decoded.seedNum });
    assert.deepEqual(r1.masters, r2.masters);
  }

  assert.equal(decodeRecipeCode('').ok, false);
  assert.equal(decodeRecipeCode('NOPE-123').ok, false);
  assert.equal(decodeRecipeCode('SLT-42.!!!invalid!!!').ok, false);
});

test('color rules enforce contrast, semantic safety, and avoided color families', () => {
  const redFam = COLOR_FAMILIES.find((f) => f.id === 'red')!;
  const cfg: GeneratorConfig = {
    ...DEFAULT_GENERATOR_CONFIG,
    avoidColors: ['red'],
    rules: { ...STANDARD_RULES, contrastGuard: true, contrastLevel: 'aa', semanticSafety: true },
  };
  for (let i = 1; i <= 16; i++) {
    const roll = generateRoll(cfg, { seedNum: i * 1019 });
    assert.ok(roll.textContrast >= 4.5, `Expected >=4.5 text contrast, got ${roll.textContrast}`);
    assert.ok(angularDistance(hexToOklch(roll.roles.accent).h, redFam.hue) > redFam.spread - 1);
    assert.ok(angularDistance(hexToOklch(roll.masters.masterDestructive).h, 24) < 35);
    assert.ok(angularDistance(hexToOklch(roll.masters.masterPositive).h, 148) < 40);
  }
  assert.equal(countActiveRules(STANDARD_RULES), 7);
  assert.equal(countActiveSelections(cfg), 1);
});

test('breaking all color rules produces totally random unbounded colors while honoring locks', () => {
  assert.equal(countActiveRules(BROKEN_RULES), 0);
  const cfg: GeneratorConfig = {
    ...DEFAULT_GENERATOR_CONFIG,
    depths: ['oled'],
    moods: ['minimal'],
    rules: { ...BROKEN_RULES },
  };
  const base = generateRoll(DEFAULT_GENERATOR_CONFIG, { seedNum: 77 });
  const lockedAccent = '#12AB89';
  const wild = generateRoll(cfg, {
    seedNum: 12345,
    currentRoles: { ...base.roles, accent: lockedAccent },
    locks: { accent: true },
  });
  assert.equal(wild.isWild, true);
  assert.equal(wild.harmonyUsed, 'random');
  assert.equal(wild.roles.accent, lockedAccent);
  assert.equal(wild.activeRuleCount, 0);

  // Across 30 wild rolls, canvas lightness and modes should vary freely (not stuck in dark OLED)
  const modes = new Set<string>();
  const hues = new Set<number>();
  for (let i = 1; i <= 30; i++) {
    const r = generateRoll(cfg, { seedNum: i * 7919 });
    modes.add(r.mode);
    hues.add(Math.floor(hexToOklch(r.roles.canvas).h / 60));
  }
  assert.equal(modes.size, 2, 'Wild mode should span both dark and light unconstrained');
  assert.ok(hues.size >= 4, 'Wild mode should span wide unrestricted hues');
});

test('batch generation, nudges, conflict detection, and surprise filters work cleanly', () => {
  const batch = generateBatch(DEFAULT_GENERATOR_CONFIG, 6, {}, 555);
  assert.equal(batch.length, 6);
  assert.equal(new Set(batch.map((r) => r.seedNum)).size, 6);

  const roll = batch[0];
  const swapped = nudgeRoll(roll, 'swap-accents', {}, DEFAULT_GENERATOR_CONFIG);
  assert.equal(swapped.roles.accent, roll.roles.secondary);
  assert.equal(swapped.roles.secondary, roll.roles.accent);

  const lockedSwap = nudgeRoll(roll, 'swap-accents', { accent: true }, DEFAULT_GENERATOR_CONFIG);
  assert.equal(lockedSwap.roles.accent, roll.roles.accent);

  const conflicts = detectConflicts({
    ...DEFAULT_GENERATOR_CONFIG,
    depths: ['oled'],
    worlds: ['pastel-bakery'],
    temperatures: ['icy', 'toasty'],
  });
  assert.ok(conflicts.length >= 2);

  const lockedCfg = surpriseConfig(
    { ...DEFAULT_GENERATOR_CONFIG, moods: ['cozy'] },
    { moods: true },
    () => 0.3,
  );
  assert.deepEqual(lockedCfg.moods, ['cozy']);
  assert.ok(lockedCfg.worlds.length === 1);
});

test('recipe codes preserve locked role colors and wallpaper CSS helpers emit valid syntax', () => {
  const wildCfg: GeneratorConfig = { ...DEFAULT_GENERATOR_CONFIG, rules: { ...BROKEN_RULES } };
  const lockedAccent = '#00C1BB';
  const roll = generateRoll(wildCfg, {
    seedNum: 314159,
    currentRoles: { accent: lockedAccent },
    locks: { accent: true },
  });
  const decoded = decodeRecipeCode(roll.code);
  assert.equal(decoded.ok, true);
  if (decoded.ok) {
    assert.deepEqual(decoded.lockedRoles, { accent: lockedAccent });
    const replayed = generateRoll(decoded.config, {
      seedNum: decoded.seedNum,
      currentRoles: decoded.lockedRoles,
      locks: { accent: true },
    });
    assert.equal(replayed.name, roll.name);
    assert.deepEqual(replayed.masters, roll.masters);
    assert.equal(replayed.code, roll.code);
  }

  const meshCss = buildMeshCss('#050A08', [{ color: '#00C1BB', x: 20, y: 30, radius: 64 }]);
  assert.ok(meshCss.includes('ellipse 64% 64%'));
  assert.ok(!/circle\s+\d+%/.test(meshCss));

  const patUrl = buildPatternDataUrl({ kind: 'dots', color: '#00C1BB', opacity: 0.1, scale: 1, rotation: 0 });
  assert.ok(patUrl && patUrl.startsWith('data:image/svg+xml;utf8,'));
  assert.ok(!patUrl.includes('"'));
  assert.ok(!patUrl.includes('%2523'), 'SVG color must not be double-encoded');
  assert.ok(patUrl.includes('%2300C1BB'));
});
