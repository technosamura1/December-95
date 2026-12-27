import { createRoad } from './game/road.js';
import { buildRoadMesh } from './game/roadMesh.js';
import { createWinterFronts } from './game/winter.js';
import { createRingUpdates } from './game/ringUpdates.js';
import { Career, rub, FUEL_PRICE } from './game/career.ts';
import { NightRace } from './game/nightRace.ts';
import { installW140 } from './game/w140.ts';
import { installHandlingUpgrade } from './game/handlingUpgrade.ts';
import { installTuningCatalog } from './game/tuningCatalog.ts';
import { installE34AssetLoader } from './game/e34TextureEnhancer.ts';
import { installE34BodyKitBuilder } from './game/e34BodyKitBuilder.ts';
import { installE34LiveFeatures } from './game/e34LiveFeatures.ts';
import { installWorldStockAssetLoader } from './game/worldStockAssets.ts';
import { installWorldModelLoader } from './game/worldModelLoader.ts';
import { installVisualAtmosphere } from './game/visualAtmosphere.ts';
import {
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
  IDENTITY_TRAFFIC_TRANSFORM,
} from './game/destructibility.ts';
import {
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
  computePixelShaderParams,
} from './game/visualStyles.ts';

// Install upgraded vehicle handling, winter ABS, drift stabilization, NFSU2 tuning catalog,
// real E34 GLB loader, contour-fitted 3D body kit/wheels builder, live E34 effects, Poly Haven stock PBR textures + Soviet 90s traffic GLBs, visual atmosphere & garage bay, and destructibility physics
let store: Storage|undefined;
try { store=window.localStorage } catch {}
const career = new Career(store);
Object.assign(window, {
  __D95_RUNTIME__: { createRoad, buildRoadMesh, createWinterFronts, createRingUpdates },
  __D95_NIGHT_RACE__: NightRace, __D95_CAREER__: career,
  __D95_MONEY__: {rub,FUEL_PRICE} });
installHandlingUpgrade();
installTuningCatalog();
installE34AssetLoader();
const readyMercedes=installW140(installE34BodyKitBuilder());
installE34LiveFeatures();
installWorldStockAssetLoader();
installWorldModelLoader();
installVisualAtmosphere();
(window as unknown as Record<string, unknown>).__D95_STYLES__ = {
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
  computePixelShaderParams,
};
(window as unknown as Record<string, unknown>).__D95_DESTRUCT__ = {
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
  IDENTITY_TRAFFIC_TRANSFORM,
};

// Load the authentic DECEMBER '95 engine (with real BMW E34 GLB, Soviet traffic GLBs, stock PBR textures & destructibility)
const script = document.createElement('script');
script.src = '/december95-engine.js';
script.async = false;
// BMW starts immediately. Wait for the W140 only on a saved Mercedes start.
const savedCar=career.garageValue('activeVehicle');
let savedMercedes=savedCar?.id===1;
if(!savedCar)try{savedMercedes=JSON.parse(store?.getItem('d95-'+career.key('activeVehicle'))||'{}')?.id===1}catch{}
script.onerror=()=>{
  const error=document.getElementById('loadErr');
  if(error)error.textContent='Не удалось загрузить игру. Проверь соединение и обнови страницу.';
};
const chooseMercedes=document.querySelector<HTMLButtonElement>('[data-vehicle="1"]');
if(chooseMercedes)chooseMercedes.disabled=true;
readyMercedes.then(()=>{
  if(chooseMercedes)chooseMercedes.disabled=false;
  if(savedMercedes)document.body.appendChild(script);
});
if(!savedMercedes)document.body.appendChild(script);
