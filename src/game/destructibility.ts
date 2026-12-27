export interface CarDent {
  x: number;
  y?: number;
  z: number;
  force: number;
  side: number;
  forward: number;
  rad?: number;
  sharp?: number;
}

export interface CarDamageState {
  front: number;
  rear: number;
  left: number;
  right: number;
  roof: number;
  frame: number;
  corner: [number, number, number, number];
  dents: CarDent[];
}

export interface GlbBodyTransform {
  scale: number;
  offsetY: number;
  offsetZ: number;
}

export const E34_GLB_TRANSFORM: GlbBodyTransform = {
  scale: 0.862,
  offsetY: 0.048,
  offsetZ: -0.035,
};

function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

function smoothstep01(v: number): number {
  const t = clamp01(v);
  return t * t * (3 - 2 * t);
}

/**
 * Converts a vertex in e34-body.glb local coordinates (with rotation.y = -PI/2)
 * into DECEMBER '95 car-body space (X = right, Y = up, Z = rear, -Z = front).
 */
export function glbLocalToCarSpace(
  lx: number,
  ly: number,
  lz: number,
  tr: GlbBodyTransform = E34_GLB_TRANSFORM,
): [number, number, number] {
  const cx = -lz * tr.scale;
  const cy = ly * tr.scale + tr.offsetY;
  const cz = lx * tr.scale + tr.offsetZ;
  return [cx, cy, cz];
}

/**
 * Inverse transform from DECEMBER '95 car-body space back to e34-body.glb local space.
 */
export function carSpaceToGlbLocal(
  cx: number,
  cy: number,
  cz: number,
  tr: GlbBodyTransform = E34_GLB_TRANSFORM,
): [number, number, number] {
  const inv = 1 / tr.scale;
  const lx = (cz - tr.offsetZ) * inv;
  const ly = (cy - tr.offsetY) * inv;
  const lz = -cx * inv;
  return [lx, ly, lz];
}

/**
 * Computes real-time structural deformation & paint-scrape wear for a vertex in car space.
 * Mirrors the classic DECEMBER '95 crumple physics so the real BMW E34 GLB dents,
 * buckles, folds the hood/trunk, crushes the roof on rollovers, and shows bare metal scrapes.
 */
