export interface GlbBounds {
  min: [number, number, number];
  max: [number, number, number];
}

export interface GlbPrimitiveData {
  nodeName: string;
  meshName: string;
  primitiveIndex: number;
  materialName: string;
  baseColorFactor: [number, number, number, number];
  baseColorTextureIndex: number | null;
  positions: Float32Array;
  normals: Float32Array | null;
  uvs: Float32Array | null;
  indices: Uint16Array | Uint32Array | null;
  vertexCount: number;
  bounds: GlbBounds;
}

export interface GlbImageData {
  index: number;
  name: string;
  mimeType: string;
  bytes: Uint8Array;
}

export interface ParsedGlb {
  primitives: GlbPrimitiveData[];
  images: GlbImageData[];
  bounds: GlbBounds;
}

interface GltfAccessor {
  bufferView?: number;
  byteOffset?: number;
  componentType: number;
  count: number;
  type: 'SCALAR' | 'VEC2' | 'VEC3' | 'VEC4' | 'MAT4';
}

interface GltfBufferView {
  buffer: number;
  byteOffset?: number;
  byteLength: number;
  byteStride?: number;
}

interface GltfNode {
  name?: string;
  mesh?: number;
  children?: number[];
  matrix?: number[];
  translation?: [number, number, number];
  rotation?: [number, number, number, number];
  scale?: [number, number, number];
}

interface GltfJson {
  scenes?: { nodes?: number[] }[];
  scene?: number;
  nodes?: GltfNode[];
  meshes?: {
    name?: string;
    primitives: {
      attributes: Record<string, number>;
      indices?: number;
      material?: number;
    }[];
  }[];
  materials?: {
    name?: string;
    pbrMetallicRoughness?: {
      baseColorFactor?: [number, number, number, number];
      baseColorTexture?: { index: number };
      roughnessFactor?: number;
      metallicFactor?: number;
    };
  }[];
  textures?: {
    source?: number;
    extensions?: {
      EXT_texture_webp?: { source?: number };
    };
  }[];
  images?: { name?: string; mimeType?: string; bufferView?: number }[];
  accessors?: GltfAccessor[];
  bufferViews?: GltfBufferView[];
}

const GLB_MAGIC = 0x46546c67; // "glTF"
const CHUNK_JSON = 0x4e4f534a; // "JSON"
const CHUNK_BIN = 0x004e4942; // "BIN\0"

const TYPE_COMPONENTS: Record<GltfAccessor['type'], number> = {
  SCALAR: 1,
  VEC2: 2,
  VEC3: 3,
  VEC4: 4,
  MAT4: 16,
};

function identityMat4(): Float32Array {
  const m = new Float32Array(16);
  m[0] = 1;
  m[5] = 1;
  m[10] = 1;
  m[15] = 1;
  return m;
}

