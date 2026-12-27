import { createRoad } from './game/road.js?v=fe81c9d5af03';
import { buildRoadMesh } from './game/roadMesh.js?v=fe81c9d5af03';
import { createWinterFronts } from './game/winter.js?v=fe81c9d5af03';
import { createRingUpdates } from './game/ringUpdates.js?v=fe81c9d5af03';
import { Career, rub, FUEL_PRICE } from './game/career.js?v=fe81c9d5af03';
import { NightRace } from './game/nightRace.js?v=fe81c9d5af03';
import { installW140 } from './game/w140.js?v=fe81c9d5af03';
import { installHandlingUpgrade } from './game/handlingUpgrade.js?v=fe81c9d5af03';
import { installTuningCatalog } from './game/tuningCatalog.js?v=fe81c9d5af03';
import { installE34AssetLoader } from './game/e34TextureEnhancer.js?v=fe81c9d5af03';
import { installE34BodyKitBuilder } from './game/e34BodyKitBuilder.js?v=fe81c9d5af03';
import { installE34LiveFeatures } from './game/e34LiveFeatures.js?v=fe81c9d5af03';
import { installWorldStockAssetLoader } from './game/worldStockAssets.js?v=fe81c9d5af03';
import { installWorldModelLoader } from './game/worldModelLoader.js?v=fe81c9d5af03';
import { installVisualAtmosphere } from './game/visualAtmosphere.js?v=fe81c9d5af03';
import { deformGlbBuffer, deformCarVertex, glbLocalToCarSpace, carSpaceToGlbLocal, resolvePropImpact, stepDestructibleProp, createTrafficDamageState, applyTrafficImpact, stepTrafficKnockback, deformTrafficGlbBuffer, VAZ2107_GLB_TRANSFORM, VAZ2109_GLB_TRANSFORM, IDENTITY_TRAFFIC_TRANSFORM } from './game/destructibility.js?v=fe81c9d5af03';
import { ALLOWED_STYLE_IDS, ALLOWED_UI_FONT_IDS, UI_FONTS, DEFAULT_PIXEL_SETTINGS, normalizeStyleMode, normalizeUiFont, normalizePixelDensity, normalizePixelDepth, normalizePixelSettings, normalizeCameraMode, computeRenderTargetSize, computePixelShaderParams } from './game/visualStyles.js?v=fe81c9d5af03';
let store;
try {
    store = window.localStorage;
} catch  {}
const career = new Career(store);
Object.assign(window, {
    __D95_RUNTIME__: {
        createRoad,
        buildRoadMesh,
        createWinterFronts,
        createRingUpdates
    },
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
installWorldModelLoader();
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
script.src = './december95-engine.js?v=fe81c9d5af03';
script.async = false;
const savedCar = career.garageValue('activeVehicle');
let savedMercedes = savedCar?.id === 1;
if (!savedCar) try {
    savedMercedes = JSON.parse(store?.getItem('d95-' + career.key('activeVehicle')) || '{}')?.id === 1;
} catch  {}
script.onerror = ()=>{
    const error = document.getElementById('loadErr');
    if (error) error.textContent = 'Не удалось загрузить игру. Проверь соединение и обнови страницу.';
};
const chooseMercedes = document.querySelector('[data-vehicle="1"]');
if (chooseMercedes) chooseMercedes.disabled = true;
readyMercedes.then(()=>{
    if (chooseMercedes) chooseMercedes.disabled = false;
    if (savedMercedes) document.body.appendChild(script);
});
if (!savedMercedes) document.body.appendChild(script);
