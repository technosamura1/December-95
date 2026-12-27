export type WorldModelCategory = 'buildings' | 'environment' | 'props' | 'vegetation' | 'traffic';

/**
 * Semantic material role IDs matching the custom December '95 GLB world shader:
 *  -1: hidden (e.g. tropical flowers on bus stop roof stripped for December winter)
 *   0: wall_concrete (weathered precast concrete/plaster + roof snow cap)
 *   1: wall_brick (Soviet weathered brick + roof snow cap)
 *   2: roof_slate (shifer/corrugated roof + thick winter snow cap)
 *   3: wood (aged northern pine timber + snow cap)
 *   4: metal (industrial steel / corrugated metal + snow cap)
 *   5: window (shader-driven multi-temperature lit apartment/shop/factory windows, zero PointLights)
 *   6: foliage (cold northern spruce/pine needles)
 *   7: snow (winter snowdrift / snow cap; also snow-coats grass pads)
 *   8: birch_bark (white-silver Russian birch bark)
 *   9: emissive (warm porch bulbs, streetlamp sodium lens, neon accents)
 *  10: asphalt_pad (dark winter tarmac / concrete plinth)
 */
export type WorldMaterialRoleId = -1 | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export interface WorldModelSpec {
  id: string;
  category: WorldModelCategory;
  url: string;
  /** Target real-world height in meters when normalized from bottom-center Y=0 */
  targetHeight: number;
  /** Optional explicit XZ scale multiplier relative to height-derived uniform scale */
  xzStretch?: [number, number];
  /** Optional raw-space XZ crop bounds to isolate a single building from a multi-building pack */
  cropBounds?: { minX: number; maxX: number; minZ: number; maxZ: number };
  /** Default yaw alignment (radians) so front facade faces +X or road */
  yawOffset?: number;
  /** Whether building windows receive per-cell shader illumination */
  litWindows?: boolean;
  /** Whether model is suitable for GPU InstancedMesh batching */
  instanced?: boolean;
  /** Attribution source tag */
  source:
    | 'Kit Cidade Lowpoly (CC0)'
    | 'Quaternius Showcase (CC0)'
    | 'Poly Haven (CC0)'
    | 'Sketchfab Archive (CC BY 4.0)'
    | 'Sketchfab Archive (CC BY-SA 4.0)';
  author: string;
  license: 'CC0 1.0' | 'CC BY 4.0' | 'CC BY-SA 4.0';
  sourceUrl: string;
}

