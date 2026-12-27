import { parseGlb, type ParsedGlb, type GlbBounds } from './glbParser.ts';
import {
  WORLD_MODEL_CATALOG,
  WORLD_MODEL_BY_ID,
  CITY_VISUAL_PROFILES,
  getCityProfile,
  selectCityBuilding,
  ensureRoadClearance,
  classifyWorldGlbMaterial,
  winterizeBaseColor,
  type WorldModelSpec,
  type WorldMaterialRoleId,
} from './worldModelCatalog.ts';

export interface NormalizedWorldPrimitive {
  role: WorldMaterialRoleId;
  materialName: string;
  baseColor: [number, number, number];
  baseColorTextureIndex: number | null;
  positions: Float32Array;
  normals: Float32Array;
  uvs: Float32Array | null;
  indices: Uint16Array | Uint32Array | null;
  triangleCount: number;
}

export interface LoadedWorldModel {
  spec: WorldModelSpec;
  primitives: NormalizedWorldPrimitive[];
  imageCanvases: (HTMLCanvasElement | null)[];
  /** Real-world normalized dimensions in meters [widthX, heightY, depthZ] after bottom-center pivot normalization */
  size: [number, number, number];
  totalTriangles: number;
  bounds: GlbBounds;
}

export interface WorldModelsWindowBridge {
  catalog: typeof WORLD_MODEL_CATALOG;
  byId: typeof WORLD_MODEL_BY_ID;
  cityProfiles: typeof CITY_VISUAL_PROFILES;
  getCityProfile: typeof getCityProfile;
  selectCityBuilding: typeof selectCityBuilding;
  ensureRoadClearance: typeof ensureRoadClearance;
  getModel: (id: string) => LoadedWorldModel | null;
  onModelReady: (cb: (id: string, model: LoadedWorldModel) => void) => () => void;
  getStats: () => {
    total: number;
    loaded: number;
    failed: number;
    loadedIds: string[];
  };
}

declare global {
  interface Window {
    __D95_WORLD_MODELS__?: WorldModelsWindowBridge;
  }
}

function computeFlatNormals(positions: Float32Array, indices: Uint16Array | Uint32Array | null): Float32Array {
  const normals = new Float32Array(positions.length);
  const triCount = indices ? Math.floor(indices.length / 3) : Math.floor(positions.length / 9);
  for (let t = 0; t < triCount; t++) {
    const i0 = indices ? indices[t * 3] : t * 3;
    const i1 = indices ? indices[t * 3 + 1] : t * 3 + 1;
    const i2 = indices ? indices[t * 3 + 2] : t * 3 + 2;
    const ax = positions[i0 * 3], ay = positions[i0 * 3 + 1], az = positions[i0 * 3 + 2];
    const bx = positions[i1 * 3] - ax, by = positions[i1 * 3 + 1] - ay, bz = positions[i1 * 3 + 2] - az;
    const cx = positions[i2 * 3] - ax, cy = positions[i2 * 3 + 1] - ay, cz = positions[i2 * 3 + 2] - az;
    let nx = by * cz - bz * cy;
    let ny = bz * cx - bx * cz;
    let nz = bx * cy - by * cx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;
    for (const idx of [i0, i1, i2]) {
      normals[idx * 3] += nx;
      normals[idx * 3 + 1] += ny;
      normals[idx * 3 + 2] += nz;
    }
  }
  for (let i = 0; i < normals.length; i += 3) {
    const len = Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1;
    normals[i] /= len;
    normals[i + 1] /= len;
    normals[i + 2] /= len;
  }
  return normals;
}

