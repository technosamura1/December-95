import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyE34PartRole,
  classifyExteriorPixel,
  classifyWheelPixel,
} from './e34TextureEnhancer.ts';

describe('BMW E34 Texture Enhancer & Semantic Part Classification', () => {
  it('assigns exact semantic roles to E34 GLB submeshes', () => {
    assert.equal(classifyE34PartRole('e34-body-0', 'body-interior'), 'interior');
    assert.equal(classifyE34PartRole('e34-body-12', 'body-white'), 'plate');
    assert.equal(classifyE34PartRole('e34-body-13', 'body-white'), 'headlight');
    assert.equal(classifyE34PartRole('e34-body-18', 'body-white'), 'glass');
    assert.equal(classifyE34PartRole('e34-body-19', 'body-white'), 'glass');
    assert.equal(classifyE34PartRole('e34-body-21', 'body-white'), 'taillightOuter');
    assert.equal(classifyE34PartRole('e34-body-23', 'body-white'), 'hood');
    assert.equal(classifyE34PartRole('e34-body-25', 'body-white'), 'trunk');
    assert.equal(classifyE34PartRole('e34-body-28', 'body-white'), 'badge');
    assert.equal(classifyE34PartRole('e34-body-29', 'body-white'), 'exhaust');
    assert.equal(classifyE34PartRole('e34-body-17', 'body-paint-correction'), 'bodyCorrection');
    assert.equal(classifyE34PartRole('e34-body-17', 'body-white'), 'body');
  });

  it('classifies painted bodywork vs non-paintable plates, roundels, glass, and glowing lamps accurately', () => {
    // Neutral white hood panel (u=0.5, yTop=0.25) -> full paint mask, no emissive
    const hoodPaint = classifyExteriorPixel(230, 230, 230, 0.5, 0.25);
    assert.equal(hoodPaint.paintMask, 1);
    assert.equal(hoodPaint.emissiveR, 0);

    // Dark matte grille/trim inside body zone -> zero paint mask
    const blackTrim = classifyExteriorPixel(26, 28, 32, 0.5, 0.16);
    assert.equal(blackTrim.paintMask, 0);

    // License plate region -> never painted
    const plate = classifyExteriorPixel(240, 240, 240, 0.96, 0.68);
    assert.equal(plate.paintMask, 0);

    // BMW roundel region -> metallic, never painted
    const badge = classifyExteriorPixel(20, 120, 220, 0.65, 0.935);
    assert.equal(badge.paintMask, 0);
    assert.ok(badge.metalMask > 0.8);

    // Red taillight cell -> emits red, never painted
    const tailRed = classifyExteriorPixel(195, 28, 24, 0.33, 0.28);
    assert.equal(tailRed.paintMask, 0);
    assert.ok(tailRed.emissiveR > 0.8);

    // Headlight lens -> emits green channel (headlight mask), never painted
    const hl = classifyExteriorPixel(190, 195, 200, 0.28, 0.06);
    assert.equal(hl.paintMask, 0);
    assert.ok(hl.emissiveG > 0.8);

    // Front amber blinker -> emits blue channel (blinker mask), never painted
    const blinker = classifyExteriorPixel(215, 115, 25, 0.50, 0.41);
    assert.equal(blinker.paintMask, 0);
    assert.ok(blinker.emissiveB > 0.8);
  });

  it('separates E34 wheel alloy face from rubber tire and center BMW roundel', () => {
    const tire = classifyWheelPixel(30, 30, 30, 0.12, 0.5);
    assert.equal(tire.alloyMask, 0);
    assert.equal(tire.rubberMask, 1);

    const badge = classifyWheelPixel(24, 120, 220, 0.588, 0.646);
    assert.equal(badge.badgeMask, 1);
    assert.equal(badge.alloyMask, 0);

    const alloy = classifyWheelPixel(168, 170, 174, 0.588, 0.46);
    assert.equal(alloy.alloyMask, 1);
    assert.equal(alloy.rubberMask, 0);
  });
});
