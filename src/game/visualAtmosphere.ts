/**
 * DECEMBER '95 — Unified Visual Atmosphere, Post-Soviet '95 Garage Bay,
 * Volumetric Light Cones & Authentic GOST Highway Signs.
 *
 * Pure deterministic math + zero-404 procedural 3D builders exposed to the
 * Three.js engine via window.__D95_ATMO__.
 */

export interface RoadAtmosphereInput {
  highway: boolean;
  sunset: number;       // 0..1
  nightProgress: number; // 0..1 (night.x)
  flurry: number;       // 0..1.5
  snowIntensity: number; // 0..1.8
  inTunnel?: boolean;
}

export interface RoadAtmosphereParams {
  lampConeOpacity: number;
  trafficBeamOpacity: number;
  wetReflectionBoost: number;
  horizonGlowStrength: number;
  horizonGlowRgb: [number, number, number];
  trafficFrostLevel: number;
  snowBacklightBoost: number;
}

export interface HighwaySignSpec {
  id: string;
  title: string;
  subtitle?: string;
  bg: string;
  fg: string;
  border: string;
  accent?: string;
  width: number;
  height: number;
}

export interface GaragePropPlacement {
  id: string;
  kind: 'tireStack' | 'toolChest' | 'oilDrum' | 'workbench' | 'shelf' | 'pillar' | 'shutterGate' | 'signBox';
  x: number;
  z: number;
  rotY: number;
  radius: number;
}

export interface GarageLightRigSpec {
  position: [number, number, number];
  power: number; // negative = cool daylight/fluorescent, positive = warm sodium
}

export const GARAGE_CLEAR_RADIUS = 6.8;

export const HIGHWAY_SIGN_SPECS: readonly HighwaySignSpec[] = [
  {
    id: 'murino',
    title: 'МУРИНО 12 км',
    subtitle: 'САНКТ-ПЕТЕРБУРГ 18',
    bg: '#183a68',
    fg: '#f5f2e6',
    border: '#e8eef5',
    width: 3.4,
    height: 1.25,
  },
  {
    id: 'severny',
    title: 'СЕВЕРНЫЙ ТРАКТ',
    subtitle: '↑ ПРИОЗЕРСК 64',
    bg: '#183a68',
    fg: '#f5f2e6',
    border: '#e8eef5',
    width: 3.6,
    height: 1.25,
  },
  {
    id: 'azs',
    title: 'АЗС · СЕРВИС',
    subtitle: '500 м →',
    bg: '#183a68',
    fg: '#ffd782',
    border: '#e8eef5',
    accent: '#d94c26',
    width: 2.9,
    height: 1.15,
  },
  {
    id: 'slippery',
    title: 'ГОЛОЛЁД',
    subtitle: 'СНИЗЬТЕ СКОРОСТЬ',
    bg: '#e8ece8',
    fg: '#171d28',
    border: '#c62828',
    accent: '#c62828',
    width: 2.8,
    height: 1.15,
  },
  {
    id: 'dps',
    title: 'ПОСТ ДПС',
    subtitle: 'КОНТРОЛЬ 800 м',
    bg: '#183a68',
    fg: '#f5f2e6',
    border: '#e8eef5',
    accent: '#3b82f6',
    width: 2.9,
    height: 1.15,
  },
  {
    id: 'km42',
    title: 'ТРАССА А-129',
    subtitle: '42 км · −8°C',
    bg: '#183a68',
    fg: '#f5f2e6',
    border: '#e8eef5',
    width: 3.1,
    height: 1.15,
  },
] as const;

/**
 * Balanced warm-vs-cool 5-point studio lighting rig for the 1995 Garage Bay:
 * - Warm sodium front-right key highlights chrome & paint depth
 * - Cool fluorescent left & overhead strips carve clean metallic contours on black E34 & black W140
 * - Crisp rear-left & rear-right rim lights separate dark silhouettes from the bay backdrop
 */
