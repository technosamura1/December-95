import test from 'node:test';
import assert from 'node:assert/strict';
import {
  glbLocalToCarSpace,
  carSpaceToGlbLocal,
  deformGlbBuffer,
  resolvePropImpact,
  stepDestructibleProp,
  createTrafficDamageState,
  applyTrafficImpact,
  stepTrafficKnockback,
  trafficLocalToCarSpace,
  carSpaceToTrafficLocal,
  deformTrafficGlbBuffer,
  VAZ2107_GLB_TRANSFORM,
  VAZ2109_GLB_TRANSFORM,
  type CarDamageState,
  type DestructiblePropBody,
} from './destructibility.ts';

test('glbLocalToCarSpace and carSpaceToGlbLocal round-trip accurately', () => {
  const src: [number, number, number] = [-1.85, 0.72, 0.64];
  const car = glbLocalToCarSpace(...src);
  const back = carSpaceToGlbLocal(...car);
  assert.ok(Math.abs(back[0] - src[0]) < 1e-5);
  assert.ok(Math.abs(back[1] - src[1]) < 1e-5);
  assert.ok(Math.abs(back[2] - src[2]) < 1e-5);
});

test('deformGlbBuffer preserves vertices at zero damage and crumples + scrapes on frontal crash', () => {
  // Single vertex near front bumper (car space: x=0.35, y=0.55, z=-2.15)
  const [lx, ly, lz] = carSpaceToGlbLocal(0.35, 0.55, -2.15);
  const orig = new Float32Array([lx, ly, lz]);
  const outPos = new Float32Array(3);
  const outWear = new Float32Array(1);

  const cleanDamage: CarDamageState = {
    front: 0,
    rear: 0,
    left: 0,
    right: 0,
    roof: 0,
    frame: 0,
    corner: [0, 0, 0, 0],
    dents: [],
  };

  assert.equal(deformGlbBuffer(orig, outPos, outWear, cleanDamage, 'body'), false);
  assert.deepEqual(Array.from(outPos), Array.from(orig));
  assert.equal(outWear[0], 0);

  const crashedDamage: CarDamageState = {
    front: 0.72,
    rear: 0,
    left: 0,
    right: 0.2,
    roof: 0,
    frame: 0.3,
    corner: [0.2, 0.85, 0, 0],
    dents: [{ x: 0.35, y: 0.55, z: -2.15, force: 0.75, side: 0.2, forward: 1, sharp: 0.6 }],
  };

  assert.equal(deformGlbBuffer(orig, outPos, outWear, crashedDamage, 'body'), true);
  const deformedCar = glbLocalToCarSpace(outPos[0], outPos[1], outPos[2]);
  // Frontal crash must push front bumper vertex backward (+Z in car space) and register scrape wear
  assert.ok(deformedCar[2] > -2.05, `Expected front bumper to crumple inward, got z=${deformedCar[2]}`);
  assert.ok(outWear[0] > 0.2, `Expected visible scrape wear, got ${outWear[0]}`);
});

test('resolvePropImpact launches destructible roadside prop and stepDestructibleProp settles it on ground', () => {
  const prop: DestructiblePropBody = {
    kind: 'bollard',
    x: 0.4,
    y: 0.5,
    z: -10,
    vx: 0,
    vy: 0,
    vz: 0,
    rx: 0,
    ry: 0,
    rz: 0,
    wx: 0,
    wy: 0,
    wz: 0,
    mass: 24,
    radius: 0.35,
    height: 1.2,
    broken: false,
    settled: false,
    bounces: 0,
    life: 10,
  };

  // Far away -> no hit
  const miss = resolvePropImpact(prop, 5, -10, 0, -18);
  assert.equal(miss.hit, false);
  assert.equal(prop.broken, false);

  // No phantom impact at rest or moving away from the same object.
  assert.equal(resolvePropImpact(prop, 0, -9.6, 0, 0).hit, false);
  assert.equal(resolvePropImpact(prop, 0, -9.6, 0, 12).hit, false);
  assert.equal(prop.broken, false);

  // Direct hit at 20 m/s -> launches forward & upward with spin
  const hit = resolvePropImpact(prop, 0, -9.6, 0, -20);
  assert.equal(hit.hit, true);
  assert.equal(prop.broken, true);
  assert.ok(prop.vz < -10, `Expected forward launch velocity, got vz=${prop.vz}`);
  assert.ok(prop.vy > 2.5, `Expected upward pop, got vy=${prop.vy}`);
  assert.ok(hit.debrisCount >= 6);

  // Simulate flight until bounce & settle
  for (let i = 0; i < 240; i++) {
    stepDestructibleProp(prop, 1 / 60, 0);
  }
  assert.ok(prop.bounces >= 1, 'Expected prop to bounce on ground');
  assert.ok(prop.y >= 0.15, `Expected prop to rest above ground, got y=${prop.y}`);
});