export function deformCarVertex(
  cx: number,
  cy: number,
  cz: number,
  damage: CarDamageState,
  role: 'body' | 'hood' | 'trunk' | 'glass' | 'other' = 'body',
): { x: number; y: number; z: number; wear: number } {
  const front = damage.front ?? 0;
  const rear = damage.rear ?? 0;
  const left = damage.left ?? 0;
  const right = damage.right ?? 0;
  const roof = damage.roof ?? 0;
  const frame = damage.frame ?? 0;
  const dents = Array.isArray(damage.dents) ? damage.dents : [];
  const corners = Array.isArray(damage.corner) ? damage.corner : [0, 0, 0, 0];

  const gt = cz < 0 ? front : rear;
  let offX = 0;
  let offY = 0;
  let offZ = 0;
  let wear = 0;

  for (let i = 0; i < dents.length; i++) {
    const dent = dents[i];
    const force = dent.force;
    const sharp = dent.sharp ?? 0;
    const rad = dent.rad ?? 0.44 + force * 0.56;
    const dx = cx - dent.x;
    const dy = (cy - (dent.y ?? 0.62)) * 1.45;
    const dz = cz - dent.z;
    const normSq = (dx * dx + dz * dz + dy * dy) / (rad * rad);
    if (normSq > 2.1) continue;

    const crinkle = Math.sin(cz * 16 + cx * 21 + cy * 11 + Math.sin(cz * 7 - cy * 10) * 1.5);
    const core = Math.pow(Math.max(0, 1 - normSq), sharp > 0.4 ? 1.45 : 2.05);
    const rimD = (normSq - 0.88) * 3.8;
    const rimRidge = 0.21 * Math.exp(-rimD * rimD) * (1 + 0.35 * sharp);
    const st = force * (core * (1 + 0.48 * sharp) - rimRidge);
    // Secondary fold around the impact, fading before the undamaged panel.
    const fold = Math.max(0, force - .32) * Math.max(0, 1 - normSq * .72)
      * Math.sin((dx * dent.side - dz * dent.forward) * 29 + dy * 8);
    const zt = st * (1 + 0.16 * crinkle) + .11 * fold;
    offY += fold * .085;

    offX -= 0.50 * dent.side * zt + dx * core * force * 0.16 * sharp;
    offZ += 0.34 * dent.forward * zt - dz * core * force * 0.14 * sharp;
    offY += st * (0.062 * crinkle + (cy > 0.76 ? 0.10 : -0.055)) + rimRidge * force * 0.05;
    wear = Math.max(wear, Math.abs(st) * (1.12 + 0.36 * Math.abs(crinkle)));
  }

  const wave = Math.sin(cz * 15 + cx * 4.9 + cy * 1.5);
  const zone = cz < 0 ? 0 : 2;
  const sideMix = clamp01(0.5 + cx * 0.59);
  const corner = (corners[zone] ?? 0) * (1 - sideMix) + (corners[zone + 1] ?? 0) * sideMix;
  const depth = 0.42 * gt + 0.58 * corner;
  const overhang = Math.max(0, Math.abs(cz) - 0.82);
  const axial = depth * overhang * (overhang > 0.65 ? 1.12 : 0.86);
  const buckle = Math.sin(cx * 13 + cy * 3.4 + cz * 19) * Math.sin(cz * 9.5 + cx * 2.2);
  const sill = smoothstep01((cy - 0.14) / 0.62);
  const cabin = smoothstep01((cy - 0.74) / 0.68);
  const flank = cx < 0 ? left : right;
  const sideFold =
    flank * smoothstep01((Math.abs(cx) - 0.14) / 0.62) * smoothstep01((2.15 - Math.abs(cz)) / 1.38);

  const hoodFold =
    role === 'hood'
      ? Math.pow(Math.max(0, Math.sin(clamp01((cz + 2.24) / 1.38) * Math.PI)), 1.35) *
        Math.min(1.05, front * 0.68 + depth * 0.48) *
        (0.36 + 0.08 * wave)
      : 0;
  const trunkFold =
    role === 'trunk'
      ? Math.sin(clamp01((cz - 1.58) / 0.76) * Math.PI) * rear * 0.20
      : 0;

  const roofFold = clamp01(roof * 1.05 + 0.16 * frame + 0.22 * flank);
  const shear = (left - right) * 0.16 * smoothstep01((cy - 0.40) / 0.82);

  // Dampen deformation slightly on glass so panes crack before folding wildly
  const stiff = role === 'glass' ? 0.55 : 1.0;

  const vx =
    cx +
    (offX * 0.85 + shear - Math.sign(cx) * sideFold * (0.38 + 0.08 * wave) + axial * (0.056 * wave + 0.036 * buckle)) *
      stiff;
  const vy =
    cy +
    (offY +
      hoodFold +
      trunkFold -
      roofFold * cabin * (0.52 + 0.08 * wave) +
      axial * (0.12 * wave * sill + 0.05 * buckle + 0.12 * sill - 0.04) +
      sideFold * 0.11 * buckle) *
      stiff;
  const vz =
    cz +
    (offZ * 0.78 - Math.sign(cz) * axial * (0.72 + 0.05 * wave) + sideFold * 0.08 * wave) * stiff;

  wear = Math.min(1, Math.max(wear, Math.abs(buckle) * axial * 0.72, sideFold * 0.65, hoodFold * 0.95));
  return {
    x: vx,
    y: Math.max(0.085, vy),
    z: vz,
    wear,
  };
}

/**
 * Deforms a GLB mesh's position & damage-wear attribute buffers in place from its pristine source array.
 */
