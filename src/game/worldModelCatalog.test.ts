import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parseGlb } from './glbParser.ts';
import {
  WORLD_MODEL_CATALOG,
  WORLD_MODEL_BY_ID,
  CITY_VISUAL_PROFILES,
  getCityProfile,
  selectCityBuilding,
  ensureRoadClearance,
  classifyWorldGlbMaterial,
  winterizeBaseColor,
} from './worldModelCatalog.ts';
import { classifyTrafficMaterial } from './worldStockAssets.ts';

const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
const ALLOWED_LICENSES = new Set(['CC0 1.0', 'CC BY 4.0', 'CC BY-SA 4.0']);

test('every v2.9 catalog GLB (46 CC0 + 15 authentic Soviet CC-BY/CC-BY-SA = 61 unique GLBs, 63 variants) exists on disk and parses cleanly', () => {
  assert.equal(WORLD_MODEL_CATALOG.length, 63, 'Expected 63 catalog entries (61 unique GLB files + 2 cropped Leningrad 1LG-600A variants)');
  assert.equal(new Set(WORLD_MODEL_CATALOG.map((s) => s.url)).size, 61, 'Expected 61 unique GLB files on disk');
  const seenIds = new Set<string>();

  for (const spec of WORLD_MODEL_CATALOG) {
    assert.ok(!seenIds.has(spec.id), `Duplicate model id: ${spec.id}`);
    seenIds.add(spec.id);
    assert.equal(WORLD_MODEL_BY_ID[spec.id], spec);
    assert.ok(ALLOWED_LICENSES.has(spec.license), `Unexpected license ${spec.license} for ${spec.id}`);
    assert.ok(spec.sourceUrl.startsWith('https://'), `Missing sourceUrl for ${spec.id}`);

    const absPath = path.join(PUBLIC_DIR, spec.url.replace(/^\//, ''));
    assert.ok(fs.existsSync(absPath), `Missing GLB file on disk: ${absPath}`);
    const stat = fs.statSync(absPath);
    assert.ok(stat.size > 2048 && stat.size < 2_200_000, `${spec.id} file size out of range: ${stat.size}`);

    const buf = fs.readFileSync(absPath);
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    const parsed = parseGlb(ab);
    assert.ok(parsed.primitives.length > 0, `${spec.id} has no primitives`);

    let tris = 0;
    for (const pr of parsed.primitives) {
      tris += pr.indices ? pr.indices.length / 3 : pr.positions.length / 9;
    }
    const maxTris = spec.category === 'traffic' ? 28000 : 12000;
    assert.ok(tris >= 20 && tris <= maxTris, `${spec.id} triangle count ${tris} outside [20, ${maxTris}]`);
    const h = parsed.bounds.max[1] - parsed.bounds.min[1];
    assert.ok(h > 0.01, `${spec.id} has degenerate height ${h}`);
  }
});

test('all 9 new Poly Haven CC0 environment PBR textures exist on disk as valid JPEGs', () => {
  const expectedFiles = [
    'asphalt_snow_diff.jpg',
    'asphalt_snow_nor.jpg',
    'brick_old_diff.jpg',
    'brick_old_nor.jpg',
    'corrugated_metal_diff.jpg',
    'corrugated_metal_nor.jpg',
    'slate_roof_diff.jpg',
    'plaster_facade_diff.jpg',
    'slush_mud_diff.jpg',
  ];
  for (const fname of expectedFiles) {
    const absPath = path.join(PUBLIC_DIR, 'textures', 'environment', fname);
    assert.ok(fs.existsSync(absPath), `Missing environment texture: ${absPath}`);
    const head = fs.readFileSync(absPath).subarray(0, 3);
    assert.equal(head[0], 0xff, `${fname} missing JPEG SOI 0xFF`);
    assert.equal(head[1], 0xd8, `${fname} missing JPEG SOI 0xD8`);
  }
});

test('5-city visual profiles define distinct landmarks and valid catalog building IDs', () => {
  assert.equal(CITY_VISUAL_PROFILES.length, 5);
  const landmarks = new Set<string>();
  for (let i = 0; i < 5; i++) {
    const p = getCityProfile(i);
    assert.equal(p.cityIndex, i);
    landmarks.add(p.landmarkBuilding);
    assert.ok(WORLD_MODEL_BY_ID[p.landmarkBuilding], `Unknown landmark ${p.landmarkBuilding}`);
    for (const id of [...p.primaryBuildings, ...p.industrialBuildings, ...p.streetProps]) {
      assert.ok(WORLD_MODEL_BY_ID[id], `Unknown catalog ID ${id} in city ${p.name}`);
    }
    const picked = selectCityBuilding(i, 'town', 1, 0.42);
    assert.ok(WORLD_MODEL_BY_ID[picked], `selectCityBuilding returned unknown id ${picked}`);
  }
  assert.equal(landmarks.size, 5, 'Each of the 5 cities should have a unique landmark');
  assert.equal(getCityProfile(0).landmarkBuilding, 'soviet_1lg600a');
  assert.equal(getCityProfile(undefined).name, 'Невск');
  assert.equal(getCityProfile(-1).name, 'Приморск');
});

test('ensureRoadClearance guarantees buildings and props never encroach on the road surface', () => {
  const roadHalf = 4.6;
  const offRight = ensureRoadClearance(1, 5.0, roadHalf, 6.0, 3.2);
  assert.ok(offRight >= roadHalf + 3.2 + 6.0, `Expected >= 13.8, got ${offRight}`);

  const offLeft = ensureRoadClearance(-1, -4.0, roadHalf, 5.0, 3.0);
  assert.ok(offLeft <= -(roadHalf + 3.0 + 5.0), `Expected <= -12.6, got ${offLeft}`);
});

test('classifyWorldGlbMaterial handles CC0 & authentic Soviet CC-BY/CC-BY-SA models accurately', () => {
  assert.equal(classifyWorldGlbMaterial('bus_stop', 'environment', 'flor_rosa', [1, 0, 0.5, 1]), -1);
  assert.equal(classifyWorldGlbMaterial('panel_9floor', 'buildings', 'grama', [0.2, 0.8, 0.2, 1]), 7);
  assert.equal(classifyWorldGlbMaterial('panel_9floor', 'buildings', 'vidro_escuro', [0.1, 0.2, 0.3, 1]), 5);
  assert.equal(classifyWorldGlbMaterial('soviet_khrushchevka', 'buildings', 'Glass', [0.8, 0.8, 0.8, 1]), 5);
  assert.equal(classifyWorldGlbMaterial('soviet_khrushchevka', 'buildings', 'Roof', [0, 0, 0, 1]), 2);
  assert.equal(classifyWorldGlbMaterial('soviet_bus_stop', 'environment', 'seat', [1, 1, 1, 1]), 3);
  assert.equal(classifyWorldGlbMaterial('soviet_brick_garage', 'buildings', '01.004', [1, 1, 1, 1]), 1);
  assert.equal(classifyWorldGlbMaterial('soviet_fence_po2', 'environment', 'BarikatDuvar', [1, 1, 1, 1]), 0);
  assert.equal(classifyWorldGlbMaterial('birch_snow', 'vegetation', 'White', [0.9, 0.9, 0.9, 1]), 8);
  assert.equal(classifyWorldGlbMaterial('pine_snow_1', 'vegetation', 'Snow', [0.9, 0.95, 1, 1]), 7);
  assert.equal(classifyWorldGlbMaterial('pine_snow_1', 'vegetation', 'Green', [0.1, 0.6, 0.2, 1]), 6);
  assert.equal(classifyWorldGlbMaterial('metal_barrel', 'props', 'Barrel_01', [0.5, 0.5, 0.5, 1]), 4);
});

test('classifyTrafficMaterial handles all 8 new Soviet/90s traffic GLBs accurately', () => {
  assert.equal(classifyTrafficMaterial('gaz24_volga', '', 'Window'), 'glass');
  assert.equal(classifyTrafficMaterial('gaz24_volga', '', 'Light'), 'headlight');
  assert.equal(classifyTrafficMaterial('gaz24_volga', '', 'Lighht'), 'taillight');
  assert.equal(classifyTrafficMaterial('vaz2101_kopeika', '', 'material'), 'paint');
  assert.equal(classifyTrafficMaterial('vaz2101_kopeika', '', '.004'), 'headlight');
  assert.equal(classifyTrafficMaterial('vaz2101_kopeika', '', '.005'), 'taillight');
  assert.equal(classifyTrafficMaterial('vaz2121_niva', '', '.001'), 'paint');
  assert.equal(classifyTrafficMaterial('vaz2121_niva', '', '.004'), 'glass');
  assert.equal(classifyTrafficMaterial('uaz469', '', 'GreenUaz'), 'paint');
  assert.equal(classifyTrafficMaterial('uaz469', '', 'CannonWood'), 'hidden');
  assert.equal(classifyTrafficMaterial('paz3205', '', '.001'), 'glass');
  assert.equal(classifyTrafficMaterial('paz3205', '', '.005'), 'headlight');
  assert.equal(classifyTrafficMaterial('kamaz5320', '', '.006'), 'headlight');
  assert.equal(classifyTrafficMaterial('kamaz5320', '', '.023'), 'taillight');
  assert.equal(classifyTrafficMaterial('vw_golf2', '', 'floor'), 'hidden');
  assert.equal(classifyTrafficMaterial('vw_golf2', '', 'golf'), 'texturedBody');
});

test('winterizeBaseColor keeps snow bright-cool and desaturates overly vibrant stock materials', () => {
  const snow = winterizeBaseColor(7, [0.1, 0.9, 0.1, 1]);
  assert.ok(snow[2] > snow[0] && snow[0] > 0.8, 'Snow should be crisp cool winter white');

  const neonFacade = winterizeBaseColor(0, [1.0, 0.0, 0.0, 1.0]);
  assert.ok(neonFacade[0] - neonFacade[1] < 0.45, 'Bright red facade should be desaturated for 1995 winter night');
});

test('normalizeParsedWorldGlb crops soviet_1lg600a into a single massive 9-story block and keeps all active Soviet buildings wide and undistorted', async () => {
  const { normalizeParsedWorldGlb } = await import('./worldModelLoader.ts');
  const loadNorm = (id: string) => {
    const spec = WORLD_MODEL_BY_ID[id];
    const absPath = path.join(PUBLIC_DIR, spec.url.replace(/^\//, ''));
    const buf = fs.readFileSync(absPath);
    const parsed = parseGlb(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
    return normalizeParsedWorldGlb(spec, parsed, []);
  };

  const b1lg = loadNorm('soviet_1lg600a');
  assert.ok(b1lg.totalTriangles >= 24 && b1lg.totalTriangles < 500, `Expected cropped single building tris in [24, 500), got ${b1lg.totalTriangles}`);
  assert.ok(b1lg.size[0] >= 28 && b1lg.size[0] <= 36, `1LG-600A length ${b1lg.size[0]}m out of range`);
  assert.ok(b1lg.size[1] >= 27 && b1lg.size[1] <= 30, `1LG-600A height ${b1lg.size[1]}m out of range`);
  assert.ok(b1lg.size[2] >= 13 && b1lg.size[2] <= 17, `1LG-600A depth ${b1lg.size[2]}m out of range`);

  const tower = loadNorm('soviet_1lg_tower');
  assert.ok(tower.totalTriangles >= 40 && tower.totalTriangles < 500, `1LG tower tris ${tower.totalTriangles} out of range`);
  assert.ok(tower.size[0] >= 16 && tower.size[1] >= 37 && tower.size[2] >= 16, `1LG tower size out of range: ${tower.size.join('x')}`);

  const block5 = loadNorm('soviet_1lg_5floor');
  assert.ok(block5.totalTriangles >= 40 && block5.totalTriangles < 500, `1LG 5-floor tris ${block5.totalTriangles} out of range`);
  assert.ok(block5.size[0] >= 42 && block5.size[1] >= 15 && block5.size[2] >= 14, `1LG 5-floor size out of range: ${block5.size.join('x')}`);

  const khrush = loadNorm('soviet_khrushchevka');
  assert.ok(khrush.size[0] >= 38 && khrush.size[2] >= 18, `Khrushchevka size too narrow: ${khrush.size.join('x')}`);

  const panelBig = loadNorm('soviet_panel_big');
  assert.ok(panelBig.size[0] >= 40 && panelBig.size[2] >= 15, `soviet_panel_big size too narrow: ${panelBig.size.join('x')}`);

  const garage = loadNorm('soviet_brick_garage');
  assert.ok(garage.size[0] >= 28 && garage.size[2] >= 6.5, `soviet_brick_garage size too narrow: ${garage.size.join('x')}`);

  assert.equal(classifyWorldGlbMaterial('factory_hall', 'buildings', 'folha', [0.1, 0.7, 0.1, 1]), -1);
});

