const clamp = (v, lo = 0, hi = 1)=>Math.max(lo, Math.min(hi, v));
const moveToward = (cur, target, maxDelta)=>cur + clamp(target - cur, -maxDelta, maxDelta);
export function computeSteeringAssist(inp) {
    const { rawTurn, speed, forwardSpeed, lateralSpeed, yawRate, rearGrip, handbrake, driveMode, wheelDamageFrontMax, wheelPull, wheelShudder, currentSteer, dt } = inp;
    const shapedTurn = Math.sign(rawTurn) * (0.28 * Math.abs(rawTurn) + 0.72 * Math.pow(Math.abs(rawTurn), 1.38));
    const driftSignal = clamp((lateralSpeed * rawTurn - 0.4) * 0.34, 0, 1) * clamp(forwardSpeed * 0.25, 0, 1);
    const baseLimit = driveMode === 'sport' ? 0.61 : driveMode === 'winter' ? 0.56 : 0.59;
    const speedScale = 0.082 + 0.525 / (1 + Math.pow(speed / 11.2, 1.58));
    const maxAngle = Math.min(baseLimit, speedScale + driftSignal * 0.34);
    const movingForward = clamp((forwardSpeed - 2.2) / 6.0, 0, 1);
    const slipRatio = movingForward > 0 ? Math.atan2(lateralSpeed, Math.max(3.5, Math.abs(forwardSpeed))) : 0;
    const assistGain = driveMode === 'winter' ? 0.28 : driveMode === 'sport' ? 0.14 : 0.21;
    const counterSteerAmt = clamp(-slipRatio * assistGain - yawRate * (driveMode === 'winter' ? 0.045 : 0.025), -0.22, 0.22) * movingForward * (1 - handbrake * 0.65) * (1.15 - rearGrip * 0.45);
    const damagedTurn = shapedTurn * (1 - 0.34 * wheelDamageFrontMax);
    const targetSteer = clamp((damagedTurn + wheelPull + wheelShudder) * maxAngle + counterSteerAmt, -0.64, 0.64);
    const reversingSteer = targetSteer * currentSteer <= 0;
    const baseRate = reversingSteer ? 4.4 : 2.35 + driftSignal * 1.65;
    const modeRate = driveMode === 'sport' ? 1.14 : driveMode === 'winter' ? 0.94 : 1.0;
    const rate = baseRate * modeRate / (1 + speed * 0.042);
    const nextSteer = moveToward(currentSteer, targetSteer, dt * rate);
    return {
        targetSteer,
        nextSteer,
        counterSteerAmt
    };
}
export function computeAbsBraking(inp) {
    const { brake, handbrake, forwardSpeed, frontMaxForce, rearMaxForce, motorForce, mass, surfaceMu, clock, driveMode } = inp;
    const dirSign = clamp(forwardSpeed * 4, -1, 1);
    const rawBrakeForce = brake * mass * 9.0 * dirSign;
    const lowGrip = surfaceMu < 0.62;
    const absActive = brake > 0.32 && Math.abs(forwardSpeed) > 2.6 && handbrake < 0.25 && (lowGrip || brake > 0.78);
    const absCap = absActive ? (driveMode === 'winter' ? 0.79 : 0.84) + 0.035 * Math.sin(clock * 69.0) : 0.90;
    const frontLongForce = clamp(-rawBrakeForce * 0.63, -frontMaxForce * absCap, frontMaxForce * absCap);
    const rearCap = handbrake > 0.15 ? 0.92 : absActive ? 0.82 : 0.91;
    const rearLongForce = clamp(motorForce * (1 - handbrake) - rawBrakeForce * 0.37 - handbrake * rearMaxForce * dirSign, -rearMaxForce * rearCap, rearMaxForce * rearCap);
    return {
        frontLongForce,
        rearLongForce,
        absActive
    };
}
export function computeYawStabilization(inp) {
    const { yawRate, speed, forwardSpeed, rearSlipAngle, handbrake, gas, driveMode } = inp;
    const dampFactor = driveMode === 'winter' ? 1.24 : driveMode === 'sport' ? 0.88 : 1.04;
    const baseDamp = -yawRate * (275 + speed * 38) * dampFactor;
    const excessSlip = Math.max(0, Math.abs(rearSlipAngle) - (driveMode === 'sport' ? 0.52 : 0.40));
    const spinCatchGain = driveMode === 'winter' ? 1650 : driveMode === 'sport' ? 780 : 1180;
    const movingFwd = clamp(forwardSpeed / 6.0, 0, 1);
    const handSuppression = 1 - handbrake * 0.72;
    const spinCatch = -Math.sign(yawRate) * Math.min(Math.abs(yawRate), 2.5) * excessSlip * spinCatchGain * movingFwd * handSuppression;
    const lsdStabilize = -yawRate * Math.abs(gas) * (driveMode === 'winter' ? 140 : 65) * movingFwd;
    return baseDamp + spinCatch + lsdStabilize;
}
export function installHandlingUpgrade() {
    const api = {
        computeSteeringAssist,
        computeAbsBraking,
        computeYawStabilization
    };
    window.__D95_UPGRADE__ = api;
    return api;
}
