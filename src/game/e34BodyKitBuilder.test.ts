import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  e34HoodY,
  buildFrontBumper,
  buildSideSkirts,
  buildRearBumper,
  buildHoodAddon,
  buildSpoiler,
  buildWidebody,
  buildRoofScoop,
  buildGrilleAddon,
  buildExhaust,
  buildWheelBaseAssembly,
  buildBrakeAssembly,
  buildRimStyle,
  buildEngineBay,
  buildTrunkAudioBay,
  type PartBuffer,
} from './e34BodyKitBuilder.ts';

function assertValidPartBuffers(parts: PartBuffer[], label: string) {
  assert.ok(parts.length > 0, `${label} should produce at least one mesh buffer`);
  for (const p of parts) {
    assert.ok(p.positions.length >= 9, `${label}/${p.mat} should have vertices`);
    assert.equal(p.normals.length, p.positions.length, `${label}/${p.mat} normals length mismatch`);
    assert.ok(p.indices.length >= 3 && p.indices.length % 3 === 0, `${label}/${p.mat} valid triangle indices`);
    for (let i = 0; i < p.positions.length; i++) {
      assert.ok(Number.isFinite(p.positions[i]), `${label}/${p.mat} finite position`);
      assert.ok(Number.isFinite(p.normals[i]), `${label}/${p.mat} finite normal`);
    }
  }
}

describe('BMW E34 Contour-Fitted Body Kit & Forged Wheel Builder', () => {
  it('generates valid geometry for all 6-8 options of every body kit category', () => {
    for (let i = 0; i < 7; i++) {
      if (i === 1) continue; // stock
      assertValidPartBuffers(buildFrontBumper(i), `frontBumper[${i}]`);
    }
    for (let i = 0; i < 6; i++) {
      if (i === 1) continue;
      assertValidPartBuffers(buildSideSkirts(i), `skirts[${i}]`);
      assertValidPartBuffers(buildRearBumper(i), `rearBumper[${i}]`);
    }
    for (let i = 1; i < 8; i++) {
      assertValidPartBuffers(buildSpoiler(i), `spoiler[${i}]`);
    }
    for (let i = 1; i < 6; i++) {
      assertValidPartBuffers(buildWidebody(i), `widebody[${i}]`);
      assertValidPartBuffers(buildRoofScoop(i), `roofScoop[${i}]`);
      assertValidPartBuffers(buildGrilleAddon(i), `grille[${i}]`);
    }
    for (let i = 0; i < 7; i++) {
      assertValidPartBuffers(buildExhaust(i), `exhaust[${i}]`);
    }
  });

  it('seats all sculpted hood add-ons flush on the E34 GLB hood curve without protruding bricks', () => {
    for (let i = 2; i < 7; i++) {
      const parts = buildHoodAddon(i);
      assertValidPartBuffers(parts, `hood[${i}]`);
      for (const p of parts) {
        for (let v = 0; v < p.positions.length; v += 3) {
          const x = p.positions[v];
          const y = p.positions[v + 1];
          const z = p.positions[v + 2];
          const surfaceY = e34HoodY(x, z);
          const delta = y - surfaceY;
          assert.ok(
            delta >= -0.025 && delta <= 0.065,
            `hood[${i}] vertex (${x.toFixed(2)}, ${y.toFixed(3)}, ${z.toFixed(2)}) delta ${delta.toFixed(3)}m exceeds sleek flush tolerance`,
          );
        }
      }
    }
  });

  it('builds all 7 sculpted forged 3D rim models, rounded tires, and curved brake assemblies', () => {
    for (const side of [-1, 1]) {
      const base = buildWheelBaseAssembly(side);
      assertValidPartBuffers(base, `wheelBase[${side}]`);
      // Verify tire width stays compact (halfWidth <= 0.12m so wheels never clip outside fenders)
      for (const p of base) {
        for (let v = 0; v < p.positions.length; v += 3) {
          assert.ok(Math.abs(p.positions[v]) <= 0.125, 'wheel half-width should remain <= 0.125m');
        }
      }
      // Verify rubber tire tread normals point radially outward on both left & right sides!
      const rubber = base.find((p) => p.mat === 'rubber');
      assert.ok(rubber, 'wheel base should contain rubber tire');
      let outwardDotSum = 0;
      let treadCount = 0;
      for (let v = 0; v < rubber.positions.length; v += 3) {
        const y = rubber.positions[v + 1];
        const z = rubber.positions[v + 2];
        const r = Math.hypot(y, z);
        if (r > 0.31) {
          outwardDotSum += (y * rubber.normals[v + 1] + z * rubber.normals[v + 2]) / r;
          treadCount++;
        }
      }
      assert.ok(treadCount > 0 && outwardDotSum / treadCount > 0.85, `tire tread normals on side=${side} must face outward`);

      assertValidPartBuffers(buildBrakeAssembly(side, true), `brakeF[${side}]`);
      assertValidPartBuffers(buildBrakeAssembly(side, false), `brakeR[${side}]`);
      for (let s = 0; s < 7; s++) {
        assertValidPartBuffers(buildRimStyle(s, side), `rim[${s}][${side}]`);
      }
    }
  });

  it('builds sculpted S38 engine bay (NA, Turbo, Twin-Turbo) and NFSU2 trunk audio/NOS bay inside body cavity', () => {
    for (const turbo of [0, 1, 3]) {
      const eng = buildEngineBay(turbo);
      assertValidPartBuffers(eng, `engineBay[${turbo}]`);
      for (const p of eng) {
        for (let v = 0; v < p.positions.length; v += 3) {
          const x = p.positions[v], y = p.positions[v + 1], z = p.positions[v + 2];
          assert.ok(Math.abs(x) <= 0.65 && y <= 0.85 && z >= -2.05 && z <= -0.90, `engineBay vertex (${x},${y},${z}) stays inside bay`);
        }
      }
    }
    for (const hasNos of [false, true]) {
      const trk = buildTrunkAudioBay(hasNos);
      assertValidPartBuffers(trk, `trunkBay[${hasNos}]`);
      for (const p of trk) {
        for (let v = 0; v < p.positions.length; v += 3) {
          const x = p.positions[v], y = p.positions[v + 1], z = p.positions[v + 2];
          assert.ok(Math.abs(x) <= 0.65 && y <= 0.96 && z >= 1.78 && z <= 2.38, `trunkBay vertex (${x},${y},${z}) stays inside trunk`);
        }
      }
    }
  });
});
