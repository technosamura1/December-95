import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeSteeringAssist,
  computeAbsBraking,
  computeYawStabilization,
} from './handlingUpgrade.ts';

describe('DECEMBER 95 handlingUpgrade', () => {
  it('reduces steering authority smoothly at highway speed while preserving responsiveness at low speed', () => {
    const lowSpeed = computeSteeringAssist({
      rawTurn: 1,
      speed: 4,
      forwardSpeed: 4,
      lateralSpeed: 0,
      yawRate: 0,
      rearGrip: 1,
      handbrake: 0,
      driveMode: 'normal',
      wheelDamageFrontMax: 0,
      wheelPull: 0,
      wheelShudder: 0,
      currentSteer: 0,
      dt: 1 / 120,
    });
    const highSpeed = computeSteeringAssist({
      rawTurn: 1,
      speed: 38,
      forwardSpeed: 38,
      lateralSpeed: 0,
      yawRate: 0,
      rearGrip: 1,
      handbrake: 0,
      driveMode: 'normal',
      wheelDamageFrontMax: 0,
      wheelPull: 0,
      wheelShudder: 0,
      currentSteer: 0,
      dt: 1 / 120,
    });

    assert.ok(lowSpeed.targetSteer > highSpeed.targetSteer * 2.5, 'Low speed steering lock should be much wider than highway speed');
    assert.ok(highSpeed.targetSteer > 0.08 && highSpeed.targetSteer < 0.25, 'Highway steering should stay composed');
    assert.ok(lowSpeed.nextSteer > 0, 'Steering should advance toward target');
  });

  it('applies subtle self-aligning counter-steer when sliding laterally', () => {
    const res = computeSteeringAssist({
      rawTurn: 0,
      speed: 18,
      forwardSpeed: 17,
      lateralSpeed: 5.5,
      yawRate: 0.6,
      rearGrip: 0.65,
      handbrake: 0,
      driveMode: 'normal',
      wheelDamageFrontMax: 0,
      wheelPull: 0,
      wheelShudder: 0,
      currentSteer: 0,
      dt: 1 / 120,
    });

    assert.ok(res.counterSteerAmt < -0.02, 'Counter-steer should oppose rightward lateral drift');
    assert.ok(Math.abs(res.counterSteerAmt) <= 0.22, 'Counter-steer must stay subtle and bounded');
  });

  it('engages winter ABS on snow/ice to preserve front lateral grip during hard braking', () => {
    const onIce = computeAbsBraking({
      brake: 1.0,
      handbrake: 0,
      forwardSpeed: 22,
      frontMaxForce: 3200,
      rearMaxForce: 2600,
      motorForce: 0,
      mass: 1510,
      surfaceMu: 0.34,
      clock: 1.0,
      driveMode: 'winter',
    });

    assert.equal(onIce.absActive, true, 'ABS should activate during full braking on ice');
    assert.ok(
      Math.abs(onIce.frontLongForce) <= 3200 * 0.85,
      'ABS should cap front longitudinal brake force below 85% to keep lateral cornering bite',
    );
  });

  it('provides stronger yaw stabilization in winter mode than sport mode during excessive slip', () => {
    const winterTorque = computeYawStabilization({
      yawRate: 1.4,
      speed: 22,
      forwardSpeed: 20,
      lateralSpeed: 6,
      rearSlipAngle: 0.72,
      handbrake: 0,
      gas: 0.5,
      driveMode: 'winter',
    });
    const sportTorque = computeYawStabilization({
      yawRate: 1.4,
      speed: 22,
      forwardSpeed: 20,
      lateralSpeed: 6,
      rearSlipAngle: 0.72,
      handbrake: 0,
      gas: 0.5,
      driveMode: 'sport',
    });

    assert.ok(winterTorque < 0 && sportTorque < 0, 'Both modes should damp positive yaw spin');
    assert.ok(Math.abs(winterTorque) > Math.abs(sportTorque) * 1.35, 'Winter mode should stabilize spin significantly more strongly than sport mode');
  });
});
