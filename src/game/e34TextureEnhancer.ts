import { parseGlb, type ParsedGlb } from './glbParser.ts';

export type E34PartRole =
  | 'interior'
  | 'body'
  | 'bodyCorrection'
  | 'hood'
  | 'trunk'
  | 'door'
  | 'glass'
  | 'headlight'
  | 'fog'
  | 'taillightOuter'
  | 'taillightInner'
  | 'plate'
  | 'badge'
  | 'trim'
  | 'exhaust';

export interface ExteriorPixelClassification {
  paintMask: number; // 0..1: 1 = repaintable painted bodywork
  metalMask: number; // 0..1: metallic/chrome specular weight
  glassMask: number; // 0..1: automotive glass / lens weight
  emissiveR: number; // 0..1: red taillight/brake emitter
  emissiveG: number; // 0..1: headlight/fog emitter
  emissiveB: number; // 0..1: amber turn-signal emitter
}

export interface WheelPixelClassification {
  alloyMask: number; // 0..1: recolorable metal alloy face
  rubberMask: number; // 0..1: matte black tire tread/sidewall
  badgeMask: number; // 0..1: center BMW roundel
}

/**
 * Semantic role assignment for each named mesh inside e34-body.glb.
 */
export function classifyE34PartRole(nodeName: string, materialName: string): E34PartRole {
  if (materialName === 'body-interior' || /^e34-body-[0-3]$/.test(nodeName)) return 'interior';
  if (materialName === 'body-paint-correction') return 'bodyCorrection';
  switch (nodeName) {
    case 'e34-body-12':
      return 'plate';
    case 'e34-body-13':
      return 'headlight';
    case 'e34-body-14':
    case 'e34-body-15':
    case 'e34-body-16':
      return 'trim';
    case 'e34-body-18':
    case 'e34-body-19':
      return 'glass';
    case 'e34-body-20':
      return 'fog';
    case 'e34-body-21':
      return 'taillightOuter';
    case 'e34-body-23':
      return 'hood';
    case 'e34-body-24':
      return 'taillightInner';
    case 'e34-body-25':
      return 'trunk';
    case 'e34-body-26':
    case 'e34-body-27':
      return 'door';
    case 'e34-body-28':
      return 'badge';
    case 'e34-body-29':
      return 'exhaust';
    default:
      return 'body';
  }
}

/**
 * Pure pixel classifier for the 2048x2048 exterior atlas (`source-body-white.png`).
 * Coordinates u, yTop are normalized in [0, 1] with yTop = 0 at TOP of image (canvas Y / height).
 */
