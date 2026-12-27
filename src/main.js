import { createRoad } from './game/road.js?v=6bf87f9b35db';
import { buildRoadMesh } from './game/roadMesh.js?v=6bf87f9b35db';
import { createWinterFronts } from './game/winter.js?v=6bf87f9b35db';
import { createRingUpdates } from './game/ringUpdates.js?v=6bf87f9b35db';
import { Career, rub, FUEL_PRICE } from './game/career.js?v=6bf87f9b35db';
import { NightRace } from './game/nightRace.js?v=6bf87f9b35db';
import { installW140 } from './game/w140.js?v=6bf87f9b35db';
import { installHandlingUpgrade } from './game/handlingUpgrade.js?v=6bf87f9b35db';
import { installTuningCatalog } from './game/tuningCatalog.js?v=6bf87f9b35db';
import { installE34AssetLoader } from './game/e34TextureEnhancer.js?v=6bf87f9b35db';
import { installE34BodyKitBuilder } from './game/e34BodyKitBuilder.js?v=6bf87f9b35db';
import { installE34LiveFeatures } from './game/e34LiveFeatures.js?v=6bf87f9b35db';
import { installWorldStockAssetLoader } from './game/worldStockAssets.js?v=6bf87f9b35db';
import { installWorldModelLoader } from './game/worldModelLoader.js?v=6bf87f9b35db';
import { installVisualAtmosphere } from './game/visualAtmosphere.js?v=6bf87f9b35db';
import { deformGlbBuffer, deformCarVertex, glbLocalToCarSpace, carSpaceToGlbLocal, resolvePropImpact, stepDestructibleProp, createTrafficDamageState, applyTrafficImpact, stepTrafficKnockback, deformTrafficGlbBuffer, VAZ2107_GLB_TRANSFORM, VAZ2109_GLB_TRANSFORM, IDENTITY_TRAFFIC_TRANSFORM } from './game/destructibility.js?v=6bf87f9b35db';
import { ALLOWED_STYLE_IDS, ALLOWED_UI_FONT_IDS, UI_FONTS, DEFAULT_PIXEL_SETTINGS, normalizeStyleMode, normalizeUiFont, normalizePixelDensity, normalizePixelDepth, normalizePixelSettings, normalizeCameraMode, computeRenderTargetSize, computePixelShaderParams } from './game/visualStyles.js?v=6bf87f9b35db';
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
script.src = './december95-engine.js?v=6bf87f9b35db';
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
