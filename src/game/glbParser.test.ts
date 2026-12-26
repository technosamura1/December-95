import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parseGlb } from './glbParser.ts';

describe('GLB 2.0 Parser against real BMW E34 90s assets', () => {
  it('parses public/models/e34/e34-body.glb cleanly with all 22 primitives and 2 PNG textures', () => {
    const bodyPath = path.resolve(process.cwd(), 'public/models/e34/e34-body.glb');
    const bytes = fs.readFileSync(bodyPath);
    const parsed = parseGlb(bytes);

    assert.equal(parsed.images.length, 2);
    assert.equal(parsed.images[0].mimeType, 'image/png');
    assert.equal(parsed.images[1].mimeType, 'image/png');
    // Verify valid PNG magic header (89 50 4E 47)
    assert.equal(parsed.images[0].bytes[0], 0x89);
    assert.equal(parsed.images[0].bytes[1], 0x50);
    assert.equal(parsed.images[1].bytes[0], 0x89);
    assert.equal(parsed.images[1].bytes[1], 0x50);

    // 21 nodes, with e34-body-17 having 2 primitives = 22 primitives total
    assert.equal(parsed.primitives.length, 22);

    const mainShell = parsed.primitives.find(
      (p) => p.nodeName === 'e34-body-17' && p.materialName === 'body-white',
    );
    assert.ok(mainShell, 'Main E34 body shell primitive should exist');
    assert.equal(mainShell.vertexCount, 5757);
    assert.ok(mainShell.normals && mainShell.uvs && mainShell.indices);
    assert.equal(mainShell.indices.length, 16413);

    const hood = parsed.primitives.find((p) => p.nodeName === 'e34-body-23');
    assert.ok(hood, 'Separate hood mesh should exist for carbon hood & damage');
    const glass = parsed.primitives.filter(
      (p) => p.nodeName === 'e34-body-18' || p.nodeName === 'e34-body-19',
    );
    assert.equal(glass.length, 2, 'Separate windshield & side glass meshes should exist');

    // Verify expected E34 body proportions (length ~5.53, width ~2.20, height ~1.47 in source units)
    const len = parsed.bounds.max[0] - parsed.bounds.min[0];
    const height = parsed.bounds.max[1] - parsed.bounds.min[1];
    const width = parsed.bounds.max[2] - parsed.bounds.min[2];
    assert.ok(len > 5.4 && len < 5.7, `Unexpected body length: ${len}`);
    assert.ok(height > 1.4 && height < 1.55, `Unexpected body height: ${height}`);
    assert.ok(width > 2.15 && width < 2.25, `Unexpected body width: ${width}`);
  });

  it('parses public/models/e34/e34-wheel.glb cleanly with wheel geometry and PNG texture', () => {
    const wheelPath = path.resolve(process.cwd(), 'public/models/e34/e34-wheel.glb');
    const bytes = fs.readFileSync(wheelPath);
    const parsed = parseGlb(bytes);

    assert.equal(parsed.images.length, 1);
    assert.equal(parsed.images[0].bytes[0], 0x89);
    assert.equal(parsed.primitives.length, 1);
    const wheel = parsed.primitives[0];
    assert.equal(wheel.vertexCount, 285);
    assert.ok(wheel.positions.length === 285 * 3);
    assert.ok(wheel.uvs && wheel.normals && wheel.indices);

    const radius = (parsed.bounds.max[0] - parsed.bounds.min[0]) * 0.5;
    assert.ok(radius > 0.34 && radius < 0.36, `Unexpected wheel radius: ${radius}`);
  });

  it('throws on invalid GLB header', () => {
    assert.throws(() => parseGlb(new Uint8Array(32)), /Invalid GLB header/);
  });
});
