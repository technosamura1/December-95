import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALLOWED_STYLE_IDS,
  ALLOWED_PALETTE_IDS,
  ALLOWED_UI_FONT_IDS,
  PIXEL_PALETTES,
  UI_FONTS,
  BAYER_4X4,
  normalizeStyleMode,
  normalizeUiFont,
  normalizePixelDensity,
  normalizePixelPalette,
  normalizePixelSettings,
  cyclePixelPalette,
  getPaletteMeta,
  normalizeCameraMode,
  computeRenderTargetSize,
  computePixelShaderParams,
} from './visualStyles';

test('visual style is strictly locked to pixel art only', () => {
  assert.deepEqual(ALLOWED_STYLE_IDS, ['pixel']);
  assert.equal(normalizeStyleMode('velvet'), 'pixel');
  assert.equal(normalizeStyleMode('ps2'), 'pixel');
  assert.equal(normalizeStyleMode('pixel'), 'pixel');
  assert.equal(normalizeStyleMode(undefined), 'pixel');
});

test('pixel palettes cover 4 distinct Russian themes and cycle cleanly', () => {
  assert.deepEqual(ALLOWED_PALETTE_IDS, ['winter95', 'neonoir', 'amber', 'frost']);
  assert.equal(PIXEL_PALETTES.length, 4);
  assert.equal(cyclePixelPalette('winter95'), 'neonoir');
  assert.equal(cyclePixelPalette('neonoir'), 'amber');
  assert.equal(cyclePixelPalette('amber'), 'frost');
  assert.equal(cyclePixelPalette('frost'), 'winter95');
  assert.equal(getPaletteMeta('winter95').label, "Зима '95");
  assert.equal(getPaletteMeta('unknown').id, 'winter95');
});

test('UI pixel fonts default to Departure Mono and support all 5 Cyrillic fonts', () => {
  assert.deepEqual(ALLOWED_UI_FONT_IDS, ['departure', 'pixellari', 'terminus', 'ark', 'tiny5']);
  assert.equal(UI_FONTS.length, 5);
  assert.equal(normalizeUiFont(undefined), 'departure');
  assert.equal(normalizeUiFont('pixelify'), 'departure');
  assert.equal(normalizeUiFont('departure'), 'departure');
  assert.equal(normalizeUiFont('pixellari'), 'pixellari');
  assert.equal(normalizeUiFont('terminus'), 'terminus');
  assert.equal(normalizeUiFont('ark'), 'ark');
  assert.equal(normalizeUiFont('tiny5'), 'tiny5');
  assert.equal(normalizePixelSettings({}).uiFont, 'departure');
  assert.equal(normalizePixelSettings({ uiFont: 'terminus' }).uiFont, 'terminus');
});

test('normalizePixelSettings clamps values and maps legacy quality to pixel density', () => {
  const def = normalizePixelSettings({});
  assert.equal(def.pixelDensity, 'classic');
  assert.equal(def.pixelPalette, 'winter95');
  assert.equal(def.pixelDepth, '16bit');
  assert.equal(def.pixelDither, 100);
  assert.equal(def.pixelOutline, 100);
  assert.equal(def.pixelBloom, 110);
  assert.equal(def.pixelScanlines, 15);
  assert.equal(def.uiFont, 'departure');

  const clamped = normalizePixelSettings({
    quality: 'high',
    pixelPalette: 'neonoir',
    pixelDepth: '12bit',
    pixelDither: 999,
    pixelOutline: -50,
    pixelBloom: 200,
    pixelScanlines: 120,
    uiFont: 'pixellari',
  });
  assert.equal(clamped.pixelDensity, 'fine');
  assert.equal(clamped.pixelPalette, 'neonoir');
  assert.equal(clamped.pixelDepth, '12bit');
  assert.equal(clamped.pixelDither, 150);
  assert.equal(clamped.pixelOutline, 0);
  assert.equal(clamped.pixelBloom, 160);
  assert.equal(clamped.pixelScanlines, 100);
  assert.equal(clamped.uiFont, 'pixellari');
});

test('computeRenderTargetSize produces authentic integer pixel grids for every density tier', () => {
  const chunky = computeRenderTargetSize(1440, 900, 'chunky');
  assert.equal(chunky.height, 216);
  assert.equal(chunky.width, 346);
  assert.equal(chunky.pixelated, true);
  assert.equal(chunky.noMsaa, true);

  const classic = computeRenderTargetSize(1440, 900, 'classic');
  assert.equal(classic.height, 288);
  assert.equal(classic.width, 461);

  const fine = computeRenderTargetSize(1440, 900, 'fine');
  assert.equal(fine.height, 360);
  assert.equal(fine.width, 576);

  const ultra = computeRenderTargetSize(1440, 900, 'ultra');
  assert.equal(ultra.height, 432);
  assert.equal(ultra.width, 691);

  assert.equal(normalizePixelDensity(undefined, 'low'), 'chunky');
  assert.equal(normalizePixelPalette('invalid'), 'winter95');
  assert.equal(normalizeCameraMode('chase'), 'iso');
});

test('computePixelShaderParams derives accurate shader uniform parameters for 12/16/24-bit depths', () => {
  const p12 = computePixelShaderParams({ pixelDepth: '12bit', pixelPalette: 'frost', pixelScanlines: 50 });
  assert.equal(p12.paletteId, 3);
  assert.equal(p12.colorSteps, 10);
  assert.equal(p12.lumaSteps, 9);
  assert.equal(p12.scanlineAmt, 0.5);

  const p24 = computePixelShaderParams({ pixelDepth: '24bit', pixelDither: 40, pixelBloom: 150 });
  assert.equal(p24.colorSteps, 28);
  assert.equal(p24.ditherAmt, 0.4);
  assert.equal(p24.bloomAmt, 1.5);
});

test('BAYER_4X4 contains a valid permutation of 0..15', () => {
  assert.equal(BAYER_4X4.length, 16);
  assert.deepEqual([...BAYER_4X4].sort((a, b) => a - b), Array.from({ length: 16 }, (_, i) => i));
});