export const WORLD_MODEL_CATALOG: readonly WorldModelSpec[] = [
  // --- BUILDINGS (19 real CC0 GLBs, true 1:1 architectural scale vs 4.75m car) ---
  {
    id: 'panel_9floor',
    category: 'buildings',
    url: '/models/buildings/panel_9floor.glb',
    targetHeight: 26.5,
    xzStretch: [2.15, 1.55],
    litWindows: true,
    source: 'Kit Cidade Lowpoly (CC0)',
    author: 'Kayque / kit-cidade-lowpoly',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/residencial/predio_alto.glb',
  },
  {
    id: 'panel_5floor',
    category: 'buildings',
    url: '/models/buildings/panel_5floor.glb',
    targetHeight: 17.5,
    xzStretch: [2.25, 1.65],
    litWindows: true,
    source: 'Kit Cidade Lowpoly (CC0)',
    author: 'Kayque / kit-cidade-lowpoly',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/residencial/predio_apartamentos_precario.glb',
  },
  {
    id: 'panel_block',
    category: 'buildings',
    url: '/models/buildings/panel_block.glb',
    targetHeight: 19.0,
    xzStretch: [2.25, 1.65],
    litWindows: true,
    source: 'Kit Cidade Lowpoly (CC0)',
    author: 'Kayque / kit-cidade-lowpoly',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/residencial/predio_apartamentos.glb',
  },
  {
    id: 'panel_courtyard',
    category: 'buildings',
    url: '/models/buildings/panel_courtyard.glb',
    targetHeight: 17.5,
    xzStretch: [0.95, 1.05],
    litWindows: true,
    source: 'Kit Cidade Lowpoly (CC0)',
    author: 'Kayque / kit-cidade-lowpoly',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/residencial/conjunto_habitacional.glb',
  },
  {
    id: 'brick_6floor',
    category: 'buildings',
    url: '/models/buildings/brick_6floor.glb',
    targetHeight: 21.5,
    xzStretch: [3.20, 2.25],
    litWindows: true,
    source: 'Quaternius Showcase (CC0)',
    author: 'Quaternius (via trebeljahr/quaternius-showcase)',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/trebeljahr/quaternius-showcase/blob/main/public/glb/buildings_pack_3/6Story_Stack_Mat.glb',
  },
  {
    id: 'brick_3floor',
    category: 'buildings',
    url: '/models/buildings/brick_3floor.glb',
    targetHeight: 14.0,
    xzStretch: [2.90, 2.05],
    litWindows: true,
    source: 'Quaternius Showcase (CC0)',
    author: 'Quaternius (via trebeljahr/quaternius-showcase)',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/trebeljahr/quaternius-showcase/blob/main/public/glb/buildings_pack_3/3Story_Balcony_Mat.glb',
  },
  {
    id: 'village_wood',
    category: 'buildings',
    url: '/models/buildings/village_wood.glb',
    targetHeight: 7.4,
    xzStretch: [1.32, 1.25],
    litWindows: true,
    source: 'Kit Cidade Lowpoly (CC0)',
    author: 'Kayque / kit-cidade-lowpoly',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/residencial/casa_madeira_sul.glb',
  },
  {
    id: 'village_gable',
    category: 'buildings',
    url: '/models/buildings/village_gable.glb',
    targetHeight: 8.2,
    xzStretch: [1.30, 1.28],
    litWindows: true,
    source: 'Quaternius Showcase (CC0)',
    author: 'Quaternius (via trebeljahr/quaternius-showcase)',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/trebeljahr/quaternius-showcase/blob/main/public/glb/buildings_pack_3/1Story_GableRoof_Mat.glb',
  },
  {
    id: 'village_dacha',
    category: 'buildings',
    url: '/models/buildings/village_dacha.glb',
    targetHeight: 6.8,
    xzStretch: [1.28, 1.22],
    litWindows: true,
    source: 'Kit Cidade Lowpoly (CC0)',
    author: 'Kayque / kit-cidade-lowpoly',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/residencial/casa_simples_precario.glb',
  },
  {
    id: 'garage_box',
    category: 'buildings',
    url: '/models/buildings/garage_box.glb',
    targetHeight: 3.6,
    xzStretch: [1.18, 1.12],
    litWindows: false,
    instanced: true,
    source: 'Kit Cidade Lowpoly (CC0)',
    author: 'Kayque / kit-cidade-lowpoly',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/anexos/garagem_economica.glb',
  },
  {
    id: 'factory_hall',
    category: 'buildings',
    url: '/models/buildings/factory_hall.glb',
    targetHeight: 18.0,
    xzStretch: [1.15, 1.05],
    litWindows: true,
    source: 'Kit Cidade Lowpoly (CC0)',
    author: 'Kayque / kit-cidade-lowpoly',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/industrial/fabrica.glb',
  },
  {
    id: 'warehouse_metal',
    category: 'buildings',
    url: '/models/buildings/warehouse_metal.glb',
    targetHeight: 9.4,
    xzStretch: [1.45, 1.12],
    litWindows: true,
    source: 'Kit Cidade Lowpoly (CC0)',
    author: 'Kayque / kit-cidade-lowpoly',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/industrial/galpao_chapa.glb',
  },
  {
    id: 'boiler_plant',
    category: 'buildings',
    url: '/models/buildings/boiler_plant.glb',
    targetHeight: 21.0,
    xzStretch: [1.02, 0.92],
    litWindows: true,
    source: 'Kit Cidade Lowpoly (CC0)',
    author: 'Kayque / kit-cidade-lowpoly',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/energia/termeletrica.glb',
  },
  {
    id: 'substation',
    category: 'buildings',
    url: '/models/buildings/substation.glb',
    targetHeight: 8.2,
    xzStretch: [0.85, 0.92],
    litWindows: false,
    source: 'Kit Cidade Lowpoly (CC0)',
    author: 'Kayque / kit-cidade-lowpoly',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/energia/subestacao.glb',
  },
  {
    id: 'shop_market',
    category: 'buildings',
    url: '/models/buildings/shop_market.glb',
    targetHeight: 6.8,
    xzStretch: [1.55, 1.25],
    litWindows: true,
    source: 'Kit Cidade Lowpoly (CC0)',
    author: 'Kayque / kit-cidade-lowpoly',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/comercial/loja_simples.glb',
  },
  {
    id: 'cafe_roadside',
    category: 'buildings',
    url: '/models/buildings/cafe_roadside.glb',
    targetHeight: 7.4,
    xzStretch: [1.55, 1.28],
    litWindows: true,
    source: 'Kit Cidade Lowpoly (CC0)',
    author: 'Kayque / kit-cidade-lowpoly',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/comercial/restaurante.glb',
  },
  {
    id: 'gas_station',
    category: 'buildings',
    url: '/models/buildings/gas_station.glb',
    targetHeight: 7.4,
    xzStretch: [1.32, 1.25],
    litWindows: true,
    source: 'Kit Cidade Lowpoly (CC0)',
    author: 'Kayque / kit-cidade-lowpoly',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/comercial/posto_combustivel.glb',
  },
  {
    id: 'rail_station',
    category: 'buildings',
    url: '/models/buildings/rail_station.glb',
    targetHeight: 8.2,
    xzStretch: [1.05, 0.72],
    litWindows: true,
    source: 'Kit Cidade Lowpoly (CC0)',
    author: 'Kayque / kit-cidade-lowpoly',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/transporte/estacao_trem.glb',
  },
  {
    id: 'port_depot',
    category: 'buildings',
    url: '/models/buildings/port_depot.glb',
    targetHeight: 14.0,
    xzStretch: [1.10, 0.92],
    litWindows: true,
    source: 'Kit Cidade Lowpoly (CC0)',
    author: 'Kayque / kit-cidade-lowpoly',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/industrial/porto.glb',
  },

  // --- ROAD INFRASTRUCTURE & ENVIRONMENT (11 real CC0 GLBs) ---
  {
    id: 'bus_stop',
    category: 'environment',
    url: '/models/environment/bus_stop.glb',
    targetHeight: 3.15,
    xzStretch: [1.22, 1.1],
    yawOffset: Math.PI * 0.5,
    source: 'Kit Cidade Lowpoly (CC0)',
    author: 'Kayque / kit-cidade-lowpoly',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/mobiliario/ponto_onibus.glb',
  },
  {
    id: 'kiosk',
    category: 'environment',
    url: '/models/environment/kiosk.glb',
    targetHeight: 3.25,
    xzStretch: [1.1, 1.2],
    litWindows: true,
    source: 'Kit Cidade Lowpoly (CC0)',
    author: 'Kayque / kit-cidade-lowpoly',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/mobiliario/quiosque.glb',
  },
  {
    id: 'phone_booth',
    category: 'environment',
    url: '/models/environment/phone_booth.glb',
    targetHeight: 2.35,
    instanced: true,
    source: 'Kit Cidade Lowpoly (CC0)',
    author: 'Kayque / kit-cidade-lowpoly',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/mobiliario/orelhao.glb',
  },
  {
    id: 'power_pole',
    category: 'environment',
    url: '/models/environment/power_pole.glb',
    targetHeight: 8.2,
    instanced: true,
    source: 'Kit Cidade Lowpoly (CC0)',
    author: 'Kayque / kit-cidade-lowpoly',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/mobiliario/poste_energia.glb',
  },
  {
    id: 'power_pylon',
    category: 'environment',
    url: '/models/environment/power_pylon.glb',
    targetHeight: 16.5,
    instanced: true,
    source: 'Kit Cidade Lowpoly (CC0)',
    author: 'Kayque / kit-cidade-lowpoly',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/energia/torre_transmissao.glb',
  },
  {
    id: 'streetlight_single',
    category: 'environment',
    url: '/models/environment/streetlight_single.glb',
    targetHeight: 6.9,
    instanced: true,
    source: 'Quaternius Showcase (CC0)',
    author: 'Quaternius (via trebeljahr/quaternius-showcase)',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/trebeljahr/quaternius-showcase/blob/main/public/glb/street_pack/Streetlight_Single.glb',
  },
  {
    id: 'sign_stop',
    category: 'environment',
    url: '/models/environment/sign_stop.glb',
    targetHeight: 2.15,
    source: 'Quaternius Showcase (CC0)',
    author: 'Quaternius (via trebeljahr/quaternius-showcase)',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/trebeljahr/quaternius-showcase/blob/main/public/glb/street_pack/Sign_Stop.glb',
  },
  {
    id: 'sign_warning',
    category: 'environment',
    url: '/models/environment/sign_warning.glb',
    targetHeight: 2.15,
    source: 'Quaternius Showcase (CC0)',
    author: 'Quaternius (via trebeljahr/quaternius-showcase)',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/trebeljahr/quaternius-showcase/blob/main/public/glb/street_pack/Sign_Triangle.glb',
  },
  {
    id: 'rail_crossing',
    category: 'environment',
    url: '/models/environment/rail_crossing.glb',
    targetHeight: 3.4,
    source: 'Kit Cidade Lowpoly (CC0)',
    author: 'Kayque / kit-cidade-lowpoly',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/ruas/passagem_nivel.glb',
  },
  {
    id: 'wood_fence',
    category: 'environment',
    url: '/models/environment/wood_fence.glb',
    targetHeight: 1.12,
    instanced: true,
    source: 'Kit Cidade Lowpoly (CC0)',
    author: 'Kayque / kit-cidade-lowpoly',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/mobiliario/cerca_madeira.glb',
  },
  {
    id: 'bench',
    category: 'environment',
    url: '/models/environment/bench.glb',
    targetHeight: 0.92,
    instanced: true,
    source: 'Kit Cidade Lowpoly (CC0)',
    author: 'Kayque / kit-cidade-lowpoly',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/mobiliario/banco_praca.glb',
  },

  // --- PROPS (5 real CC0 GLBs, including Poly Haven Barrel_01) ---
  {
    id: 'dumpster',
    category: 'props',
    url: '/models/props/dumpster.glb',
    targetHeight: 1.28,
    instanced: true,
    source: 'Quaternius Showcase (CC0)',
    author: 'Quaternius (via trebeljahr/quaternius-showcase)',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/trebeljahr/quaternius-showcase/blob/main/public/glb/survival_pack/Trashcan.glb',
  },
  {
    id: 'trash_bin',
    category: 'props',
    url: '/models/props/trash_bin.glb',
    targetHeight: 1.02,
    instanced: true,
    source: 'Kit Cidade Lowpoly (CC0)',
    author: 'Kayque / kit-cidade-lowpoly',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/mobiliario/lixeira.glb',
  },
  {
    id: 'wood_log',
    category: 'props',
    url: '/models/props/wood_log.glb',
    targetHeight: 0.56,
    instanced: true,
    source: 'Quaternius Showcase (CC0)',
    author: 'Quaternius (via trebeljahr/quaternius-showcase)',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/trebeljahr/quaternius-showcase/blob/main/public/glb/survival_pack/WoodLog.glb',
  },
  {
    id: 'barrel_drum',
    category: 'props',
    url: '/models/props/barrel_drum.glb',
    targetHeight: 0.96,
    source: 'Kit Cidade Lowpoly (CC0)',
    author: 'Kayque / kit-cidade-lowpoly',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/mobiliario/barril_chuva.glb',
  },
  {
    id: 'metal_barrel',
    category: 'props',
    url: '/models/props/metal_barrel.glb',
    targetHeight: 0.95,
    source: 'Poly Haven (CC0)',
    author: 'Jorge Camacho (Poly Haven)',
    license: 'CC0 1.0',
    sourceUrl: 'https://polyhaven.com/a/Barrel_01',
  },

  // --- VEGETATION (7 real CC0 snow-covered winter GLBs for GPU instancing) ---
  {
    id: 'pine_snow_1',
    category: 'vegetation',
    url: '/models/vegetation/pine_snow_1.glb',
    targetHeight: 8.5,
    instanced: true,
    source: 'Quaternius Showcase (CC0)',
    author: 'Quaternius (via trebeljahr/quaternius-showcase)',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/trebeljahr/quaternius-showcase/blob/main/public/glb/nature_pack/PineTree_Snow_1.glb',
  },
  {
    id: 'pine_snow_2',
    category: 'vegetation',
    url: '/models/vegetation/pine_snow_2.glb',
    targetHeight: 9.6,
    instanced: true,
    source: 'Quaternius Showcase (CC0)',
    author: 'Quaternius (via trebeljahr/quaternius-showcase)',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/trebeljahr/quaternius-showcase/blob/main/public/glb/nature_pack/PineTree_Snow_2.glb',
  },
  {
    id: 'birch_snow',
    category: 'vegetation',
    url: '/models/vegetation/birch_snow.glb',
    targetHeight: 7.8,
    instanced: true,
    source: 'Quaternius Showcase (CC0)',
    author: 'Quaternius (via trebeljahr/quaternius-showcase)',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/trebeljahr/quaternius-showcase/blob/main/public/glb/nature_pack/BirchTree_Snow_1.glb',
  },
  {
    id: 'birch_dead_snow',
    category: 'vegetation',
    url: '/models/vegetation/birch_dead_snow.glb',
    targetHeight: 6.4,
    instanced: true,
    source: 'Quaternius Showcase (CC0)',
    author: 'Quaternius (via trebeljahr/quaternius-showcase)',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/trebeljahr/quaternius-showcase/blob/main/public/glb/nature_pack/BirchTree_Dead_Snow_1.glb',
  },
  {
    id: 'bush_snow',
    category: 'vegetation',
    url: '/models/vegetation/bush_snow.glb',
    targetHeight: 1.55,
    instanced: true,
    source: 'Quaternius Showcase (CC0)',
    author: 'Quaternius (via trebeljahr/quaternius-showcase)',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/trebeljahr/quaternius-showcase/blob/main/public/glb/nature_pack/Bush_Snow_1.glb',
  },
  {
    id: 'rock_snow',
    category: 'vegetation',
    url: '/models/vegetation/rock_snow.glb',
    targetHeight: 1.35,
    instanced: true,
    source: 'Quaternius Showcase (CC0)',
    author: 'Quaternius (via trebeljahr/quaternius-showcase)',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/trebeljahr/quaternius-showcase/blob/main/public/glb/nature_pack/Rock_Snow_1.glb',
  },
  {
    id: 'tree_stump',
    category: 'vegetation',
    url: '/models/vegetation/tree_stump.glb',
    targetHeight: 0.72,
    instanced: true,
    source: 'Quaternius Showcase (CC0)',
    author: 'Quaternius (via trebeljahr/quaternius-showcase)',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/trebeljahr/quaternius-showcase/blob/main/public/glb/nature_pack/TreeStump.glb',
  },

  // --- EXTRA TRAFFIC VEHICLES (4 real CC0 GLBs alongside vaz2107/vaz2109/vaz2109-dps) ---
  {
    id: 'truck_cargo',
    category: 'traffic',
    url: '/models/traffic/truck_cargo.glb',
    targetHeight: 2.95,
    source: 'Kit Cidade Lowpoly (CC0)',
    author: 'Kayque / kit-cidade-lowpoly',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/veiculos/caminhao.glb',
  },
  {
    id: 'bus_city',
    category: 'traffic',
    url: '/models/traffic/bus_city.glb',
    targetHeight: 3.15,
    source: 'Kit Cidade Lowpoly (CC0)',
    author: 'Kayque / kit-cidade-lowpoly',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/veiculos/onibus.glb',
  },
  {
    id: 'sedan_90s',
    category: 'traffic',
    url: '/models/traffic/sedan_90s.glb',
    targetHeight: 1.48,
    source: 'Kit Cidade Lowpoly (CC0)',
    author: 'Kayque / kit-cidade-lowpoly',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/veiculos/carro.glb',
  },
  {
    id: 'van_ambulance',
    category: 'traffic',
    url: '/models/traffic/van_ambulance.glb',
    targetHeight: 2.38,
    source: 'Kit Cidade Lowpoly (CC0)',
    author: 'Kayque / kit-cidade-lowpoly',
    license: 'CC0 1.0',
    sourceUrl: 'https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/veiculos/ambulancia.glb',
  },

  // --- AUTHENTIC SOVIET & 1990s ARCHITECTURE (4 real CC BY / CC BY-SA GLBs from Sketchfab Archive) ---
  {
    id: 'soviet_1lg600a',
    category: 'buildings',
    url: '/models/buildings/soviet_1lg600a.glb',
    targetHeight: 28.5,
    xzStretch: [1.15, 1.28],
    // Isolate single 9-story Leningrad 1LG-600A apartment block (Building C: 28.1m x 29.6m x 11.9m) from the 7-house microdistrict pack
    cropBounds: { minX: -5, maxX: 30, minZ: 42, maxZ: 60 },
    litWindows: true,
    source: 'Sketchfab Archive (CC BY-SA 4.0)',
    author: 'Shotkey',
    license: 'CC BY-SA 4.0',
    sourceUrl: 'https://sketchfab.com/3d-models/1lg-600a-lite-ussr-panel-house-from-leningrad-fc32a61113be40c89f2c65015e03e93c',
  },
  {
    id: 'soviet_1lg_tower',
    category: 'buildings',
    url: '/models/buildings/soviet_1lg600a.glb',
    targetHeight: 39.0,
    xzStretch: [1.18, 1.18],
    // Isolate 15-story Leningrad point tower (Building B: 18.7m x 45.8m x 17.9m) from the same CC BY-SA 4.0 pack
    cropBounds: { minX: -14, maxX: 14, minZ: -14, maxZ: 14 },
    litWindows: true,
    source: 'Sketchfab Archive (CC BY-SA 4.0)',
    author: 'Shotkey',
    license: 'CC BY-SA 4.0',
    sourceUrl: 'https://sketchfab.com/3d-models/1lg-600a-lite-ussr-panel-house-from-leningrad-fc32a61113be40c89f2c65015e03e93c',
  },
  {
    id: 'soviet_1lg_5floor',
    category: 'buildings',
    url: '/models/buildings/soviet_1lg600a.glb',
    targetHeight: 16.5,
    xzStretch: [1.10, 0.78],
    yawOffset: Math.PI * 0.5,
    // Isolate long 5-story Leningrad block (Building D: 11.9m x 13.2m x 49.7m) rotated parallel to road
    cropBounds: { minX: 78, maxX: 98, minZ: -12, maxZ: 48 },
    litWindows: true,
    source: 'Sketchfab Archive (CC BY-SA 4.0)',
    author: 'Shotkey',
    license: 'CC BY-SA 4.0',
    sourceUrl: 'https://sketchfab.com/3d-models/1lg-600a-lite-ussr-panel-house-from-leningrad-fc32a61113be40c89f2c65015e03e93c',
  },
  {
    id: 'soviet_khrushchevka',
    category: 'buildings',
    url: '/models/buildings/soviet_khrushchevka.glb',
    targetHeight: 16.5,
    xzStretch: [1.0, 1.0],
    litWindows: true,
    source: 'Sketchfab Archive (CC BY 4.0)',
    author: 'Anthony36',
    license: 'CC BY 4.0',
    sourceUrl: 'https://sketchfab.com/3d-models/khrushchevka-ussr-building-a9b9f378081e456b8b5e221a8eb1546e',
  },
  {
    id: 'soviet_panel_big',
    category: 'buildings',
    url: '/models/buildings/soviet_panel_big.glb',
    targetHeight: 25.5,
    xzStretch: [1.45, 0.56],
    yawOffset: Math.PI * 0.5,
    litWindows: true,
    source: 'Sketchfab Archive (CC BY 4.0)',
    author: 'irmich5546',
    license: 'CC BY 4.0',
    sourceUrl: 'https://sketchfab.com/3d-models/big-soviet-panel-house-lowpoly-a3508b75378948669c3155678b87f25b',
  },
  {
    id: 'soviet_brick_garage',
    category: 'buildings',
    url: '/models/buildings/soviet_brick_garage.glb',
    targetHeight: 3.8,
    xzStretch: [1.0, 1.45],
    litWindows: false,
    source: 'Sketchfab Archive (CC BY 4.0)',
    author: 'mindchamber222',
    license: 'CC BY 4.0',
    sourceUrl: 'https://sketchfab.com/3d-models/soviet-brick-storage-garage-low-poly-c1e93ea3b27747d2a05f28c59d426600',
  },

  // --- AUTHENTIC SOVIET STREET INFRASTRUCTURE (3 real CC BY 4.0 GLBs) ---
  {
    id: 'soviet_bus_stop',
    category: 'environment',
    url: '/models/environment/soviet_bus_stop.glb',
    targetHeight: 3.15,
    xzStretch: [1.15, 1.15],
    yawOffset: 0,
    source: 'Sketchfab Archive (CC BY 4.0)',
    author: 'GameDev Nick',
    license: 'CC BY 4.0',
    sourceUrl: 'https://sketchfab.com/3d-models/old-soviet-bus-stop-fe4d132434c24e1c8447a6d1190e8c6d',
  },
  {
    id: 'soviet_payphone',
    category: 'environment',
    url: '/models/environment/soviet_payphone.glb',
    targetHeight: 2.05,
    instanced: true,
    source: 'Sketchfab Archive (CC BY 4.0)',
    author: 'Richard Speight',
    license: 'CC BY 4.0',
    sourceUrl: 'https://sketchfab.com/3d-models/old-soviet-payphone-5dbd7fd069744e55869c66566c981d4c',
  },
  {
    id: 'soviet_fence_po2',
    category: 'environment',
    url: '/models/environment/soviet_fence_po2.glb',
    targetHeight: 2.35,
    xzStretch: [1.0, 1.45],
    instanced: true,
    source: 'Sketchfab Archive (CC BY 4.0)',
    author: 'Reinaw13',
    license: 'CC BY 4.0',
    sourceUrl: 'https://sketchfab.com/3d-models/soviet-concrete-fence-po-2-98c8cbdb155c4552acad324e935053de',
  },

  // --- AUTHENTIC SOVIET & 1990s TRAFFIC VEHICLES (8 real CC BY 4.0 GLBs) ---
  {
    id: 'gaz24_volga',
    category: 'traffic',
    url: '/models/traffic/gaz24_volga.glb',
    targetHeight: 1.49,
    source: 'Sketchfab Archive (CC BY 4.0)',
    author: 'Vlasov Konstantin',
    license: 'CC BY 4.0',
    sourceUrl: 'https://sketchfab.com/3d-models/gaz24-f260c6f6f3f740e983aea1aab289ae9d',
  },
  {
    id: 'gaz2402_wagon',
    category: 'traffic',
    url: '/models/traffic/gaz2402_wagon.glb',
    targetHeight: 1.54,
    source: 'Sketchfab Archive (CC BY 4.0)',
    author: 'Lertys245',
    license: 'CC BY 4.0',
    sourceUrl: 'https://sketchfab.com/3d-models/gaz-volga-2402low-poly-9e0b017c12c44949aaccfe819903878d',
  },
  {
    id: 'vaz2121_niva',
    category: 'traffic',
    url: '/models/traffic/vaz2121_niva.glb',
    targetHeight: 1.64,
    source: 'Sketchfab Archive (CC BY 4.0)',
    author: 'kuwalol93',
    license: 'CC BY 4.0',
    sourceUrl: 'https://sketchfab.com/3d-models/lada-niva-low-poly-f685db8377ef4979839d7a99d63aeb8f',
  },
  {
    id: 'vaz2101_kopeika',
    category: 'traffic',
    url: '/models/traffic/vaz2101_kopeika.glb',
    targetHeight: 1.44,
    source: 'Sketchfab Archive (CC BY 4.0)',
    author: 'PRO_privalov',
    license: 'CC BY 4.0',
    sourceUrl: 'https://sketchfab.com/3d-models/vaz-2101-low-poly-6a9bfb535ffc4647bb2140cc5f90cde7',
  },
  {
    id: 'uaz469',
    category: 'traffic',
    url: '/models/traffic/uaz469.glb',
    targetHeight: 1.94,
    source: 'Sketchfab Archive (CC BY 4.0)',
    author: 'ToporEnterprise',
    license: 'CC BY 4.0',
    sourceUrl: 'https://sketchfab.com/3d-models/uaz-469-low-poly-77bdfa6804334b2794e65654e9dd8f3a',
  },
  {
    id: 'paz3205',
    category: 'traffic',
    url: '/models/traffic/paz3205.glb',
    targetHeight: 2.88,
    source: 'Sketchfab Archive (CC BY 4.0)',
    author: 'kuwalol93',
    license: 'CC BY 4.0',
    sourceUrl: 'https://sketchfab.com/3d-models/paz-bus-low-poly-4825afa584c74401898fb4ea83459e38',
  },
  {
    id: 'kamaz5320',
    category: 'traffic',
    url: '/models/traffic/kamaz5320.glb',
    targetHeight: 2.75,
    source: 'Sketchfab Archive (CC BY 4.0)',
    author: 'kuwalol93',
    license: 'CC BY 4.0',
    sourceUrl: 'https://sketchfab.com/3d-models/kamaz-low-poly-70984cdb516d44509ba22e287fa668c6',
  },
  {
    id: 'vw_golf2',
    category: 'traffic',
    url: '/models/traffic/vw_golf2.glb',
    targetHeight: 1.42,
    source: 'Sketchfab Archive (CC BY 4.0)',
    author: 'shazammm',
    license: 'CC BY 4.0',
    sourceUrl: 'https://sketchfab.com/3d-models/stylized-low-poly-volkswagen-golf-2-generation-5a707141a9ff4ec78c70b44868f3100c',
  },
] as const;