function cropPrimitiveByXZBounds(
  prim: ParsedGlb['primitives'][number],
  crop: { minX: number; maxX: number; minZ: number; maxZ: number },
): ParsedGlb['primitives'][number] | null {
  const srcPos = prim.positions;
  const srcNor = prim.normals && prim.normals.length === srcPos.length ? prim.normals : null;
  const srcUv = prim.uvs && prim.uvs.length === (srcPos.length / 3) * 2 ? prim.uvs : null;
  const srcIdx = prim.indices;
  const triCount = srcIdx ? Math.floor(srcIdx.length / 3) : Math.floor(srcPos.length / 9);

  const oldToNew = new Map<number, number>();
  const keptPos: number[] = [];
  const keptNor: number[] = [];
  const keptUv: number[] = [];
  const keptIdx: number[] = [];

  const addVert = (oldIdx: number): number => {
    const existing = oldToNew.get(oldIdx);
    if (existing !== undefined) return existing;
    const newIdx = keptPos.length / 3;
    oldToNew.set(oldIdx, newIdx);
    keptPos.push(srcPos[oldIdx * 3], srcPos[oldIdx * 3 + 1], srcPos[oldIdx * 3 + 2]);
    if (srcNor) keptNor.push(srcNor[oldIdx * 3], srcNor[oldIdx * 3 + 1], srcNor[oldIdx * 3 + 2]);
    if (srcUv) keptUv.push(srcUv[oldIdx * 2], srcUv[oldIdx * 2 + 1]);
    return newIdx;
  };

  for (let t = 0; t < triCount; t++) {
    const i0 = srcIdx ? srcIdx[t * 3] : t * 3;
    const i1 = srcIdx ? srcIdx[t * 3 + 1] : t * 3 + 1;
    const i2 = srcIdx ? srcIdx[t * 3 + 2] : t * 3 + 2;
    const cx = (srcPos[i0 * 3] + srcPos[i1 * 3] + srcPos[i2 * 3]) / 3;
    const cz = (srcPos[i0 * 3 + 2] + srcPos[i1 * 3 + 2] + srcPos[i2 * 3 + 2]) / 3;
    if (cx < crop.minX || cx > crop.maxX || cz < crop.minZ || cz > crop.maxZ) continue;
    keptIdx.push(addVert(i0), addVert(i1), addVert(i2));
  }

  if (keptIdx.length === 0) return null;
  const vertCount = keptPos.length / 3;
  return {
    ...prim,
    positions: new Float32Array(keptPos),
    normals: srcNor ? new Float32Array(keptNor) : null,
    uvs: srcUv ? new Float32Array(keptUv) : null,
    indices: vertCount > 65535 ? new Uint32Array(keptIdx) : new Uint16Array(keptIdx),
  };
}

/**
 * Normalizes a parsed GLB to bottom-center pivot (minY = 0, center X/Z = 0)
 * scaled to its real-world targetHeight in meters, with winterized material roles.
 * Also merges non-textured primitives sharing the same (role, winterized color bucket)
 * to keep WebGL draw calls ultra-low on mobile GPUs!
 */
