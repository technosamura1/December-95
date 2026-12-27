export type VehicleArchetypeId = 'e34' | 'w140' | 'lightweight';

/**
 * Per-vehicle simcade handling profile ("Forza Horizon / NFS" feel with distinct chassis character).
 * Keeps real weight transfer, suspension travel, and winter surface contrast while replacing
 * punishing snap-oversteer and floaty washout with crisp turn-in and catchable drifts.
 */
export interface VehicleHandlingProfile {
  id: VehicleArchetypeId;
  label: string;
  mass: number;
  yawInertia: number;
  wheelbaseFront: number;
  wheelbaseRear: number;
  trackHalf: number;
  springRate: number;
  damping: number;
  rollGain: number;
  /** Multiplier on winter surface friction so cars feel planted yet still slip on snow/ice */
  arcadeGripBoost: number;
  frontStiffness: number;
  rearStiffness: number;
  /** Post-peak tire grip dropoff (lower = more forgiving, progressive breakaway) */
  tireDropoff: number;
  steerSpeedMult: number;
  steerReturnMult: number;
  maxSteerAngle: number;
  highSpeedSteerFloor: number;
  counterSteerGain: number;
  driftStability: number;
  /** Straight-line lateral scrub damping so lane changes feel crisp, not boaty */
  lateralDamping: number;
  /** Active turn-in bite multiplier (higher = nimbler nose, lower = heavier cruiser turn-in) */
  turnInTorque: number;
  throttleResponse: number;
  brakeResponse: number;
  handbrakeKick: number;
  rearRecoveryRate: number;
  driveBoost: number;
}

export const VEHICLE_HANDLING_PROFILES: Record<VehicleArchetypeId, VehicleHandlingProfile> = {
  // BMW 5-Series E34: balanced medium-weight sport sedan — agile, playful RWD tail, crisp & catchable
  e34: {
    id: 'e34',
    label: 'BMW 5-Series E34',
    mass: 1510,
    yawInertia: 2280,
    wheelbaseFront: 1.31,
    wheelbaseRear: 1.45,
    trackHalf: 0.755,
    springRate: 345,
    damping: 24.5,
    rollGain: 0.064,
    arcadeGripBoost: 1.22,
    frontStiffness: 66000,
    rearStiffness: 75000,
    tireDropoff: 0.08,
    steerSpeedMult: 1.24,
    steerReturnMult: 1.42,
    maxSteerAngle: 0.62,
    highSpeedSteerFloor: 0.112,
    counterSteerGain: 0.30,
    driftStability: 1.16,
    lateralDamping: 1.30,
    turnInTorque: 1.12,
    throttleResponse: 6.4,
    brakeResponse: 1.08,
    handbrakeKick: 1.14,
    rearRecoveryRate: 5.9,
    driveBoost: 1.08,
  },
  // Mercedes-Benz S600 W140: heavy 2.2-ton autobahn tank — weighty inertia, softer roll, wider arcs, relentless V12 momentum
  w140: {
    id: 'w140',
    label: 'Mercedes-Benz S600 W140',
    mass: 2240,
    yawInertia: 4480,
    wheelbaseFront: 1.48,
    wheelbaseRear: 1.60,
    trackHalf: 0.79,
    springRate: 230,
    damping: 16.8,
    rollGain: 0.092,
    arcadeGripBoost: 1.12,
    frontStiffness: 55500,
    rearStiffness: 71000,
    tireDropoff: 0.10,
    steerSpeedMult: 0.86,
    steerReturnMult: 1.06,
    maxSteerAngle: 0.57,
    highSpeedSteerFloor: 0.090,
    counterSteerGain: 0.24,
    driftStability: 1.05,
    lateralDamping: 0.88,
    turnInTorque: 0.86,
    throttleResponse: 4.1,
    brakeResponse: 0.90,
    handbrakeKick: 1.04,
    rearRecoveryRate: 3.9,
    driveBoost: 1.04,
  },
  // Future lightweight agile car ("как по маслу"): featherweight, instant razor turn-in, flat chassis, rail-like grip
  lightweight: {
    id: 'lightweight',
    label: 'Lightweight Agile',
    mass: 1060,
    yawInertia: 1480,
    wheelbaseFront: 1.18,
    wheelbaseRear: 1.28,
    trackHalf: 0.72,
    springRate: 385,
    damping: 28.0,
    rollGain: 0.046,
    arcadeGripBoost: 1.30,
    frontStiffness: 76000,
    rearStiffness: 84000,
    tireDropoff: 0.05,
    steerSpeedMult: 1.46,
    steerReturnMult: 1.68,
    maxSteerAngle: 0.65,
    highSpeedSteerFloor: 0.132,
    counterSteerGain: 0.34,
    driftStability: 1.24,
    lateralDamping: 1.65,
    turnInTorque: 1.34,
    throttleResponse: 8.2,
    brakeResponse: 1.22,
    handbrakeKick: 1.26,
    rearRecoveryRate: 7.6,
    driveBoost: 1.12,
  },
};