export function deformGlbBuffer(
  origPositions: Float32Array,
  outPositions: Float32Array,
  outWear: Float32Array,
  damage: CarDamageState,
  role: 'body' | 'hood' | 'trunk' | 'glass' | 'other' = 'body',
  tr: GlbBodyTransform = E34_GLB_TRANSFORM,
): boolean {
  const dentsLen = Array.isArray(damage.dents) ? damage.dents.length : 0;
  const corners = Array.isArray(damage.corner) ? damage.corner : [0, 0, 0, 0];
  const hasAnyDamage =
    (damage.front ?? 0) > 0.002 ||
    (damage.rear ?? 0) > 0.002 ||
    (damage.left ?? 0) > 0.002 ||
    (damage.right ?? 0) > 0.002 ||
    (damage.roof ?? 0) > 0.002 ||
    (damage.frame ?? 0) > 0.002 ||
    dentsLen > 0 ||
    (corners[0] ?? 0) > 0.002 ||
    (corners[1] ?? 0) > 0.002 ||
    (corners[2] ?? 0) > 0.002 ||
    (corners[3] ?? 0) > 0.002;

  if (!hasAnyDamage) {
    outPositions.set(origPositions);
    outWear.fill(0);
    return false;
  }

  const count = origPositions.length / 3;
  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const [cx, cy, cz] = glbLocalToCarSpace(
      origPositions[i3],
      origPositions[i3 + 1],
      origPositions[i3 + 2],
      tr,
    );
    const d = deformCarVertex(cx, cy, cz, damage, role);
    const [lx, ly, lz] = carSpaceToGlbLocal(d.x, d.y, d.z, tr);
    outPositions[i3] = lx;
    outPositions[i3 + 1] = ly;
    outPositions[i3 + 2] = lz;
    outWear[i] = d.wear;
  }
  return true;
}

export type DestructiblePropKind = 'bollard' | 'sign' | 'barrel' | 'crate' | 'cone' | 'fence' | 'sapling';

export interface DestructiblePropBody {
  kind: DestructiblePropKind;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  wx: number;
  wy: number;
  wz: number;
  mass: number;
  radius: number;
  height: number;
  broken: boolean;
  settled: boolean;
  bounces: number;
  life: number;
}

export interface PropImpactResult {
  hit: boolean;
  speedBleed: number;
  carImpulse: number;
  debrisCount: number;
  material: 'wood' | 'metal' | 'plastic' | 'snow';
}

const PROP_MASS: Record<DestructiblePropKind, number> = {
  cone: 6,
  bollard: 24,
  sign: 38,
  crate: 28,
  barrel: 48,
  fence: 42,
  sapling: 55,
};

const PROP_MATERIAL: Record<DestructiblePropKind, 'wood' | 'metal' | 'plastic' | 'snow'> = {
  cone: 'plastic',
  bollard: 'metal',
  sign: 'metal',
  crate: 'wood',
  barrel: 'metal',
  fence: 'wood',
  sapling: 'snow',
};

/**
 * Resolves a collision between the player BMW and a destructible roadside prop.
 * Launches the prop with physically grounded momentum & tumble spin, returning
 * subtle tactile feedback for the car (small speed bleed + debris count).
 */
