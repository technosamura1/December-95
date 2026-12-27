import { Career, rub, FUEL_PRICE } from './game/career.js?v=e6cd6caec25e';
import { NightRace } from './game/nightRace.js?v=e6cd6caec25e';
import { installW140 } from './game/w140.js?v=e6cd6caec25e';
import { installHandlingUpgrade } from './game/handlingUpgrade.js?v=e6cd6caec25e';
import { installTuningCatalog } from './game/tuningCatalog.js?v=e6cd6caec25e';
import { installE34AssetLoader } from './game/e34TextureEnhancer.js?v=e6cd6caec25e';
import { installE34BodyKitBuilder } from './game/e34BodyKitBuilder.js?v=e6cd6caec25e';
import { installE34LiveFeatures } from './game/e34LiveFeatures.js?v=e6cd6caec25e';
import { installWorldStockAssetLoader } from './game/worldStockAssets.js?v=e6cd6caec25e';
import { installVisualAtmosphere } from './game/visualAtmosphere.js?v=e6cd6caec25e';
import { deformGlbBuffer, deformCarVertex, glbLocalToCarSpace, carSpaceToGlbLocal, resolvePropImpact, stepDestructibleProp, createTrafficDamageState, applyTrafficImpact, stepTrafficKnockback, deformTrafficGlbBuffer, VAZ2107_GLB_TRANSFORM, VAZ2109_GLB_TRANSFORM, IDENTITY_TRAFFIC_TRANSFORM } from './game/destructibility.js?v=e6cd6caec25e';
import { ALLOWED_STYLE_IDS, ALLOWED_UI_FONT_IDS, UI_FONTS, DEFAULT_PIXEL_SETTINGS, normalizeStyleMode, normalizeUiFont, normalizePixelDensity, normalizePixelDepth, normalizePixelSettings, normalizeCameraMode, computeRenderTargetSize, computePixelShaderParams } from './game/visualStyles.js?v=e6cd6caec25e';
let store;
try {
    store = window.localStorage;
} catch  {}
const career = new Career(store);
Object.assign(window, {
    __D95_NIGHT_RACE__: NightRace,
    __D95_CAREER__: career,
    __D95_MONEY__: {
        rub,
        FUEL_PRICE
    }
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
script.src = './december95-engine.js?v=e6cd6caec25e';
script.async = false;
let savedMercedes = false;
try {
    savedMercedes = JSON.parse(localStorage.getItem('d95-' + career.key('activeVehicle')) || '{}')?.id === 1;
} catch  {}
const chooseMercedes = document.querySelector('[data-vehicle="1"]');
if (chooseMercedes) chooseMercedes.disabled = true;
readyMercedes.then(()=>{
    if (chooseMercedes) chooseMercedes.disabled = false;
    if (savedMercedes) document.body.appendChild(script);
});
if (!savedMercedes) document.body.appendChild(script);