export function getVehicleHandlingProfile(vehicleId: number | VehicleArchetypeId = 0): VehicleHandlingProfile {
  if (typeof vehicleId === 'string') {
    return VEHICLE_HANDLING_PROFILES[vehicleId] ?? VEHICLE_HANDLING_PROFILES.e34;
  }
  if (vehicleId === 1) return VEHICLE_HANDLING_PROFILES.w140;
  if (vehicleId === 2) return VEHICLE_HANDLING_PROFILES.lightweight;
  return VEHICLE_HANDLING_PROFILES.e34;
}

export interface SteerAssistInput {
  rawTurn: number;
  speed: number;
  forwardSpeed: number;
  lateralSpeed: number;
  yawRate: number;
  rearGrip: number;
  handbrake: number;
  drift: number;
  steering: number;
  wheelDamageFrontMax: number;
  wheelPull: number;
  wheelShudder: number;
  currentSteer: number;
  dt: number;
  profile?: VehicleHandlingProfile;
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
  brakeMult: number;
  profile?: VehicleHandlingProfile;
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
  drift: number;
  rawTurn?: number;
  steer?: number;
  surfaceMu?: number;
  profile?: VehicleHandlingProfile;
}

export interface SimcadeForcesInput {
  rawTurn: number;
  steer: number;
  forwardSpeed: number;
  lateralSpeed: number;
  yawRate: number;
  gas: number;
  brake: number;
  handbrake: number;
  rearSlipAngle: number;
  surfaceMu: number;
  drift: number;
  profile?: VehicleHandlingProfile;
}

export interface SimcadeForcesOutput {
  /** Additive lateral stabilization force (N) in car-local X */
  lateralForce: number;
  /** Additive forward momentum retention force (N) during controlled drifts */
  forwardForce: number;
}

export const ARCADE_RESPONSE = 1.32;

const clamp = (v: number, lo = 0, hi = 1): number => Math.max(lo, Math.min(hi, v));
const moveToward = (cur: number, target: number, maxDelta: number): number =>
  cur + clamp(target - cur, -maxDelta, maxDelta);