export const GARAGE_STUDIO_LIGHTS: readonly GarageLightRigSpec[] = [
  { position: [5.4, 4.3, -4.6], power: 1.08 },   // warm sodium front-3/4 key
  { position: [-5.6, 3.9, -3.2], power: -0.92 }, // cool fluorescent front-left fill
  { position: [0.2, 5.4, 0.3], power: -0.96 },   // overhead shop bay softbox
  { position: [4.6, 2.8, 5.0], power: 0.78 },    // warm rear-right rim accent
  { position: [-4.6, 2.7, 4.6], power: -0.82 },  // cool rear-left edge contour rim
] as const;

/**
 * Spatial layout for the 1995 Post-Soviet Garage Service Bay.
 * Every prop sits safely outside GARAGE_CLEAR_RADIUS so no turntable camera
 * angle (3/4, front, side, rear, wheel, 360°) is ever occluded.
 */
export const GARAGE_PROPS_LAYOUT: readonly GaragePropPlacement[] = [
  // Hero corrugated steel rolling shutter gate & glowing "АВТОСЕРВИС '95" sign centered cleanly between car title & tuning panel!
  { id: 'shutter-hero', kind: 'shutterGate', x: -8.1, z: 5.9, rotY: Math.PI * 0.68, radius: 3.2 },
  { id: 'sign-hero', kind: 'signBox', x: -7.85, z: 5.7, rotY: Math.PI * 0.68, radius: 2.4 },
  // Secondary rear service bay gate visible on rear / 360° turntable views
  { id: 'shutter-rear', kind: 'shutterGate', x: 0, z: -10.4, rotY: 0, radius: 3.2 },
  { id: 'sign-rear', kind: 'signBox', x: 0, z: -10.1, rotY: 0, radius: 2.4 },
  // Structural concrete bay pilasters framing the walls
  { id: 'pillar-fl', kind: 'pillar', x: -9.8, z: -9.4, rotY: 0, radius: 0.45 },
  { id: 'pillar-fr', kind: 'pillar', x: 9.8, z: -9.4, rotY: 0, radius: 0.45 },
  { id: 'pillar-ml', kind: 'pillar', x: -10.2, z: -1.8, rotY: 0, radius: 0.45 },
  { id: 'pillar-mr', kind: 'pillar', x: 10.2, z: -1.8, rotY: 0, radius: 0.45 },
  { id: 'pillar-bl', kind: 'pillar', x: -1.6, z: 10.2, rotY: 0, radius: 0.45 },
  { id: 'pillar-br', kind: 'pillar', x: 9.8, z: 6.2, rotY: 0, radius: 0.45 },
  // Authentic '95 garage work props tucked against walls (always r >= 8.2m)
  { id: 'chest-left', kind: 'toolChest', x: -9.6, z: 0.9, rotY: Math.PI * 0.56, radius: 0.85 },
  { id: 'bench-left', kind: 'workbench', x: -8.9, z: -5.2, rotY: Math.PI * 0.5, radius: 1.1 },
  { id: 'tires-hero', kind: 'tireStack', x: -3.2, z: 9.4, rotY: 0.4, radius: 0.65 },
  { id: 'drums-hero', kind: 'oilDrum', x: 2.2, z: 9.6, rotY: -0.3, radius: 0.65 },
  { id: 'tires-fr', kind: 'tireStack', x: 7.4, z: -8.5, rotY: -0.4, radius: 0.65 },
  { id: 'drums-right', kind: 'oilDrum', x: 8.9, z: -5.8, rotY: 0.2, radius: 0.65 },
  { id: 'shelf-right', kind: 'shelf', x: 9.2, z: 1.4, rotY: -Math.PI * 0.5, radius: 1.1 },
  { id: 'tires-br', kind: 'tireStack', x: 8.2, z: 7.2, rotY: 0.8, radius: 0.65 },
] as const;

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

/**
 * Computes cohesive winter night atmosphere parameters for world shaders,
 * streetlamp light cones, wet road reflections, and traffic frost.
 */
