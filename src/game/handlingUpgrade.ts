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
}

export const ARCADE_RESPONSE = 1.20;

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
    drift, steering,
    wheelDamageFrontMax,
    wheelPull,
    wheelShudder,
    currentSteer,
    dt,
  } = inp;

  // Non-linear progressive steering curve: gentle near center for highway precision, full lock on hold
  const shapedTurn = Math.sign(rawTurn) * (0.64 * Math.abs(rawTurn) + 0.36 * Math.pow(Math.abs(rawTurn), 1.38));

  // Drift angle detection when moving forward
  const driftSignal = clamp((lateralSpeed * rawTurn - 0.4) * 0.34, 0, 1) * clamp(forwardSpeed * 0.25, 0, 1);

  // Speed-sensitive max steering angle: crisp at low speed, composed at 160+ km/h
  const baseLimit = 0.59 + 0.04 * drift;
  const speedScale = 0.082 + 0.525 / (1 + Math.pow(speed / 11.2, 1.58));
  const maxAngle = Math.min(baseLimit, speedScale + driftSignal * 0.34);

  // Subtle self-aligning caster / counter-steer assist when rear starts stepping out
  const movingForward = clamp((forwardSpeed - 2.2) / 6.0, 0, 1);
  const slipRatio = movingForward > 0 ? Math.atan2(lateralSpeed, Math.max(3.5, Math.abs(forwardSpeed))) : 0;
  // In the engine frame positive lateral velocity is to the right. Align
  // the front wheels with the slide, and oppose excessive rotation separately.
  const assistGain = 0.21 * ARCADE_RESPONSE * (1 - drift * 0.32);
  const counterSteerAmt =
    clamp(slipRatio * assistGain - yawRate * 0.03, -0.22, 0.22) *
    movingForward * (1 - handbrake * 0.65) * (1.15 - rearGrip * 0.45);

  const damagedTurn = shapedTurn * (1 - 0.34 * wheelDamageFrontMax);
  const targetSteer = clamp(
    (damagedTurn + wheelPull + wheelShudder) * maxAngle + counterSteerAmt,
    -0.64,
    0.64,
  );

  // Snappier return-to-center and counter-steer transitions than initial turn-in
  const reversingSteer = targetSteer * currentSteer <= 0 || Math.abs(targetSteer) < Math.abs(currentSteer);
  const baseRate = reversingSteer ? 6.6 : 2.15 + driftSignal * 1.65;
  const rate = (baseRate * ARCADE_RESPONSE * steering) / (1 + speed * 0.042);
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
    brakeMult,
  } = inp;

  const dirSign = clamp(forwardSpeed * 4, -1, 1);
  const rawBrakeForce = brake * mass * 8.4 * brakeMult * dirSign;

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
    ? (lowGrip ? 0.78 : 0.81) + (brakeMult - 1) * 0.10 + 0.035 * Math.sin(clock * 69.0)
    : 0.90;

  const frontLongForce = clamp(-rawBrakeForce * 0.63, -frontMaxForce * absCap, frontMaxForce * absCap);
  const rearCap = handbrake > 0.15 ? 0.92 : absActive ? 0.79 + (brakeMult - 1) * 0.13 : 0.91;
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
  const { yawRate, speed, forwardSpeed, rearSlipAngle, handbrake, gas, drift } = inp;

  const dampFactor = 1.04 * ARCADE_RESPONSE * (1 - 0.27 * drift);
  const baseDamp = -yawRate * (275 + speed * 38) * dampFactor;

  // Progressive spin-catch torque when slip angle exceeds controllable drift envelope (> ~28 deg)
  const excessSlip = Math.max(0, Math.abs(rearSlipAngle) - (0.40 + 0.14 * drift));
  const spinCatchGain = 1180 * ARCADE_RESPONSE * (1 - 0.42 * drift);
  const movingFwd = clamp(forwardSpeed / 6.0, 0, 1);

  // Don't fight intentional handbrake J-turns at low speed
  const handSuppression = 1 - handbrake * 0.72;
  const spinCatch = -Math.sign(yawRate) * Math.min(Math.abs(yawRate), 2.5) * excessSlip * spinCatchGain * movingFwd * handSuppression;

  // Subtle LSD throttle-steer stability on power exit
  const lsdStabilize = -yawRate * Math.abs(gas) * (80 - drift * 28) * movingFwd;

  return baseDamp + spinCatch + lsdStabilize;
}

export interface D95UpgradeAPI {
  createWheelRig: typeof createWheelRig; stepWheels: typeof stepWheels; axleForce: typeof axleForce;
  assistCorner: typeof assistCorner;
  computeSteeringAssist: typeof computeSteeringAssist;
  computeAbsBraking: typeof computeAbsBraking;
  computeYawStabilization: typeof computeYawStabilization;
}

export function installHandlingUpgrade(): D95UpgradeAPI {
  const api: D95UpgradeAPI = {
    createWheelRig, stepWheels, axleForce, assistCorner,
    computeSteeringAssist,
    computeAbsBraking,
    computeYawStabilization,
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
  return { wheels, turn: 0, driftTime: 0, alignTime: 0, front: 0, rear: 0, yaw: 0, drag: 0, heave: 0, pitch: 0, roll: 0 };
}
type Rig = ReturnType<typeof createWheelRig>;
type Wheel = Rig['wheels'][number];
type Chassis = {
  x: number; z: number; ax: number; ay: number;
  damage: {flat: boolean[]; lost: boolean[]; strut: number[]};
};

export function stepWheels(rig: Rig, car: Chassis, sample: (x: number, z: number, w: Wheel) => number,
                           sin: number, cos: number, front: number, rear: number, speed: number,
                           heavy: boolean, dt: number) {
  const d = car.damage;
  const lateral = clamp(car.ay * (heavy ? .074 : .067), -.62, .62);
  const transfer = clamp(car.ax * .038, -.3, .3);
  const track = heavy ? .79 : .755;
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
    const spring = (heavy ? 248 : 330) * (1 - .5 * d.strut[j]);
    const damping = (heavy ? 18 : 23) * (1 - .72 * d.strut[j]);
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

// Blend tyre physics with a bounded turn rate. The tyres still set
// speed through gearing, braking, surface drag and contact damage.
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