function mulMat4(a: Float32Array, b: Float32Array): Float32Array {
  const out = new Float32Array(16);
  for (let col = 0; col < 4; col++) {
    const b0 = b[col * 4];
    const b1 = b[col * 4 + 1];
    const b2 = b[col * 4 + 2];
    const b3 = b[col * 4 + 3];
    out[col * 4] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
    out[col * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
    out[col * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
    out[col * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
  }
  return out;
}

function nodeLocalMatrix(node: GltfNode): Float32Array {
  if (node.matrix && node.matrix.length === 16) {
    return Float32Array.from(node.matrix);
  }
  const m = identityMat4();
  const [tx, ty, tz] = node.translation ?? [0, 0, 0];
  const [qx, qy, qz, qw] = node.rotation ?? [0, 0, 0, 1];
  const [sx, sy, sz] = node.scale ?? [1, 1, 1];

  const x2 = qx + qx;
  const y2 = qy + qy;
  const z2 = qz + qz;
  const xx = qx * x2;
  const xy = qx * y2;
  const xz = qx * z2;
  const yy = qy * y2;
  const yz = qy * z2;
  const zz = qz * z2;
  const wx = qw * x2;
  const wy = qw * y2;
  const wz = qw * z2;

  m[0] = (1 - (yy + zz)) * sx;
  m[1] = (xy + wz) * sx;
  m[2] = (xz - wy) * sx;
  m[3] = 0;

  m[4] = (xy - wz) * sy;
  m[5] = (1 - (xx + zz)) * sy;
  m[6] = (yz + wx) * sy;
  m[7] = 0;

  m[8] = (xz + wy) * sz;
  m[9] = (yz - wx) * sz;
  m[10] = (1 - (xx + yy)) * sz;
  m[11] = 0;

  m[12] = tx;
  m[13] = ty;
  m[14] = tz;
  m[15] = 1;
  return m;
}

function isIdentityMat4(m: Float32Array): boolean {
  return (
    Math.abs(m[0] - 1) < 1e-6 &&
    Math.abs(m[5] - 1) < 1e-6 &&
    Math.abs(m[10] - 1) < 1e-6 &&
    Math.abs(m[15] - 1) < 1e-6 &&
    Math.abs(m[1]) < 1e-6 &&
    Math.abs(m[2]) < 1e-6 &&
    Math.abs(m[4]) < 1e-6 &&
    Math.abs(m[6]) < 1e-6 &&
    Math.abs(m[8]) < 1e-6 &&
    Math.abs(m[9]) < 1e-6 &&
    Math.abs(m[12]) < 1e-6 &&
    Math.abs(m[13]) < 1e-6 &&
    Math.abs(m[14]) < 1e-6
  );
}

function transformPositions(src: Float32Array, m: Float32Array): Float32Array {
  if (isIdentityMat4(m)) return new Float32Array(src);
  const out = new Float32Array(src.length);
  for (let i = 0; i < src.length; i += 3) {
    const x = src[i];
    const y = src[i + 1];
    const z = src[i + 2];
    out[i] = m[0] * x + m[4] * y + m[8] * z + m[12];
    out[i + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
    out[i + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
  }
  return out;
}

function transformNormals(src: Float32Array, m: Float32Array): Float32Array {
  if (isIdentityMat4(m)) return new Float32Array(src);
  const out = new Float32Array(src.length);
  for (let i = 0; i < src.length; i += 3) {
    const x = src[i];
    const y = src[i + 1];
    const z = src[i + 2];
    const nx = m[0] * x + m[4] * y + m[8] * z;
    const ny = m[1] * x + m[5] * y + m[9] * z;
    const nz = m[2] * x + m[6] * y + m[10] * z;
    const len = Math.hypot(nx, ny, nz) || 1;
    out[i] = nx / len;
    out[i + 1] = ny / len;
    out[i + 2] = nz / len;
  }
  return out;
}

function readFloatAccessor(
  gltf: GltfJson,
  binBytes: Uint8Array,
  accessorIndex: number,
): Float32Array {
  const acc = gltf.accessors?.[accessorIndex];
  if (!acc || acc.bufferView === undefined) {
    throw new Error(`Invalid accessor ${accessorIndex}`);
  }
  const bv = gltf.bufferViews?.[acc.bufferView];
  if (!bv) throw new Error(`Invalid bufferView ${acc.bufferView}`);
  const comps = TYPE_COMPONENTS[acc.type];
  const baseOffset = (bv.byteOffset ?? 0) + (acc.byteOffset ?? 0);
  const stride = bv.byteStride ?? comps * 4;
  const view = new DataView(binBytes.buffer, binBytes.byteOffset, binBytes.byteLength);
  const out = new Float32Array(acc.count * comps);

  if (acc.componentType !== 5126) {
    throw new Error(`Unsupported float componentType ${acc.componentType}`);
  }
  for (let i = 0; i < acc.count; i++) {
    const rowOff = baseOffset + i * stride;
    for (let c = 0; c < comps; c++) {
      out[i * comps + c] = view.getFloat32(rowOff + c * 4, true);
    }
  }
  return out;
}

function readIndexAccessor(
  gltf: GltfJson,
  binBytes: Uint8Array,
  accessorIndex: number,
): Uint16Array | Uint32Array {
  const acc = gltf.accessors?.[accessorIndex];
  if (!acc || acc.bufferView === undefined) {
    throw new Error(`Invalid index accessor ${accessorIndex}`);
  }
  const bv = gltf.bufferViews?.[acc.bufferView];
  if (!bv) throw new Error(`Invalid bufferView ${acc.bufferView}`);
  const baseOffset = (bv.byteOffset ?? 0) + (acc.byteOffset ?? 0);
  const view = new DataView(binBytes.buffer, binBytes.byteOffset, binBytes.byteLength);

  if (acc.componentType === 5123) {
    const out = new Uint16Array(acc.count);
    for (let i = 0; i < acc.count; i++) {
      out[i] = view.getUint16(baseOffset + i * 2, true);
    }
    return out;
  }
  if (acc.componentType === 5125) {
    const out = new Uint32Array(acc.count);
    for (let i = 0; i < acc.count; i++) {
      out[i] = view.getUint32(baseOffset + i * 4, true);
    }
    return out;
  }
  if (acc.componentType === 5121) {
    const out = new Uint16Array(acc.count);
    for (let i = 0; i < acc.count; i++) {
      out[i] = view.getUint8(baseOffset + i);
    }
    return out;
  }
  throw new Error(`Unsupported index componentType ${acc.componentType}`);
}

function computeBounds(positions: Float32Array): GlbBounds {
  const min: [number, number, number] = [Infinity, Infinity, Infinity];
  const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      const v = positions[i + k];
      if (v < min[k]) min[k] = v;
      if (v > max[k]) max[k] = v;
    }
  }
  return { min, max };
}

export function parseGlb(buffer: ArrayBuffer | Uint8Array): ParsedGlb {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  if (bytes.byteLength < 20) {
    throw new Error('GLB buffer too small');
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const magic = view.getUint32(0, true);
  const version = view.getUint32(4, true);
  if (magic !== GLB_MAGIC || version !== 2) {
    throw new Error(`Invalid GLB header (magic=${magic}, version=${version})`);
  }

  let offset = 12;
  let gltf: GltfJson | null = null;
  let binBytes: Uint8Array | null = null;

  while (offset + 8 <= bytes.byteLength) {
    const chunkLen = view.getUint32(offset, true);
    const chunkType = view.getUint32(offset + 4, true);
    const chunkStart = offset + 8;
    const chunkEnd = chunkStart + chunkLen;
    if (chunkEnd > bytes.byteLength) {
      throw new Error('Truncated GLB chunk');
    }
    if (chunkType === CHUNK_JSON) {
      const jsonStr = new TextDecoder('utf-8').decode(bytes.subarray(chunkStart, chunkEnd));
      gltf = JSON.parse(jsonStr) as GltfJson;
    } else if (chunkType === CHUNK_BIN) {
      binBytes = bytes.subarray(chunkStart, chunkEnd);
    }
    offset = chunkEnd;
  }

  if (!gltf || !binBytes) {
    throw new Error('GLB missing JSON or BIN chunk');
  }

  const images: GlbImageData[] = (gltf.images ?? []).map((img, index) => {
    if (img.bufferView === undefined) {
      throw new Error(`GLB image ${index} is not embedded in bufferView`);
    }
    const bv = gltf.bufferViews?.[img.bufferView];
    if (!bv) throw new Error(`Missing bufferView for image ${index}`);
    const start = bv.byteOffset ?? 0;
    return {
      index,
      name: img.name ?? `image-${index}`,
      mimeType: img.mimeType ?? 'image/png',
      bytes: binBytes.slice(start, start + bv.byteLength),
    };
  });

  const primitives: GlbPrimitiveData[] = [];
  const totalMin: [number, number, number] = [Infinity, Infinity, Infinity];
  const totalMax: [number, number, number] = [-Infinity, -Infinity, -Infinity];

  const visitNode = (nodeIndex: number, parentWorld: Float32Array) => {
    const node = gltf.nodes?.[nodeIndex];
    if (!node) return;
    const world = mulMat4(parentWorld, nodeLocalMatrix(node));

    if (node.mesh !== undefined) {
      const mesh = gltf.meshes?.[node.mesh];
      if (mesh) {
        mesh.primitives.forEach((prim, primitiveIndex) => {
          if (prim.attributes.POSITION === undefined) return;
          const rawPos = readFloatAccessor(gltf, binBytes, prim.attributes.POSITION);
          const positions = transformPositions(rawPos, world);
          const rawNorm =
            prim.attributes.NORMAL !== undefined
              ? readFloatAccessor(gltf, binBytes, prim.attributes.NORMAL)
              : null;
          const normals = rawNorm ? transformNormals(rawNorm, world) : null;
          const uvs =
            prim.attributes.TEXCOORD_0 !== undefined
              ? readFloatAccessor(gltf, binBytes, prim.attributes.TEXCOORD_0)
              : null;
          const indices =
            prim.indices !== undefined ? readIndexAccessor(gltf, binBytes, prim.indices) : null;

          const mat = prim.material !== undefined ? gltf.materials?.[prim.material] : undefined;
          const texIdx = mat?.pbrMetallicRoughness?.baseColorTexture?.index;
          const texEntry = texIdx !== undefined ? gltf.textures?.[texIdx] : undefined;
          const imgIdx =
            texEntry?.source ?? texEntry?.extensions?.EXT_texture_webp?.source ?? null;
          const baseColorFactor: [number, number, number, number] =
            mat?.pbrMetallicRoughness?.baseColorFactor ?? [1, 1, 1, 1];

          const bounds = computeBounds(positions);
          for (let k = 0; k < 3; k++) {
            if (bounds.min[k] < totalMin[k]) totalMin[k] = bounds.min[k];
            if (bounds.max[k] > totalMax[k]) totalMax[k] = bounds.max[k];
          }

          primitives.push({
            nodeName: node.name ?? `node-${nodeIndex}`,
            meshName: mesh.name ?? `mesh-${node.mesh}`,
            primitiveIndex,
            materialName: mat?.name ?? 'default',
            baseColorFactor,
            baseColorTextureIndex: imgIdx,
            positions,
            normals,
            uvs,
            indices,
            vertexCount: positions.length / 3,
            bounds,
          });
        });
      }
    }

    if (node.children) {
      for (const childIndex of node.children) {
        visitNode(childIndex, world);
      }
    }
  };

  const defaultScene = gltf.scenes?.[gltf.scene ?? 0];
  const rootNodes = defaultScene?.nodes ?? gltf.nodes?.map((_, idx) => idx) ?? [];
  const rootIdentity = identityMat4();
  for (const rootIdx of rootNodes) {
    visitNode(rootIdx, rootIdentity);
  }

  return {
    primitives,
    images,
    bounds: { min: totalMin, max: totalMax },
  };
}
