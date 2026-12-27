import { createRoad } from './game/road.js?v=c7030df14bbc';
import { buildRoadMesh } from './game/roadMesh.js?v=c7030df14bbc';
import { createWinterFronts } from './game/winter.js?v=c7030df14bbc';
import { createRingUpdates } from './game/ringUpdates.js?v=c7030df14bbc';
import { Career, rub, FUEL_PRICE } from './game/career.js?v=c7030df14bbc';
import { NightRace } from './game/nightRace.js?v=c7030df14bbc';
import { installW140 } from './game/w140.js?v=c7030df14bbc';
import { installHandlingUpgrade } from './game/handlingUpgrade.js?v=c7030df14bbc';
import { installTuningCatalog } from './game/tuningCatalog.js?v=c7030df14bbc';
import { installE34AssetLoader } from './game/e34TextureEnhancer.js?v=c7030df14bbc';
import { installE34BodyKitBuilder } from './game/e34BodyKitBuilder.js?v=c7030df14bbc';
import { installE34LiveFeatures } from './game/e34LiveFeatures.js?v=c7030df14bbc';
import { installWorldStockAssetLoader } from './game/worldStockAssets.js?v=c7030df14bbc';
import { installWorldModelLoader } from './game/worldModelLoader.js?v=c7030df14bbc';
import { installVisualAtmosphere } from './game/visualAtmosphere.js?v=c7030df14bbc';
import { deformGlbBuffer, deformCarVertex, glbLocalToCarSpace, carSpaceToGlbLocal, resolvePropImpact, stepDestructibleProp, createTrafficDamageState, applyTrafficImpact, stepTrafficKnockback, deformTrafficGlbBuffer, VAZ2107_GLB_TRANSFORM, VAZ2109_GLB_TRANSFORM, IDENTITY_TRAFFIC_TRANSFORM } from './game/destructibility.js?v=c7030df14bbc';
import { ALLOWED_STYLE_IDS, ALLOWED_UI_FONT_IDS, UI_FONTS, DEFAULT_PIXEL_SETTINGS, normalizeStyleMode, normalizeUiFont, normalizePixelDensity, normalizePixelDepth, normalizePixelSettings, normalizeCameraMode, computeRenderTargetSize, computePixelShaderParams } from './game/visualStyles.js?v=c7030df14bbc';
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
script.src = './december95-engine.js?v=c7030df14bbc';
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
