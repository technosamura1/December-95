import { installHandlingUpgrade } from './game/handlingUpgrade.js?v=1ace94a1a66a';
import { installTuningCatalog } from './game/tuningCatalog.js?v=1ace94a1a66a';
import { installE34AssetLoader } from './game/e34TextureEnhancer.js?v=1ace94a1a66a';
import { installE34BodyKitBuilder } from './game/e34BodyKitBuilder.js?v=1ace94a1a66a';
import { installE34LiveFeatures } from './game/e34LiveFeatures.js?v=1ace94a1a66a';
import { installWorldStockAssetLoader } from './game/worldStockAssets.js?v=1ace94a1a66a';
import { deformGlbBuffer, deformCarVertex, glbLocalToCarSpace, carSpaceToGlbLocal, resolvePropImpact, stepDestructibleProp, createTrafficDamageState, applyTrafficImpact, stepTrafficKnockback, deformTrafficGlbBuffer, VAZ2107_GLB_TRANSFORM, VAZ2109_GLB_TRANSFORM, IDENTITY_TRAFFIC_TRANSFORM } from './game/destructibility.js?v=1ace94a1a66a';
import { ALLOWED_STYLE_IDS, ALLOWED_UI_FONT_IDS, UI_FONTS, DEFAULT_PIXEL_SETTINGS, normalizeStyleMode, normalizeUiFont, normalizePixelDensity, normalizePixelDepth, normalizePixelSettings, normalizeCameraMode, computeRenderTargetSize, computePixelShaderParams } from './game/visualStyles.js?v=1ace94a1a66a';
installHandlingUpgrade();
installTuningCatalog();
installE34AssetLoader();
installE34BodyKitBuilder();
installE34LiveFeatures();
installWorldStockAssetLoader();
window.__D95_STYLES__ = {
    ALLOWED_STYLE_IDS,
    ALLOWED_UI_FONT_IDS,
    UI_FONTS,
    DEFAULT_PIXEL_SETTINGS,
    normalizeStyleMode,
    normalizeUiFont,
    normalizePixelDensity,
    normalizePixelDepth,
    normalizePixelSettings,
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
script.src = './december95-engine.js?v=1ace94a1a66a';
script.async = false;
document.body.appendChild(script);