export function resolvePropImpact(
  prop: DestructiblePropBody,
  carX: number,
  carZ: number,
  carVx: number,
  carVz: number,
  carRadius = 1.15,
): PropImpactResult {
  if (prop.broken) {
    return { hit: false, speedBleed: 0, carImpulse: 0, debrisCount: 0, material: PROP_MATERIAL[prop.kind] };
  }

  const dx = prop.x - carX;
  const dz = prop.z - carZ;
  const minDist = carRadius + prop.radius;
  const distSq = dx * dx + dz * dz;
  // Proximity alone must not throw a prop when parking or backing away.
  const closing = dx * carVx + dz * carVz;
  if (distSq > minDist * minDist || Math.hypot(carVx, carVz) < 0.55 ||
      (distSq > 1e-6 && closing <= 0)) {
    return { hit: false, speedBleed: 0, carImpulse: 0, debrisCount: 0, material: PROP_MATERIAL[prop.kind] };
  }

  const carSpeed = Math.hypot(carVx, carVz);
  const dist = Math.sqrt(distSq) || 0.001;
  const nx = dx / dist;
  const nz = dz / dist;

  const mass = prop.mass || PROP_MASS[prop.kind];
  const launchBoost = Math.min(28, Math.max(4.5, carSpeed * (1.28 - mass * 0.004)));
  const dirX = carSpeed > 1.2 ? (carVx / carSpeed) * 0.72 + nx * 0.55 : nx;
  const dirZ = carSpeed > 1.2 ? (carVz / carSpeed) * 0.72 + nz * 0.55 : nz;
  const dLen = Math.hypot(dirX, dirZ) || 1;

  prop.broken = true;
  prop.settled = false;
  prop.bounces = 0;
  prop.life = 11;
  prop.vx = (dirX / dLen) * launchBoost;
  prop.vz = (dirZ / dLen) * launchBoost;
  prop.vy = Math.min(8.5, 2.2 + carSpeed * 0.24 + (60 - Math.min(55, mass)) * 0.035);

  const spinScale = Math.min(14, 3.2 + carSpeed * 0.42);
  prop.wx = (nz >= 0 ? 1 : -1) * spinScale;
  prop.wy = (nx * dirZ - nz * dirX >= 0 ? 1 : -1) * spinScale * 0.75;
  prop.wz = (nx >= 0 ? -1 : 1) * spinScale * 0.9;

  // Light props slow the 1.6-ton E34 barely; heavier barrels/fences/saplings give a satisfying thump
  const speedBleed = Math.min(0.18, (mass / 1600) * 2.4);
  const carImpulse = Math.min(6.5, carSpeed * (mass / 240));
  const debrisCount = prop.kind === 'fence' || prop.kind === 'crate' ? 10 : prop.kind === 'sapling' ? 12 : 7;

  return {
    hit: true,
    speedBleed,
    carImpulse,
    debrisCount,
    material: PROP_MATERIAL[prop.kind],
  };
}

/**
 * Integrates one physics step for a launched destructible world prop (gravity, bounce, slide drag).
 */
export function stepDestructibleProp(
  prop: DestructiblePropBody,
  dt: number,
  groundY: number,
): boolean {
  if (!prop.broken) return false;
  prop.life -= dt;
  if (prop.life <= 0) return false;
  if (prop.settled) return true;

  prop.vy -= 9.81 * dt;
  prop.x += prop.vx * dt;
  prop.y += prop.vy * dt;
  prop.z += prop.vz * dt;
  prop.rx += prop.wx * dt;
  prop.ry += prop.wy * dt;
  prop.rz += prop.wz * dt;

  const restY = groundY + Math.min(0.28, prop.radius * 0.62);
  if (prop.y < restY) {
    prop.y = restY;
    if (Math.abs(prop.vy) > 1.1) {
      prop.vy = -prop.vy * 0.34;
      prop.bounces++;
    } else {
      prop.vy = 0;
    }
    const groundDrag = Math.exp(-3.6 * dt);
    prop.vx *= groundDrag;
    prop.vz *= groundDrag;
    prop.wx *= groundDrag;
    prop.wy *= groundDrag;
    prop.wz *= groundDrag;

    if (Math.hypot(prop.vx, prop.vz) < 0.14 && Math.abs(prop.vy) < 0.08 && prop.bounces >= 1) {
      prop.settled = true;
      prop.vx = prop.vy = prop.vz = prop.wx = prop.wy = prop.wz = 0;
    }
  }
  return true;
}

export interface TrafficGlbTransform {
  sx: number;
  sy: number;
  sz: number;
  rotY: number;
  ox: number;
  oy: number;
  oz: number;
}

export const VAZ2107_GLB_TRANSFORM: TrafficGlbTransform = {
  sx: 0.0098,
  sy: 0.0098,
  sz: 0.0102,
  rotY: Math.PI,
  ox: 0,
  oy: 0,
  oz: -0.255,
};