/**
 * Forza Horizon / NFS-inspired progressive speed-sensitive steering with
 * vehicle-character weighting and natural self-aligning counter-steer assist.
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
    drift,
    steering,
    wheelDamageFrontMax,
    wheelPull,
    wheelShudder,
    currentSteer,
    dt,
  } = inp;

  const prof = inp.profile ?? VEHICLE_HANDLING_PROFILES.e34;

  // Responsive non-linear steering curve: crisp center authority without twitchiness
  const absTurn = Math.abs(rawTurn);
  const shapedTurn = Math.sign(rawTurn) * (0.72 * absTurn + 0.28 * Math.pow(absTurn, 1.32));

  // Drift angle detection when moving forward
  const driftSignal = clamp((lateralSpeed * rawTurn - 0.35) * 0.36, 0, 1) * clamp(forwardSpeed * 0.25, 0, 1);

  // Speed-sensitive max steering angle tailored by chassis character
  const baseLimit = prof.maxSteerAngle + 0.04 * drift;
  const lowSpan = Math.max(0.36, baseLimit - prof.highSpeedSteerFloor);
  const speedKnee = prof.id === 'w140' ? 10.2 : prof.id === 'lightweight' ? 13.0 : 11.8;
  const speedScale = prof.highSpeedSteerFloor + lowSpan / (1 + Math.pow(speed / speedKnee, 1.52));
  const maxAngle = Math.min(baseLimit, speedScale + driftSignal * 0.36);

  // Forza-style subtle self-aligning caster / counter-steer assist when rear steps out
  const movingForward = clamp((forwardSpeed - 2.0) / 5.5, 0, 1);
  const slipRatio = movingForward > 0 ? Math.atan2(lateralSpeed, Math.max(3.5, Math.abs(forwardSpeed))) : 0;
  // Positive lateralSpeed = sliding right -> counter-steer front wheels right (positive) to catch slide
  const assistGain = prof.counterSteerGain * ARCADE_RESPONSE * (1 - drift * 0.28);
  const counterSteerAmt =
    clamp(slipRatio * assistGain - yawRate * 0.025, -0.22, 0.22) *
    movingForward *
    (1 - handbrake * 0.62) *
    (1.18 - rearGrip * 0.42);

  const damagedTurn = shapedTurn * (1 - 0.34 * wheelDamageFrontMax);
  const targetSteer = clamp(
    (damagedTurn + wheelPull + wheelShudder) * maxAngle + counterSteerAmt,
    -0.66,
    0.66,
  );

  // Snappier return-to-center and counter-steer transitions than initial turn-in, scaled by chassis weight
  const reversingSteer = targetSteer * currentSteer <= 0;
  const baseRate = reversingSteer
    ? 4.6 * prof.steerReturnMult
    : (2.65 + driftSignal * 1.85) * prof.steerSpeedMult;
  const rate = (baseRate * ARCADE_RESPONSE * steering) / (1 + speed * 0.036);
  const nextSteer = moveToward(currentSteer, targetSteer, dt * rate);

  return { targetSteer, nextSteer, counterSteerAmt };
}

/**
 * Winter ABS brake modulation with per-vehicle brake character:
 * Keeps front wheels biting during threshold braking so you can trail-brake into
 * snowy corners like Forza Horizon, while preserving heavier braking feel on W140.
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
    brakeMult,
  } = inp;

  const prof = inp.profile ?? VEHICLE_HANDLING_PROFILES.e34;
  const dirSign = clamp(forwardSpeed * 4, -1, 1);
  const rawBrakeForce = brake * mass * 8.9 * prof.brakeResponse * brakeMult * dirSign;

  // ABS engages when braking hard at speed on slippery winter road without handbrake
  const lowGrip = surfaceMu < 0.62;
  const absActive =
    brake > 0.30 &&
    Math.abs(forwardSpeed) > 2.5 &&
    handbrake < 0.25 &&
    (lowGrip || brake > 0.76);

  // ~11 Hz ABS pulse keeps longitudinal force below 84% of peak tire circle,
  // preserving >54% lateral steering grip even under full braking on ice
  const absCap = absActive
    ? (lowGrip ? 0.78 : 0.81) + (brakeMult - 1) * 0.08 + 0.028 * Math.sin(clock * 69.0)
    : 0.90;

  const frontLongForce = clamp(-rawBrakeForce * 0.63, -frontMaxForce * absCap, frontMaxForce * absCap);
  const rearCap = handbrake > 0.15 ? 0.93 : absActive ? 0.80 + (brakeMult - 1) * 0.10 : 0.91;
  const rearLongForce = clamp(
    motorForce * (1 - handbrake) - rawBrakeForce * 0.37 - handbrake * rearMaxForce * prof.handbrakeKick * dirSign,
    -rearMaxForce * rearCap,
    rearMaxForce * rearCap,
  );

  return { frontLongForce, rearLongForce, absActive };
}

/**
 * Simcade yaw stabilization, turn-in authority, and spin-catch envelope.
 * Makes slides wide, heroic, and catchable while keeping BMW agile, Mercedes weighty,
 * and lightweight cars razor-sharp.
 */