export function normalizeParsedWorldGlb(
  spec: WorldModelSpec,
  parsed: ParsedGlb,
  imageCanvases: (HTMLCanvasElement | null)[],
): LoadedWorldModel {
  let activePrimitives = parsed.primitives;
  let b = parsed.bounds;

  if (spec.cropBounds) {
    const cropped: ParsedGlb['primitives'][number][] = [];
    const min: [number, number, number] = [Infinity, Infinity, Infinity];
    const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
    for (const prim of parsed.primitives) {
      const cPrim = cropPrimitiveByXZBounds(prim, spec.cropBounds);
      if (!cPrim) continue;
      cropped.push(cPrim);
      const pos = cPrim.positions;
      for (let i = 0; i < pos.length; i += 3) {
        if (pos[i] < min[0]) min[0] = pos[i];
        if (pos[i] > max[0]) max[0] = pos[i];
        if (pos[i + 1] < min[1]) min[1] = pos[i + 1];
        if (pos[i + 1] > max[1]) max[1] = pos[i + 1];
        if (pos[i + 2] < min[2]) min[2] = pos[i + 2];
        if (pos[i + 2] > max[2]) max[2] = pos[i + 2];
      }
    }
    if (cropped.length > 0 && Number.isFinite(min[0])) {
      activePrimitives = cropped;
      b = { min, max };
    }
  }

  const rawW = Math.max(1e-4, b.max[0] - b.min[0]);
  const rawH = Math.max(1e-4, b.max[1] - b.min[1]);
  const rawD = Math.max(1e-4, b.max[2] - b.min[2]);
  const cx = (b.min[0] + b.max[0]) * 0.5;
  const minY = b.min[1];
  const cz = (b.min[2] + b.max[2]) * 0.5;

  const baseScale = spec.targetHeight / rawH;
  const sx = baseScale * (spec.xzStretch?.[0] ?? 1);
  const sy = baseScale;
  const sz = baseScale * (spec.xzStretch?.[1] ?? 1);

  const yaw = spec.yawOffset ?? 0;
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);

  // Group compatible primitives by role + textureIndex + quantized color to reduce draw calls
  interface Bucket {
    role: WorldMaterialRoleId;
    materialName: string;
    baseColor: [number, number, number];
    texIdx: number | null;
    posParts: Float32Array[];
    norParts: Float32Array[];
    uvParts: (Float32Array | null)[];
    idxParts: (Uint16Array | Uint32Array | null)[];
    vCounts: number[];
  }
  const buckets = new Map<string, Bucket>();
  let totalTriangles = 0;

  for (const prim of activePrimitives) {
    const role = classifyWorldGlbMaterial(spec.id, spec.category, prim.materialName, prim.baseColorFactor);
    if (role === -1) continue;

    const winterCol = winterizeBaseColor(role, prim.baseColorFactor);
    const vCount = prim.positions.length / 3;
    const pos = new Float32Array(prim.positions.length);
    for (let i = 0; i < prim.positions.length; i += 3) {
      const lx = (prim.positions[i] - cx) * sx;
      const ly = (prim.positions[i + 1] - minY) * sy;
      const lz = (prim.positions[i + 2] - cz) * sz;
      pos[i] = lx * cosY + lz * sinY;
      pos[i + 1] = ly;
      pos[i + 2] = -lx * sinY + lz * cosY;
    }

    let nor: Float32Array;
    if (prim.normals && prim.normals.length === prim.positions.length) {
      nor = new Float32Array(prim.normals.length);
      for (let i = 0; i < prim.normals.length; i += 3) {
        const nx = prim.normals[i] / sx;
        const ny = prim.normals[i + 1] / sy;
        const nz = prim.normals[i + 2] / sz;
        const rx = nx * cosY + nz * sinY;
        const rz = -nx * sinY + nz * cosY;
        const len = Math.hypot(rx, ny, rz) || 1;
        nor[i] = rx / len;
        nor[i + 1] = ny / len;
        nor[i + 2] = rz / len;
      }
    } else {
      nor = computeFlatNormals(pos, prim.indices);
    }

    const triCount = prim.indices ? Math.floor(prim.indices.length / 3) : Math.floor(vCount / 3);
    totalTriangles += triCount;

    const texIdx = prim.baseColorTextureIndex;
    const key = texIdx !== null
      ? `tex:${role}:${texIdx}`
      : `col:${role}:${Math.round(winterCol[0] * 10)}:${Math.round(winterCol[1] * 10)}:${Math.round(winterCol[2] * 10)}`;

    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = {
        role,
        materialName: prim.materialName,
        baseColor: winterCol,
        texIdx,
        posParts: [],
        norParts: [],
        uvParts: [],
        idxParts: [],
        vCounts: [],
      };
      buckets.set(key, bucket);
    }
    bucket.posParts.push(pos);
    bucket.norParts.push(nor);
    bucket.uvParts.push(prim.uvs);
    bucket.idxParts.push(prim.indices);
    bucket.vCounts.push(vCount);
  }

  const primitives: NormalizedWorldPrimitive[] = [];
  for (const bk of buckets.values()) {
    const totalVerts = bk.vCounts.reduce((a, c) => a + c, 0);
    const mergedPos = new Float32Array(totalVerts * 3);
    const mergedNor = new Float32Array(totalVerts * 3);
    const hasAllUvs = bk.uvParts.every((u) => u !== null);
    const mergedUv = hasAllUvs ? new Float32Array(totalVerts * 2) : null;

    // Build unified index buffer so indexed + non-indexed parts merge cleanly
    let totalIndices = 0;
    for (let k = 0; k < bk.posParts.length; k++) {
      totalIndices += bk.idxParts[k] ? bk.idxParts[k]!.length : bk.vCounts[k];
    }
    const useUint32 = totalVerts > 65535;
    const mergedIdx = useUint32 ? new Uint32Array(totalIndices) : new Uint16Array(totalIndices);

    let vOff = 0;
    let iOff = 0;
    for (let k = 0; k < bk.posParts.length; k++) {
      mergedPos.set(bk.posParts[k], vOff * 3);
      mergedNor.set(bk.norParts[k], vOff * 3);
      if (mergedUv && bk.uvParts[k]) {
        mergedUv.set(bk.uvParts[k]!, vOff * 2);
      }
      const srcIdx = bk.idxParts[k];
      if (srcIdx) {
        for (let j = 0; j < srcIdx.length; j++) {
          mergedIdx[iOff++] = srcIdx[j] + vOff;
        }
      } else {
        for (let j = 0; j < bk.vCounts[k]; j++) {
          mergedIdx[iOff++] = vOff + j;
        }
      }
      vOff += bk.vCounts[k];
    }

    primitives.push({
      role: bk.role,
      materialName: bk.materialName,
      baseColor: bk.baseColor,
      baseColorTextureIndex: bk.texIdx,
      positions: mergedPos,
      normals: mergedNor,
      uvs: mergedUv,
      indices: mergedIdx,
      triangleCount: Math.floor(totalIndices / 3),
    });
  }

  const outW = Math.abs(rawW * sx * cosY) + Math.abs(rawD * sz * sinY);
  const outD = Math.abs(rawW * sx * sinY) + Math.abs(rawD * sz * cosY);
  const outH = rawH * sy;

  return {
    spec,
    primitives,
    imageCanvases,
    size: [outW, outH, outD],
    totalTriangles,
    bounds: {
      min: [-outW * 0.5, 0, -outD * 0.5],
      max: [outW * 0.5, outH, outD * 0.5],
    },
  };
}

