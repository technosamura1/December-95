export const DEFAULT_PIXEL_SETTINGS = {
    pixelDensity: 'classic',
    pixelDepth: '16bit',
    pixelDither: 100,
    pixelOutline: 100,
    pixelBloom: 110,
    pixelScanlines: 15,
    uiFont: 'departure'
};
export const UI_FONTS = [
    {
        id: 'departure',
        name: 'Departure Mono',
        tag: 'Лоу-фай моно · 11px',
        cssFamily: "'Departure Mono', monospace",
        sample: "Декабрь · BMW E34 · Продолжить"
    },
    {
        id: 'pixellari',
        name: 'Pixellari Cyrillic',
        tag: 'Игровой ретро · 16px',
        cssFamily: "'PixCyrillic', monospace",
        sample: "Декабрь · BMW E34 · Продолжить"
    },
    {
        id: 'terminus',
        name: 'Terminus',
        tag: 'Терминал 90-х · Чёткий',
        cssFamily: "'Terminus', monospace",
        sample: "Декабрь · BMW E34 · Продолжить"
    },
    {
        id: 'ark',
        name: 'Ark Pixel 12',
        tag: 'Hi-Bit готика · 12px',
        cssFamily: "'Ark Pixel 12', monospace",
        sample: "Декабрь · BMW E34 · Продолжить"
    },
    {
        id: 'tiny5',
        name: 'Tiny5',
        tag: 'Цифровой LCD · 5px',
        cssFamily: "'Tiny5', monospace",
        sample: "Декабрь · BMW E34 · Продолжить"
    }
];
export const ALLOWED_STYLE_IDS = [
    'pixel'
];
export const ALLOWED_DENSITY_IDS = [
    'chunky',
    'classic',
    'fine',
    'ultra'
];
export const ALLOWED_DEPTH_IDS = [
    '12bit',
    '16bit',
    '24bit'
];
export const ALLOWED_UI_FONT_IDS = [
    'departure',
    'pixellari',
    'terminus',
    'ark',
    'tiny5'
];
export const BAYER_4X4 = [
    0,
    8,
    2,
    10,
    12,
    4,
    14,
    6,
    3,
    11,
    1,
    9,
    15,
    7,
    13,
    5
];
export function normalizeStyleMode(_value) {
    return 'pixel';
}
export function normalizeUiFont(value) {
    if (value === 'departure' || value === 'pixellari' || value === 'terminus' || value === 'ark' || value === 'tiny5') {
        return value;
    }
    return 'departure';
}
export function normalizePixelDensity(value, legacyQuality) {
    if (value === 'chunky' || value === 'classic' || value === 'fine' || value === 'ultra') {
        return value;
    }
    if (legacyQuality === 'low') return 'chunky';
    if (legacyQuality === 'high') return 'fine';
    return 'classic';
}
export function normalizePixelDepth(value) {
    if (value === '12bit' || value === '16bit' || value === '24bit') {
        return value;
    }
    return '16bit';
}
function clampNum(v, min, max, fallback) {
    const n = typeof v === 'number' ? v : Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, n));
}
export function normalizePixelSettings(raw) {
    const r = raw || {};
    return {
        pixelDensity: normalizePixelDensity(r.pixelDensity, r.quality),
        pixelDepth: normalizePixelDepth(r.pixelDepth),
        pixelDither: clampNum(r.pixelDither, 0, 150, DEFAULT_PIXEL_SETTINGS.pixelDither),
        pixelOutline: clampNum(r.pixelOutline, 0, 150, DEFAULT_PIXEL_SETTINGS.pixelOutline),
        pixelBloom: clampNum(r.pixelBloom, 0, 160, DEFAULT_PIXEL_SETTINGS.pixelBloom),
        pixelScanlines: clampNum(r.pixelScanlines, 0, 100, DEFAULT_PIXEL_SETTINGS.pixelScanlines),
        uiFont: normalizeUiFont(r.uiFont)
    };
}
export function normalizeCameraMode(_value) {
    return 'iso';
}
export function computeRenderTargetSize(viewportW, viewportH, densityOrStyle = 'classic', quality = 'medium') {
    const safeW = Math.max(1, viewportW);
    const safeH = Math.max(1, viewportH);
    const minSide = Math.max(1, Math.min(safeW, safeH));
    const density = densityOrStyle === 'chunky' || densityOrStyle === 'classic' || densityOrStyle === 'fine' || densityOrStyle === 'ultra' ? densityOrStyle : normalizePixelDensity(undefined, quality);
    const targetShort = density === 'chunky' ? 216 : density === 'fine' ? 360 : density === 'ultra' ? 432 : 288;
    const scale = Math.min(1, targetShort / minSide);
    return {
        width: Math.max(1, Math.round(safeW * scale)),
        height: Math.max(1, Math.round(safeH * scale)),
        scale,
        pixelated: true,
        noMsaa: true
    };
}
export function computePixelShaderParams(raw) {
    const s = normalizePixelSettings(raw);
    const colorSteps = s.pixelDepth === '12bit' ? 10 : s.pixelDepth === '24bit' ? 28 : 16;
    const lumaSteps = s.pixelDepth === '12bit' ? 9 : s.pixelDepth === '24bit' ? 24 : 14;
    return {
        ditherAmt: s.pixelDither / 100,
        outlineAmt: s.pixelOutline / 100,
        bloomAmt: s.pixelBloom / 100,
        colorSteps,
        lumaSteps,
        scanlineAmt: s.pixelScanlines / 100
    };
}