export const WORLD_MODEL_BY_ID: Readonly<Record<string, WorldModelSpec>> = Object.fromEntries(
  WORLD_MODEL_CATALOG.map((m) => [m.id, m]),
);

/**
 * Distinct architectural & atmospheric visual identity for the 5 named cities in src/game/road.js:
 *  0: Невск    — Soviet panel housing blocks, Leningrad courtyard ships, shops & yards
 *  1: Ладожск  — Old northern port, metal warehouses, port depots, industrial blocks
 *  2: Рудный   — Heavy industry, factories, boiler stacks, old brick apartments
 *  3: Сосновск — Pine-grove suburbs, wooden village houses, dachas, 3-story brick houses
 *  4: Приморск — Railway station square, small shops, cafes, mid-rise panel & brick houses
 */
export interface CityVisualProfile {
  cityIndex: number;
  name: string;
  primaryBuildings: readonly string[];
  landmarkBuilding: string;
  industrialBuildings: readonly string[];
  streetProps: readonly string[];
  wallPalette: readonly number[];
}

export const CITY_VISUAL_PROFILES: readonly CityVisualProfile[] = [
  {
    cityIndex: 0,
    name: 'Невск',
    primaryBuildings: ['soviet_1lg600a', 'soviet_1lg_tower', 'soviet_panel_big', 'soviet_khrushchevka'],
    landmarkBuilding: 'soviet_1lg600a',
    industrialBuildings: ['soviet_brick_garage', 'factory_hall', 'substation'],
    streetProps: ['soviet_bus_stop', 'soviet_payphone', 'bench', 'dumpster'],
    wallPalette: [0x9ba5b0, 0x8e9ca8, 0xb2a898, 0xa29386],
  },
  {
    cityIndex: 1,
    name: 'Ладожск',
    primaryBuildings: ['soviet_1lg_tower', 'soviet_panel_big', 'soviet_khrushchevka', 'soviet_1lg_5floor'],
    landmarkBuilding: 'soviet_1lg_tower',
    industrialBuildings: ['soviet_brick_garage', 'factory_hall', 'substation'],
    streetProps: ['soviet_bus_stop', 'soviet_payphone', 'dumpster', 'metal_barrel', 'bench'],
    wallPalette: [0x7e8f9b, 0x8a959d, 0x6f828e, 0x9b9288],
  },
  {
    cityIndex: 2,
    name: 'Рудный',
    primaryBuildings: ['soviet_1lg_5floor', 'soviet_khrushchevka', 'soviet_panel_big', 'soviet_1lg600a'],
    landmarkBuilding: 'factory_hall',
    industrialBuildings: ['factory_hall', 'soviet_brick_garage', 'substation'],
    streetProps: ['soviet_bus_stop', 'soviet_payphone', 'soviet_fence_po2', 'dumpster', 'metal_barrel', 'power_pylon'],
    wallPalette: [0x967c72, 0x85756d, 0x7c818a, 0xa38d7e],
  },
  {
    cityIndex: 3,
    name: 'Сосновск',
    primaryBuildings: ['soviet_khrushchevka', 'soviet_1lg_5floor', 'soviet_1lg600a'],
    landmarkBuilding: 'village_gable',
    industrialBuildings: ['soviet_brick_garage', 'substation'],
    streetProps: ['soviet_bus_stop', 'wood_fence', 'bench', 'trash_bin', 'wood_log'],
    wallPalette: [0x8c7763, 0x9e8c77, 0x77867c, 0xa89b88],
  },
  {
    cityIndex: 4,
    name: 'Приморск',
    primaryBuildings: ['soviet_1lg_5floor', 'soviet_1lg600a', 'soviet_khrushchevka', 'soviet_1lg_tower'],
    landmarkBuilding: 'soviet_1lg_5floor',
    industrialBuildings: ['soviet_brick_garage', 'factory_hall', 'substation'],
    streetProps: ['soviet_bus_stop', 'soviet_payphone', 'bench', 'trash_bin'],
    wallPalette: [0x8c96a8, 0xa59b8c, 0x7f8b9b, 0x9c8b82],
  },
];