export function computeYawStabilization(inp: YawStabilizeInput): number {
  const {
    yawRate,
    speed,
    forwardSpeed,
    lateralSpeed,
    rearSlipAngle,
    handbrake,
    gas,
    drift,
    rawTurn = 0,
    steer = 0,
    surfaceMu = 0.65,
  } = inp;

  const prof = inp.profile ?? VEHICLE_HANDLING_PROFILES.e34;
  const inertiaScale = prof.yawInertia / 2280;

  // Base yaw damping scaled to chassis inertia so heavy cars don't oscillate and light cars feel crisp
  const dampFactor = 1.02 * ARCADE_RESPONSE * prof.driftStability * (1 - 0.34 * drift);
  const baseDamp = -yawRate * (250 + speed * 38) * dampFactor * Math.pow(inertiaScale, 0.56);

  // Progressive spin-catch barrier when slip angle exceeds controllable drift arc (~26–38 deg)
  const slipEnvelope = 0.38 + 0.18 * drift;
  const excessSlip = Math.max(0, Math.abs(rearSlipAngle) - slipEnvelope);
  const spinCatchGain = 1480 * ARCADE_RESPONSE * prof.driftStability * (1 - 0.42 * drift) * inertiaScale;
  const movingFwd = clamp(forwardSpeed / 5.5, 0, 1);

  // Allow intentional handbrake J-turns at low speed while still catching runaway 180° spinouts
  const handSuppression = 1 - handbrake * 0.68;
  const spinCatch =
    -Math.sign(yawRate) *
    Math.min(Math.abs(yawRate), 2.8) *
    excessSlip *
    spinCatchGain *
    movingFwd *
    handSuppression;

  // Subtle LSD throttle-steer stability on power exit
  const lsdStabilize = -yawRate * Math.abs(gas) * (88 - drift * 38) * movingFwd * Math.pow(inertiaScale, 0.55);

  // Forza/NFS turn-in bite: responsive initial nose rotation scaled by vehicle agility & surface grip.
  // Softens during active countersteering (rawTurn * lateralSpeed > 0) so held drifts stay wide & heroic.
  const turnSpeedWindow = clamp((forwardSpeed - 2.0) / 8.0, 0, 1) * (1 / (1 + speed * 0.032));
  const gripFactor = clamp(surfaceMu / 0.55, 0.45, 1.15);
  const counterSteering = clamp((rawTurn * lateralSpeed - 0.4) * 0.75, 0, 1);
  const turnInput = clamp(rawTurn * 0.7 + steer * 1.4, -1.2, 1.2);
  const turnInAssist =
    Math.abs(rawTurn) > 0.02
      ? turnInput *
        620 *
        prof.turnInTorque *
        turnSpeedWindow *
        gripFactor *
        (1 - counterSteering * 0.72) *
        (1 - excessSlip * 1.4) *
        Math.pow(inertiaScale, 0.55)
      : 0;

  // Handbrake drift initiation kick (snappier on BMW/lightweight, weightier sweeping swing on W140)
  const handKick =
    handbrake > 0.15 && Math.abs(rawTurn) > 0.1
      ? Math.sign(rawTurn) *
        handbrake *
        840 *
        prof.handbrakeKick *
        Math.pow(inertiaScale, 0.72) *
        clamp(forwardSpeed / 9.0, 0, 1) *
        (1 - excessSlip * 1.1)
      : 0;

  return baseDamp + spinCatch + lsdStabilize + turnInAssist + handKick;
}

/**
 * Computes subtle Forza Horizon / NFS simcade helper forces:
 * 1) Straight-line lateral scrub damping so winter highway driving feels planted rather than boaty.
 * 2) Controlled-drift momentum retention so sideways winter corners carry smooth speed instead of bogging.
 */
