export const DEFAULT_PIXEL_SETTINGS = {
    pixelDensity: 'classic',
    pixelPalette: 'winter95',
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
        sample: "Зима ’95 · BMW E34 · Продолжить"
    },
    {
        id: 'pixellari',
        name: 'Pixellari Cyrillic',
        tag: 'Игровой ретро · 16px',
        cssFamily: "'PixCyrillic', monospace",
        sample: "Зима ’95 · BMW E34 · Продолжить"
    },
    {
        id: 'terminus',
        name: 'Terminus',
        tag: 'Терминал 90-х · Чёткий',
        cssFamily: "'Terminus', monospace",
        sample: "Зима ’95 · BMW E34 · Продолжить"
    },
    {
        id: 'ark',
        name: 'Ark Pixel 12',
        tag: 'Hi-Bit готика · 12px',
        cssFamily: "'Ark Pixel 12', monospace",
        sample: "Зима ’95 · BMW E34 · Продолжить"
    },
    {
        id: 'tiny5',
        name: 'Tiny5',
        tag: 'Цифровой LCD · 5px',
        cssFamily: "'Tiny5', monospace",
        sample: "Зима ’95 · BMW E34 · Продолжить"
    }
];
export const PIXEL_PALETTES = [
    {
        id: 'winter95',
        index: 0,
        label: "Зима '95",
        shortLabel: "Зима '95",
        photoLabel: "ПИКСЕЛЬ · ЗИМА '95"
    },
    {
        id: 'neonoir',
        index: 1,
        label: 'Нео-Нуар',
        shortLabel: 'Нео-Нуар',
        photoLabel: 'ПИКСЕЛЬ · НЕО-НУАР'
    },
    {
        id: 'amber',
        index: 2,
        label: "Закат '95",
        shortLabel: "Закат '95",
        photoLabel: "ПИКСЕЛЬ · ЗАКАТ '95"
    },
    {
        id: 'frost',
        index: 3,
        label: 'Ледяная ночь',
        shortLabel: 'Мороз',
        photoLabel: 'ПИКСЕЛЬ · ЛЕДЯНАЯ НОЧЬ'
    }
];
export const ALLOWED_STYLE_IDS = [
    'pixel'
];
export const ALLOWED_PALETTE_IDS = [
    'winter95',
    'neonoir',
    'amber',
    'frost'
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
export function normalizePixelPalette(value) {
    if (value === 'winter95' || value === 'neonoir' || value === 'amber' || value === 'frost') {
        return value;
    }
    return 'winter95';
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
        pixelPalette: normalizePixelPalette(r.pixelPalette),
        pixelDepth: normalizePixelDepth(r.pixelDepth),
        pixelDither: clampNum(r.pixelDither, 0, 150, DEFAULT_PIXEL_SETTINGS.pixelDither),
        pixelOutline: clampNum(r.pixelOutline, 0, 150, DEFAULT_PIXEL_SETTINGS.pixelOutline),
        pixelBloom: clampNum(r.pixelBloom, 0, 160, DEFAULT_PIXEL_SETTINGS.pixelBloom),
        pixelScanlines: clampNum(r.pixelScanlines, 0, 100, DEFAULT_PIXEL_SETTINGS.pixelScanlines),
        uiFont: normalizeUiFont(r.uiFont)
    };
}
export function cyclePixelPalette(current) {
    const safe = normalizePixelPalette(current);
    const idx = ALLOWED_PALETTE_IDS.indexOf(safe);
    return ALLOWED_PALETTE_IDS[(idx + 1) % ALLOWED_PALETTE_IDS.length];
}
export function getPaletteMeta(value) {
    const id = normalizePixelPalette(value);
    return PIXEL_PALETTES.find((p)=>p.id === id) ?? PIXEL_PALETTES[0];
}
export function getStyleMeta(palette) {
    return getPaletteMeta(palette);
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
    const pal = getPaletteMeta(s.pixelPalette);
    const colorSteps = s.pixelDepth === '12bit' ? 10 : s.pixelDepth === '24bit' ? 28 : 16;
    const lumaSteps = s.pixelDepth === '12bit' ? 9 : s.pixelDepth === '24bit' ? 24 : 14;
    return {
        paletteId: pal.index,
        ditherAmt: s.pixelDither / 100,
        outlineAmt: s.pixelOutline / 100,
        bloomAmt: s.pixelBloom / 100,
        colorSteps,
        lumaSteps,
        scanlineAmt: s.pixelScanlines / 100
    };
}