export function computeRoadAtmosphere(input: RoadAtmosphereInput): RoadAtmosphereParams {
  const flurry = clamp(input.flurry || 0, 0, 1.5);
  const snow = clamp(input.snowIntensity || 0, 0, 1.8);
  const sunset = clamp(input.sunset || 0, 0, 1);
  const nightP = clamp(input.nightProgress || 0, 0, 1);
  const duskAmt = input.highway ? sunset * (1 - nightP) : 0;
  const tunnelScale = input.inTunnel ? 0.35 : 1.0;

  // Volumetric sodium lamp cones swell softly in snowfall and misty air
  const lampConeOpacity = clamp((0.18 + flurry * 0.16 + snow * 0.08) * (1 - duskAmt * 0.32), 0.10, 0.44);

  // Traffic headlight cones cut clearly through snow fog
  const trafficBeamOpacity = clamp((0.14 + flurry * 0.15 + snow * 0.07) * tunnelScale, 0.08, 0.38);

  // Wet/icy asphalt reflections stay rich at night and amplify in light snow
  const wetReflectionBoost = clamp(1.12 + flurry * 0.18 + (input.highway ? 0.10 : 0.04), 1.0, 1.55);

  // Warm distant metropolis horizon glow (sodium-amber on night highway, crimson-amber at dusk)
  const horizonGlowStrength = clamp(
    (input.highway ? 0.42 : 0.54) * (1 - flurry * 0.25) * (input.inTunnel ? 0.08 : 1),
    0.04,
    0.65,
  );
  const horizonGlowRgb: [number, number, number] = [
    clamp(0.46 + duskAmt * 0.36, 0, 1),
    clamp(0.24 + duskAmt * 0.12, 0, 1),
    clamp(0.14 + (1 - duskAmt) * 0.08, 0, 1),
  ];

  // Unified winter road-salt / slush frosting intensity for all traffic vehicles
  const trafficFrostLevel = clamp(0.32 + snow * 0.28 + flurry * 0.18, 0.22, 0.85);

  // Extra golden backlight scatter on snowflakes passing under sodium streetlamps
  const snowBacklightBoost = clamp(1.18 + flurry * 0.22, 1.0, 1.55);

  return {
    lampConeOpacity,
    trafficBeamOpacity,
    wetReflectionBoost,
    horizonGlowStrength,
    horizonGlowRgb,
    trafficFrostLevel,
    snowBacklightBoost,
  };
}

/**
 * Deterministic selection of a GOST 1995 highway sign for a given chunk index.
 */
export function pickHighwaySignForChunk(chunkIndex: number, districtKind: string): HighwaySignSpec {
  if (districtKind === 'stop' || districtKind === 'rest') {
    return HIGHWAY_SIGN_SPECS[2]; // АЗС · СЕРВИС
  }
  if (districtKind === 'bend' || districtKind === 'gorge' || districtKind === 'bridge') {
    return HIGHWAY_SIGN_SPECS[3]; // ГОЛОЛЁД
  }
  const idx = Math.abs(Math.imul(chunkIndex, 2654435761)) % HIGHWAY_SIGN_SPECS.length;
  return HIGHWAY_SIGN_SPECS[idx];
}

// ============================================================================
// Procedural Three.js Builders (Zero External Dependencies / Zero 404s)
// ============================================================================

/* eslint-disable @typescript-eslint/no-explicit-any */

