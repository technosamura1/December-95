import { installHandlingUpgrade } from './game/handlingUpgrade.js';
import { installTuningCatalog } from './game/tuningCatalog.js';
import { installE34AssetLoader } from './game/e34TextureEnhancer.js';
import { installE34BodyKitBuilder } from './game/e34BodyKitBuilder.js';
import { installE34LiveFeatures } from './game/e34LiveFeatures.js';
import { installWorldStockAssetLoader } from './game/worldStockAssets.js';
import { deformGlbBuffer, deformCarVertex, glbLocalToCarSpace, carSpaceToGlbLocal, resolvePropImpact, stepDestructibleProp, createTrafficDamageState, applyTrafficImpact, stepTrafficKnockback, deformTrafficGlbBuffer, VAZ2107_GLB_TRANSFORM, VAZ2109_GLB_TRANSFORM, IDENTITY_TRAFFIC_TRANSFORM } from './game/destructibility.js';
import { ALLOWED_STYLE_IDS, ALLOWED_PALETTE_IDS, ALLOWED_UI_FONT_IDS, PIXEL_PALETTES, UI_FONTS, DEFAULT_PIXEL_SETTINGS, normalizeStyleMode, normalizeUiFont, normalizePixelDensity, normalizePixelPalette, normalizePixelDepth, normalizePixelSettings, cyclePixelPalette, getPaletteMeta, getStyleMeta, normalizeCameraMode, computeRenderTargetSize, computePixelShaderParams } from './game/visualStyles.js';
installHandlingUpgrade();
installTuningCatalog();
installE34AssetLoader();
installE34BodyKitBuilder();
installE34LiveFeatures();
installWorldStockAssetLoader();
window.__D95_STYLES__ = {
    ALLOWED_STYLE_IDS,
    ALLOWED_PALETTE_IDS,
    ALLOWED_UI_FONT_IDS,
    PIXEL_PALETTES,
    UI_FONTS,
    DEFAULT_PIXEL_SETTINGS,
    normalizeStyleMode,
    normalizeUiFont,
    normalizePixelDensity,
    normalizePixelPalette,
    normalizePixelDepth,
    normalizePixelSettings,
    cyclePixelPalette,
    getPaletteMeta,
    getStyleMeta,
    normalizeCameraMode,
    computeRenderTargetSize,
    computePixelShaderParams
};
window.__D95_DESTRUCT__ = {
    deformGlbBuffer,
    deformCarVertex,
    glbLocalToCarSpace,
    carSpaceToGlbLocal,
    resolvePropImpact,
    stepDestructibleProp,
    createTrafficDamageState,
    applyTrafficImpact,
    stepTrafficKnockback,
    deformTrafficGlbBuffer,
    VAZ2107_GLB_TRANSFORM,
    VAZ2109_GLB_TRANSFORM,
    IDENTITY_TRAFFIC_TRANSFORM
};
const script = document.createElement('script');
script.src = './december95-engine.js';
script.async = false;
document.body.appendChild(script);