export function classifyExteriorPixel(
  r: number,
  g: number,
  b: number,
  u: number,
  yTop: number,
): ExteriorPixelClassification {
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  const sat = maxC - minC;
  const luma = (r * 0.299 + g * 0.587 + b * 0.114) / 255;

  // 1. License plate strips (bottom-right)
  if (u >= 0.905 && yTop >= 0.600 && yTop <= 0.760) {
    return { paintMask: 0, metalMask: 0.22, glassMask: 0, emissiveR: 0, emissiveG: 0, emissiveB: 0 };
  }

  // 2. BMW Roundels (bottom-center-right)
  if (u >= 0.612 && u <= 0.692 && yTop >= 0.910 && yTop <= 0.960) {
    return { paintMask: 0, metalMask: 0.88, glassMask: 0.3, emissiveR: 0, emissiveG: 0, emissiveB: 0 };
  }

  // 3. Quad Headlights (top-left)
  if (u >= 0.212 && u <= 0.340 && yTop >= 0.008 && yTop <= 0.138) {
    const isLens = luma > 0.16 ? Math.min(1, (luma - 0.12) * 2.2) : 0;
    return {
      paintMask: 0,
      metalMask: 0.65,
      glassMask: 0.85,
      emissiveR: 0,
      emissiveG: isLens,
      emissiveB: 0,
    };
  }

  // 4. Front Fog Lights (just below headlights)
  if (u >= 0.278 && u <= 0.336 && yTop >= 0.136 && yTop <= 0.172) {
    const isLens = luma > 0.14 ? Math.min(1, (luma - 0.10) * 2.4) : 0;
    return {
      paintMask: 0,
      metalMask: 0.55,
      glassMask: 0.8,
      emissiveR: 0,
      emissiveG: isLens * 0.85,
      emissiveB: 0,
    };
  }

  // 5. Rear Taillights (upper-left-center)
  if (u >= 0.285 && u <= 0.382 && yTop >= 0.222 && yTop <= 0.310) {
    const isRed = r > 90 && r - g > 42 && g < 110;
    const isAmber = r > 110 && g > 70 && r - b > 65;
    return {
      paintMask: 0,
      metalMask: 0.45,
      glassMask: 0.9,
      emissiveR: isRed ? Math.min(1, (r - 60) / 140) : 0,
      emissiveG: 0,
      emissiveB: isAmber ? Math.min(1, (r - 80) / 130) : 0,
    };
  }

  // 6. Front Corner Amber Turn Signals (center between hood and roof)
  if (u >= 0.456 && u <= 0.542 && yTop >= 0.385 && yTop <= 0.434) {
    const isAmber = r > 80 && r - b > 35;
    return {
      paintMask: 0,
      metalMask: 0.4,
      glassMask: 0.85,
      emissiveR: 0,
      emissiveG: 0,
      emissiveB: isAmber ? Math.min(1, (r - 55) / 130) : 0,
    };
  }

  // 7. Glass regions (left column: windshield, rear window, side glass)
  if (u <= 0.228 && yTop >= 0.130 && yTop <= 0.595) {
    return { paintMask: 0, metalMask: 0.2, glassMask: 1, emissiveR: 0, emissiveG: 0, emissiveB: 0 };
  }

  // 8. Interior door card wood/leather panel (bottom-left)
  if (u <= 0.215 && yTop >= 0.596) {
    return { paintMask: 0, metalMask: 0.12, glassMask: 0, emissiveR: 0, emissiveG: 0, emissiveB: 0 };
  }

  // 9. Black rub strips along far left edge + exhaust / underbody (far top-left & far right)
  if (u <= 0.032 || (u <= 0.215 && yTop <= 0.130) || (u >= 0.885 && yTop <= 0.600)) {
    return { paintMask: 0, metalMask: 0.18, glassMask: 0, emissiveR: 0, emissiveG: 0, emissiveB: 0 };
  }

  // 10. Lower-right dark mechanical / grille parts
  if (u >= 0.720 && yTop >= 0.865) {
    return { paintMask: 0, metalMask: 0.25, glassMask: 0, emissiveR: 0, emissiveG: 0, emissiveB: 0 };
  }

  // 11. Neutral bright bodywork panels -> smooth paintability mask!
  // Painted panels on `source-body-white.png` are neutral white/silver-grey (low saturation, luma > 0.38).
  // Dark matte grille slats, rubber window seals, door handles, and recessed bumper vents have luma < 0.30.
  if (sat < 26 && luma > 0.34) {
    const smoothPaint = Math.max(0, Math.min(1, (luma - 0.34) / 0.22));
    return {
      paintMask: smoothPaint,
      metalMask: smoothPaint * 0.72,
      glassMask: 0,
      emissiveR: 0,
      emissiveG: 0,
      emissiveB: 0,
    };
  }

  // Subtle dark grey chrome/anodized trim (like kidney grille surround & exhaust tips)
  return {
    paintMask: 0,
    metalMask: luma > 0.22 ? 0.45 : 0.12,
    glassMask: 0,
    emissiveR: 0,
    emissiveG: 0,
    emissiveB: 0,
  };
}

/**
 * Pure pixel classifier for `wheel-0-baseColor_1.png` (BMW E34 turbine wheel + tire tread).
 * Center of BMW roundel on wheel atlas is around u = 0.588, yTop = 0.646, radius ~ 0.068.
 */
export function classifyWheelPixel(
  r: number,
  g: number,
  b: number,
  u: number,
  yTop: number,
): WheelPixelClassification {
  // Left strip (u < 0.245) & top-right inner dark circle -> matte rubber tire
  if (u < 0.245) {
    return { alloyMask: 0, rubberMask: 1, badgeMask: 0 };
  }
  const dx = u - 0.588;
  const dy = yTop - 0.646;
  const dist = Math.hypot(dx, dy);
  if (dist < 0.066) {
    return { alloyMask: 0, rubberMask: 0, badgeMask: 1 };
  }

  const luma = (r * 0.299 + g * 0.587 + b * 0.114) / 255;
  if (luma > 0.16 && dist < 0.39) {
    const alloy = Math.max(0, Math.min(1, (luma - 0.14) / 0.18));
    return { alloyMask: alloy, rubberMask: 1 - alloy, badgeMask: 0 };
  }
  return { alloyMask: 0, rubberMask: 1, badgeMask: 0 };
}