export function computeSimcadeForces(inp: SimcadeForcesInput): SimcadeForcesOutput {
  const {
    rawTurn,
    forwardSpeed,
    lateralSpeed,
    gas,
    handbrake,
    rearSlipAngle,
    surfaceMu,
    drift,
  } = inp;

  const prof = inp.profile ?? VEHICLE_HANDLING_PROFILES.e34;
  const movingFwd = clamp((forwardSpeed - 1.5) / 5.0, 0, 1);

  // 1) Lateral stabilization: strongest when straightening out (rawTurn ~ 0), relaxes during active drifts
  const slipAbs = Math.abs(rearSlipAngle);
  const activeSlide =
    clamp((slipAbs - 0.12) * 2.8, 0, 1) *
    (handbrake > 0.1 || Math.abs(rawTurn) > 0.2 ? 1 : 0.25);
  const straightness = 1 - clamp(Math.abs(rawTurn) * 0.72, 0, 0.72);
  const gripScale = clamp(surfaceMu / 0.52, 0.48, 1.18);
  const driftRelease = 1 - clamp(activeSlide * 0.85 + drift * 0.45 * clamp(Math.abs(rawTurn) + handbrake, 0, 1), 0, 0.92);
  const latDampCoeff = prof.lateralDamping * driftRelease * straightness * gripScale;
  const maxLatForce = prof.mass * 3.4 * prof.arcadeGripBoost;
  const lateralForce = clamp(-lateralSpeed * prof.mass * 1.65 * latDampCoeff * movingFwd, -maxLatForce, maxLatForce);

  // 2) Drift speed retention: when holding throttle inside the sweet-spot 10°–40° drift arc,
  // gently offset tire drag so drifts flow smoothly through sweeping bends like Forza Horizon / NFS
  const driftArc =
    clamp((slipAbs - 0.14) / 0.22, 0, 1) *
    clamp((0.82 - slipAbs) / 0.28, 0, 1);
  const forwardForce =
    gas > 0.2 && forwardSpeed > 4 && handbrake < 0.2
      ? prof.mass * 1.55 * gas * driftArc * prof.driveBoost * clamp(surfaceMu / 0.45, 0.55, 1.0)
      : 0;

  return { lateralForce, forwardForce };
}

export interface D95UpgradeAPI {
  assistCorner: typeof assistCorner;
  createWheelRig: typeof createWheelRig;
  stepWheels: typeof stepWheels;
  axleForce: typeof axleForce;
  computeSteeringAssist: typeof computeSteeringAssist;
  computeAbsBraking: typeof computeAbsBraking;
  computeYawStabilization: typeof computeYawStabilization;
  computeSimcadeForces: typeof computeSimcadeForces;
  getVehicleHandlingProfile: typeof getVehicleHandlingProfile;
  VEHICLE_HANDLING_PROFILES: typeof VEHICLE_HANDLING_PROFILES;
}

export function installHandlingUpgrade(): D95UpgradeAPI {
  const api: D95UpgradeAPI = {
    assistCorner,
    createWheelRig,
    stepWheels,
    axleForce,
    computeSteeringAssist,
    computeAbsBraking,
    computeYawStabilization,
    computeSimcadeForces,
    getVehicleHandlingProfile,
    VEHICLE_HANDLING_PROFILES,
  };
  (window as unknown as { __D95_UPGRADE__?: D95UpgradeAPI }).__D95_UPGRADE__ = api;
  return api;
}

// Wheel order matches both car meshes: left front, left rear, right front, right rear.
export function createWheelRig() {
  const wheels = Array.from({ length: 4 }, () => ({
    x: 0, z: 0, distance: 0, kind: '', rut: 0, mu: 0, load: 1,
    travel: 0, velocity: 0, capacity: 0,
  }));
  return { wheels, turn: 0, alignTime: 0, driftTime: 0, front: 0, rear: 0, yaw: 0, drag: 0, heave: 0, pitch: 0, roll: 0 };
}
type Rig = ReturnType<typeof createWheelRig>;
type Wheel = Rig['wheels'][number];
type Chassis = {
  x: number; z: number; ax: number; ay: number;
  damage: {flat: boolean[]; lost: boolean[]; strut: number[]};
};