export function getCityProfile(cityIndex: number | undefined): CityVisualProfile {
  const idx = typeof cityIndex === 'number' && Number.isFinite(cityIndex)
    ? ((Math.floor(cityIndex) % CITY_VISUAL_PROFILES.length) + CITY_VISUAL_PROFILES.length) % CITY_VISUAL_PROFILES.length
    : 0;
  return CITY_VISUAL_PROFILES[idx];
}

export function selectCityBuilding(
  cityIndex: number | undefined,
  districtKind: string,
  slotIndex: number,
  hashVal: number,
): string {
  const prof = getCityProfile(cityIndex);
  const h = Math.abs(hashVal) % 1;
  if (districtKind === 'works') {
    const pool = prof.industrialBuildings;
    return pool[Math.floor(h * pool.length) % pool.length];
  }
  if (districtKind === 'village') {
    return 'village_gable';
  }
  if (slotIndex === 0 && h < 0.32 && prof.landmarkBuilding !== 'factory_hall' && prof.landmarkBuilding !== 'village_gable') {
    return prof.landmarkBuilding;
  }
  const pool = prof.primaryBuildings;
  return pool[Math.floor(h * pool.length) % pool.length];
}

/**
 * Guarantees a placed building/prop never encroaches on the drivable road width + shoulder margin.
 */