export const VAZ2109_GLB_TRANSFORM: TrafficGlbTransform = {
  sx: 0.088,
  sy: 0.095,
  sz: 0.102,
  rotY: 0,
  ox: 0,
  oy: 0.788,
  oz: 0,
};

export const IDENTITY_TRAFFIC_TRANSFORM: TrafficGlbTransform = {
  sx: 1,
  sy: 1,
  sz: 1,
  rotY: 0,
  ox: 0,
  oy: 0,
  oz: 0,
};

export interface TrafficDamageState extends CarDamageState {
  wear: number;
  glassCrack: number;
  /** [FL headlight, FR headlight, RL taillight, RR taillight], 0..1 (>0.45 = knocked out) */
  lamps: [number, number, number, number];
  wrecked: boolean;
  smokeIntensity: number;
  hitCount: number;
  knockX: number;
  knockZ: number;
  knockVx: number;
  knockVz: number;
  knockYaw: number;
  knockOmega: number;
  tiltPitch: number;
  tiltRoll: number;
}

export interface TrafficImpactInput {
  impactSpeed: number;
  localX: number;
  localZ: number;
  nxLocal: number;
  nzLocal: number;
  worldImpX: number;
  worldImpZ: number;
  halfWidth?: number;
  halfLength?: number;
  heavyMass?: number;
}

export interface TrafficImpactResult {
  damaged: boolean;
  severity: number;
  newlyBrokenLamps: number[];
  debrisCount: number;
  sparkCount: number;
  wreckedNow: boolean;
}

export function createTrafficDamageState(): TrafficDamageState {
  return {
    front: 0,
    rear: 0,
    left: 0,
    right: 0,
    roof: 0,
    frame: 0,
    corner: [0, 0, 0, 0],
    dents: [],
    wear: 0,
    glassCrack: 0,
    lamps: [0, 0, 0, 0],
    wrecked: false,
    smokeIntensity: 0,
    hitCount: 0,
    knockX: 0,
    knockZ: 0,
    knockVx: 0,
    knockVz: 0,
    knockYaw: 0,
    knockOmega: 0,
    tiltPitch: 0,
    tiltRoll: 0,
  };
}

