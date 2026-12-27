import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GARAGE_CLEAR_RADIUS,
  GARAGE_PROPS_LAYOUT,
  GARAGE_STUDIO_LIGHTS,
  HIGHWAY_SIGN_SPECS,
  computeRoadAtmosphere,
  pickHighwaySignForChunk,
} from './visualAtmosphere.ts';

test('DECEMBER 95 Visual Atmosphere & Garage Bay Spec', async (t) => {
  await t.test('keeps all garage service bay props outside the turntable camera clear radius', () => {
    assert.ok(GARAGE_PROPS_LAYOUT.length >= 12);
    for (const prop of GARAGE_PROPS_LAYOUT) {
      const dist = Math.hypot(prop.x, prop.z);
      assert.ok(
        dist >= GARAGE_CLEAR_RADIUS + 1.0,
        `Garage prop ${prop.id} at r=${dist.toFixed(2)}m must stay outside camera orbit zone`,
      );
    }
  });

  await t.test('balances warm sodium and cool fluorescent studio lights in the garage rig', () => {
    assert.equal(GARAGE_STUDIO_LIGHTS.length, 5);
    const hasWarm = GARAGE_STUDIO_LIGHTS.some((l) => l.power > 0);
    const hasCool = GARAGE_STUDIO_LIGHTS.some((l) => l.power < 0);
    assert.equal(hasWarm, true);
    assert.equal(hasCool, true);
  });

  await t.test('scales lamp cones, traffic beams, wet road reflection & frost with snowfall', () => {
    const clearNight = computeRoadAtmosphere({
      highway: true,
      sunset: 0,
      nightProgress: 1,
      flurry: 0.05,
      snowIntensity: 0.1,
    });
    const blizzardNight = computeRoadAtmosphere({
      highway: true,
      sunset: 0,
      nightProgress: 1,
      flurry: 1.15,
      snowIntensity: 1.4,
    });
    assert.ok(blizzardNight.lampConeOpacity > clearNight.lampConeOpacity);
    assert.ok(blizzardNight.trafficBeamOpacity > clearNight.trafficBeamOpacity);
    assert.ok(blizzardNight.trafficFrostLevel > clearNight.trafficFrostLevel);
    assert.ok(blizzardNight.wetReflectionBoost > clearNight.wetReflectionBoost);

    const tunnel = computeRoadAtmosphere({
      highway: true,
      sunset: 0,
      nightProgress: 1,
      flurry: 0.8,
      snowIntensity: 0.8,
      inTunnel: true,
    });
    assert.ok(tunnel.horizonGlowStrength < clearNight.horizonGlowStrength);
  });

  await t.test('selects context-aware 1995 GOST highway signs for stops, icy bends, and straightaways', () => {
    assert.equal(pickHighwaySignForChunk(10, 'stop').id, 'azs');
    assert.equal(pickHighwaySignForChunk(10, 'bend').id, 'slippery');
    const s = pickHighwaySignForChunk(7, 'forest');
    assert.ok(HIGHWAY_SIGN_SPECS.some((spec) => spec.id === s.id));
    assert.ok(s.title.length > 0);
  });
});