export function ensureRoadClearance(
  side: -1 | 1,
  desiredOffset: number,
  roadHalf: number,
  modelHalfSpanX: number,
  extraShoulder = 3.2,
): number {
  const minAbs = Math.max(4.5, roadHalf + extraShoulder + Math.max(0.5, modelHalfSpanX));
  const absOff = Math.max(Math.abs(desiredOffset), minAbs);
  return side < 0 ? -absOff : absOff;
}

/**
 * Classifies raw material names from Quaternius, Kit Cidade Lowpoly, and Poly Haven GLBs
 * into December '95 winter night rendering roles so every asset looks cohesively post-Soviet.
 */
export function classifyWorldGlbMaterial(
  modelId: string,
  category: WorldModelCategory,
  materialName: string,
  baseColorFactor: readonly [number, number, number, number],
): WorldMaterialRoleId {
  const m = (materialName || '').toLowerCase();

  // Vegetation rules (Quaternius snow trees, birches, bushes, boulders, stumps)
  if (category === 'vegetation') {
    if (m.includes('snow')) return 7;
    if (modelId.startsWith('birch') && (m.includes('white') || m.includes('black'))) return 8;
    if (m.includes('green')) return 6;
    if (m.includes('wood') || m.includes('brown') || m.includes('bark')) return 3;
    if (m.includes('rock') || m.includes('grey') || m.includes('gray')) return 0;
    return baseColorFactor[0] > 0.35 && baseColorFactor[2] > 0.35 ? 7 : 3;
  }

  // Strip bright tropical roof flowers & cartoon poly-trees on non-vegetation models
  if ((modelId === 'bus_stop' || modelId === 'factory_hall') && (m.includes('flor') || m === 'folha' || m === 'verde' || m === 'verde_escuro')) {
    return -1;
  }
  if (m === 'folha' || m === 'verde' || m === 'verde_escuro') {
    return 6;
  }

  // Grass base pads on Kit Cidade buildings become crisp December winter snow
  if (m === 'grama' || m.includes('snow') || m.includes('neve')) {
    return 7;
  }

  // Ground asphalt / pavement plinths
  if (m === 'asfalto' || m === 'piso') {
    return 10;
  }

  // Authentic Soviet models (Sketchfab CC-BY / CC-BY-SA) explicit roles
  if (modelId === 'soviet_khrushchevka') {
    if (m.includes('glass') || m === 'floorwindow') return 5;
    if (m === 'roof') return 2;
    if (m === 'buildfloor') return 1;
    if (m === 'door' || m.includes('border')) return 4;
    return 0;
  }
  if (modelId === 'soviet_bus_stop') {
    if (m === 'glass') return 5;
    if (m === 'roof') return 2;
    if (m === 'seat') return 3;
    if (m === 'metal') return 4;
    return 0;
  }
  if (modelId === 'soviet_brick_garage') {
    return 1;
  }
  if (modelId === 'soviet_payphone') {
    return 4;
  }
  if (
    modelId === 'soviet_fence_po2' ||
    modelId === 'soviet_1lg600a' ||
    modelId === 'soviet_1lg_tower' ||
    modelId === 'soviet_1lg_5floor' ||
    modelId === 'soviet_panel_big'
  ) {
    return 0;
  }

  // Streetlight & lamp emissives
  if (modelId === 'streetlight_single' && (m === 'light' || m === 'glass')) {
    return 9;
  }
  if (m === 'dourado' || m === 'flor_amarela') {
    return modelId === 'gas_station' || modelId === 'kiosk' ? 9 : 4;
  }

  // Windows (shader-driven varied apartment/shop/factory warm & TV-blue lighting)
  if (m.includes('vidro') || m.includes('glass') || m.includes('window')) {
    return 5;
  }

  // Roofs
  if (m.includes('telhado') || m.includes('roof')) {
    return 2;
  }

  // Bricks
  if (m.includes('brick') || m.includes('tijolo')) {
    return 1;
  }

  // Wood
  if (m.includes('wood') || m.includes('madeira')) {
    return 3;
  }

  // Metal / dark industrial frames / barrels
  if (
    m.includes('metal') ||
    m.includes('escuro') ||
    m === 'black' ||
    m === 'dark' ||
    modelId === 'metal_barrel' ||
    modelId === 'power_pylon' ||
    modelId === 'dumpster'
  ) {
    return 4;
  }

  // Default walls (concrete / plaster / painted facades)
  return 0;
}

