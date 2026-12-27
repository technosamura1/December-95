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

export type TrafficCarId =
  | 'vaz2107'
  | 'vaz2109'
  | 'vaz2109-dps'
  | 'truck_cargo'
  | 'bus_city'
  | 'sedan_90s'
  | 'van_ambulance'
  | 'gaz24_volga'
  | 'gaz2402_wagon'
  | 'vaz2121_niva'
  | 'vaz2101_kopeika'
  | 'uaz469'
  | 'paz3205'
  | 'kamaz5320'
  | 'vw_golf2';

export interface TrafficCarAsset {
  id: TrafficCarId;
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
  // v2.9 Poly Haven CC0 environment PBR textures
  asphaltSnowDiff?: HTMLCanvasElement;
  asphaltSnowNor?: HTMLCanvasElement;
  brickDiff?: HTMLCanvasElement;
  brickNor?: HTMLCanvasElement;
  corrugatedDiff?: HTMLCanvasElement;
  corrugatedNor?: HTMLCanvasElement;
  slateDiff?: HTMLCanvasElement;
  plasterDiff?: HTMLCanvasElement;
  slushDiff?: HTMLCanvasElement;
}

export interface WorldStockAssetBundle {
  textures: WorldStockTextures;
  traffic: {
    vaz2107: TrafficCarAsset;
    vaz2109: TrafficCarAsset;
    dps: TrafficCarAsset;
    truck_cargo?: TrafficCarAsset;
    bus_city?: TrafficCarAsset;
    sedan_90s?: TrafficCarAsset;
    van_ambulance?: TrafficCarAsset;
    gaz24_volga?: TrafficCarAsset;
    gaz2402_wagon?: TrafficCarAsset;
    vaz2121_niva?: TrafficCarAsset;
    vaz2101_kopeika?: TrafficCarAsset;
    uaz469?: TrafficCarAsset;
    paz3205?: TrafficCarAsset;
    kamaz5320?: TrafficCarAsset;
    vw_golf2?: TrafficCarAsset;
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
  carId: TrafficCarId,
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

  if (carId === 'gaz24_volga') {
    if (m === 'window') return 'glass';
    if (m === 'light') return 'headlight';
    if (m === 'lighht') return 'taillight';
    if (m === 'tire') return 'rubber';
    if (m === 'rims' || m === 'bamper' || m === 'metaal') return 'chrome';
    if (m === 'homer') return 'plate';
    return 'texturedBody';
  }

  if (carId === 'gaz2402_wagon' || carId === 'vw_golf2') {
    if (m === 'floor') return 'hidden';
    return 'texturedBody';
  }

  if (carId === 'vaz2101_kopeika') {
    if (m === 'material') return 'paint';
    if (m === '.001') return 'rubber';
    if (m === '.002') return 'glass';
    if (m === '.003') return 'chrome';
    if (m === '.004') return 'headlight';
    if (m === '.005') return 'taillight';
    if (m === '.006') return 'amber';
    return 'dark';
  }

  if (carId === 'vaz2121_niva') {
    if (m === '.001') return 'paint';
    if (m === '.004') return 'glass';
    if (m === '.012' || m === '.013') return 'headlight';
    if (m === '.014') return 'taillight';
    if (m === '.010' || m === '.015' || m === '.017' || m === '.018') return 'chrome';
    if (m === '.002' || m === '.003') return 'rubber';
    return 'dark';
  }

  if (carId === 'uaz469') {
    if (m.includes('cannon') || m.includes('mg42')) return 'hidden';
    if (m === 'greenuaz') return 'paint';
    if (m === 'lamp') return 'headlight';
    if (m === 'redlight') return 'taillight';
    return 'dark';
  }

  if (carId === 'paz3205') {
    if (m === 'material') return 'paint';
    if (m === '.001') return 'glass';
    if (m === '.005') return 'headlight';
    if (m === '.008') return 'taillight';
    if (m === '.006') return 'amber';
    if (m === '.003' || m === '.007' || m === '.010') return 'chrome';
    if (m === '.013') return 'rubber';
    return 'dark';
  }

  if (carId === 'kamaz5320') {
    if (m === 'material') return 'paint';
    if (m === '.006') return 'headlight';
    if (m === '.023') return 'taillight';
    if (m === '.007') return 'amber';
    if (m === '.019' || m === '.027') return 'glass';
    if (m === '.003' || m === '.005' || m === '.009' || m === '.011' || m === '.024' || m === '.026') return 'chrome';
    if (m === '.018' || m === '.022') return 'rubber';
    return 'dark';
  }

  if (carId === 'truck_cargo' || carId === 'bus_city' || carId === 'sedan_90s' || carId === 'van_ambulance') {
    if (m === 'flor_amarela') return 'headlight';
    if (m === 'vermelho' && (carId === 'truck_cargo' || carId === 'bus_city')) return 'taillight';
    if (m.includes('vidro')) return 'glass';
    if (m === 'escuro') return 'rubber';
    if (m === 'metal') return 'chrome';
    if (m === 'metal_escuro') return 'dark';
    if (m === 'amarelo' && carId === 'bus_city') return 'amber';
    return 'paint';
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
  carId: TrafficCarId,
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

async function loadOptionalImageUrl(url: string): Promise<HTMLImageElement | null> {
  try {
    return await loadImageUrl(url);
  } catch {
    return null;
  }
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
    asphaltSnowImg,
    asphaltSnowNorImg,
    brickImg,
    brickNorImg,
    corrugatedImg,
    corrugatedNorImg,
    slateImg,
    plasterImg,
    slushImg,
  ] = await Promise.all([
    loadImageUrl('/textures/stock/asphalt_diff.jpg'),
    loadImageUrl('/textures/stock/asphalt_nor.jpg'),
    loadImageUrl('/textures/stock/snow_diff.jpg'),
    loadImageUrl('/textures/stock/snow_nor.jpg'),
    loadImageUrl('/textures/stock/concrete_diff.jpg'),
    loadImageUrl('/textures/stock/metal_diff.jpg'),
    loadImageUrl('/textures/stock/wood_diff.jpg'),
    loadImageUrl('/textures/stock/cliff_diff.jpg'),
    loadOptionalImageUrl('/textures/environment/asphalt_snow_diff.jpg'),
    loadOptionalImageUrl('/textures/environment/asphalt_snow_nor.jpg'),
    loadOptionalImageUrl('/textures/environment/brick_old_diff.jpg'),
    loadOptionalImageUrl('/textures/environment/brick_old_nor.jpg'),
    loadOptionalImageUrl('/textures/environment/corrugated_metal_diff.jpg'),
    loadOptionalImageUrl('/textures/environment/corrugated_metal_nor.jpg'),
    loadOptionalImageUrl('/textures/environment/slate_roof_diff.jpg'),
    loadOptionalImageUrl('/textures/environment/plaster_facade_diff.jpg'),
    loadOptionalImageUrl('/textures/environment/slush_mud_diff.jpg'),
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
  await yieldMainThread();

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
    asphaltSnowDiff: asphaltSnowImg ? renderGradedTexture(asphaltSnowImg, texSize, 'asphalt') : undefined,
    asphaltSnowNor: asphaltSnowNorImg ? renderGradedTexture(asphaltSnowNorImg, texSize, 'normal') : undefined,
    brickDiff: brickImg ? renderGradedTexture(brickImg, texSize, 'wood') : undefined,
    brickNor: brickNorImg ? renderGradedTexture(brickNorImg, texSize, 'normal') : undefined,
    corrugatedDiff: corrugatedImg ? renderGradedTexture(corrugatedImg, texSize, 'metal') : undefined,
    corrugatedNor: corrugatedNorImg ? renderGradedTexture(corrugatedNorImg, texSize, 'normal') : undefined,
    slateDiff: slateImg ? renderGradedTexture(slateImg, texSize, 'concrete') : undefined,
    plasterDiff: plasterImg ? renderGradedTexture(plasterImg, texSize, 'concrete') : undefined,
    slushDiff: slushImg ? renderGradedTexture(slushImg, texSize, 'wood') : undefined,
  };
}

async function loadTrafficAsset(
  id: TrafficCarId,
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

export type TrafficCarKey =
  | 'vaz2107'
  | 'vaz2109'
  | 'dps'
  | 'truck_cargo'
  | 'bus_city'
  | 'sedan_90s'
  | 'van_ambulance'
  | 'gaz24_volga'
  | 'gaz2402_wagon'
  | 'vaz2121_niva'
  | 'vaz2101_kopeika'
  | 'uaz469'
  | 'paz3205'
  | 'kamaz5320'
  | 'vw_golf2';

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
      trafficPromises: {
        vaz2107: nul,
        vaz2109: nul,
        dps: nul,
        truck_cargo: nul,
        bus_city: nul,
        sedan_90s: nul,
        van_ambulance: nul,
        gaz24_volga: nul,
        gaz2402_wagon: nul,
        vaz2121_niva: nul,
        vaz2101_kopeika: nul,
        uaz469: nul,
        paz3205: nul,
        kamaz5320: nul,
        vw_golf2: nul,
      },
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

  // Stage 1: Fast world stock & environment textures resolve & apply immediately
  const texturesPromise = loadWorldTexturesOnly(texSize)
    .then((tex) => {
      cachedTextures = tex;
      return tex;
    })
    .catch((err) => {
      console.warn('[DECEMBER 95] World stock textures fallback:', err);
      return null;
    });

  // Stage 2: Each era traffic GLB streams & mounts independently without blocking the others
  const loadCar = (
    key: TrafficCarKey,
    id: TrafficCarId,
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
    truck_cargo: loadCar('truck_cargo', 'truck_cargo', '/models/traffic/truck_cargo.glb', [4.22, 4.56, 4.96], 0, 0.0),
    bus_city: loadCar('bus_city', 'bus_city', '/models/traffic/bus_city.glb', [4.22, 4.65, 5.28], 0, 0.0),
    sedan_90s: loadCar('sedan_90s', 'sedan_90s', '/models/traffic/sedan_90s.glb', [3.62, 3.82, 4.62], 0, 0.0),
    van_ambulance: loadCar('van_ambulance', 'van_ambulance', '/models/traffic/van_ambulance.glb', [3.72, 3.80, 4.24], 0, 0.0),
    gaz24_volga: loadCar('gaz24_volga', 'gaz24_volga', '/models/traffic/gaz24_volga.glb', [2.1778, 2.222, 2.36], Math.PI, 0.745),
    gaz2402_wagon: loadCar('gaz2402_wagon', 'gaz2402_wagon', '/models/traffic/gaz2402_wagon.glb', [0.0366, 0.0332, 0.0424], Math.PI * 0.5, 0.206),
    vaz2121_niva: loadCar('vaz2121_niva', 'vaz2121_niva', '/models/traffic/vaz2121_niva.glb', [0.743, 0.7415, 0.6766], Math.PI * 0.5, 0.6887),
    vaz2101_kopeika: loadCar('vaz2101_kopeika', 'vaz2101_kopeika', '/models/traffic/vaz2101_kopeika.glb', [0.2549, 0.2495, 0.2381], 0, 0.2503),
    uaz469: loadCar('uaz469', 'uaz469', '/models/traffic/uaz469.glb', [0.6934, 0.9074, 0.7666], Math.PI, 1.2837),
    paz3205: loadCar('paz3205', 'paz3205', '/models/traffic/paz3205.glb', [0.8125, 0.9449, 0.8254], 0, 1.6085),
    kamaz5320: loadCar('kamaz5320', 'kamaz5320', '/models/traffic/kamaz5320.glb', [0.9398, 1.0908, 1.0757], Math.PI, 1.3553),
    vw_golf2: loadCar('vw_golf2', 'vw_golf2', '/models/traffic/vw_golf2.glb', [0.3081, 0.5728, 0.5437], 0, -0.7662),
  };

  const readyPromise = Promise.all([
    texturesPromise,
    trafficPromises.vaz2107,
    trafficPromises.vaz2109,
    trafficPromises.dps,
    trafficPromises.truck_cargo,
    trafficPromises.bus_city,
    trafficPromises.sedan_90s,
    trafficPromises.van_ambulance,
    trafficPromises.gaz24_volga,
    trafficPromises.gaz2402_wagon,
    trafficPromises.vaz2121_niva,
    trafficPromises.vaz2101_kopeika,
    trafficPromises.uaz469,
    trafficPromises.paz3205,
    trafficPromises.kamaz5320,
    trafficPromises.vw_golf2,
  ]).then(
    ([
      textures,
      vaz2107,
      vaz2109,
      dps,
      truck_cargo,
      bus_city,
      sedan_90s,
      van_ambulance,
      gaz24_volga,
      gaz2402_wagon,
      vaz2121_niva,
      vaz2101_kopeika,
      uaz469,
      paz3205,
      kamaz5320,
      vw_golf2,
    ]) => {
      if (!textures || !vaz2107 || !vaz2109 || !dps) return null;
      cachedBundle = {
        textures,
        traffic: {
          vaz2107,
          vaz2109,
          dps,
          truck_cargo: truck_cargo ?? undefined,
          bus_city: bus_city ?? undefined,
          sedan_90s: sedan_90s ?? undefined,
          van_ambulance: van_ambulance ?? undefined,
          gaz24_volga: gaz24_volga ?? undefined,
          gaz2402_wagon: gaz2402_wagon ?? undefined,
          vaz2121_niva: vaz2121_niva ?? undefined,
          vaz2101_kopeika: vaz2101_kopeika ?? undefined,
          uaz469: uaz469 ?? undefined,
          paz3205: paz3205 ?? undefined,
          kamaz5320: kamaz5320 ?? undefined,
          vw_golf2: vw_golf2 ?? undefined,
        },
        isSoftwareGl,
        classifyTrafficMaterial,
      };
      return cachedBundle;
    },
  );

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
