import { parseGlb, type ParsedGlb } from './glbParser.ts';
import { detectSoftwareWebGL } from './e34TextureEnhancer.ts';

export type TrafficMaterialRole =
  | 'paint'
  | 'glass'
  | 'headlight'
  | 'taillight'
  | 'amber'
  | 'chrome'
  | 'rubber'
  | 'dark'
  | 'plate'
  | 'lightbar'
  | 'texturedBody'
  | 'texturedWheel'
  | 'hidden';

export interface TrafficCarAsset {
  id: 'vaz2107' | 'vaz2109' | 'vaz2109-dps';
  glb: ParsedGlb;
  imageBitmaps: (HTMLCanvasElement | null)[];
  scale: [number, number, number];
  rotationY: number;
  offsetY: number;
}

export interface WorldStockTextures {
  asphaltDiff: HTMLCanvasElement;
  asphaltNor: HTMLCanvasElement;
  snowDiff: HTMLCanvasElement;
  snowNor: HTMLCanvasElement;
  facadeDiff: HTMLCanvasElement;
  concreteDiff: HTMLCanvasElement;
  metalDiff: HTMLCanvasElement;
  woodDiff: HTMLCanvasElement;
  cliffDiff: HTMLCanvasElement;
}

export interface WorldStockAssetBundle {
  textures: WorldStockTextures;
  traffic: {
    vaz2107: TrafficCarAsset;
    vaz2109: TrafficCarAsset;
    dps: TrafficCarAsset;
  };
  isSoftwareGl: boolean;
  classifyTrafficMaterial: typeof classifyTrafficMaterial;
}

/**
 * Maps raw GLB material & node names from our 1990s Soviet traffic GLBs
 * into semantic DECEMBER '95 rendering roles so every traffic vehicle matches
 * the BMW E34 clearcoat, glass, and lighting aesthetic.
 */
export function classifyTrafficMaterial(
  carId: 'vaz2107' | 'vaz2109' | 'vaz2109-dps',
  _nodeName: string,
  materialName: string,
): TrafficMaterialRole {
  const m = materialName.toLowerCase();

  if (carId === 'vaz2107') {
    if (m.includes('window') || m.includes('transparent')) return 'glass';
    if (m.includes('carbody') || m.includes('details')) return 'texturedBody';
    if (m.includes('bottom')) return 'texturedWheel';
    if (m.includes('interior')) return 'dark';
    return 'texturedBody';
  }

  // vaz2109 & vaz2109-dps
  if (m.includes('taxycap')) return 'hidden';
  if (m.includes('flashlight')) return 'lightbar';
  if (m.includes('whell') || m.includes('wheel')) return 'texturedWheel';
  if (m.includes('cleaner')) return 'dark';
  if (m.includes('mirror')) return 'chrome';
  return 'texturedBody';
}

/**
 * Returns the set of embedded GLB image indices actually referenced as baseColor
 * textures by visible (non-hidden) primitives, avoiding wasted decoding of unused
 * normal/roughness/hidden-mesh WebPs on startup.
 */
export function collectReferencedImageIndices(
  carId: 'vaz2107' | 'vaz2109' | 'vaz2109-dps',
  glb: ParsedGlb,
): Set<number> {
  const used = new Set<number>();
  for (const prim of glb.primitives) {
    if (prim.baseColorTextureIndex === null) continue;
    const role = classifyTrafficMaterial(carId, prim.nodeName || '', prim.materialName || '');
    if (role === 'hidden') continue;
    used.add(prim.baseColorTextureIndex);
  }
  return used;
}

/**
 * Pure color-grading helper that harmonizes raw daylight Poly Haven stock photos
 * into the cohesive December '95 northern winter twilight/night palette.
 */