function drawRussian95Plate(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  plateMain = 'А 525 ЕМ',
  region = '78',
) {
  // Draw upright horizontal plate on an offscreen mini-canvas, then stamp into vertical UV strip
  // with exact orientation matching e34-body-12 / e34-body-25 UVs: rotate(-PI/2) + scale(1, -1).
  const pw = 512;
  const ph = 112;
  const pc = document.createElement('canvas');
  pc.width = pw;
  pc.height = ph;
  const g = pc.getContext('2d');
  if (!g) return;

  // Slightly weathered reflective 1995 St. Petersburg white enamel background
  const bg = g.createLinearGradient(0, 0, 0, ph);
  bg.addColorStop(0, '#f3f5f7');
  bg.addColorStop(0.55, '#e6eaef');
  bg.addColorStop(1, '#cfd6df');
  g.fillStyle = bg;
  g.fillRect(0, 0, pw, ph);

  // Subtle metallic stamped border + mounting screws
  g.strokeStyle = '#12151a';
  g.lineWidth = 7;
  g.strokeRect(5, 5, pw - 10, ph - 10);

  // Vertical region divider (GOST R 50577-93!)
  g.fillStyle = '#12151a';
  g.fillRect(382, 6, 5, ph - 12);

  // Main plate characters: А 525 ЕМ
  g.fillStyle = '#0e1116';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '900 72px "Arial Narrow", "Roboto Condensed", Arial, sans-serif';
  g.fillText(plateMain, 194, 59, 352);

  // Region code: 78 (Saint Petersburg 1995!)
  g.font = '900 50px "Arial Narrow", Arial, sans-serif';
  g.fillText(region, 444, 42, 108);

  // RUS label + tiny Russian tricolor flag
  g.font = '800 18px Arial, sans-serif';
  g.fillText('RUS', 424, 86);
  g.fillStyle = '#ffffff';
  g.fillRect(456, 75, 34, 6);
  g.fillStyle = '#1c4ed8';
  g.fillRect(456, 81, 34, 6);
  g.fillStyle = '#d62828';
  g.fillRect(456, 87, 34, 6);
  g.strokeStyle = '#1d2430';
  g.lineWidth = 1.5;
  g.strokeRect(456, 75, 34, 18);

  // Subtle winter road dusting at bottom edge
  const dust = g.createLinearGradient(0, ph * 0.65, 0, ph);
  dust.addColorStop(0, 'rgba(20, 26, 36, 0)');
  dust.addColorStop(1, 'rgba(20, 26, 36, 0.18)');
  g.fillStyle = dust;
  g.fillRect(0, ph * 0.65, pw, ph * 0.35);

  ctx.save();
  ctx.translate(x + w * 0.5, y + h * 0.5);
  ctx.rotate(-Math.PI / 2);
  ctx.scale(1, -1);
  ctx.drawImage(pc, -h * 0.5, -w * 0.5, h, w);
  ctx.restore();
}

