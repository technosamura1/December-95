import { NightRace } from './game/nightRace.js?v=400288a7cbbe';
import { installW140 } from './game/w140.js?v=400288a7cbbe';
import { installHandlingUpgrade } from './game/handlingUpgrade.js?v=400288a7cbbe';
import { installTuningCatalog } from './game/tuningCatalog.js?v=400288a7cbbe';
import { installE34AssetLoader } from './game/e34TextureEnhancer.js?v=400288a7cbbe';
import { installE34BodyKitBuilder } from './game/e34BodyKitBuilder.js?v=400288a7cbbe';
import { installE34LiveFeatures } from './game/e34LiveFeatures.js?v=400288a7cbbe';
import { installWorldStockAssetLoader } from './game/worldStockAssets.js?v=400288a7cbbe';
import { installVisualAtmosphere } from './game/visualAtmosphere.js?v=400288a7cbbe';
import { deformGlbBuffer, deformCarVertex, glbLocalToCarSpace, carSpaceToGlbLocal, resolvePropImpact, stepDestructibleProp, createTrafficDamageState, applyTrafficImpact, stepTrafficKnockback, deformTrafficGlbBuffer, VAZ2107_GLB_TRANSFORM, VAZ2109_GLB_TRANSFORM, IDENTITY_TRAFFIC_TRANSFORM } from './game/destructibility.js?v=400288a7cbbe';
import { ALLOWED_STYLE_IDS, ALLOWED_UI_FONT_IDS, UI_FONTS, DEFAULT_PIXEL_SETTINGS, normalizeStyleMode, normalizeUiFont, normalizePixelDensity, normalizePixelDepth, normalizePixelSettings, normalizeCameraMode, computeRenderTargetSize, computePixelShaderParams } from './game/visualStyles.js?v=400288a7cbbe';
Object.assign(window, {
    __D95_NIGHT_RACE__: NightRace
});
installHandlingUpgrade();
installTuningCatalog();
installE34AssetLoader();
const readyMercedes = installW140(installE34BodyKitBuilder());
installE34LiveFeatures();
installWorldStockAssetLoader();
installVisualAtmosphere();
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
script.src = './december95-engine.js?v=400288a7cbbe';
script.async = false;
let savedMercedes = false;
try {
    savedMercedes = JSON.parse(localStorage.getItem('d95-activeVehicle') || '{}')?.id === 1;
} catch  {}
const chooseMercedes = document.querySelector('[data-vehicle="1"]');
if (chooseMercedes) chooseMercedes.disabled = true;
readyMercedes.then(()=>{
    if (chooseMercedes) chooseMercedes.disabled = false;
    if (savedMercedes) document.body.appendChild(script);
});
if (!savedMercedes) document.body.appendChild(script);