export function makeHighwaySignCanvas(spec: HighwaySignSpec): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const g = c.getContext('2d');
  if (!g) return c;

  // Base reflective sign enamel
  g.fillStyle = spec.bg;
  g.fillRect(0, 0, 512, 192);

  // Subtle vertical winter weathering gradient
  const grad = g.createLinearGradient(0, 0, 0, 192);
  grad.addColorStop(0, 'rgba(255,255,255,0.16)');
  grad.addColorStop(0.45, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.28)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 192);

  // Optional top accent stripe (red warning or DPS blue bar)
  if (spec.accent) {
    g.fillStyle = spec.accent;
    g.fillRect(10, 10, 492, 16);
  }

  // Crisp GOST double border
  g.strokeStyle = spec.border;
  g.lineWidth = 8;
  g.strokeRect(10, 10, 492, 172);

  // Top frost dusting along the sign rim
  g.fillStyle = 'rgba(225,238,255,0.28)';
  for (let x = 0; x < 512; x += 24) {
    const h = 6 + ((x * 17) % 14);
    g.fillRect(x, 0, 26, h);
  }

  // Main Cyrillic title
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const hasSub = Boolean(spec.subtitle);
  g.font = hasSub ? '900 54px Cond, Arial, sans-serif' : '900 66px Cond, Arial, sans-serif';
  const titleY = hasSub ? 78 : 98;
  g.fillStyle = 'rgba(0,0,0,0.34)';
  g.fillText(spec.title, 258, titleY + 3, 458);
  g.fillStyle = spec.fg;
  g.fillText(spec.title, 256, titleY, 458);

  if (spec.subtitle) {
    g.font = '700 32px Cond, Arial, sans-serif';
    g.fillStyle = 'rgba(0,0,0,0.32)';
    g.fillText(spec.subtitle, 258, 138, 456);
    g.fillStyle = spec.fg;
    g.globalAlpha = 0.92;
    g.fillText(spec.subtitle, 256, 136, 456);
    g.globalAlpha = 1;
  }

  return c;
}

/**
 * Creates a soft additive volumetric light cone ShaderMaterial that fades smoothly
 * at grazing silhouette edges (Fresnel), along the cone length, and with camera distance.
 */