export function stepWheels(
  rig: Rig,
  car: Chassis,
  sample: (x: number, z: number, w: Wheel) => number,
  sin: number,
  cos: number,
  front: number,
  rear: number,
  speed: number,
  heavyOrProfile: boolean | VehicleHandlingProfile,
  dt: number,
) {
  const prof =
    typeof heavyOrProfile === 'object' && heavyOrProfile !== null
      ? heavyOrProfile
      : heavyOrProfile
        ? VEHICLE_HANDLING_PROFILES.w140
        : VEHICLE_HANDLING_PROFILES.e34;
  const d = car.damage;
  const lateral = clamp(car.ay * prof.rollGain, -.62, .62);
  const transfer = clamp(car.ax * (prof.id === 'w140' ? .044 : prof.id === 'lightweight' ? .028 : .036), -.3, .3);
  const track = prof.trackHalf;
  rig.drag = rig.yaw = 0;
  for (let j = 0; j < 4; j++) {
    const w = rig.wheels[j], side = j < 2 ? -1 : 1, axle = j % 2 ? -rear : front;
    w.x = car.x + sin * axle + cos * side * track;
    w.z = car.z - cos * axle + sin * side * track;
    w.distance = -w.z;
    w.kind = '';
    w.rut = 0;
    w.mu = sample(w.x, w.z, w);
    const rough = w.kind === 'snow' ? .036 : w.kind === 'rut' ? .018 : .004;
    // Absolute road distance survives moving the render origin. Both axles cross the same seams.
    const s = w.distance;
    const seam = Math.max(0, 1 - Math.abs(s - Math.round(s / 47) * 47) / .64);
    const ground = rough * (Math.sin(s * 1.91 + w.x) + .47 * Math.sin(s * 5.2 - w.x))
      + .028 * seam * seam - w.rut * .031;
    const load = (1 - side * lateral) * (1 + (j % 2 ? transfer : -transfer));
    const target = ground - (load - 1) * .046 - d.strut[j] * .041
      - (d.lost[j] ? .122 : d.flat[j] ? .064 : 0);
    const spring = prof.springRate * (1 - .5 * d.strut[j]);
    const damping = prof.damping * (1 - .72 * d.strut[j]);
    const accel = spring * (target - w.travel) - damping * w.velocity;
    w.velocity += accel * dt;
    w.travel = clamp(w.travel + dt * w.velocity, -.19, .145);
    // Longitudinal transfer is already included in the axle force budget.
    w.load = clamp(1 - side * lateral + accel * .015, .18, 1.84);
    w.capacity = w.mu * w.load * (d.lost[j] ? .055 : d.flat[j] ? .48 : 1 - d.strut[j] * .19);
    const drag = (d.lost[j] ? 1700 : d.flat[j] ? 410 : 0) + d.strut[j] * 96;
    rig.drag += drag;
    rig.yaw += side * drag * track;
  }
  const [a,b,c,dw] = rig.wheels;
  rig.front = (a.capacity + c.capacity) * .5;
  rig.rear = (b.capacity + dw.capacity) * .5;
  rig.heave = (a.travel + b.travel + c.travel + dw.travel) * .25;
  rig.pitch = (a.travel + c.travel - b.travel - dw.travel) / (2 * (front + rear));
  rig.roll = (c.travel + dw.travel - a.travel - b.travel) / (4 * track);
  rig.yaw *= clamp(speed, -1, 1);
  return rig;
}

// Split the friction ellipse by the instantaneous capacity at each contact patch.
export function axleForce(rig: Rig, axle: number,
  force: (slip: number, max: number, longitudinal: number, stiffness: number) => number,
  slip: number, max: number, longitudinal: number, stiffness: number) {
  const a = rig.wheels[axle], b = rig.wheels[axle + 2];
  const left = a.capacity / Math.max(.001, a.capacity + b.capacity);
  rig.yaw += longitudinal * (2 * left - 1) * .54;
  return force(slip, max * left, longitudinal * left, stiffness * .5)
    + force(slip, max * (1-left), longitudinal * (1-left), stiffness * .5);
}

type ArcadeCar = {
  rig: Rig;
  vx: number; vz: number; angle: number; yaw: number;
  hand: number; disabled: boolean; ignitionOff: boolean; hit: number;
  roadSlope: number; roadAssist: boolean; curveAhead: number;
  damage: { wheels: number[]; flat: boolean[]; lost: boolean[] };
  performance: { steering: number; drift: number; gripBonus: number; snowTraction: number };
};