/**
 * Desaturates and cools raw asset baseColorFactor into the December '95 post-Soviet twilight palette
 * so stock assets never look neon, tropical, or overly saturated.
 */
export function winterizeBaseColor(
  role: WorldMaterialRoleId,
  rgba: readonly [number, number, number, number],
  tintHex?: number,
): [number, number, number] {
  const [r, g, b] = rgba;
  const luma = 0.299 * r + 0.587 * g + 0.114 * b;

  if (role === 7) return [0.84, 0.89, 0.96]; // Winter snow
  if (role === 10) return [0.22, 0.25, 0.30]; // Cold asphalt / plinth
  if (role === 6) return [0.10, 0.22, 0.17]; // Cold northern spruce needles
  if (role === 8) return luma > 0.2 ? [0.76, 0.80, 0.84] : [0.16, 0.17, 0.20]; // Birch bark
  if (role === 5) return [0.12, 0.17, 0.25]; // Unlit glass base (lit color comes from shader)
  if (role === 9) return [1.0, 0.78, 0.44]; // Warm sodium/incandescent accent

  // Mute bright yellows/reds/greens while preserving authentic post-Soviet warmth
  let nr = r * 0.48 + luma * 0.52;
  let ng = g * 0.48 + luma * 0.52;
  let nb = b * 0.48 + luma * 0.52;

  if (role === 1) {
    // Weathered Soviet brick (muted terracotta/brownish grey)
    nr = Math.min(0.62, nr * 0.96 + 0.12);
    ng = Math.min(0.50, ng * 0.82 + 0.06);
    nb = Math.min(0.46, nb * 0.76 + 0.05);
  } else if (role === 2) {
    // Weathered slate/shifer roof
    nr = nr * 0.62 + 0.12;
    ng = ng * 0.64 + 0.13;
    nb = nb * 0.70 + 0.15;
  } else if (role === 3) {
    // Aged northern wood
    nr = nr * 0.78 + 0.12;
    ng = ng * 0.70 + 0.08;
    nb = nb * 0.62 + 0.05;
  } else if (role === 4) {
    // Industrial steel / dark iron
    nr = nr * 0.70 + 0.10;
    ng = ng * 0.74 + 0.12;
    nb = nb * 0.80 + 0.15;
  } else {
    // Concrete/plaster walls: optional subtle city wall tint
    if (tintHex !== undefined) {
      const tr = ((tintHex >> 16) & 255) / 255;
      const tg = ((tintHex >> 8) & 255) / 255;
      const tb = (tintHex & 255) / 255;
      nr = nr * 0.52 + tr * 0.48;
      ng = ng * 0.52 + tg * 0.48;
      nb = nb * 0.52 + tb * 0.48;
    } else {
      nr = Math.min(0.76, nr * 0.82 + 0.08);
      ng = Math.min(0.78, ng * 0.84 + 0.09);
      nb = Math.min(0.82, nb * 0.88 + 0.11);
    }
  }

  const clamp01 = (v: number) => (v < 0.04 ? 0.04 : v > 0.95 ? 0.95 : v);
  return [clamp01(nr), clamp01(ng), clamp01(nb)];
}
