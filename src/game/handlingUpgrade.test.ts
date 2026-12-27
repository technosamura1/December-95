import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeSteeringAssist,
  computeAbsBraking,
  computeYawStabilization,
  computeSimcadeForces,
  getVehicleHandlingProfile,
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
      drift: 0, steering: 1,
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
      drift: 0, steering: 1,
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
      drift: 0, steering: 1,
      wheelDamageFrontMax: 0,
      wheelPull: 0,
      wheelShudder: 0,
      currentSteer: 0,
      dt: 1 / 120,
    });

    assert.ok(res.counterSteerAmt > 0.02, 'Counter-steer should point the front wheels into a rightward slide');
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
      brakeMult: 1,
    });

    assert.equal(onIce.absActive, true, 'ABS should activate during full braking on ice');
    assert.ok(
      Math.abs(onIce.frontLongForce) <= 3200 * 0.85,
      'ABS should cap front longitudinal brake force below 85% to keep lateral cornering bite',
    );
  });

  it('provides stronger yaw stabilization in a grip build than a drift build during excessive slip', () => {
    const gripTorque = computeYawStabilization({
      yawRate: 1.4,
      speed: 22,
      forwardSpeed: 20,
      lateralSpeed: 6,
      rearSlipAngle: 0.72,
      handbrake: 0,
      gas: 0.5,
      drift: 0,
    });
    const driftTorque = computeYawStabilization({
      yawRate: 1.4,
      speed: 22,
      forwardSpeed: 20,
      lateralSpeed: 6,
      rearSlipAngle: 0.72,
      handbrake: 0,
      gas: 0.5,
      drift: 1,
    });

    assert.ok(gripTorque < 0 && driftTorque < 0, 'Both builds should damp positive yaw spin');
    assert.ok(Math.abs(gripTorque) > Math.abs(driftTorque) * 1.35, 'Grip build should stabilize spin significantly more strongly than drift build');
  });

  it('gives distinct handling character across Lightweight, BMW E34, and heavy Mercedes W140', () => {
    const light = getVehicleHandlingProfile(2);
    const bmw = getVehicleHandlingProfile(0);
    const merc = getVehicleHandlingProfile(1);

    // Clear weight & inertia hierarchy: Lightweight < BMW E34 < Mercedes W140
    assert.ok(light.mass < bmw.mass && bmw.mass < merc.mass);
    assert.ok(light.yawInertia < bmw.yawInertia && bmw.yawInertia < merc.yawInertia);
    // Clear agility & steering speed hierarchy: Lightweight > BMW E34 > Mercedes W140
    assert.ok(light.steerSpeedMult > bmw.steerSpeedMult && bmw.steerSpeedMult > merc.steerSpeedMult);
    assert.ok(light.frontStiffness > bmw.frontStiffness && bmw.frontStiffness > merc.frontStiffness);

    const steerStep = (profile: typeof bmw) =>
      computeSteeringAssist({
        rawTurn: 1,
        speed: 18,
        forwardSpeed: 18,
        lateralSpeed: 0,
        yawRate: 0,
        rearGrip: 1,
        handbrake: 0,
        drift: 0,
        steering: 1,
        wheelDamageFrontMax: 0,
        wheelPull: 0,
        wheelShudder: 0,
        currentSteer: 0,
        dt: 1 / 60,
        profile,
      }).nextSteer;

    assert.ok(steerStep(light) > steerStep(bmw), 'Lightweight car should turn in faster than BMW E34');
    assert.ok(steerStep(bmw) > steerStep(merc), 'BMW E34 should turn in faster than heavy Mercedes W140');

    const turnInAccel = (profile: typeof bmw) =>
      computeYawStabilization({
        yawRate: 0,
        speed: 18,
        forwardSpeed: 18,
        lateralSpeed: 0,
        rearSlipAngle: 0,
        handbrake: 0,
        gas: 0.6,
        drift: 0,
        rawTurn: 1,
        steer: 0.2,
        surfaceMu: 0.55,
        profile,
      }) / profile.yawInertia;

    assert.ok(turnInAccel(light) > turnInAccel(bmw), 'Lightweight car should have sharpest yaw turn-in');
    assert.ok(turnInAccel(bmw) > turnInAccel(merc), 'BMW E34 should rotate more eagerly than Mercedes W140');
  });

  it('computes Forza/NFS simcade lateral damping when straightening and drift momentum assist during controlled slides', () => {
    const bmw = getVehicleHandlingProfile(0);
    const straight = computeSimcadeForces({
      rawTurn: 0,
      steer: 0,
      forwardSpeed: 22,
      lateralSpeed: 2.5,
      yawRate: 0,
      gas: 0.5,
      brake: 0,
      handbrake: 0,
      rearSlipAngle: 0.1,
      surfaceMu: 0.55,
      drift: 0,
      profile: bmw,
    });
    assert.ok(straight.lateralForce < -500, 'Straight-line simcade assist should damp residual sideways slide');
    assert.equal(straight.forwardForce, 0, 'No drift boost when driving straight');

    const drifting = computeSimcadeForces({
      rawTurn: 1,
      steer: 0.25,
      forwardSpeed: 18,
      lateralSpeed: 5.5,
      yawRate: 0.5,
      gas: 0.9,
      brake: 0,
      handbrake: 0,
      rearSlipAngle: 0.42,
      surfaceMu: 0.48,
      drift: 0.2,
      profile: bmw,
    });
    assert.ok(drifting.forwardForce > 500, 'Controlled throttle drift should retain forward momentum');
    assert.ok(
      Math.abs(drifting.lateralForce) < Math.abs(straight.lateralForce) * 1.1,
      'Active drift should relax lateral scrub damping so the car holds its slide angle',
    );
  });
});

