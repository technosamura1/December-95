import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PLATE,
  PLATE_PRESETS,
  formatRussianPlate,
  getExhaustTipPositions,
  createE34LiveEffectsState,
  stepE34LiveEffects,
} from './e34LiveFeatures.ts';

describe('DECEMBER 95 BMW E34 Live Effects & 1995 License Plate', () => {
  it('formats Russian 1995 plates from both Cyrillic and Latin lookalike characters', () => {
    assert.deepEqual(formatRussianPlate('e777kx', '77'), {
      number: 'Е 777 КХ',
      region: '77',
    });
    assert.deepEqual(formatRussianPlate('М500ВМ', '95'), {
      number: 'М 500 ВМ',
      region: '95',
    });
    assert.deepEqual(formatRussianPlate('  a 001 mp ', '178'), {
      number: 'А 001 МР',
      region: '178',
    });
    assert.deepEqual(formatRussianPlate('', ''), DEFAULT_PLATE);
    assert.ok(PLATE_PRESETS.length >= 6);
  });

  it('returns accurate car-space exhaust tip anchors for all 7 exhaust styles', () => {
    assert.equal(getExhaustTipPositions(0).length, 2);
    assert.equal(getExhaustTipPositions(2).length, 4);
    assert.equal(getExhaustTipPositions(3).length, 4);
    const center = getExhaustTipPositions(6);
    assert.equal(center.length, 2);
    assert.ok(Math.abs(center[0].x + center[1].x) < 0.001, 'center GT tips are symmetric around X=0');
  });

  it('triggers turbo blow-off valve and exhaust backfire pops on high-RPM throttle lift', () => {
    const st = createE34LiveEffectsState();
    // Build turbo boost at high RPM under full throttle
    for (let i = 0; i < 20; i++) {
      stepE34LiveEffects(st, {
        dt: 0.04,
        rpm: 5800,
        speed: 32,
        gas: 1,
        brake: 0,
        handbrake: 0,
        slip: 0,
        gear: 3,
        reverse: false,
        running: true,
        surface: 'asphalt',
        snowIntensity: 0.4,
        inGarage: false,
        engineStage: 3,
        turboStage: 2,
        exhaustStage: 5,
        nosActive: false,
      });
    }
    assert.ok(st.boost > 0.55, `turbo boost should spool above 0.55, got ${st.boost}`);
    assert.ok(st.turboSpool > 0.55, 'turboSpool should track boost');

    // Sudden throttle lift -> should fire BOV and backfire pops!
    let sawBov = false;
    let sawPop = false;
    for (let i = 0; i < 8; i++) {
      const res = stepE34LiveEffects(st, {
        dt: 0.04,
        rpm: 5200,
        speed: 31,
        gas: 0,
        brake: 0,
        handbrake: 0,
        slip: 0,
        gear: 3,
        reverse: false,
        running: true,
        surface: 'asphalt',
        snowIntensity: 0.4,
        inGarage: false,
        engineStage: 3,
        turboStage: 2,
        exhaustStage: 5,
        nosActive: false,
      });
      if (res.triggerBov) sawBov = true;
      if (res.triggerBackfirePop) sawPop = true;
    }
    assert.equal(sawBov, true, 'lifting throttle under boost should trigger turbo BOV');
    assert.equal(sawPop, true, 'lifting throttle at high RPM should trigger exhaust backfire pop');
    assert.ok(st.backfire > 0.3, 'backfire flame intensity should illuminate');
  });

  it('heats brake rotors under hard braking, builds winter frost on snowy roads, and animates hood/trunk lids', () => {
    const st = createE34LiveEffectsState();
    st.hoodTarget = 1;
    st.trunkTarget = 1;

    // In garage: hood & trunk smoothly open
    for (let i = 0; i < 20; i++) {
      stepE34LiveEffects(st, {
        dt: 0.05,
        rpm: 800,
        speed: 0,
        gas: 0,
        brake: 0,
        handbrake: 0,
        slip: 0,
        gear: 0,
        reverse: false,
        running: false,
        surface: 'asphalt',
        snowIntensity: 0,
        inGarage: true,
        engineStage: 0,
        turboStage: 0,
        exhaustStage: 0,
        nosActive: false,
      });
    }
    assert.ok(st.hoodOpen > 0.9, 'hood should open smoothly in garage');
    assert.ok(st.trunkOpen > 0.9, 'trunk should open smoothly in garage');

    // Hard braking on snowy road: auto-closes lids, heats brake rotors, accumulates winter frost!
    for (let i = 0; i < 40; i++) {
      stepE34LiveEffects(st, {
        dt: 0.05,
        rpm: 3000,
        speed: 26,
        gas: 0,
        brake: 1,
        handbrake: 0,
        slip: 0.55,
        gear: 2,
        reverse: false,
        running: true,
        surface: 'snow',
        snowIntensity: 0.8,
        inGarage: false,
        engineStage: 1,
        turboStage: 0,
        exhaustStage: 0,
        nosActive: false,
      });
    }
    assert.ok(st.hoodOpen < 0.05 && st.trunkOpen < 0.05, 'hood & trunk should auto-close at driving speed');
    assert.ok(st.rotorHeat > 0.65, `brake rotors should heat up under hard braking, got ${st.rotorHeat}`);
    assert.ok(st.bodyFrost > 0.04, `winter frost should accumulate on snowy roads, got ${st.bodyFrost}`);
  });
});