test('trafficLocalToCarSpace and carSpaceToTrafficLocal round-trip for VAZ-2107 and VAZ-2109', () => {
  const pt: [number, number, number] = [-0.55, 0.72, -1.95];
  for (const tr of [VAZ2107_GLB_TRANSFORM, VAZ2109_GLB_TRANSFORM]) {
    const loc = carSpaceToTrafficLocal(...pt, tr);
    const back = trafficLocalToCarSpace(...loc, tr);
    assert.ok(Math.abs(back[0] - pt[0]) < 1e-4);
    assert.ok(Math.abs(back[1] - pt[1]) < 1e-4);
    assert.ok(Math.abs(back[2] - pt[2]) < 1e-4);
  }
});

test('applyTrafficImpact crumples front-left corner, shatters FL headlight & glass, wrecks car, and applies knockback', () => {
  const state = createTrafficDamageState();

  // Gentle tap under threshold does nothing
  const tap = applyTrafficImpact(state, {
    impactSpeed: 0.9,
    localX: -0.6,
    localZ: -1.9,
    nxLocal: 0.3,
    nzLocal: 0.95,
    worldImpX: 0.4,
    worldImpZ: 0.9,
  });
  assert.equal(tap.damaged, false);
  assert.equal(state.wear, 0);

  // Hard 14 m/s (~50 km/h) collision into VAZ-2107 front-left nose
  const hit = applyTrafficImpact(state, {
    impactSpeed: 14,
    localX: -0.62,
    localZ: -2.02,
    nxLocal: 0.35,
    nzLocal: 0.94,
    worldImpX: 0.5,
    worldImpZ: 0.86,
  });
  assert.equal(hit.damaged, true);
  assert.equal(hit.wreckedNow, true);
  assert.equal(state.wrecked, true);
  assert.ok(state.front > 0.6, `Expected front damage > 0.6, got ${state.front}`);
  assert.ok(state.lamps[0] >= 0.45, `Expected FL headlight broken, got ${state.lamps[0]}`);
  assert.equal(state.lamps[3], 0, 'Undamaged rear-right taillight should remain intact');
  assert.ok(hit.newlyBrokenLamps.includes(0));
  assert.ok(state.glassCrack > 0.4, `Expected cracked windshield, got ${state.glassCrack}`);
  assert.ok(state.smokeIntensity > 0.4, `Expected engine smoke, got ${state.smokeIntensity}`);
  assert.ok(state.dents.length === 1);
  assert.ok(Math.hypot(state.knockVx, state.knockVz) > 4, 'Expected physical knockback velocity');

  // Verify VAZ-2107 and VAZ-2109 GLB vertex deformation actually crumples the front bumper inward
  for (const tr of [VAZ2107_GLB_TRANSFORM, VAZ2109_GLB_TRANSFORM]) {
    const [lx, ly, lz] = carSpaceToTrafficLocal(-0.55, 0.56, -2.04, tr);
    const orig = new Float32Array([lx, ly, lz]);
    const outPos = new Float32Array(3);
    const outWear = new Float32Array(1);
    const changed = deformTrafficGlbBuffer(orig, outPos, outWear, state, tr, 'body');
    assert.equal(changed, true);
    const [cx, cy, cz] = trafficLocalToCarSpace(outPos[0], outPos[1], outPos[2], tr);
    assert.ok(cz > -1.90, `Expected traffic front bumper crumpled backward (+Z), got cz=${cz}`);
    assert.ok(cy >= 0.08, `Expected vertex above road plane, got cy=${cy}`);
    assert.ok(outWear[0] > 0.2, `Expected visible bare-metal scrape wear, got ${outWear[0]}`);
  }

  // Step knockback physics and verify wrecked car skids askew and comes cleanly to rest
  for (let i = 0; i < 180; i++) {
    stepTrafficKnockback(state, 1 / 60);
  }
  assert.ok(Math.hypot(state.knockX, state.knockZ) > 0.5, 'Wrecked car should remain displaced');
  assert.equal(state.knockVx, 0);
  assert.equal(state.knockVz, 0);
});

test('deformTrafficGlbBuffer safely handles partial abandoned-car damage objects without dents or corner arrays', () => {
  const [lx, ly, lz] = carSpaceToTrafficLocal(-0.55, 0.56, -2.04, VAZ2107_GLB_TRANSFORM);
  const orig = new Float32Array([lx, ly, lz]);
  const outPos = new Float32Array(3);
  const outWear = new Float32Array(1);
  const partialDamage = {
    front: 0.42,
    rear: 0.24,
    left: 0.22,
    right: 0.2,
  } as unknown as CarDamageState;

  assert.doesNotThrow(() => {
    const changed = deformTrafficGlbBuffer(orig, outPos, outWear, partialDamage, VAZ2107_GLB_TRANSFORM, 'body');
    assert.equal(changed, true);
  });
  assert.ok(Number.isFinite(outPos[0]) && Number.isFinite(outPos[1]) && Number.isFinite(outPos[2]));
  assert.ok(Number.isFinite(outWear[0]));
});


