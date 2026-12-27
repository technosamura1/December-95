import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseGlb } from './glbParser.ts';
import { classifyTrafficMaterial, collectReferencedImageIndices, gradeStockPixel } from './worldStockAssets.ts';

test('all 3 real 1990s Soviet traffic GLBs parse cleanly with WebP/PNG textures', () => {
  const v2107 = parseGlb(fs.readFileSync('public/models/traffic/vaz2107.glb'));
  assert.equal(v2107.primitives.length, 6);
  assert.equal(v2107.images.length, 5);
  const body2107 = v2107.primitives.find((p) => p.materialName === 'CarBody');
  assert.ok(body2107 && body2107.baseColorTextureIndex !== null, 'VAZ-2107 CarBody WebP texture must resolve');
  assert.equal(collectReferencedImageIndices('vaz2107', v2107).size, 5);

  const v2109 = parseGlb(fs.readFileSync('public/models/traffic/vaz2109.glb'));
  assert.ok(v2109.primitives.length >= 5);
  assert.ok(v2109.images.length >= 5);
  const bodyPrim = v2109.primitives.find((p) => p.materialName.includes('VAZ2109_BASE'));
  assert.ok(bodyPrim && bodyPrim.baseColorTextureIndex !== null, 'EXT_texture_webp source must resolve');
  assert.ok(
    collectReferencedImageIndices('vaz2109', v2109).size <= 4,
    'VAZ-2109 should skip decoding unused normal/roughness/hidden-taxycap WebP images',
  );

  const dps = parseGlb(fs.readFileSync('public/models/traffic/vaz2109-dps.glb'));
  assert.ok(dps.primitives.length >= 5);
  assert.ok(dps.images.length >= 10);
  const flashPrim = dps.primitives.find((p) => p.materialName.includes('Flashlight'));
  assert.ok(flashPrim && flashPrim.baseColorTextureIndex !== null, 'DPS lightbar texture must resolve');
  assert.ok(
    collectReferencedImageIndices('vaz2109-dps', dps).size <= 5,
    'DPS GLB should skip decoding unused normal/roughness/hidden-taxycap WebP images',
  );
});

test('classifyTrafficMaterial assigns semantic roles for VAZ-2107, VAZ-2109, and DPS', () => {
  assert.equal(classifyTrafficMaterial('vaz2107', 'Car_CarBody_0', 'CarBody'), 'texturedBody');
  assert.equal(classifyTrafficMaterial('vaz2107', 'Car_Details_0', 'Details'), 'texturedBody');
  assert.equal(classifyTrafficMaterial('vaz2107', 'Car_Windows_0', 'Windows'), 'glass');
  assert.equal(classifyTrafficMaterial('vaz2107', 'Car_Details_Transparent_0', 'Details_Transparent'), 'glass');
  assert.equal(classifyTrafficMaterial('vaz2107', 'Car_Bottom_0', 'Bottom'), 'texturedWheel');
  assert.equal(classifyTrafficMaterial('vaz2107', 'Car_Interior_0', 'Interior'), 'dark');

  assert.equal(classifyTrafficMaterial('vaz2109', 'defaultMaterial', 'taxycap_lambert'), 'hidden');
  assert.equal(classifyTrafficMaterial('vaz2109', 'defaultMaterial', 'VAZ2109_BASE_lambert'), 'texturedBody');
  assert.equal(classifyTrafficMaterial('vaz2109-dps', 'defaultMaterial', 'Flashlight_lambert'), 'lightbar');
});

test('gradeStockPixel produces valid RGB channels in cohesive cool-winter DECEMBER 95 palette', () => {
  const [ar, ag, ab] = gradeStockPixel(140, 138, 130, 'asphalt');
  assert.ok(ab > ar, 'Winter asphalt should have cool northern graphite tint');
  assert.ok(ar >= 0 && ar <= 255 && ag >= 0 && ag <= 255 && ab >= 0 && ab <= 255);

  const [sr, sg, sb] = gradeStockPixel(220, 218, 212, 'snow');
  assert.ok(sb >= sg && sg >= sr, 'Winter snow should keep arctic blue-white tone');
});