async function decodeGlbImages(parsed: ParsedGlb): Promise<(HTMLCanvasElement | null)[]> {
  if (!parsed.images.length || typeof document === 'undefined') return [];
  const out: (HTMLCanvasElement | null)[] = new Array(parsed.images.length).fill(null);
  await Promise.all(
    parsed.images.map(async (img, idx) => {
      try {
        const blob = new Blob(
          [img.bytes.buffer.slice(img.bytes.byteOffset, img.bytes.byteOffset + img.bytes.byteLength) as ArrayBuffer],
          { type: img.mimeType || 'image/jpeg' },
        );
        if (typeof createImageBitmap === 'function') {
          const bmp = await createImageBitmap(blob);
          try {
            const w = Math.min(1024, bmp.width || 256);
            const h = Math.min(1024, bmp.height || 256);
            const cv = document.createElement('canvas');
            cv.width = w;
            cv.height = h;
            cv.getContext('2d')!.drawImage(bmp, 0, 0, w, h);
            out[idx] = cv;
          } finally {
            bmp.close();
          }
        }
      } catch {
        out[idx] = null;
      }
    }),
  );
  return out;
}

const PRIORITY_TIER_1 = new Set([
  'soviet_1lg600a', 'soviet_1lg_tower', 'soviet_1lg_5floor', 'soviet_khrushchevka', 'soviet_panel_big', 'soviet_brick_garage',
  'soviet_bus_stop', 'soviet_payphone', 'soviet_fence_po2',
  'pine_snow_1', 'pine_snow_2', 'birch_snow', 'birch_dead_snow', 'bush_snow', 'rock_snow', 'tree_stump',
  'panel_9floor', 'panel_5floor', 'panel_block', 'panel_courtyard', 'village_wood', 'village_gable', 'garage_box',
  'bus_stop', 'kiosk', 'streetlight_single', 'power_pole', 'shop_market',
]);

