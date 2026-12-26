export type DriveMode = 'normal' | 'winter' | 'sport';

export interface SteerAssistInput {
  rawTurn: number;
  speed: number;
  forwardSpeed: number;
  lateralSpeed: number;
  yawRate: number;
  rearGrip: number;
  handbrake: number;
  driveMode: DriveMode;
  wheelDamageFrontMax: number;
  wheelPull: number;
  wheelShudder: number;
  currentSteer: number;
  dt: number;
}

export interface SteerAssistOutput {
  targetSteer: number;
  nextSteer: number;
  counterSteerAmt: number;
}

export interface AbsBrakeInput {
  brake: number;
  handbrake: number;
  forwardSpeed: number;
  frontMaxForce: number;
  rearMaxForce: number;
  motorForce: number;
  mass: number;
  surfaceMu: number;
  clock: number;
  driveMode: DriveMode;
}

export interface AbsBrakeOutput {
  frontLongForce: number;
  rearLongForce: number;
  absActive: boolean;
}

export interface YawStabilizeInput {
  yawRate: number;
  speed: number;
  forwardSpeed: number;
  lateralSpeed: number;
  rearSlipAngle: number;
  handbrake: number;
  gas: number;
  driveMode: DriveMode;
}

const clamp = (v: number, lo = 0, hi = 1): number => Math.max(lo, Math.min(hi, v));

const moveToward = (cur: number, target: number, maxDelta: number): number =>
  cur + clamp(target - cur, -maxDelta, maxDelta);

/**
 * Progressive speed-sensitive steering with subtle self-aligning counter-steer
 * assist so RWD winter drifts are controllable and natural without taking control
 * away from the driver.
 */
export function computeSteeringAssist(inp: SteerAssistInput): SteerAssistOutput {
  const {
    rawTurn,
    speed,
    forwardSpeed,
    lateralSpeed,
    yawRate,
    rearGrip,
    handbrake,
    driveMode,
    wheelDamageFrontMax,
    wheelPull,
    wheelShudder,
    currentSteer,
    dt,
  } = inp;

  // Smooth nonlinear input curve for precision near center while preserving full lock
  const shapedTurn = Math.sign(rawTurn) * (0.28 * Math.abs(rawTurn) + 0.72 * Math.pow(Math.abs(rawTurn), 1.38));

  // Drift angle detection when moving forward
  const driftSignal = clamp((lateralSpeed * rawTurn - 0.4) * 0.34, 0, 1) * clamp(forwardSpeed * 0.25, 0, 1);

  // Speed-sensitive max steering angle: crisp at low speed, composed at 160+ km/h
  const baseLimit = driveMode === 'sport' ? 0.61 : driveMode === 'winter' ? 0.56 : 0.59;
  const speedScale = 0.082 + 0.525 / (1 + Math.pow(speed / 11.2, 1.58));
  const maxAngle = Math.min(baseLimit, speedScale + driftSignal * 0.34);

  // Subtle self-aligning caster / counter-steer assist when rear starts stepping out
  const movingForward = clamp((forwardSpeed - 2.2) / 6.0, 0, 1);
  const slipRatio = movingForward > 0 ? Math.atan2(lateralSpeed, Math.max(3.5, Math.abs(forwardSpeed))) : 0;
  const assistGain =
    driveMode === 'winter' ? 0.28 : driveMode === 'sport' ? 0.14 : 0.21;
  // Counter-steer works gently against uncontrolled slide, reduced when handbrake is pulled
  const counterSteerAmt =
    clamp(-slipRatio * assistGain - yawRate * (driveMode === 'winter' ? 0.045 : 0.025), -0.22, 0.22) *
    movingForward *
    (1 - handbrake * 0.65) *
    (1.15 - rearGrip * 0.45);

  const damagedTurn = shapedTurn * (1 - 0.34 * wheelDamageFrontMax);
  const targetSteer = clamp(
    (damagedTurn + wheelPull + wheelShudder) * maxAngle + counterSteerAmt,
    -0.64,
    0.64,
  );

  // Snappier return-to-center and counter-steer transitions than initial turn-in
  const reversingSteer = targetSteer * currentSteer <= 0;
  const baseRate = reversingSteer ? 4.4 : 2.35 + driftSignal * 1.65;
  const modeRate = driveMode === 'sport' ? 1.14 : driveMode === 'winter' ? 0.94 : 1.0;
  const rate = (baseRate * modeRate) / (1 + speed * 0.042);

  const nextSteer = moveToward(currentSteer, targetSteer, dt * rate);
  return { targetSteer, nextSteer, counterSteerAmt };
}