// Called at the fixed physics rate, before the collision solver. Positive angles
// point right, with world -Z forward. No snapping to a lane or a particular fork.
export function assistCorner(car: ArcadeCar, turn: number, heavy: boolean, dt: number) {
  const {rig, performance: tune} = car;
  const sin = Math.sin(car.angle), cos = Math.cos(car.angle);
  const forward = sin*car.vx - cos*car.vz;
  if (forward <= 3 || car.disabled || car.ignitionOff || car.hit > 1 || car.damage.lost.includes(true)) {
    rig.turn = rig.alignTime = rig.driftTime = 0;
    return;
  }
  const side = cos*car.vx + sin*car.vz;
  const slip = Math.atan2(side, forward);
  const drift = tune.drift;
  const roadGrip = Math.min(rig.front,rig.rear);
  const loose = clamp((.65-roadGrip)/.38);
  const grip = clamp(roadGrip * (1+tune.gripBonus)*(1+tune.snowTraction*loose),0,1.12);
  const w = car.damage.wheels;
  const condition = (car.damage.flat.includes(true) ? .48 : 1) *
    (1-.65*Math.max(w[0],w[1],w[2],w[3]));
  // Allow a deliberate handbrake slide to develop before catching it.
  if (car.hand>.25) rig.driftTime=.18+drift*.85;
  else rig.driftTime=Math.max(0,rig.driftTime-dt);
  const assist = clamp(1-rig.driftTime*6) * clamp((forward-3)/6) * clamp(1-car.hand*2) * condition *
    (1-.82*drift) * clamp((1.28-Math.abs(slip))/.65);
  // A tap makes a small correction. Holding a button progressively gives
  // full lock. Release and direction changes take less time than turn-in.
  const demand = turn * (.76+.24*Math.abs(turn));
  const releasing = demand*rig.turn < 0 || Math.abs(demand)<Math.abs(rig.turn);
  // A tighter bend grants more lock only while steering into it.
  const heading = car.roadAssist ? Math.atan(car.curveAhead) - car.angle : 0;
  const bend = clamp((Math.sin(heading)*turn-.06)*3.4) * clamp(Math.cos(heading)*2);
  const rate = (releasing ? 12 : 6.2-2.7*clamp((forward-10)/28)) * (1+bend);
  rig.turn = moveToward(rig.turn,demand,dt*rate*tune.steering);
  if (Math.abs(turn)>.04) rig.alignTime=1.18;
  else rig.alignTime=Math.max(0,rig.alignTime-dt);
  if (!assist) return;

  const lock = Math.min(1.12, (7.5+20*grip)/forward);
  const maxYaw = Math.min(2.15, lock*(1+2.25*bend)) * (heavy ? .91 : 1);
  let target = rig.turn*maxYaw;
  // Only settle a recent correction on a through road. Never choose a direction,
  // lock to the centre, or steer through a junction for the player.
  if (car.roadAssist && rig.alignTime>0 && Math.abs(turn)<.04) {
    const delta = Math.atan(car.roadSlope)-car.angle;
    const error = Math.atan2(Math.sin(delta),Math.cos(delta));
    const fade = clamp((.52-Math.abs(error))/.23) * clamp(rig.alignTime*3);
    target += clamp(error*5.5,-.54,.54) * fade * (1-Math.abs(rig.turn));
  }
  const recovery = clamp(slip*2.4,-.72,.72);
  const response = (heavy ? 8.5 : 10.5) * (.68+.42*grip) * (1+.9*bend);
  car.yaw += (target+recovery-car.yaw) * (1-Math.exp(-response*dt*assist));

  // Turn the velocity vector without adding kinetic energy. A smaller budget on
  // ice leaves a longer slide. Handbrake and drift hardware allow free rotation.
  const correction = clamp(-slip*(7.5+10*bend), -maxYaw*1.28, maxYaw*1.28)*assist*dt;
  const c=Math.cos(correction), s=Math.sin(correction);
  const x=car.vx, z=car.vz;
  car.vx=x*c-z*s;
  car.vz=z*c+x*s;
}
