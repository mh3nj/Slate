import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createDotGrid,
  parseCssColorToRgb,
  stepDotField,
  type PointerState,
  type RippleWave,
} from './antigravity';
import {
  DICTS,
  EN,
  isLocale,
  isRtlLocale,
  LOCALES,
  translate,
  translateKnownMessage,
  translateOpt,
  type Locale,
} from './i18n/core';
import { DEFAULT_GENERATOR_CONFIG, EMPTY_ROLE_LOCKS, generateRoll } from './generatorEngine';
import { storage } from './storage';

function extractPlaceholders(value: string): string[] {
  const matches = value.match(/\{(\w+)\}/g) ?? [];
  return Array.from(new Set(matches)).sort();
}

test('all 7 locales have exact key parity with EN, non-empty values, and matching placeholders', () => {
  const expectedLocales: Locale[] = ['en', 'fa', 'de', 'ko', 'zh', 'ja', 'ar'];
  assert.deepEqual(
    LOCALES.map((m) => m.code),
    expectedLocales,
  );

  const enKeys = Object.keys(EN).sort();
  assert.ok(enKeys.length > 500, `Expected >500 keys in EN, got ${enKeys.length}`);

  for (const code of expectedLocales) {
    const dict = DICTS[code] as Record<string, string>;
    const keys = Object.keys(dict).sort();
    assert.deepEqual(keys, enKeys, `Locale "${code}" key set differs from EN`);

    for (const key of enKeys) {
      const val = dict[key];
      assert.equal(typeof val, 'string', `${code}.${key} must be a string`);
      assert.ok(val.trim().length > 0, `${code}.${key} must not be empty`);

      const enPh = extractPlaceholders(EN[key as keyof typeof EN]);
      const locPh = extractPlaceholders(val);
      assert.deepEqual(locPh, enPh, `Placeholder mismatch in ${code}.${key}`);
    }
  }
});

test('RTL detection is true only for fa and ar', () => {
  assert.equal(isRtlLocale('fa'), true);
  assert.equal(isRtlLocale('ar'), true);
  for (const code of ['en', 'de', 'ko', 'zh', 'ja'] as const) {
    assert.equal(isRtlLocale(code), false, `${code} must be LTR`);
  }
  assert.equal(isLocale('fa'), true);
  assert.equal(isLocale('xx'), false);
});

test('translate interpolation, dynamic option lookup, and known message translation work', () => {
  assert.equal(translate('en', 'toast.savedLibrary', { name: 'Ocean' }), 'Saved "Ocean" to library.');
  assert.ok(translate('fa', 'toast.savedLibrary', { name: 'Ocean' }).includes('Ocean'));
  assert.equal(translateOpt('en', 'opt.mood', 'calm', 'fallback'), 'Calm');
  assert.equal(translateOpt('en', 'opt.mood', 'nonexistent', 'fallback'), 'fallback');

  assert.notEqual(
    translateKnownMessage('fa', 'Enter a theme name before saving.'),
    'Enter a theme name before saving.',
  );
  assert.ok(
    translateKnownMessage('de', 'A theme named "Nord" already exists.').includes('Nord'),
  );
  assert.ok(
    translateKnownMessage(
      'de',
      'Dark base depth and Dawn pull brightness opposite ways — keeping base dark and softening accents.',
    ).includes(translate('de', 'opt.time.dawn')),
  );
});

test('antigravity dot grid builds, parses CSS colors, repels from pointer, and settles idle', () => {
  assert.deepEqual(createDotGrid(0, 100), []);
  const dots = createDotGrid(200, 160, 20);
  assert.ok(dots.length > 50);

  assert.deepEqual(parseCssColorToRgb('#71d5bd', [0, 0, 0]), [113, 213, 189]);
  assert.deepEqual(parseCssColorToRgb('#fff', [0, 0, 0]), [255, 255, 255]);
  assert.deepEqual(parseCssColorToRgb('rgb(10, 20, 30)', [0, 0, 0]), [10, 20, 30]);
  assert.deepEqual(parseCssColorToRgb('invalid', [1, 2, 3]), [1, 2, 3]);

  const pointer: PointerState = { x: 100, y: 80, vx: 6, vy: 0, active: true };
  const ripples: RippleWave[] = [{ x: 100, y: 80, radius: 10, maxRadius: 200, strength: 1 }];
  let animating = false;
  for (let i = 0; i < 6; i++) {
    animating = stepDotField(dots, pointer, ripples, 1);
  }
  assert.equal(animating, true);
  const maxDisp = Math.max(...dots.map((d) => Math.hypot(d.dx, d.dy)));
  assert.ok(maxDisp > 2, `Expected visible dot displacement, got ${maxDisp}`);

  // Stationary active pointer should also auto-sleep once equilibrium is reached, preserving displacement
  for (let i = 0; i < 240; i++) {
    animating = stepDotField(dots, pointer, ripples, 1);
  }
  assert.equal(animating, false, 'Field should auto-sleep at stationary pointer equilibrium');
  assert.ok(Math.max(...dots.map((d) => Math.hypot(d.dx, d.dy))) > 2, 'Equilibrium halo should remain displaced');

  // Deactivate pointer and let field relax back to rest
  pointer.active = false;
  for (let i = 0; i < 240; i++) {
    animating = stepDotField(dots, pointer, ripples, 1);
  }
  assert.equal(animating, false, 'Field should auto-sleep once settled');
  assert.equal(ripples.length, 0, 'Finished ripples should be pruned');
});

test('storage persists locale with fallback and generator state including previewMode both and historyIdx clamping', () => {
  const mem = new Map<string, string>();
  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window: unknown }).window = {
    innerWidth: 1440,
    localStorage: {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => { mem.set(k, v); },
      removeItem: (k: string) => { mem.delete(k); },
    },
  };
  try {
    assert.equal(storage.loadLocale(), 'en');
    storage.saveLocale('fa');
    assert.equal(storage.loadLocale(), 'fa');
    mem.set('slate:v2:locale', 'invalid');
    assert.equal(storage.loadLocale(), 'en');

    const roll = generateRoll({ ...DEFAULT_GENERATOR_CONFIG, moods: ['calm'] }, EMPTY_ROLE_LOCKS, undefined, 42);
    storage.saveGeneratorState({
      config: { ...DEFAULT_GENERATOR_CONFIG, moods: ['calm'] },
      locks: { ...EMPTY_ROLE_LOCKS, accent: true },
      categoryLocks: { moods: true },
      target: 'both',
      previewMode: 'both',
      history: [roll],
      historyIdx: 99,
    });
    const loaded = storage.loadGeneratorState();
    assert.ok(loaded);
    assert.equal(loaded.previewMode, 'both');
    assert.equal(loaded.target, 'both');
    assert.equal(loaded.locks.accent, true);
    assert.deepEqual(loaded.config.moods, ['calm']);
    assert.equal(loaded.history.length, 1);
    assert.equal(loaded.historyIdx, 0);

    assert.equal(storage.loadVisibilityPrefs().cursorDots, 'auto');
    storage.saveVisibilityPrefs({ ...storage.loadVisibilityPrefs(), cursorDots: 'on' });
    assert.equal(storage.loadVisibilityPrefs().cursorDots, 'on');
    mem.set('slate:v2:visibility', JSON.stringify({ cursorDots: 'sometimes' }));
    assert.equal(storage.loadVisibilityPrefs().cursorDots, 'auto');
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window: unknown }).window = prevWindow;
    }
  }
});
