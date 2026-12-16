import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTonalScale,
  contrastRatio,
  ensureContrast,
  hexToHsl,
  hexToHsv,
  hslToHex,
  hsvToHex,
  isValidHex,
  mix,
  parseHex,
  rgbaToHex,
  rotateHue,
} from './color';

test('hex parsing handles 3, 4, 6, and 8 digit formats', () => {
  assert.deepEqual(parseHex('#fff'), { r: 255, g: 255, b: 255, a: 255 });
  assert.deepEqual(parseHex('0f88'), { r: 0, g: 255, b: 136, a: 136 });
  assert.deepEqual(parseHex('#71D5BD'), { r: 113, g: 213, b: 189, a: 255 });
  assert.deepEqual(parseHex('#11223380'), { r: 17, g: 34, b: 51, a: 128 });
  assert.equal(isValidHex('#71D5BD'), true);
  assert.equal(isValidHex('#12345'), false);
  assert.equal(rgbaToHex({ r: 113, g: 213, b: 189, a: 255 }), '#71D5BD');
  assert.equal(rgbaToHex({ r: 17, g: 34, b: 51, a: 128 }), '#11223380');
});

test('HSL and HSV round-trip accurately', () => {
  const sample = '#3390EC';
  const hsl = hexToHsl(sample);
  assert.equal(hslToHex(hsl.h, hsl.s, hsl.l), sample);
  const hsv = hexToHsv(sample);
  assert.equal(hsvToHex(hsv.h, hsv.s, hsv.v), sample);
});

test('WCAG contrast ratio and ensureContrast work reliably', () => {
  assert.ok(contrastRatio('#FFFFFF', '#000000') > 20.9);
  assert.equal(Math.round(contrastRatio('#777777', '#777777') * 10) / 10, 1);
  const fixedDark = ensureContrast('#334155', '#0F172A', 4.5);
  assert.ok(contrastRatio(fixedDark, '#0F172A') >= 4.5);
  const fixedLight = ensureContrast('#CBD5E1', '#FFFFFF', 4.5);
  assert.ok(contrastRatio(fixedLight, '#FFFFFF') >= 4.5);
});

test('mix, rotateHue, and tonal scale produce valid ordered colors', () => {
  assert.equal(mix('#000000', '#FFFFFF', 0.5), '#808080');
  assert.equal(rotateHue('#FF0000', 120), '#00FF00');
  const scale = buildTonalScale('#71D5BD');
  assert.equal(scale.length, 11);
  assert.equal(scale[0].stop, 50);
  assert.equal(scale[10].stop, 950);
  assert.ok(hexToHsl(scale[0].hex).l > hexToHsl(scale[10].hex).l);
});