export function gradeStockPixel(
  r: number,
  g: number,
  b: number,
  kind: 'asphalt' | 'snow' | 'concrete' | 'metal' | 'wood' | 'cliff',
): [number, number, number] {
  const luma = 0.299 * r + 0.587 * g + 0.114 * b;
  const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v));

  switch (kind) {
    case 'asphalt': {
      // Crisp cool-graphite northern tarmac with preserved crack contrast
      const c = (v: number) => (v - 115) * 1.18 + 96;
      const nr = c(r * 0.64 + luma * 0.36) * 0.94;
      const ng = c(g * 0.64 + luma * 0.36) * 0.98;
      const nb = c(b * 0.64 + luma * 0.36) * 1.07;
      return [clamp(nr), clamp(ng), clamp(nb)];
    }
    case 'snow': {
      // Crisp blue-white winter snowdrift with tactile relief preserved
      const c = (v: number) => (v - 180) * 1.15 + 216;
      return [clamp(c(r) * 0.94), clamp(c(g) * 0.98), clamp(c(b) * 1.05)];
    }
    case 'concrete': {
      // Cool weathered Soviet precast concrete panel tone
      const nr = (r * 0.55 + luma * 0.45) * 0.95;
      const ng = (g * 0.55 + luma * 0.45) * 0.98;
      const nb = (b * 0.55 + luma * 0.45) * 1.04;
      return [clamp(nr), clamp(ng), clamp(nb)];
    }
    case 'metal': {
      // Weathered galvanized steel & muted industrial rust (not loud orange)
      const nr = r * 0.58 + luma * 0.42;
      const ng = g * 0.58 + luma * 0.42;
      const nb = (b * 0.58 + luma * 0.42) * 1.04;
      return [clamp(nr * 1.06), clamp(ng * 1.06), clamp(nb * 1.08)];
    }
    case 'wood': {
      // Aged winter northern pine timber planks (rich dark desaturated umber)
      const nr = (r * 0.72 + luma * 0.28) * 1.02;
      const ng = (g * 0.72 + luma * 0.28) * 0.96;
      const nb = (b * 0.72 + luma * 0.28) * 0.92;
      return [clamp(nr), clamp(ng), clamp(nb)];
    }
    case 'cliff': {
      // Deep Karelia granite rock with cool blue-slate shadow
      const c = (v: number) => (v - 110) * 1.24 + 88;
      const nr = c(r * 0.50 + luma * 0.50) * 0.92;
      const ng = c(g * 0.50 + luma * 0.50) * 0.98;
      const nb = c(b * 0.50 + luma * 0.50) * 1.12;
      return [clamp(nr), clamp(ng), clamp(nb)];
    }
  }
}

const yieldMainThread = () => new Promise<void>((r) => setTimeout(r, 0));