function drawCrispBmwRoundel(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  // Outer chrome bezel
  const rim = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  rim.addColorStop(0, '#f4f8ff');
  rim.addColorStop(0.35, '#8c99ad');
  rim.addColorStop(0.65, '#3b4454');
  rim.addColorStop(1, '#dce6f5');
  ctx.fillStyle = rim;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // Gloss black annulus
  ctx.fillStyle = '#0c0f15';
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.89, 0, Math.PI * 2);
  ctx.fill();

  // Inner chrome divider ring
  ctx.strokeStyle = '#d8e3f2';
  ctx.lineWidth = Math.max(1.2, r * 0.055);
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.58, 0, Math.PI * 2);
  ctx.stroke();

  // Bavarian blue & pure white quarters
  const ir = r * 0.55;
  ctx.fillStyle = '#f2f6fb';
  ctx.beginPath();
  ctx.arc(cx, cy, ir, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1878d8';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, ir, -Math.PI, -Math.PI * 0.5);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, ir, 0, Math.PI * 0.5);
  ctx.closePath();
  ctx.fill();

  // Crisp cross hair lines
  ctx.strokeStyle = '#c8d6e8';
  ctx.lineWidth = Math.max(1, r * 0.04);
  ctx.beginPath();
  ctx.moveTo(cx - ir, cy);
  ctx.lineTo(cx + ir, cy);
  ctx.moveTo(cx, cy - ir);
  ctx.lineTo(cx, cy + ir);
  ctx.stroke();

  // Tiny "BMW" silver lettering along upper annulus
  ctx.fillStyle = '#e8f0fa';
  ctx.font = `900 ${Math.max(6, Math.round(r * 0.25))}px Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('M', cx, cy - r * 0.74);
  ctx.save();
  ctx.translate(cx - r * 0.52, cy - r * 0.50);
  ctx.rotate(-0.78);
  ctx.fillText('B', 0, 0);
  ctx.restore();
  ctx.save();
  ctx.translate(cx + r * 0.52, cy - r * 0.50);
  ctx.rotate(0.78);
  ctx.fillText('W', 0, 0);
  ctx.restore();

  // Glass dome highlight
  const hl = ctx.createRadialGradient(cx - r * 0.28, cy - r * 0.30, 1, cx, cy, r);
  hl.addColorStop(0, 'rgba(255,255,255,0.42)');
  hl.addColorStop(0.42, 'rgba(255,255,255,0.06)');
  hl.addColorStop(1, 'rgba(0,0,0,0.18)');
  ctx.fillStyle = hl;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.92, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSmokedHellaHeadlight(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  // Dark housing rim
  ctx.fillStyle = '#070a0f';
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.05, 0, Math.PI * 2);
  ctx.fill();

  // Thin machined silver bezel
  const bz = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  bz.addColorStop(0, '#eef5ff');
  bz.addColorStop(0.32, '#7d8a9e');
  bz.addColorStop(0.60, '#2e3645');
  bz.addColorStop(1, '#cedaef');
  ctx.fillStyle = bz;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.97, 0, Math.PI * 2);
  ctx.fill();

  // Smoked Hella crystal projector bowl
  const bowl = ctx.createRadialGradient(cx - r * 0.12, cy - r * 0.14, r * 0.08, cx, cy, r * 0.90);
  bowl.addColorStop(0, '#dde6f2');
  bowl.addColorStop(0.24, '#929eb0');
  bowl.addColorStop(0.56, '#4f5a6b');
  bowl.addColorStop(0.84, '#242b37');
  bowl.addColorStop(1, '#0c1018');
  ctx.fillStyle = bowl;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.90, 0, Math.PI * 2);
  ctx.fill();

  // Fluted vertical glass lens ribs + Hella smoked crosshairs
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.88, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = 'rgba(230,242,255,0.16)';
  ctx.lineWidth = Math.max(1, r * 0.035);
  for (let x = -r; x <= r; x += r * 0.16) {
    ctx.beginPath();
    ctx.moveTo(cx + x, cy - r);
    ctx.lineTo(cx + x, cy + r);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(10,14,22,0.72)';
  ctx.lineWidth = Math.max(1.5, r * 0.065);
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.9, cy);
  ctx.lineTo(cx + r * 0.9, cy);
  ctx.moveTo(cx, cy - r * 0.9);
  ctx.lineTo(cx, cy + r * 0.9);
  ctx.stroke();

  // Inner projector bulb lens glint
  const lens = ctx.createRadialGradient(cx, cy, 1, cx, cy, r * 0.36);
  lens.addColorStop(0, '#f4f8ff');
  lens.addColorStop(0.55, 'rgba(195,212,235,0.55)');
  lens.addColorStop(1, 'rgba(30,38,52,0)');
  ctx.fillStyle = lens;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.38, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export interface EnhancedExteriorTextures {
  albedoCanvas: HTMLCanvasElement;
  maskCanvas: HTMLCanvasElement;
  emissiveCanvas: HTMLCanvasElement;
}

export interface EnhancedInteriorTextures {
  albedoCanvas: HTMLCanvasElement;
  emissiveCanvas: HTMLCanvasElement;
}

export interface EnhancedWheelTextures {
  albedoCanvas: HTMLCanvasElement;
  maskCanvas: HTMLCanvasElement;
}

export function detectSoftwareWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null;
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : '';
    return /swiftshader|llvmpipe|software|mesa/i.test(renderer);
  } catch {
    return false;
  }
}

export function buildEnhancedExteriorTextures(
  sourceImg: HTMLImageElement | ImageBitmap,
  size = 2048,
): EnhancedExteriorTextures {
  const W = size;
  const H = size;
  const sc = W / 2048;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = W;
  albedoCanvas.height = H;
  const aCtx = albedoCanvas.getContext('2d')!;
  aCtx.drawImage(sourceImg, 0, 0, W, H);

  // 1. Upgrade 4 circular E34 headlights in-place on the exterior atlas
  const hlCenters: [number, number, number][] = [
    [504, 80, 38],
    [624, 80, 38],
    [500, 212, 38],
    [620, 212, 38],
  ];
  for (const [cx, cy, r] of hlCenters) {
    drawSmokedHellaHeadlight(aCtx, cx * sc, cy * sc, r * sc);
  }

  // 2. Upgrade both BMW roundel badges to sharp metallic emblems
  drawCrispBmwRoundel(aCtx, 1301 * sc, 1916 * sc, 26 * sc);
  drawCrispBmwRoundel(aCtx, 1368 * sc, 1916 * sc, 26 * sc);

  // 3. Replace both German Euro plates with authentic 1995 St. Petersburg Russian plates ("А 525 ЕМ | 78 RUS")
  drawRussian95Plate(aCtx, 1878 * sc, 1254 * sc, 72 * sc, 258 * sc, 'А 525 ЕМ', '78');
  drawRussian95Plate(aCtx, 1962 * sc, 1254 * sc, 72 * sc, 258 * sc, 'А 525 ЕМ', '78');

  // 4. Add subtle fluted glass rib detail over taillights & amber front corner turn signals
  aCtx.save();
  aCtx.strokeStyle = 'rgba(255,235,210,0.14)';
  aCtx.lineWidth = Math.max(1, 2 * sc);
  for (let x = 602; x <= 758; x += 6) {
    aCtx.beginPath();
    aCtx.moveTo(x * sc, 466 * sc);
    aCtx.lineTo(x * sc, 616 * sc);
    aCtx.stroke();
  }
  for (let x = 954; x <= 1090; x += 6) {
    aCtx.beginPath();
    aCtx.moveTo(x * sc, 806 * sc);
    aCtx.lineTo(x * sc, 872 * sc);
    aCtx.stroke();
  }
  aCtx.restore();

  // 5. Pixel-level contrast refinement + exact RGBA Material Mask & Emissive Lamp Mask generation
  const imgData = aCtx.getImageData(0, 0, W, H);
  const src = imgData.data;

  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = W;
  maskCanvas.height = H;
  const mCtx = maskCanvas.getContext('2d')!;
  const maskData = mCtx.createImageData(W, H);
  const md = maskData.data;

  const emissiveCanvas = document.createElement('canvas');
  emissiveCanvas.width = W;
  emissiveCanvas.height = H;
  const eCtx = emissiveCanvas.getContext('2d')!;
  const emData = eCtx.createImageData(W, H);
  const ed = emData.data;

  const invW = 1 / W;
  const invH = 1 / H;
  for (let y = 0; y < H; y++) {
    const yTop = y * invH;
    const rowOff = y * W * 4;
    for (let x = 0; x < W; x++) {
      const idx = rowOff + x * 4;
      const r = src[idx];
      const g = src[idx + 1];
      const b = src[idx + 2];
      const u = x * invW;

      const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
      const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
      const sat = maxC - minC;
      const luma = (r * 0.299 + g * 0.587 + b * 0.114) * (1 / 255);

      let paintMask = 0;
      let metalMask = 0.12;
      let glassMask = 0;
      let emissiveR = 0;
      let emissiveG = 0;
      let emissiveB = 0;

      if (u >= 0.905 && yTop >= 0.600 && yTop <= 0.760) {
        metalMask = 0.22;
      } else if (u >= 0.612 && u <= 0.692 && yTop >= 0.910 && yTop <= 0.960) {
        metalMask = 0.88;
        glassMask = 0.3;
      } else if (u >= 0.212 && u <= 0.340 && yTop >= 0.008 && yTop <= 0.138) {
        metalMask = 0.65;
        glassMask = 0.85;
        if (luma > 0.16) {
          const v = (luma - 0.12) * 2.2;
          emissiveG = v > 1 ? 1 : v;
        }
      } else if (u >= 0.278 && u <= 0.336 && yTop >= 0.136 && yTop <= 0.172) {
        metalMask = 0.55;
        glassMask = 0.8;
        if (luma > 0.14) {
          const v = (luma - 0.10) * 2.4;
          emissiveG = (v > 1 ? 1 : v) * 0.85;
        }
      } else if (u >= 0.285 && u <= 0.382 && yTop >= 0.222 && yTop <= 0.310) {
        metalMask = 0.45;
        glassMask = 0.9;
        if (r > 90 && r - g > 42 && g < 110) {
          const v = (r - 60) / 140;
          emissiveR = v > 1 ? 1 : v;
        }
        if (r > 110 && g > 70 && r - b > 65) {
          const v = (r - 80) / 130;
          emissiveB = v > 1 ? 1 : v;
        }
      } else if (u >= 0.456 && u <= 0.542 && yTop >= 0.385 && yTop <= 0.434) {
        metalMask = 0.4;
        glassMask = 0.85;
        if (r > 80 && r - b > 35) {
          const v = (r - 55) / 130;
          emissiveB = v > 1 ? 1 : v;
        }
      } else if (u <= 0.228 && yTop >= 0.130 && yTop <= 0.595) {
        metalMask = 0.2;
        glassMask = 1;
      } else if (u <= 0.215 && yTop >= 0.596) {
        metalMask = 0.12;
      } else if (u <= 0.032 || (u <= 0.215 && yTop <= 0.130) || (u >= 0.885 && yTop <= 0.600)) {
        metalMask = 0.18;
      } else if (u >= 0.720 && yTop >= 0.865) {
        metalMask = 0.25;
      } else if (sat < 26 && luma > 0.34) {
        const sp = (luma - 0.34) / 0.22;
        paintMask = sp > 1 ? 1 : sp < 0 ? 0 : sp;
        metalMask = paintMask * 0.72;
      } else {
        metalMask = luma > 0.22 ? 0.45 : 0.12;
      }

      md[idx] = (paintMask * 255 + 0.5) | 0;
      md[idx + 1] = (metalMask * 255 + 0.5) | 0;
      md[idx + 2] = (glassMask * 255 + 0.5) | 0;
      md[idx + 3] = 255;

      ed[idx] = (emissiveR * 255 + 0.5) | 0;
      ed[idx + 1] = (emissiveG * 255 + 0.5) | 0;
      ed[idx + 2] = (emissiveB * 255 + 0.5) | 0;
      ed[idx + 3] = 255;

      if (paintMask > 0.5) {
        let ao = ((0.54 + luma * 0.52) * 255 + 0.5) | 0;
        if (ao < 120) ao = 120;
        else if (ao > 255) ao = 255;
        src[idx] = ao;
        src[idx + 1] = ao;
        src[idx + 2] = ao;
      } else if (emissiveR > 0.15) {
        const nr = (r * 1.18 + 0.5) | 0;
        src[idx] = nr > 255 ? 255 : nr;
        src[idx + 1] = (g * 0.72 + 0.5) | 0;
        src[idx + 2] = (b * 0.72 + 0.5) | 0;
      } else if (emissiveB > 0.15) {
        const nr = (r * 1.2 + 0.5) | 0;
        const ng = (g * 1.06 + 0.5) | 0;
        src[idx] = nr > 255 ? 255 : nr;
        src[idx + 1] = ng > 255 ? 255 : ng;
        src[idx + 2] = (b * 0.55 + 0.5) | 0;
      }
    }
  }

  aCtx.putImageData(imgData, 0, 0);
  mCtx.putImageData(maskData, 0, 0);
  eCtx.putImageData(emData, 0, 0);

  return { albedoCanvas, maskCanvas, emissiveCanvas };
}

export function buildEnhancedInteriorTexture(
  sourceImg: HTMLImageElement | ImageBitmap,
  size = 1024,
): EnhancedInteriorTextures {
  const W = size;
  const H = size;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = W;
  albedoCanvas.height = H;
  const aCtx = albedoCanvas.getContext('2d')!;
  aCtx.drawImage(sourceImg, 0, 0, W, H);

  const emissiveCanvas = document.createElement('canvas');
  emissiveCanvas.width = W;
  emissiveCanvas.height = H;
  const eCtx = emissiveCanvas.getContext('2d')!;

  const imgData = aCtx.getImageData(0, 0, W, H);
  const src = imgData.data;
  const emData = eCtx.createImageData(W, H);
  const ed = emData.data;

  for (let i = 0; i < src.length; i += 4) {
    const r = src[i];
    const g = src[i + 1];
    const b = src[i + 2];

    // Detect iconic BMW E34 amber/orange backlit gauge dials & dash buttons
    const isOrangeGauge = r > 125 && r - b > 65 && g > 35 && g < 185;
    if (isOrangeGauge) {
      const strength = Math.min(1, (r - 110) / 120);
      ed[i] = Math.round(255 * strength);
      ed[i + 1] = Math.round(132 * strength);
      ed[i + 2] = Math.round(28 * strength);
      ed[i + 3] = 255;
      src[i] = Math.min(255, Math.round(r * 1.15));
      src[i + 1] = Math.min(255, Math.round(g * 1.04));
    } else {
      ed[i] = 0;
      ed[i + 1] = 0;
      ed[i + 2] = 0;
      ed[i + 3] = 255;
      // Richer deep charcoal Nappa leather contrast
      src[i] = Math.min(255, Math.max(0, Math.round((r - 128) * 1.12 + 122)));
      src[i + 1] = Math.min(255, Math.max(0, Math.round((g - 128) * 1.12 + 122)));
      src[i + 2] = Math.min(255, Math.max(0, Math.round((b - 128) * 1.12 + 124)));
    }
  }

  aCtx.putImageData(imgData, 0, 0);
  eCtx.putImageData(emData, 0, 0);
  return { albedoCanvas, emissiveCanvas };
}

export function buildEnhancedWheelTextures(
  sourceImg: HTMLImageElement | ImageBitmap,
  size = 1024,
): EnhancedWheelTextures {
  const W = size;
  const H = size;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = W;
  albedoCanvas.height = H;
  const aCtx = albedoCanvas.getContext('2d')!;
  aCtx.imageSmoothingEnabled = true;
  aCtx.imageSmoothingQuality = 'high';
  aCtx.drawImage(sourceImg, 0, 0, W, H);

  // Add subtle radial machined aluminum sheen & lug-nut ring detail on the E34 turbine wheel face
  const cx = Math.round(0.588 * W);
  const cy = Math.round(0.646 * H);
  const faceR = Math.round(0.352 * W);

  aCtx.save();
  aCtx.globalCompositeOperation = 'overlay';
  const sheen = aCtx.createRadialGradient(cx, cy, faceR * 0.18, cx, cy, faceR);
  sheen.addColorStop(0, 'rgba(255,255,255,0.28)');
  sheen.addColorStop(0.55, 'rgba(210,222,238,0.16)');
  sheen.addColorStop(0.84, 'rgba(255,255,255,0.26)');
  sheen.addColorStop(1, 'rgba(40,48,62,0.18)');
  aCtx.fillStyle = sheen;
  aCtx.beginPath();
  aCtx.arc(cx, cy, faceR, 0, Math.PI * 2);
  aCtx.fill();
  aCtx.restore();

  // Stamp crisp high-res BMW center cap roundel right over the blurry 512px original
  drawCrispBmwRoundel(aCtx, cx, cy, Math.round(0.062 * W));

  // Enhance rubber tire tread ribs along left strip (x < 0.24 * W)
  aCtx.save();
  aCtx.strokeStyle = 'rgba(255,255,255,0.06)';
  aCtx.lineWidth = Math.max(1.5, 3 * (W / 1024));
  const step = Math.round(22 * (H / 1024));
  for (let y = 0; y < H; y += step) {
    aCtx.beginPath();
    aCtx.moveTo(8 * (W / 1024), y);
    aCtx.lineTo(100 * (W / 1024), y + 10 * (H / 1024));
    aCtx.lineTo(226 * (W / 1024), y);
    aCtx.stroke();
  }
  aCtx.restore();

  // Generate wheel alloy/rubber/badge mask
  const imgData = aCtx.getImageData(0, 0, W, H);
  const src = imgData.data;

  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = W;
  maskCanvas.height = H;
  const mCtx = maskCanvas.getContext('2d')!;
  const maskData = mCtx.createImageData(W, H);
  const md = maskData.data;

  const invW = 1 / W;
  const invH = 1 / H;
  for (let y = 0; y < H; y++) {
    const dy = y * invH - 0.646;
    const dy2 = dy * dy;
    const rowOff = y * W * 4;
    for (let x = 0; x < W; x++) {
      const idx = rowOff + x * 4;
      const u = x * invW;
      let alloyMask = 0;
      let rubberMask = 1;
      let badgeMask = 0;

      if (u >= 0.245) {
        const dx = u - 0.588;
        const d2 = dx * dx + dy2;
        if (d2 < 0.004356) {
          rubberMask = 0;
          badgeMask = 1;
        } else if (d2 < 0.1521) {
          const luma = (src[idx] * 0.299 + src[idx + 1] * 0.587 + src[idx + 2] * 0.114) * (1 / 255);
          if (luma > 0.16) {
            const a = (luma - 0.14) / 0.18;
            alloyMask = a > 1 ? 1 : a;
            rubberMask = 1 - alloyMask;
            if (alloyMask > 0.4) {
              const bVal = (Math.pow(luma, 0.78) * 265 + 0.5) | 0;
              const boost = bVal > 255 ? 255 : bVal;
              const bBlue = (boost * 1.02 + 0.5) | 0;
              src[idx] = boost;
              src[idx + 1] = boost;
              src[idx + 2] = bBlue > 255 ? 255 : bBlue;
            }
          }
        }
      }

      md[idx] = (alloyMask * 255 + 0.5) | 0;
      md[idx + 1] = (rubberMask * 255 + 0.5) | 0;
      md[idx + 2] = (badgeMask * 255 + 0.5) | 0;
      md[idx + 3] = 255;
    }
  }

  aCtx.putImageData(imgData, 0, 0);
  mCtx.putImageData(maskData, 0, 0);
  return { albedoCanvas, maskCanvas };
}

async function decodeImageBytes(bytes: Uint8Array, mimeType: string): Promise<HTMLImageElement> {
  const blob = new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], {
    type: mimeType,
  });
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.decoding = 'async';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Failed to decode GLB embedded texture'));
      img.src = url;
    });
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export interface LoadedE34Assets {
  body: ParsedGlb;
  wheel: ParsedGlb;
  exterior: EnhancedExteriorTextures;
  interior: EnhancedInteriorTextures;
  wheelTex: EnhancedWheelTextures;
  isSoftwareGl: boolean;
  classifyE34PartRole: typeof classifyE34PartRole;
}

export interface D95E34AssetAPI {
  readyPromise: Promise<LoadedE34Assets | null>;
  getAssets: () => LoadedE34Assets | null;
  classifyE34PartRole: typeof classifyE34PartRole;
}

async function loadAllE34Assets(): Promise<LoadedE34Assets | null> {
  try {
    const isSoftwareGl = detectSoftwareWebGL();
    const [bodyResp, wheelResp] = await Promise.all([
      fetch('/models/e34/e34-body.glb'),
      fetch('/models/e34/e34-wheel.glb'),
    ]);
    if (!bodyResp.ok || !wheelResp.ok) {
      throw new Error(`HTTP ${bodyResp.status} / ${wheelResp.status}`);
    }
    const [bodyBuf, wheelBuf] = await Promise.all([
      bodyResp.arrayBuffer(),
      wheelResp.arrayBuffer(),
    ]);
    const body = parseGlb(bodyBuf);
    const wheel = parseGlb(wheelBuf);

    const [interiorImg, exteriorImg, wheelImg] = await Promise.all([
      decodeImageBytes(body.images[0].bytes, body.images[0].mimeType),
      decodeImageBytes(body.images[1].bytes, body.images[1].mimeType),
      decodeImageBytes(wheel.images[0].bytes, wheel.images[0].mimeType),
    ]);

    const isMobile = typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches;
    const extSize = isSoftwareGl || isMobile ? 1024 : 1536;
    const subSize = isSoftwareGl || isMobile ? 512 : 768;

    const exterior = buildEnhancedExteriorTextures(exteriorImg, extSize);
    await new Promise<void>((r) => setTimeout(r, 0));
    const interior = buildEnhancedInteriorTexture(interiorImg, subSize);
    await new Promise<void>((r) => setTimeout(r, 0));
    const wheelTex = buildEnhancedWheelTextures(wheelImg, subSize);

    return {
      body,
      wheel,
      exterior,
      interior,
      wheelTex,
      isSoftwareGl,
      classifyE34PartRole,
    };
  } catch (err) {
    console.warn('[D95] Failed to load E34 GLB assets, keeping fallback:', err);
    return null;
  }
}

export function installE34AssetLoader(): D95E34AssetAPI {
  let cached: LoadedE34Assets | null = null;
  const readyPromise = loadAllE34Assets().then((assets) => {
    cached = assets;
    return assets;
  });
  const api: D95E34AssetAPI = {
    readyPromise,
    getAssets: () => cached,
    classifyE34PartRole,
  };
  (window as unknown as { __D95_E34_ASSET__?: D95E34AssetAPI }).__D95_E34_ASSET__ = api;
  return api;
}
