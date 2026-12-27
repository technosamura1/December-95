import { createRoad } from './game/road.js?v=1b315e735a80';
import { buildRoadMesh } from './game/roadMesh.js?v=1b315e735a80';
import { createWinterFronts } from './game/winter.js?v=1b315e735a80';
import { createRingUpdates } from './game/ringUpdates.js?v=1b315e735a80';
import { Career, rub, FUEL_PRICE } from './game/career.js?v=1b315e735a80';
import { NightRace } from './game/nightRace.js?v=1b315e735a80';
import { installW140 } from './game/w140.js?v=1b315e735a80';
import { installHandlingUpgrade } from './game/handlingUpgrade.js?v=1b315e735a80';
import { installTuningCatalog } from './game/tuningCatalog.js?v=1b315e735a80';
import { installE34AssetLoader } from './game/e34TextureEnhancer.js?v=1b315e735a80';
import { installE34BodyKitBuilder } from './game/e34BodyKitBuilder.js?v=1b315e735a80';
import { installE34LiveFeatures } from './game/e34LiveFeatures.js?v=1b315e735a80';
import { installWorldStockAssetLoader } from './game/worldStockAssets.js?v=1b315e735a80';
import { installWorldModelLoader } from './game/worldModelLoader.js?v=1b315e735a80';
import { installVisualAtmosphere } from './game/visualAtmosphere.js?v=1b315e735a80';
import { deformGlbBuffer, deformCarVertex, glbLocalToCarSpace, carSpaceToGlbLocal, resolvePropImpact, stepDestructibleProp, createTrafficDamageState, applyTrafficImpact, stepTrafficKnockback, deformTrafficGlbBuffer, VAZ2107_GLB_TRANSFORM, VAZ2109_GLB_TRANSFORM, IDENTITY_TRAFFIC_TRANSFORM } from './game/destructibility.js?v=1b315e735a80';
import { ALLOWED_STYLE_IDS, ALLOWED_UI_FONT_IDS, UI_FONTS, DEFAULT_PIXEL_SETTINGS, normalizeStyleMode, normalizeUiFont, normalizePixelDensity, normalizePixelDepth, normalizePixelSettings, normalizeCameraMode, computeRenderTargetSize, computePixelShaderParams } from './game/visualStyles.js?v=1b315e735a80';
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
script.src = './december95-engine.js?v=1b315e735a80';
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