async function loadImageUrl(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load stock texture: ${url}`));
    img.src = url;
  });
}

async function decodeBytesToCanvas(
  bytes: Uint8Array,
  mimeType: string,
  maxSize: number,
): Promise<HTMLCanvasElement> {
  const blob = new Blob(
    [bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer],
    { type: mimeType || 'image/png' },
  );
  if (typeof createImageBitmap === 'function') {
    const bmp = await createImageBitmap(blob);
    try {
      const scale = Math.min(1, maxSize / Math.max(bmp.width || 1, bmp.height || 1));
      const w = Math.max(16, Math.round((bmp.width || 256) * scale));
      const h = Math.max(16, Math.round((bmp.height || 256) * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(bmp, 0, 0, w, h);
      return canvas;
    } finally {
      bmp.close();
    }
  }
  const url = URL.createObjectURL(blob);
  try {
    const img = await loadImageUrl(url);
    const scale = Math.min(1, maxSize / Math.max(img.width || 1, img.height || 1));
    const w = Math.max(16, Math.round((img.width || 256) * scale));
    const h = Math.max(16, Math.round((img.height || 256) * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(img, 0, 0, w, h);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function renderGradedTexture(
  img: HTMLImageElement,
  size: number,
  kind: 'asphalt' | 'snow' | 'concrete' | 'metal' | 'wood' | 'cliff' | 'normal',
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, size, size);

  if (kind === 'normal') return canvas;

  const imgData = ctx.getImageData(0, 0, size, size);
  const d = imgData.data;
  const len = d.length;

  // Zero-allocation in-place December '95 color grading
  if (kind === 'asphalt') {
    for (let i = 0; i < len; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const l = 0.299 * r + 0.587 * g + 0.114 * b;
      const nr = ((r * 0.64 + l * 0.36 - 115) * 1.18 + 96) * 0.94;
      const ng = ((g * 0.64 + l * 0.36 - 115) * 1.18 + 96) * 0.98;
      const nb = ((b * 0.64 + l * 0.36 - 115) * 1.18 + 96) * 1.07;
      d[i] = nr < 0 ? 0 : nr > 255 ? 255 : (nr + 0.5) | 0;
      d[i + 1] = ng < 0 ? 0 : ng > 255 ? 255 : (ng + 0.5) | 0;
      d[i + 2] = nb < 0 ? 0 : nb > 255 ? 255 : (nb + 0.5) | 0;
    }
  } else if (kind === 'snow') {
    for (let i = 0; i < len; i += 4) {
      const nr = ((d[i] - 180) * 1.15 + 216) * 0.94;
      const ng = ((d[i + 1] - 180) * 1.15 + 216) * 0.98;
      const nb = ((d[i + 2] - 180) * 1.15 + 216) * 1.05;
      d[i] = nr < 0 ? 0 : nr > 255 ? 255 : (nr + 0.5) | 0;
      d[i + 1] = ng < 0 ? 0 : ng > 255 ? 255 : (ng + 0.5) | 0;
      d[i + 2] = nb < 0 ? 0 : nb > 255 ? 255 : (nb + 0.5) | 0;
    }
  } else if (kind === 'concrete') {
    for (let i = 0; i < len; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const l = 0.299 * r + 0.587 * g + 0.114 * b;
      const nr = (r * 0.55 + l * 0.45) * 0.95;
      const ng = (g * 0.55 + l * 0.45) * 0.98;
      const nb = (b * 0.55 + l * 0.45) * 1.04;
      d[i] = nr < 0 ? 0 : nr > 255 ? 255 : (nr + 0.5) | 0;
      d[i + 1] = ng < 0 ? 0 : ng > 255 ? 255 : (ng + 0.5) | 0;
      d[i + 2] = nb < 0 ? 0 : nb > 255 ? 255 : (nb + 0.5) | 0;
    }
  } else if (kind === 'metal') {
    for (let i = 0; i < len; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const l = 0.299 * r + 0.587 * g + 0.114 * b;
      const nr = (r * 0.58 + l * 0.42) * 1.06;
      const ng = (g * 0.58 + l * 0.42) * 1.06;
      const nb = (b * 0.58 + l * 0.42) * 1.1232;
      d[i] = nr < 0 ? 0 : nr > 255 ? 255 : (nr + 0.5) | 0;
      d[i + 1] = ng < 0 ? 0 : ng > 255 ? 255 : (ng + 0.5) | 0;
      d[i + 2] = nb < 0 ? 0 : nb > 255 ? 255 : (nb + 0.5) | 0;
    }
  } else if (kind === 'wood') {
    for (let i = 0; i < len; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const l = 0.299 * r + 0.587 * g + 0.114 * b;
      const nr = (r * 0.72 + l * 0.28) * 1.02;
      const ng = (g * 0.72 + l * 0.28) * 0.96;
      const nb = (b * 0.72 + l * 0.28) * 0.92;
      d[i] = nr < 0 ? 0 : nr > 255 ? 255 : (nr + 0.5) | 0;
      d[i + 1] = ng < 0 ? 0 : ng > 255 ? 255 : (ng + 0.5) | 0;
      d[i + 2] = nb < 0 ? 0 : nb > 255 ? 255 : (nb + 0.5) | 0;
    }
  } else if (kind === 'cliff') {
    for (let i = 0; i < len; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const l = 0.299 * r + 0.587 * g + 0.114 * b;
      const nr = ((r * 0.5 + l * 0.5 - 110) * 1.24 + 88) * 0.92;
      const ng = ((g * 0.5 + l * 0.5 - 110) * 1.24 + 88) * 0.98;
      const nb = ((b * 0.5 + l * 0.5 - 110) * 1.24 + 88) * 1.12;
      d[i] = nr < 0 ? 0 : nr > 255 ? 255 : (nr + 0.5) | 0;
      d[i + 1] = ng < 0 ? 0 : ng > 255 ? 255 : (ng + 0.5) | 0;
      d[i + 2] = nb < 0 ? 0 : nb > 255 ? 255 : (nb + 0.5) | 0;
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

/**
 * Composites real Poly Haven `concrete_panels` stock texture into the 1995 Soviet
 * panel-block apartment facade layout expected by the world shader (`facadeTex`).
 */
function buildSovietStockFacade(concreteCanvas: HTMLCanvasElement, size: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const s = size / 512;

  ctx.drawImage(concreteCanvas, 0, 0, size, size);

  ctx.strokeStyle = 'rgba(18, 24, 34, 0.58)';
  ctx.lineWidth = Math.max(2, Math.round(7 * s));
  ctx.strokeRect(2 * s, 2 * s, size - 4 * s, size - 4 * s);

  const jointGrad = ctx.createLinearGradient(0, 0, 0, 26 * s);
  jointGrad.addColorStop(0, 'rgba(15, 20, 30, 0.46)');
  jointGrad.addColorStop(1, 'rgba(15, 20, 30, 0)');
  ctx.fillStyle = jointGrad;
  ctx.fillRect(0, 0, size, 26 * s);

  ctx.fillStyle = 'rgba(14, 18, 26, 0.72)';
  ctx.fillRect(78 * s, 74 * s, 356 * s, 326 * s);

  ctx.fillStyle = '#dce6f4';
  ctx.fillRect(86 * s, 84 * s, 340 * s, 304 * s);

  ctx.strokeStyle = '#3b424c';
  ctx.lineWidth = Math.round(14 * s);
  ctx.strokeRect(93 * s, 91 * s, 326 * s, 290 * s);

  ctx.fillStyle = '#363d47';
  ctx.fillRect(249 * s, 84 * s, 14 * s, 304 * s);
  ctx.fillRect(86 * s, 178 * s, 340 * s, 12 * s);
  ctx.fillRect(334 * s, 84 * s, 10 * s, 96 * s);

  const sillGrad = ctx.createLinearGradient(0, 384 * s, 0, 412 * s);
  sillGrad.addColorStop(0, '#c8d6ea');
  sillGrad.addColorStop(0.55, '#687688');
  sillGrad.addColorStop(1, '#222a36');
  ctx.fillStyle = sillGrad;
  ctx.fillRect(74 * s, 384 * s, 364 * s, 26 * s);

  for (const sx of [84 * s, 412 * s]) {
    const rust = ctx.createLinearGradient(0, 408 * s, 0, 470 * s);
    rust.addColorStop(0, 'rgba(65, 42, 30, 0.42)');
    rust.addColorStop(1, 'rgba(65, 42, 30, 0)');
    ctx.fillStyle = rust;
    ctx.fillRect(sx - 8 * s, 408 * s, 16 * s, 62 * s);
  }

  return canvas;
}

async function loadWorldTexturesOnly(texSize: number): Promise<WorldStockTextures> {
  const [
    asphaltImg,
    asphaltNorImg,
    snowImg,
    snowNorImg,
    concreteImg,
    metalImg,
    woodImg,
    cliffImg,
  ] = await Promise.all([
    loadImageUrl('/textures/stock/asphalt_diff.jpg'),
    loadImageUrl('/textures/stock/asphalt_nor.jpg'),
    loadImageUrl('/textures/stock/snow_diff.jpg'),
    loadImageUrl('/textures/stock/snow_nor.jpg'),
    loadImageUrl('/textures/stock/concrete_diff.jpg'),
    loadImageUrl('/textures/stock/metal_diff.jpg'),
    loadImageUrl('/textures/stock/wood_diff.jpg'),
    loadImageUrl('/textures/stock/cliff_diff.jpg'),
  ]);

  const asphaltDiff = renderGradedTexture(asphaltImg, texSize, 'asphalt');
  const asphaltNor = renderGradedTexture(asphaltNorImg, texSize, 'normal');
  await yieldMainThread();
  const snowDiff = renderGradedTexture(snowImg, texSize, 'snow');
  const snowNor = renderGradedTexture(snowNorImg, texSize, 'normal');
  await yieldMainThread();
  const concreteDiff = renderGradedTexture(concreteImg, texSize, 'concrete');
  const facadeDiff = buildSovietStockFacade(concreteDiff, Math.min(texSize, 512));
  await yieldMainThread();
  const metalDiff = renderGradedTexture(metalImg, texSize, 'metal');
  const woodDiff = renderGradedTexture(woodImg, texSize, 'wood');
  const cliffDiff = renderGradedTexture(cliffImg, texSize, 'cliff');

  return {
    asphaltDiff,
    asphaltNor,
    snowDiff,
    snowNor,
    facadeDiff,
    concreteDiff,
    metalDiff,
    woodDiff,
    cliffDiff,
  };
}

async function loadTrafficAsset(
  id: 'vaz2107' | 'vaz2109' | 'vaz2109-dps',
  url: string,
  scale: [number, number, number],
  rotationY: number,
  offsetY: number,
  maxTexSize: number,
): Promise<TrafficCarAsset> {
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`Failed to fetch traffic GLB ${url}: ${resp.status}`);
  const glb = parseGlb(await resp.arrayBuffer());
  const usedIndices = collectReferencedImageIndices(id, glb);
  const imageBitmaps: (HTMLCanvasElement | null)[] = new Array(glb.images.length).fill(null);

  await Promise.all(
    Array.from(usedIndices).map(async (imgIdx) => {
      const im = glb.images[imgIdx];
      if (!im) return;
      try {
        imageBitmaps[imgIdx] = await decodeBytesToCanvas(im.bytes, im.mimeType, maxTexSize);
      } catch {
        imageBitmaps[imgIdx] = null;
      }
    }),
  );
  return { id, glb, imageBitmaps, scale, rotationY, offsetY };
}

export async function loadWorldStockAssets(): Promise<WorldStockAssetBundle> {
  const isSoftwareGl = detectSoftwareWebGL();
  const isMobile = typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches;
  const texSize = 512;
  const trafficTexSize = isSoftwareGl || isMobile ? 512 : 1024;

  const [textures, vaz2107, vaz2109, dps] = await Promise.all([
    loadWorldTexturesOnly(texSize),
    loadTrafficAsset('vaz2107', '/models/traffic/vaz2107.glb', [0.0098, 0.0098, 0.0102], Math.PI, 0.0, trafficTexSize),
    loadTrafficAsset('vaz2109', '/models/traffic/vaz2109.glb', [0.088, 0.095, 0.102], 0, 0.788, trafficTexSize),
    loadTrafficAsset('vaz2109-dps', '/models/traffic/vaz2109-dps.glb', [0.088, 0.095, 0.102], 0, 0.788, trafficTexSize),
  ]);

  return {
    textures,
    traffic: { vaz2107, vaz2109, dps },
    isSoftwareGl,
    classifyTrafficMaterial,
  };
}

export type TrafficCarKey = 'vaz2107' | 'vaz2109' | 'dps';

export interface WorldAssetsWindowBridge {
  isSoftwareGl: boolean;
  classifyTrafficMaterial: typeof classifyTrafficMaterial;
  texturesPromise: Promise<WorldStockTextures | null>;
  getTextures: () => WorldStockTextures | null;
  trafficPromises: Record<TrafficCarKey, Promise<TrafficCarAsset | null>>;
  getTrafficCar: (key: TrafficCarKey) => TrafficCarAsset | null;
  readyPromise: Promise<WorldStockAssetBundle | null>;
  getAssets: () => WorldStockAssetBundle | null;
}

declare global {
  interface Window {
    __D95_WORLD_ASSETS__?: WorldAssetsWindowBridge;
  }
}

export function installWorldStockAssetLoader(): WorldAssetsWindowBridge {
  if (typeof window === 'undefined') {
    const nul = Promise.resolve(null);
    return {
      isSoftwareGl: true,
      classifyTrafficMaterial,
      texturesPromise: nul,
      getTextures: () => null,
      trafficPromises: { vaz2107: nul, vaz2109: nul, dps: nul },
      getTrafficCar: () => null,
      readyPromise: nul,
      getAssets: () => null,
    };
  }
  if (window.__D95_WORLD_ASSETS__) return window.__D95_WORLD_ASSETS__;

  const isSoftwareGl = detectSoftwareWebGL();
  const isMobile = typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches;
  const texSize = 512;
  const trafficTexSize = isSoftwareGl || isMobile ? 512 : 1024;

  let cachedTextures: WorldStockTextures | null = null;
  const cachedTraffic: Partial<Record<TrafficCarKey, TrafficCarAsset>> = {};
  let cachedBundle: WorldStockAssetBundle | null = null;

  // Stage 1: Fast world stock textures (~405 KB total) resolve & apply immediately
  const texturesPromise = loadWorldTexturesOnly(texSize)
    .then((tex) => {
      cachedTextures = tex;
      return tex;
    })
    .catch((err) => {
      console.warn('[DECEMBER 95] World stock textures fallback:', err);
      return null;
    });

  // Stage 2: Each Soviet traffic GLB streams & mounts independently without blocking the others
  const loadCar = (
    key: TrafficCarKey,
    id: 'vaz2107' | 'vaz2109' | 'vaz2109-dps',
    url: string,
    scale: [number, number, number],
    rotY: number,
    offY: number,
  ) =>
    loadTrafficAsset(id, url, scale, rotY, offY, trafficTexSize)
      .then((car) => {
        cachedTraffic[key] = car;
        return car;
      })
      .catch((err) => {
        console.warn(`[DECEMBER 95] Traffic GLB ${key} fallback:`, err);
        return null;
      });

  const trafficPromises: Record<TrafficCarKey, Promise<TrafficCarAsset | null>> = {
    vaz2107: loadCar('vaz2107', 'vaz2107', '/models/traffic/vaz2107.glb', [0.0098, 0.0098, 0.0102], Math.PI, 0.0),
    vaz2109: loadCar('vaz2109', 'vaz2109', '/models/traffic/vaz2109.glb', [0.088, 0.095, 0.102], 0, 0.788),
    dps: loadCar('dps', 'vaz2109-dps', '/models/traffic/vaz2109-dps.glb', [0.088, 0.095, 0.102], 0, 0.788),
  };

  const readyPromise = Promise.all([
    texturesPromise,
    trafficPromises.vaz2107,
    trafficPromises.vaz2109,
    trafficPromises.dps,
  ]).then(([textures, vaz2107, vaz2109, dps]) => {
    if (!textures || !vaz2107 || !vaz2109 || !dps) return null;
    cachedBundle = {
      textures,
      traffic: { vaz2107, vaz2109, dps },
      isSoftwareGl,
      classifyTrafficMaterial,
    };
    return cachedBundle;
  });

  const bridge: WorldAssetsWindowBridge = {
    isSoftwareGl,
    classifyTrafficMaterial,
    texturesPromise,
    getTextures: () => cachedTextures,
    trafficPromises,
    getTrafficCar: (key) => cachedTraffic[key] ?? null,
    readyPromise,
    getAssets: () => cachedBundle,
  };
  window.__D95_WORLD_ASSETS__ = bridge;
  return bridge;
}
