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
  it('generates valid geometry for all 10 options of every body kit category', () => {
    for (let i = 0; i < 10; i++) {
      if (i === 1) continue; // stock
      assertValidPartBuffers(buildFrontBumper(i), `frontBumper[${i}]`);
    }
    for (let i = 0; i < 10; i++) {
      if (i === 1) continue;
      assertValidPartBuffers(buildSideSkirts(i), `skirts[${i}]`);
      assertValidPartBuffers(buildRearBumper(i), `rearBumper[${i}]`);
    }
    for (let i = 1; i < 10; i++) {
      assertValidPartBuffers(buildSpoiler(i), `spoiler[${i}]`);
    }
    for (let i = 1; i < 10; i++) {
      assertValidPartBuffers(buildWidebody(i), `widebody[${i}]`);
      assertValidPartBuffers(buildRoofScoop(i), `roofScoop[${i}]`);
      assertValidPartBuffers(buildGrilleAddon(i), `grille[${i}]`);
    }
    for (let i = 0; i < 10; i++) {
      assertValidPartBuffers(buildExhaust(i), `exhaust[${i}]`);
    }
  });

  it('seats all sculpted hood add-ons flush on the E34 GLB hood curve without protruding bricks', () => {
    for (let i = 2; i < 10; i++) {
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
      for (let s = 0; s < 10; s++) {
        if (s===7) continue; // turbine comes from the GLB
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

it('both rocker flanges reach under the doors across the full sill', () => {
  for (const style of [0,2,3,4,5,6,7,8,9]) {
    const positions = buildSideSkirts(style).find(p=>p.mat==='body')!.positions;
    for (const side of [-1,1]) for (const station of [-0.98,-0.43,0.15,0.78,0.905]) {
      const xs:number[]=[];
      for (let i=0;i<positions.length;i+=3) {
        if (Math.abs(positions[i+2]-station)<0.001 && positions[i+1]>0.24 && positions[i]*side>0) xs.push(positions[i]*side);
      }
      assert.ok(Math.min(...xs)<0.79 && Math.max(...xs)>0.82);
    }
  }
});

it('loft end caps and side faces have consistent winding', () => {
  for (const component of [...buildSideSkirts(0), ...buildFrontBumper(0), ...buildRearBumper(0)]) {
    // Boxes split vertices at hard normals. Compare edges in position space.
    const vertex=(v:number)=>component.positions.slice(3*v,3*v+3).join(',');
    const edges=new Map<string,number>();
    for(let i=0;i<component.indices.length;i+=3) for(let j=0;j<3;j++) {
      const a=component.indices[i+j], b=component.indices[i+(j+1)%3];
      const va=vertex(a), vb=vertex(b);
      const key=[va,vb].sort().join('|');
      edges.set(key,(edges.get(key)??0)+(va>vb?1:va<vb?-1:0));
    }
    assert.ok([...edges.values()].every(v=>v===0));
  }
});

it('every new accessory has a unique mesh and material combination',()=>{
  for(const build of [buildFrontBumper,buildSideSkirts,buildRearBumper,buildHoodAddon,
                     buildWidebody,buildGrilleAddon,buildRoofScoop,buildSpoiler,buildExhaust]){
    const seen=new Set<string>();
    for(let i=0;i<10;i++){
      const parts=build(i);
      if(!parts.length)continue; // stock shell or shader-only hood
      const signature=JSON.stringify(parts.map(p=>[p.mat,Array.from(p.positions)]));
      assert.ok(!seen.has(signature),build.name+' '+i);
      seen.add(signature);
      for(const p of parts)for(const idx of p.indices)assert.ok(idx*3<p.positions.length);
    }
  }
});