/**
 * E34 Bosch-style winter ABS brake modulation:
 * Keeps front wheels just below lockup on snow/ice so steering authority stays alive
 * during threshold braking, while handbrake still locks rear axle for drift initiation.
 */
export function computeAbsBraking(inp: AbsBrakeInput): AbsBrakeOutput {
  const {
    brake,
    handbrake,
    forwardSpeed,
    frontMaxForce,
    rearMaxForce,
    motorForce,
    mass,
    surfaceMu,
    clock,
    driveMode,
  } = inp;

  const dirSign = clamp(forwardSpeed * 4, -1, 1);
  const rawBrakeForce = brake * mass * 9.0 * dirSign;

  // ABS engages when braking hard at speed on slippery winter road without handbrake
  const lowGrip = surfaceMu < 0.62;
  const absActive =
    brake > 0.32 &&
    Math.abs(forwardSpeed) > 2.6 &&
    handbrake < 0.25 &&
    (lowGrip || brake > 0.78);

  // Authentic ~11 Hz ABS pulse keeps longitudinal force inside 78%-86% of peak tire circle,
  // preserving lateral cornering capacity (sqrt(1 - 0.8^2) ≈ 60% lateral grip!)
  const absCap = absActive
    ? (driveMode === 'winter' ? 0.79 : 0.84) + 0.035 * Math.sin(clock * 69.0)
    : 0.90;

  const frontLongForce = clamp(-rawBrakeForce * 0.63, -frontMaxForce * absCap, frontMaxForce * absCap);

  const rearCap = handbrake > 0.15 ? 0.92 : absActive ? 0.82 : 0.91;
  const rearLongForce = clamp(
    motorForce * (1 - handbrake) - rawBrakeForce * 0.37 - handbrake * rearMaxForce * dirSign,
    -rearMaxForce * rearCap,
    rearMaxForce * rearCap,
  );

  return { frontLongForce, rearLongForce, absActive };
}

/**
 * Progressive yaw damping & drift stability torque so slides feel planted and catchable.
 * Returns additive stabilizing torque (N·m) for the yaw integration equation.
 */
export function computeYawStabilization(inp: YawStabilizeInput): number {
  const { yawRate, speed, forwardSpeed, rearSlipAngle, handbrake, gas, driveMode } = inp;

  // Base aerodynamic + chassis yaw damping (slightly stronger in winter, looser in sport)
  const dampFactor = driveMode === 'winter' ? 1.24 : driveMode === 'sport' ? 0.88 : 1.04;
  const baseDamp = -yawRate * (275 + speed * 38) * dampFactor;

  // Progressive spin-catch torque when slip angle exceeds controllable drift envelope (> ~28 deg)
  const excessSlip = Math.max(0, Math.abs(rearSlipAngle) - (driveMode === 'sport' ? 0.52 : 0.40));
  const spinCatchGain = driveMode === 'winter' ? 1650 : driveMode === 'sport' ? 780 : 1180;
  const movingFwd = clamp(forwardSpeed / 6.0, 0, 1);
  // Don't fight intentional handbrake J-turns at low speed
  const handSuppression = 1 - handbrake * 0.72;
  const spinCatch = -Math.sign(yawRate) * Math.min(Math.abs(yawRate), 2.5) * excessSlip * spinCatchGain * movingFwd * handSuppression;

  // Subtle LSD throttle-steer stability on power exit
  const lsdStabilize = -yawRate * Math.abs(gas) * (driveMode === 'winter' ? 140 : 65) * movingFwd;

  return baseDamp + spinCatch + lsdStabilize;
}

export interface D95UpgradeAPI {
  computeSteeringAssist: typeof computeSteeringAssist;
  computeAbsBraking: typeof computeAbsBraking;
  computeYawStabilization: typeof computeYawStabilization;
}

export function installHandlingUpgrade(): D95UpgradeAPI {
  const api: D95UpgradeAPI = {
    computeSteeringAssist,
    computeAbsBraking,
    computeYawStabilization,
  };
  (window as unknown as { __D95_UPGRADE__?: D95UpgradeAPI }).__D95_UPGRADE__ = api;
  return api;
}