const PRIORITY_TIER_2 = new Set([
  'brick_6floor', 'brick_3floor', 'village_dacha', 'factory_hall', 'warehouse_metal',
  'boiler_plant', 'substation', 'cafe_roadside', 'gas_station', 'rail_station', 'port_depot',
]);

export function installWorldModelLoader(): WorldModelsWindowBridge {
  if (typeof window === 'undefined') {
    return {
      catalog: WORLD_MODEL_CATALOG,
      byId: WORLD_MODEL_BY_ID,
      cityProfiles: CITY_VISUAL_PROFILES,
      getCityProfile,
      selectCityBuilding,
      ensureRoadClearance,
      getModel: () => null,
      onModelReady: () => () => {},
      getStats: () => ({ total: WORLD_MODEL_CATALOG.length, loaded: 0, failed: 0, loadedIds: [] }),
    };
  }
  if (window.__D95_WORLD_MODELS__) return window.__D95_WORLD_MODELS__;

  // World scenery/building/vegetation/prop GLBs (traffic GLBs are loaded via worldStockAssets)
  const worldSpecs = WORLD_MODEL_CATALOG.filter((s) => s.category !== 'traffic');
  const loaded = new Map<string, LoadedWorldModel>();
  const listeners = new Set<(id: string, model: LoadedWorldModel) => void>();
  const rawUrlCache = new Map<string, Promise<{ parsed: ParsedGlb; canvases: (HTMLCanvasElement | null)[] }>>();
  let failedCount = 0;

  const fetchParsedUrl = (url: string) => {
    let p = rawUrlCache.get(url);
    if (!p) {
      p = (async () => {
        const resp = await fetch(url);
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const parsed = parseGlb(await resp.arrayBuffer());
        const canvases = await decodeGlbImages(parsed);
        return { parsed, canvases };
      })();
      rawUrlCache.set(url, p);
    }
    return p;
  };

  const loadOne = async (spec: WorldModelSpec): Promise<void> => {
    try {
      const { parsed, canvases } = await fetchParsedUrl(spec.url);
      const model = normalizeParsedWorldGlb(spec, parsed, canvases);
      loaded.set(spec.id, model);
      for (const cb of listeners) {
        try { cb(spec.id, model); } catch {}
      }
    } catch (err) {
      failedCount++;
      console.warn(`[DECEMBER 95] World GLB ${spec.id} load fallback:`, err);
    }
  };

  // Stream in 3 progressive tiers with bounded concurrency (6 concurrent fetches)
  const tier1 = worldSpecs.filter((s) => PRIORITY_TIER_1.has(s.id));
  const tier2 = worldSpecs.filter((s) => PRIORITY_TIER_2.has(s.id));
  const tier3 = worldSpecs.filter((s) => !PRIORITY_TIER_1.has(s.id) && !PRIORITY_TIER_2.has(s.id));

  const runBatch = async (specs: WorldModelSpec[], concurrency = 6) => {
    let idx = 0;
    const worker = async () => {
      while (idx < specs.length) {
        const s = specs[idx++];
        await loadOne(s);
      }
    };
    await Promise.all(Array.from({ length: Math.min(concurrency, specs.length) }, worker));
  };

  void (async () => {
    await runBatch(tier1, 6);
    await runBatch(tier2, 5);
    await runBatch(tier3, 4);
  })();

  const bridge: WorldModelsWindowBridge = {
    catalog: WORLD_MODEL_CATALOG,
    byId: WORLD_MODEL_BY_ID,
    cityProfiles: CITY_VISUAL_PROFILES,
    getCityProfile,
    selectCityBuilding,
    ensureRoadClearance,
    getModel: (id) => loaded.get(id) ?? null,
    onModelReady: (cb) => {
      listeners.add(cb);
      return () => { listeners.delete(cb); };
    },
    getStats: () => ({
      total: worldSpecs.length,
      loaded: loaded.size,
      failed: failedCount,
      loadedIds: Array.from(loaded.keys()),
    }),
  };

  window.__D95_WORLD_MODELS__ = bridge;
  return bridge;
}