export function makeVolumetricConeMaterial(THREE: any, sharedUniforms: any, opts: {
  colorHex: number;
  opacity: number;
  maxDist?: number;
  shimmer?: number;
}): any {
  const col = new THREE.Color(opts.colorHex);
  return new THREE.ShaderMaterial({
    uniforms: {
      clock: sharedUniforms.clock,
      car: sharedUniforms.car,
      flurry: sharedUniforms.flurry,
      // Older engines have no storm uniform. WebGL still needs a valid entry
      // when the first traffic headlight becomes visible.
      storm: sharedUniforms.storm ?? { value: 0 },
      night: sharedUniforms.night,
      uConeColor: { value: col },
      uBaseOpacity: { value: opts.opacity },
      uMaxDist: { value: opts.maxDist ?? 56.0 },
      uShimmer: { value: opts.shimmer ?? 0.14 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vPosW;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vPosW = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float clock, flurry, storm, uBaseOpacity, uMaxDist, uShimmer;
      uniform vec4 night;
      uniform vec4 car;
      uniform vec3 uConeColor;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vPosW;
      void main() {
        vec3 V = normalize(cameraPosition - vPosW);
        float edge = pow(abs(dot(normalize(vNormalW), V)), 1.65);
        // vUv.y = 1 at apex (bulb), 0 at wide base
        float along = smoothstep(0.0, 0.38, vUv.y) * (1.0 - smoothstep(0.88, 1.0, vUv.y));
        float coreBoost = 0.65 + 0.85 * pow(vUv.y, 2.2);
        float dist = length(vPosW.xz - car.xy);
        float depth = storm * (1.0 - night.x);
        float reach = mix(uMaxDist, min(18.0, uMaxDist), depth);
        float distFade = 1.0 - smoothstep(reach * 0.36, reach, dist);
        float snowMote = 1.0 + uShimmer * sin(vPosW.y * 2.4 + clock * 2.6 + vPosW.x * 0.9) * (0.4 + flurry);
        float alpha = uBaseOpacity * edge * along * coreBoost * distFade * snowMote * (0.85 + 0.42 * clamp(flurry, 0.0, 1.2));
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(uConeColor * (0.88 + 0.35 * vUv.y), clamp(alpha, 0.0, 0.55));
      }
    `,
  });
}

/**
 * Builds twin forward-projecting volumetric halogen headlight beams for a traffic car.
 * Returns { group, leftMesh, rightMesh, mat } so damage/blackout can hide broken sides.
 */
export function buildTrafficHeadlightBeams(THREE: any, sharedUniforms: any, opts: {
  width: number;
  halfLength: number;
  lampY?: number;
  beamLen?: number;
  colorHex?: number;
}): any {
  const group = new THREE.Group();
  const beamLen = opts.beamLen ?? 7.4;
  const lampY = opts.lampY ?? 0.68;
  const coneGeo = new THREE.CylinderGeometry(0.11, 1.48, beamLen, 12, 1, true);
  // Orient apex at z=0 pointing along -Z (forward in traffic local space) with slight downward pitch
  coneGeo.rotateX(Math.PI * 0.5);
  coneGeo.translate(0, 0, -beamLen * 0.5);

  const mat = makeVolumetricConeMaterial(THREE, sharedUniforms, {
    colorHex: opts.colorHex ?? 0xffd284,
    opacity: 0.16,
    maxDist: 68.0,
    shimmer: 0.12,
  });

  const makeSide = (side: number) => {
    const m = new THREE.Mesh(coneGeo, mat);
    m.position.set(side * opts.width * 0.74, lampY, -opts.halfLength - 0.05);
    m.rotation.x = -0.095;
    m.renderOrder = 4;
    m.frustumCulled = false;
    group.add(m);
    return m;
  };

  const leftMesh = makeSide(-1);
  const rightMesh = makeSide(1);
  return { group, leftMesh, rightMesh, mat };
}

/**
 * Builds a complete, atmospheric 1995 Post-Soviet Garage Service Bay showroom
 * ("СЕРВИС '95" × NFS Underground 2 wet-floor vibe) with:
 * - Precast concrete walls & teal-slate Soviet lower wainscot + yellow-black hazard stripe
 * - Corrugated steel rolling service shutter gate & glowing "СЕРВИС ’95" lightbox sign
 * - Overhead steel trusses, 4 glowing cool-white fluorescent tubes & 2 warm sodium worklamps
 * - Soft additive light shafts descending toward the turntable
 * - Grounded 3–12 part props (tool chest, workbench, tire stacks, oil drums, parts shelf)
 *   all placed safely at r >= 8.2m so the car and turntable camera are 100% unobstructed.
 */
export function buildGarageShowroomBay(THREE: any, sharedUniforms: any): any {
  const group = new THREE.Group();

  // Helper: lightweight shaded studio material that responds cleanly to neon bounce & warm/cool lighting
  const makeBayMat = (hex: number, emissiveHex = 0x000000, emissiveBoost = 0) =>
    new THREE.ShaderMaterial({
      uniforms: {
        neonColor: sharedUniforms.neonColor,
        uCol: { value: new THREE.Color(hex) },
        uEm: { value: new THREE.Color(emissiveHex) },
        uEmBoost: { value: emissiveBoost },
      },
      vertexShader: `
        varying vec3 vN;
        varying vec3 vP;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vP = wp.xyz;
          vN = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec4 neonColor;
        uniform vec3 uCol, uEm;
        uniform float uEmBoost;
        varying vec3 vN;
        varying vec3 vP;
        void main() {
          vec3 N = normalize(vN);
          // Warm overhead sodium key + cool fluorescent ceiling fill + gentle floor AO
          vec3 Lwarm = normalize(vec3(5.0, 5.2, -3.5) - vP);
          vec3 Lcool = normalize(vec3(-4.5, 5.6, 2.5) - vP);
          float dWarm = max(dot(N, Lwarm), 0.0);
          float dCool = max(dot(N, Lcool), 0.0);
          float ao = 0.42 + 0.58 * smoothstep(0.0, 1.35, vP.y);
          float distDim = 1.0 - smoothstep(7.5, 16.0, length(vP.xz)) * 0.45;
          vec3 light = vec3(0.11, 0.14, 0.19)
            + vec3(0.56, 0.40, 0.24) * dWarm
            + vec3(0.28, 0.38, 0.52) * dCool;
          vec3 rgb = uCol * light * ao * distDim;
          // Subtle live underglow bounce on low garage walls/props
          if (neonColor.w > 0.01) {
            float bounce = exp(-vP.y * 0.65) * (1.0 - smoothstep(4.5, 13.0, length(vP.xz)));
            rgb += neonColor.rgb * neonColor.w * bounce * 0.22;
          }
          rgb += uEm * uEmBoost;
          gl_FragColor = vec4(rgb, 1.0);
        }
      `,
    });

  const concreteMat = makeBayMat(0x465260);
  const concreteDarkMat = makeBayMat(0x28313d);
  const steelMat = makeBayMat(0x3a4654);
  const shutterMat = makeBayMat(0x33404e);
  const redPaintMat = makeBayMat(0x9e231e);
  const drumBlueMat = makeBayMat(0x22496d);
  const hazardYellowMat = makeBayMat(0xd69628);
  const rubberMat = makeBayMat(0x161a21);
  const alloyMat = makeBayMat(0x8896a8);
  const woodMat = makeBayMat(0x6b4b31);
  const fluoroTubeMat = makeBayMat(0xdff0ff, 0xd8f0ff, 1.45);
  const sodiumLampMat = makeBayMat(0xffd28a, 0xffa642, 1.55);

  const addBox = (
    parent: any,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: any,
    ry = 0,
  ) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    if (ry) m.rotation.y = ry;
    parent.add(m);
    return m;
  };

  // 1. Structural Overhead Ceiling Steel Trusses + 4 Fluorescent Light Fixtures + 2 Warm Sodium Worklamps
  for (const tz of [-6.8, -1.8, 3.2, 7.8]) {
    addBox(group, 21.6, 0.24, 0.22, 0, 5.15, tz, steelMat);
    addBox(group, 21.6, 0.14, 0.14, 0, 4.72, tz, concreteDarkMat);
    for (let sx = -8; sx <= 8; sx += 4) {
      addBox(group, 0.10, 0.44, 0.10, sx, 4.94, tz, steelMat);
    }
  }

  // Glowing overhead fluorescent light banks (left & right of turntable) + soft light shafts
  const shaftGeo = new THREE.CylinderGeometry(0.45, 2.6, 4.6, 12, 1, true);
  const coolShaftMat = makeVolumetricConeMaterial(THREE, sharedUniforms, {
    colorHex: 0x9fd0ff,
    opacity: 0.055,
    maxDist: 36.0,
    shimmer: 0.0,
  });
  const warmShaftMat = makeVolumetricConeMaterial(THREE, sharedUniforms, {
    colorHex: 0xffae52,
    opacity: 0.072,
    maxDist: 36.0,
    shimmer: 0.0,
  });

  for (const [fx, fz, warm] of [
    [-2.8, -2.4, false],
    [2.8, -2.4, true],
    [-2.8, 2.6, false],
    [2.8, 2.6, false],
    [0.0, -5.8, true],
  ] as const) {
    const housing = new THREE.Group();
    housing.position.set(fx, 4.62, fz);
    addBox(housing, 0.44, 0.10, 2.35, 0, 0.04, 0, steelMat);
    addBox(housing, 0.12, 0.06, 2.15, -0.09, -0.03, 0, warm ? sodiumLampMat : fluoroTubeMat);
    addBox(housing, 0.12, 0.06, 2.15, 0.09, -0.03, 0, warm ? sodiumLampMat : fluoroTubeMat);
    const shaft = new THREE.Mesh(shaftGeo, warm ? warmShaftMat : coolShaftMat);
    shaft.position.set(0, -2.35, 0);
    shaft.renderOrder = 2;
    housing.add(shaft);
    group.add(housing);
  }

  // 2. Grounded Bay Props & Architecture from GARAGE_PROPS_LAYOUT
  const tireGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.24, 14);
  const rimGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.25, 12);
  const drumGeo = new THREE.CylinderGeometry(0.31, 0.31, 0.92, 14);
  const drumRingGeo = new THREE.CylinderGeometry(0.325, 0.325, 0.04, 14);

  // Glowing "СЕРВИС '95" backlit canvas sign over rear rolling shutter gate
  let signTex: any = null;
  if (typeof document !== 'undefined') {
    const sc = document.createElement('canvas');
    sc.width = 512;
    sc.height = 112;
    const sg = sc.getContext('2d');
    if (sg) {
      sg.fillStyle = '#141e2e';
      sg.fillRect(0, 0, 512, 112);
      sg.strokeStyle = '#ff9d3b';
      sg.lineWidth = 6;
      sg.strokeRect(6, 6, 500, 100);
      sg.fillStyle = '#ffbe68';
      sg.font = '900 58px Cond, Arial, sans-serif';
      sg.textAlign = 'center';
      sg.textBaseline = 'middle';
      sg.fillText("АВТОСЕРВИС '95", 256, 58);
      signTex = new THREE.CanvasTexture(sc);
      signTex.colorSpace = THREE.SRGBColorSpace;
    }
  }

  for (const p of GARAGE_PROPS_LAYOUT) {
    const pg = new THREE.Group();
    pg.position.set(p.x, 0, p.z);
    pg.rotation.y = p.rotY;

    if (p.kind === 'pillar') {
      addBox(pg, 0.72, 5.2, 0.72, 0, 2.6, 0, concreteMat);
      addBox(pg, 0.80, 1.05, 0.80, 0, 0.525, 0, concreteDarkMat);
      addBox(pg, 0.82, 0.14, 0.82, 0, 1.08, 0, hazardYellowMat);
    } else if (p.kind === 'shutterGate') {
      // Wide corrugated steel rolling service gate with frame jambs & frost transom
      addBox(pg, 6.8, 3.65, 0.18, 0, 1.825, 0, shutterMat);
      for (let sy = 0.25; sy < 3.55; sy += 0.32) {
        addBox(pg, 6.55, 0.08, 0.24, 0, sy, 0.03, concreteDarkMat);
      }
      addBox(pg, 0.34, 3.9, 0.36, -3.52, 1.95, 0.08, steelMat);
      addBox(pg, 0.34, 3.9, 0.36, 3.52, 1.95, 0.08, steelMat);
      addBox(pg, 7.4, 0.32, 0.42, 0, 3.82, 0.08, steelMat);
      // Hazard yellow-black bumper bollards framing the gate
      for (const bx of [-3.55, 3.55]) {
        addBox(pg, 0.22, 0.95, 0.22, bx, 0.475, 0.42, hazardYellowMat);
        addBox(pg, 0.24, 0.18, 0.24, bx, 0.65, 0.42, rubberMat);
        addBox(pg, 0.24, 0.18, 0.24, bx, 0.30, 0.42, rubberMat);
      }
    } else if (p.kind === 'signBox') {
      addBox(pg, 4.35, 0.88, 0.24, 0, 4.32, 0, concreteDarkMat);
      if (signTex) {
        const face = new THREE.Mesh(
          new THREE.PlaneGeometry(4.15, 0.74),
          new THREE.MeshBasicMaterial({ map: signTex }),
        );
        face.position.set(0, 4.32, 0.13);
        pg.add(face);
      }
    } else if (p.kind === 'toolChest') {
      // Classic red rolling mechanic tool cabinet + upper toolbox + chrome handles
      addBox(pg, 1.38, 0.96, 0.62, 0, 0.56, 0, redPaintMat);
      addBox(pg, 1.24, 0.52, 0.50, 0, 1.30, -0.04, redPaintMat);
      for (let dy = 0.28; dy <= 0.92; dy += 0.16) {
        addBox(pg, 1.12, 0.03, 0.04, 0, dy, 0.33, alloyMat);
      }
      addBox(pg, 1.42, 0.06, 0.66, 0, 1.05, 0, rubberMat);
      for (const wx of [-0.55, 0.55]) {
        addBox(pg, 0.10, 0.10, 0.50, wx, 0.05, 0, rubberMat);
      }
    } else if (p.kind === 'workbench') {
      // Heavy steel & timber service workbench with pegboard & glowing desk lamp
      addBox(pg, 2.55, 0.10, 0.82, 0, 0.94, 0, woodMat);
      for (const lx of [-1.18, 1.18]) {
        for (const lz of [-0.34, 0.34]) {
          addBox(pg, 0.08, 0.94, 0.08, lx, 0.47, lz, steelMat);
        }
      }
      addBox(pg, 2.40, 0.06, 0.72, 0, 0.28, 0, steelMat);
      addBox(pg, 2.46, 0.92, 0.06, 0, 1.46, -0.38, concreteDarkMat);
      addBox(pg, 1.40, 0.08, 0.14, 0, 1.88, -0.26, sodiumLampMat);
      addBox(pg, 0.52, 0.28, 0.38, -0.65, 1.13, 0, redPaintMat);
    } else if (p.kind === 'tireStack') {
      // Stack of 4 winter tires + 1 leaning spare alloy wheel
      for (let k = 0; k < 4; k++) {
        const offX = k === 3 ? 0.04 : 0;
        const t = new THREE.Mesh(tireGeo, rubberMat);
        t.position.set(offX, 0.12 + k * 0.245, 0);
        pg.add(t);
        const r = new THREE.Mesh(rimGeo, alloyMat);
        r.position.set(offX, 0.12 + k * 0.245, 0);
        pg.add(r);
      }
      const lean = new THREE.Mesh(tireGeo, rubberMat);
      lean.rotation.z = Math.PI * 0.44;
      lean.position.set(0.56, 0.35, 0.12);
      pg.add(lean);
      const leanRim = new THREE.Mesh(rimGeo, alloyMat);
      leanRim.rotation.z = Math.PI * 0.44;
      leanRim.position.set(0.56, 0.35, 0.12);
      pg.add(leanRim);
    } else if (p.kind === 'oilDrum') {
      // Pair of 200L oil drums (industrial blue + Soviet red/rust)
      for (const [dx, dz, mat] of [
        [-0.36, 0, drumBlueMat],
        [0.36, 0.22, redPaintMat],
      ] as const) {
        const d = new THREE.Mesh(drumGeo, mat);
        d.position.set(dx, 0.46, dz);
        pg.add(d);
        for (const ry of [0.24, 0.68]) {
          const ring = new THREE.Mesh(drumRingGeo, steelMat);
          ring.position.set(dx, ry, dz);
          pg.add(ring);
        }
      }
    } else if (p.kind === 'shelf') {
      // Tall industrial steel parts rack with crates & canisters
      for (const lx of [-1.1, 1.1]) {
        for (const lz of [-0.32, 0.32]) {
          addBox(pg, 0.07, 2.35, 0.07, lx, 1.175, lz, steelMat);
        }
      }
      for (const sy of [0.35, 1.05, 1.75, 2.32]) {
        addBox(pg, 2.26, 0.06, 0.68, 0, sy, 0, steelMat);
      }
      addBox(pg, 0.62, 0.42, 0.50, -0.58, 0.59, 0, drumBlueMat);
      addBox(pg, 0.54, 0.38, 0.46, 0.42, 0.57, 0, woodMat);
      addBox(pg, 0.58, 0.40, 0.46, -0.32, 1.28, 0, redPaintMat);
      addBox(pg, 0.66, 0.42, 0.48, 0.54, 1.29, 0, hazardYellowMat);
    }

    group.add(pg);
  }

  return group;
}

export function installVisualAtmosphere(): void {
  if (typeof window === 'undefined') return;
  (window as unknown as Record<string, unknown>).__D95_ATMO__ = {
    GARAGE_CLEAR_RADIUS,
    GARAGE_STUDIO_LIGHTS,
    GARAGE_PROPS_LAYOUT,
    HIGHWAY_SIGN_SPECS,
    computeRoadAtmosphere,
    pickHighwaySignForChunk,
    makeHighwaySignCanvas,
    makeVolumetricConeMaterial,
    buildTrafficHeadlightBeams,
    buildGarageShowroomBay,
  };
}