function clampRange(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

/**
 * Converts a vertex in any traffic GLB's local space (with scale, rotation.y, offset)
 * into standard car-body space (X = right, Y = up, Z = rear, -Z = front).
 */
export function trafficLocalToCarSpace(
  lx: number,
  ly: number,
  lz: number,
  tr: TrafficGlbTransform,
): [number, number, number] {
  const sx = lx * tr.sx;
  const sy = ly * tr.sy;
  const sz = lz * tr.sz;
  const c = Math.cos(tr.rotY);
  const s = Math.sin(tr.rotY);
  const cx = sx * c + sz * s + tr.ox;
  const cy = sy + tr.oy;
  const cz = -sx * s + sz * c + tr.oz;
  return [cx, cy, cz];
}

/**
 * Inverse transform from car-body space back to traffic GLB local space.
 */
export function carSpaceToTrafficLocal(
  cx: number,
  cy: number,
  cz: number,
  tr: TrafficGlbTransform,
): [number, number, number] {
  const dx = cx - tr.ox;
  const dy = cy - tr.oy;
  const dz = cz - tr.oz;
  const c = Math.cos(tr.rotY);
  const s = Math.sin(tr.rotY);
  const ux = dx * c - dz * s;
  const uz = dx * s + dz * c;
  return [ux / tr.sx, dy / tr.sy, uz / tr.sz];
}

/**
 * Applies a collision impact to a traffic vehicle, updating structural crumple zones,
 * localized dents, windshield cracks, broken lamps, engine smoke, and physical knockback.
 */
export function applyTrafficImpact(
  state: TrafficDamageState,
  input: TrafficImpactInput,
): TrafficImpactResult {
  const spd = input.impactSpeed;
  if (!(spd > 1.45)) {
    return {
      damaged: false,
      severity: 0,
      newlyBrokenLamps: [],
      debrisCount: 0,
      sparkCount: 0,
      wreckedNow: false,
    };
  }

  const halfW = Math.max(0.65, input.halfWidth ?? 0.88);
  const halfL = Math.max(1.5, input.halfLength ?? 2.12);
  const heavyMass = Math.max(0.75, input.heavyMass ?? 1.0);

  const severity = clamp01(((spd - 1.1) / 13.8) / Math.pow(heavyMass, 0.55));
  const clampedX = clampRange(input.localX, -halfW, halfW);
  const clampedZ = clampRange(input.localZ, -halfL, halfL);

  const normX = clampedX / halfW; // -1 left .. +1 right
  const normZ = clampedZ / halfL; // -1 front .. +1 rear

  const frontWeight = clamp01((-normZ + 0.35) / 1.15);
  const rearWeight = clamp01((normZ + 0.35) / 1.15);
  const leftWeight = clamp01((-normX + 0.35) / 1.15);
  const rightWeight = clamp01((normX + 0.35) / 1.15);

  const prevWrecked = state.wrecked;
  const prevBroken = state.lamps.map((v) => v >= 0.45);

  state.front = clamp01(state.front + severity * (0.24 + 0.78 * frontWeight));
  state.rear = clamp01(state.rear + severity * (0.24 + 0.78 * rearWeight));
  state.left = clamp01(state.left + severity * (0.16 + 0.76 * leftWeight));
  state.right = clamp01(state.right + severity * (0.16 + 0.76 * rightWeight));
  state.frame = clamp01(state.frame + severity * 0.42);
  state.roof = clamp01(state.roof + severity * 0.16);

  // Corner zones: 0 = FL, 1 = FR, 2 = RL, 3 = RR
  state.corner[0] = clamp01(state.corner[0] + severity * frontWeight * (0.35 + 0.75 * leftWeight));
  state.corner[1] = clamp01(state.corner[1] + severity * frontWeight * (0.35 + 0.75 * rightWeight));
  state.corner[2] = clamp01(state.corner[2] + severity * rearWeight * (0.35 + 0.75 * leftWeight));
  state.corner[3] = clamp01(state.corner[3] + severity * rearWeight * (0.35 + 0.75 * rightWeight));

  // Add localized crumple dent in car space
  const dentForce = clampRange(0.28 + severity * 0.82, 0.22, 1.08);
  state.dents.push({
    x: clampedX,
    y: 0.58 + (frontWeight > 0.5 ? 0.08 : 0),
    z: clampedZ,
    force: dentForce,
    side: clampRange(-input.nxLocal, -1, 1),
    forward: clampRange(input.nzLocal, -1, 1),
    rad: 0.54 + severity * 0.58,
    sharp: clampRange(0.30 + severity * 0.62, 0.25, 0.95),
  });
  if (state.dents.length > 10) {
    state.dents.shift();
  }

  // Lamp damage: [0=FL, 1=FR, 2=RL, 3=RR]
  const newlyBrokenLamps: number[] = [];
  if (frontWeight > 0.25) {
    state.lamps[0] = clamp01(state.lamps[0] + severity * frontWeight * (0.45 + 0.95 * leftWeight));
    state.lamps[1] = clamp01(state.lamps[1] + severity * frontWeight * (0.45 + 0.95 * rightWeight));
  }
  if (rearWeight > 0.25) {
    state.lamps[2] = clamp01(state.lamps[2] + severity * rearWeight * (0.45 + 0.95 * leftWeight));
    state.lamps[3] = clamp01(state.lamps[3] + severity * rearWeight * (0.45 + 0.95 * rightWeight));
  }
  for (let i = 0; i < 4; i++) {
    if (!prevBroken[i] && state.lamps[i] >= 0.45) {
      newlyBrokenLamps.push(i);
    }
  }

  // Windshield & cabin glass spiderweb shatter
  const cabinBonus = Math.abs(normZ) < 0.78 ? 1.2 : 0.88;
  state.glassCrack = clamp01(state.glassCrack + severity * 0.78 * cabinBonus);

  // Overall wear, wrecked threshold & radiator/engine smoke
  const zoneWear =
    0.36 * state.front +
    0.28 * state.rear +
    0.28 * Math.max(state.left, state.right) +
    0.24 * state.frame;
  state.wear = clamp01(Math.max(state.wear + severity * 0.54, zoneWear));
  state.hitCount += 1;
  if (state.wear >= 0.42 || (spd >= 9.2 && heavyMass <= 1.35)) {
    state.wrecked = true;
  }
  state.smokeIntensity = clamp01((Math.max(state.front * 1.05, state.wear * 0.95) - 0.22) * 1.48);

  // Physical knockback slide + spin-out torque
  const push = Math.min(13.5, (spd * 0.68) / heavyMass);
  state.knockVx = clampRange(state.knockVx + input.worldImpX * push, -16, 16);
  state.knockVz = clampRange(state.knockVz + input.worldImpZ * push, -16, 16);
  const leverTorque = (clampedZ * input.nxLocal - clampedX * input.nzLocal) / Math.max(0.85, halfL);
  const sideBias = Math.abs(leverTorque) < 0.28 ? Math.sign(clampedX || 1) * 0.42 : leverTorque;
  state.knockOmega = clampRange(state.knockOmega + sideBias * push * 0.78, -5.2, 5.2);
  state.tiltPitch = clampRange(state.tiltPitch + input.nzLocal * severity * 0.16, -0.22, 0.22);
  state.tiltRoll = clampRange(state.tiltRoll - input.nxLocal * severity * 0.22, -0.28, 0.28);

  const debrisCount = Math.min(14, Math.max(3, Math.round(3 + severity * 10)));
  const sparkCount = Math.min(20, Math.max(5, Math.round(5 + severity * 14)));

  return {
    damaged: true,
    severity,
    newlyBrokenLamps,
    debrisCount,
    sparkCount,
    wreckedNow: !prevWrecked && state.wrecked,
  };
}

/**
 * Integrates traffic knockback sliding, spin-out damping, and suspension jolt decay.
 * Non-wrecked cars smoothly steer back to their lane; wrecked cars skid and come to rest askew.
 */
export function stepTrafficKnockback(state: TrafficDamageState, dt: number): void {
  if (!(dt > 0)) return;
  const clampedDt = Math.min(0.08, dt);

  state.knockX = clampRange(state.knockX + state.knockVx * clampedDt, -5.2, 5.2);
  state.knockZ = clampRange(state.knockZ + state.knockVz * clampedDt, -9.5, 9.5);
  state.knockYaw = clampRange(state.knockYaw + state.knockOmega * clampedDt, -2.45, 2.45);

  const linDrag = Math.exp(-2.6 * clampedDt);
  const angDrag = Math.exp(-2.5 * clampedDt);
  state.knockVx *= linDrag;
  state.knockVz *= linDrag;
  state.knockOmega *= angDrag;

  if (Math.hypot(state.knockVx, state.knockVz) < 0.04) {
    state.knockVx = 0;
    state.knockVz = 0;
  }
  if (Math.abs(state.knockOmega) < 0.03) {
    state.knockOmega = 0;
  }

  const tiltDecay = Math.exp(-6.5 * clampedDt);
  state.tiltPitch *= tiltDecay;
  state.tiltRoll *= tiltDecay;

  // Slightly dented (still drivable) cars gradually recover alignment after initial recoil
  if (!state.wrecked && Math.hypot(state.knockVx, state.knockVz) < 0.8) {
    const rec = Math.exp(-1.15 * clampedDt);
    state.knockX *= rec;
    state.knockZ *= rec;
    state.knockYaw *= rec;
  }
}

/**
 * Deforms any traffic vehicle's GLB (or procedural) vertex buffer in place from its pristine source array,
 * supporting arbitrary GLB scale, Y-rotation, and translation offsets.
 */
export function deformTrafficGlbBuffer(
  origPositions: Float32Array,
  outPositions: Float32Array,
  outWear: Float32Array,
  damage: CarDamageState,
  tr: TrafficGlbTransform = IDENTITY_TRAFFIC_TRANSFORM,
  role: 'body' | 'hood' | 'trunk' | 'glass' | 'other' = 'body',
): boolean {
  const dentsLen = Array.isArray(damage.dents) ? damage.dents.length : 0;
  const corners = Array.isArray(damage.corner) ? damage.corner : [0, 0, 0, 0];
  const hasAnyDamage =
    (damage.front ?? 0) > 0.002 ||
    (damage.rear ?? 0) > 0.002 ||
    (damage.left ?? 0) > 0.002 ||
    (damage.right ?? 0) > 0.002 ||
    (damage.roof ?? 0) > 0.002 ||
    (damage.frame ?? 0) > 0.002 ||
    dentsLen > 0 ||
    (corners[0] ?? 0) > 0.002 ||
    (corners[1] ?? 0) > 0.002 ||
    (corners[2] ?? 0) > 0.002 ||
    (corners[3] ?? 0) > 0.002;

  if (!hasAnyDamage) {
    outPositions.set(origPositions);
    outWear.fill(0);
    return false;
  }

  const count = origPositions.length / 3;
  const c = Math.cos(tr.rotY);
  const s = Math.sin(tr.rotY);
  const invSx = 1 / tr.sx;
  const invSy = 1 / tr.sy;
  const invSz = 1 / tr.sz;
  const dispScale = role === 'glass' ? 0.52 : 0.62;

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const lsx = origPositions[i3] * tr.sx;
    const lsy = origPositions[i3 + 1] * tr.sy;
    const lsz = origPositions[i3 + 2] * tr.sz;

    const cx = lsx * c + lsz * s + tr.ox;
    const cy = lsy + tr.oy;
    const cz = -lsx * s + lsz * c + tr.oz;

    // Continuous deformation without hard per-vertex role cutoffs (prevents stretched spikes on unified meshes)
    const d = deformCarVertex(cx, cy, cz, damage, role);

    let nx = cx + (d.x - cx) * dispScale;
    let ny = cy + (d.y - cy) * dispScale;
    let nz = cz + (d.z - cz) * dispScale;
    let wear = d.wear;

    // C1-smooth upward hood & trunk tent buckling on body panels
    if (role === 'body') {
      const sideMask = smoothstep01((0.86 - Math.abs(cx)) / 0.24);
      const hoodYMask = smoothstep01((cy - 0.56) / 0.16) * smoothstep01((1.08 - cy) / 0.14);
      if (damage.front > 0.04 && cz < -0.42 && sideMask > 0 && hoodYMask > 0) {
        const hoodArch = Math.sin(clamp01((cz + 2.15) / 1.65) * Math.PI);
        const lift = hoodArch * hoodArch * sideMask * hoodYMask * damage.front * 0.17;
        ny += lift;
        wear = Math.min(1, Math.max(wear, lift * 3.8));
      }
      if (damage.rear > 0.04 && cz > 1.05 && sideMask > 0 && hoodYMask > 0) {
        const trunkArch = Math.sin(clamp01((cz - 1.05) / 1.1) * Math.PI);
        const lift = trunkArch * trunkArch * sideMask * hoodYMask * damage.rear * 0.12;
        ny += lift;
        wear = Math.min(1, Math.max(wear, lift * 3.5));
      }
    }

    const dx = nx - tr.ox;
    const dy = Math.max(0.085, ny) - tr.oy;
    const dz = nz - tr.oz;
    outPositions[i3] = (dx * c - dz * s) * invSx;
    outPositions[i3 + 1] = dy * invSy;
    outPositions[i3 + 2] = (dx * s + dz * c) * invSz;
    outWear[i] = wear;
  }
  return true;
}

