# Asset Credits — «Декабрь, 1995» (v2.9 «Живой мир»)

Все внешние 3D-модели и PBR-текстуры в публичном репозитории проекта используются по открытым лицензиям (**CC0 1.0 Public Domain** / совместимым открытым лицензиям) без извлечения ресурсов из коммерческих игр.

---

## 1. Новые 3D-модели окружения и трафика (v2.9 — 46 реальных CC0 GLB)

### Общие оптимизации, выполненные при интеграции:
- Приведение масштаба к реальным метрам и выравнивание нижней опоры (`minY = 0`) в загрузчике `src/game/worldModelLoader.ts`.
- Объединение однотипных геометрических примитивов по семантическим ролям материалов (стены, кирпич, крыша, дерево, металл, окна, хвоя, снег, кора берёзы, асфальт) для минимизации draw calls.
- Удаление неуместной летней растительности/цветов с уличной мебели (`bus_stop`) и замена травяных подложек на зимний снег.
- Адаптация цветовой палитры под декабрьскую ночь 1995 года (десатурация ярких цветов, снежные шапки на крышах, трипланарные PBR-фактуры Poly Haven и шейдерные многотемпературные окна без индивидуальных `PointLight`).
- Переупаковка Poly Haven `Barrel_01` из glTF + отдельных текстур в единый бинарный `metal_barrel.glb` с встроенной сжатой 512×512 JPEG-текстурой (`126.3 KB`).

### 1.1 Архитектура (`public/models/buildings/` — 19 GLB)

| Файл | Автор | Источник | Лицензия | Треугольники | Размер | Изменения |
|---|---|---|---|---:|---:|---|
| `panel_9floor.glb` | Kayque (`kit-cidade-lowpoly`) | https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/residencial/predio_alto.glb | CC0 1.0 | 1,240 | 76.3 KB | Выравнивание `minY=0`, масштаб до 22.5м, зимняя палитра, шейдерные окна и снег на крыше |
| `panel_5floor.glb` | Kayque (`kit-cidade-lowpoly`) | https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/residencial/predio_apartamentos_precario.glb | CC0 1.0 | 1,454 | 92.5 KB | Масштаб до 14.2м, зимняя палитра панельки, шейдерные окна и снег на крыше |
| `panel_block.glb` | Kayque (`kit-cidade-lowpoly`) | https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/residencial/predio_apartamentos.glb | CC0 1.0 | 1,208 | 75.9 KB | Масштаб до 15.8м, постсоветская штукатурка/бетон, шейдерные окна |
| `panel_courtyard.glb` | Kayque (`kit-cidade-lowpoly`) | https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/residencial/conjunto_habitacional.glb | CC0 1.0 | 1,324 | 87.5 KB | Дворовый квартальный корпус (12.6м), замена газонов на снег, шейдерные окна |
| `brick_6floor.glb` | Quaternius (via `trebeljahr/quaternius-showcase`) | https://github.com/trebeljahr/quaternius-showcase/blob/main/public/glb/buildings_pack_3/6Story_Stack_Mat.glb | CC0 1.0 | 6,118 | 386.8 KB | Масштаб 17.5м, PBR-кирпич Poly Haven, снежная шапка крыши, шейдерные окна |
| `brick_3floor.glb` | Quaternius (via `trebeljahr/quaternius-showcase`) | https://github.com/trebeljahr/quaternius-showcase/blob/main/public/glb/buildings_pack_3/3Story_Balcony_Mat.glb | CC0 1.0 | 5,204 | 328.8 KB | Масштаб 10.8м, балконный кирпичный фасад, зимний снег и окна |
| `village_wood.glb` | Kayque (`kit-cidade-lowpoly`) | https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/residencial/casa_madeira_sul.glb | CC0 1.0 | 1,404 | 85.8 KB | Деревенский сруб (5.4м), северное дерево, шифер/снег, тёплые окна |
| `village_gable.glb` | Quaternius (via `trebeljahr/quaternius-showcase`) | https://github.com/trebeljahr/quaternius-showcase/blob/main/public/glb/buildings_pack_3/1Story_GableRoof_Mat.glb | CC0 1.0 | 1,684 | 119.7 KB | Двускатный дом (5.6м), зимняя тонировка, снежная кровля |
| `village_dacha.glb` | Kayque (`kit-cidade-lowpoly`) | https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/residencial/casa_simples_precario.glb | CC0 1.0 | 1,048 | 74.5 KB | Дача/сарай (4.8м), замена травы на снег, зимняя палитра |
| `garage_box.glb` | Kayque (`kit-cidade-lowpoly`) | https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/anexos/garagem_economica.glb | CC0 1.0 | 420 | 26.8 KB | Гаражный бокс ГСК (3.1м), GPU InstancedMesh, профильный металл |
| `factory_hall.glb` | Kayque (`kit-cidade-lowpoly`) | https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/industrial/fabrica.glb | CC0 1.0 | 1,372 | 83.6 KB | Заводской цех (15.5м), промышленный бетон/металл, тёплые окна |
| `warehouse_metal.glb` | Kayque (`kit-cidade-lowpoly`) | https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/industrial/galpao_chapa.glb | CC0 1.0 | 1,348 | 83.6 KB | Склад/ангар (7.4м), профилированный лист Poly Haven |
| `boiler_plant.glb` | Kayque (`kit-cidade-lowpoly`) | https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/energia/termeletrica.glb | CC0 1.0 | 844 | 53.3 KB | Котельная с трубами (17.5м), зимняя палитра и снег |
| `substation.glb` | Kayque (`kit-cidade-lowpoly`) | https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/energia/subestacao.glb | CC0 1.0 | 1,484 | 92.9 KB | Трансформаторная подстанция (7.2м), металлический контур |
| `shop_market.glb` | Kayque (`kit-cidade-lowpoly`) | https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/comercial/loja_simples.glb | CC0 1.0 | 1,100 | 73.8 KB | Продуктовый магазин (5.4м), тёплые витринные окна |
| `cafe_roadside.glb` | Kayque (`kit-cidade-lowpoly`) | https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/comercial/restaurante.glb | CC0 1.0 | 738 | 50.7 KB | Придорожное кафе (6.0м), зимняя палитра, витрины |
| `gas_station.glb` | Kayque (`kit-cidade-lowpoly`) | https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/comercial/posto_combustivel.glb | CC0 1.0 | 1,360 | 86.5 KB | Круглосуточная АЗС 90-х (6.2м), тёплый свет навеса |
| `rail_station.glb` | Kayque (`kit-cidade-lowpoly`) | https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/transporte/estacao_trem.glb | CC0 1.0 | 1,438 | 94.2 KB | Железнодорожная станция (6.4м), зимний перрон |
| `port_depot.glb` | Kayque (`kit-cidade-lowpoly`) | https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/industrial/porto.glb | CC0 1.0 | 1,020 | 65.6 KB | Портовое депо/склад Ладожска (11.2м), промышленный металл |

### 1.2 Дорожная инфраструктура (`public/models/environment/` — 11 GLB)

| Файл | Автор | Источник | Лицензия | Треугольники | Размер | Изменения |
|---|---|---|---|---:|---:|---|
| `bus_stop.glb` | Kayque (`kit-cidade-lowpoly`) | https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/mobiliario/ponto_onibus.glb | CC0 1.0 | 480 | 38.2 KB | Удалены летние цветы на крыше, добавлена зимняя палитра и снег (3.15м) |
| `kiosk.glb` | Kayque (`kit-cidade-lowpoly`) | https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/mobiliario/quiosque.glb | CC0 1.0 | 462 | 31.9 KB | Газетный/ночной киоск (3.25м), тёплое освещение витрины |
| `phone_booth.glb` | Kayque (`kit-cidade-lowpoly`) | https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/mobiliario/orelhao.glb | CC0 1.0 | 276 | 21.6 KB | Таксофон (2.35м), GPU InstancedMesh |
| `power_pole.glb` | Kayque (`kit-cidade-lowpoly`) | https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/mobiliario/poste_energia.glb | CC0 1.0 | 368 | 25.6 KB | Бетонный/деревянный столб ЛЭП (8.2м), GPU InstancedMesh |
| `power_pylon.glb` | Kayque (`kit-cidade-lowpoly`) | https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/energia/torre_transmissao.glb | CC0 1.0 | 948 | 56.1 KB | Высоковольтная опора ЛЭП (16.5м), GPU InstancedMesh |
| `streetlight_single.glb` | Quaternius (via `trebeljahr/quaternius-showcase`) | https://github.com/trebeljahr/quaternius-showcase/blob/main/public/glb/street_pack/Streetlight_Single.glb | CC0 1.0 | 1,028 | 57.5 KB | Опора уличного фонаря (6.9м), GPU InstancedMesh |
| `sign_stop.glb` | Quaternius (via `trebeljahr/quaternius-showcase`) | https://github.com/trebeljahr/quaternius-showcase/blob/main/public/glb/street_pack/Sign_Stop.glb | CC0 1.0 | 300 | 21.2 KB | Разрушаемый дорожный знак STOP (2.15м) |
| `sign_warning.glb` | Quaternius (via `trebeljahr/quaternius-showcase`) | https://github.com/trebeljahr/quaternius-showcase/blob/main/public/glb/street_pack/Sign_Triangle.glb | CC0 1.0 | 60 | 6.7 KB | Разрушаемый предупреждающий знак (2.15м) |
| `rail_crossing.glb` | Kayque (`kit-cidade-lowpoly`) | https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/ruas/passagem_nivel.glb | CC0 1.0 | 936 | 58.5 KB | Ж/д переезд и шлагбаум (3.4м), выравнивание `minY=0` |
| `wood_fence.glb` | Kayque (`kit-cidade-lowpoly`) | https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/mobiliario/cerca_madeira.glb | CC0 1.0 | 348 | 21.7 KB | Деревянный забор (1.12м), статический instancing + разрушаемые секции |
| `bench.glb` | Kayque (`kit-cidade-lowpoly`) | https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/mobiliario/banco_praca.glb | CC0 1.0 | 420 | 25.7 KB | Дворовая/остановочная скамейка (0.92м), GPU InstancedMesh |

### 1.3 Мелкие объекты / пропсы (`public/models/props/` — 5 GLB)

| Файл | Автор | Источник | Лицензия | Треугольники | Размер | Изменения |
|---|---|---|---|---:|---:|---|
| `dumpster.glb` | Quaternius (via `trebeljahr/quaternius-showcase`) | https://github.com/trebeljahr/quaternius-showcase/blob/main/public/glb/survival_pack/Trashcan.glb | CC0 1.0 | 739 | 40.9 KB | Мусорный контейнер (1.28м), GPU InstancedMesh |
| `trash_bin.glb` | Kayque (`kit-cidade-lowpoly`) | https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/mobiliario/lixeira.glb | CC0 1.0 | 284 | 17.1 KB | Уличная урна (1.02м), GPU InstancedMesh + разрушаемые пропсы |
| `wood_log.glb` | Quaternius (via `trebeljahr/quaternius-showcase`) | https://github.com/trebeljahr/quaternius-showcase/blob/main/public/glb/survival_pack/WoodLog.glb | CC0 1.0 | 202 | 13.6 KB | Поленница/бревно (0.56м), GPU InstancedMesh + разрушаемые пропсы |
| `barrel_drum.glb` | Kayque (`kit-cidade-lowpoly`) | https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/mobiliario/barril_chuva.glb | CC0 1.0 | 672 | 42.3 KB | Разрушаемая придорожная бочка (0.96м) |
| `metal_barrel.glb` | Jorge Camacho (Poly Haven) | https://polyhaven.com/a/Barrel_01 | CC0 1.0 | 2,682 | 126.3 KB | Конвертировано из glTF+текстуры в единый GLB с встроенной 512px JPEG-картой, масштаб 0.95м |

### 1.4 Зимняя растительность (`public/models/vegetation/` — 7 GLB)

| Файл | Автор | Источник | Лицензия | Треугольники | Размер | Изменения |
|---|---|---|---|---:|---:|---|
| `pine_snow_1.glb` | Quaternius (via `trebeljahr/quaternius-showcase`) | https://github.com/trebeljahr/quaternius-showcase/blob/main/public/glb/nature_pack/PineTree_Snow_1.glb | CC0 1.0 | 1,911 | 104.6 KB | Заснеженная ель (8.5м), GPU InstancedMesh + разрушаемые саженцы |
| `pine_snow_2.glb` | Quaternius (via `trebeljahr/quaternius-showcase`) | https://github.com/trebeljahr/quaternius-showcase/blob/main/public/glb/nature_pack/PineTree_Snow_2.glb | CC0 1.0 | 1,681 | 92.5 KB | Высокая заснеженная сосна/ель (9.6м), GPU InstancedMesh |
| `birch_snow.glb` | Quaternius (via `trebeljahr/quaternius-showcase`) | https://github.com/trebeljahr/quaternius-showcase/blob/main/public/glb/nature_pack/BirchTree_Snow_1.glb | CC0 1.0 | 1,804 | 102.2 KB | Зимняя берёза с белой корой (7.8м), GPU InstancedMesh |
| `birch_dead_snow.glb` | Quaternius (via `trebeljahr/quaternius-showcase`) | https://github.com/trebeljahr/quaternius-showcase/blob/main/public/glb/nature_pack/BirchTree_Dead_Snow_1.glb | CC0 1.0 | 876 | 50.8 KB | Сухая зимняя берёза (6.4м), GPU InstancedMesh |
| `bush_snow.glb` | Quaternius (via `trebeljahr/quaternius-showcase`) | https://github.com/trebeljahr/quaternius-showcase/blob/main/public/glb/nature_pack/Bush_Snow_1.glb | CC0 1.0 | 460 | 26.9 KB | Заснеженный кустарник (1.55м), GPU InstancedMesh |
| `rock_snow.glb` | Quaternius (via `trebeljahr/quaternius-showcase`) | https://github.com/trebeljahr/quaternius-showcase/blob/main/public/glb/nature_pack/Rock_Snow_1.glb | CC0 1.0 | 102 | 8.1 KB | Заснеженный валун (1.35м), GPU InstancedMesh |
| `tree_stump.glb` | Quaternius (via `trebeljahr/quaternius-showcase`) | https://github.com/trebeljahr/quaternius-showcase/blob/main/public/glb/nature_pack/TreeStump.glb | CC0 1.0 | 232 | 16.0 KB | Пень (0.72м), GPU InstancedMesh |

### 1.5 Новый трафик 90-х (`public/models/traffic/` — 4 новых GLB + 3 существующих GLB из v2.8.2)

| Файл | Автор | Источник | Лицензия | Треугольники | Размер | Изменения |
|---|---|---|---|---:|---:|---|
| `truck_cargo.glb` | Kayque (`kit-cidade-lowpoly`) | https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/veiculos/caminhao.glb | CC0 1.0 | 676 | 40.7 KB | Привязан к системе деформации, фар, стоп-сигналов и коллизий (2.95м) |
| `bus_city.glb` | Kayque (`kit-cidade-lowpoly`) | https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/veiculos/onibus.glb | CC0 1.0 | 616 | 39.0 KB | Городской/пригородный автобус с работающей оптикой и деформацией (3.15м) |
| `sedan_90s.glb` | Kayque (`kit-cidade-lowpoly`) | https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/veiculos/carro.glb | CC0 1.0 | 464 | 27.7 KB | Седан 90-х для трафика и дворовых парковок, вариативная окраска (1.48м) |
| `van_ambulance.glb` | Kayque (`kit-cidade-lowpoly`) | https://github.com/kayquer/kit-cidade-lowpoly/blob/main/models/veiculos/ambulancia.glb | CC0 1.0 | 624 | 39.9 KB | Микроавтобус/фургон 90-х с деформацией и светом (2.38м) |
| `vaz2107.glb` *(v2.8.2)* | Существующий ассет репозитория v2.8.2 | `public/models/traffic/vaz2107.glb` | Репозиторий проекта | 19,697 | 1,364.8 KB | Сохранён без изменений, добавлен на дворовые парковки |
| `vaz2109.glb` *(v2.8.2)* | Существующий ассет репозитория v2.8.2 | `public/models/traffic/vaz2109.glb` | Репозиторий проекта | 17,072 | 975.2 KB | Сохранён без изменений, добавлен на дворовые парковки |
| `vaz2109-dps.glb` *(v2.8.2)* | Существующий ассет репозитория v2.8.2 | `public/models/traffic/vaz2109-dps.glb` | Репозиторий проекта | 24,288 | 1,417.3 KB | Сохранён без изменений (патруль ДПС) |

---

## 2. Новые PBR-текстуры окружения (v2.9 — 9 текстур Poly Haven CC0)

Все текстуры в `public/textures/environment/` уменьшены до **512×512 JPEG (качество 82)** для мгновенной загрузки в WebGL и мобильных браузерах.

| Файл | Автор | Источник (Poly Haven) | Лицензия | Размер | Применение |
|---|---|---|---|---:|---|
| `asphalt_snow_diff.jpg` | eye-candy.xyz | https://polyhaven.com/a/asphalt_snow | CC0 1.0 | 106.0 KB | Заснеженный асфальт и обочины |
| `asphalt_snow_nor.jpg` | eye-candy.xyz | https://polyhaven.com/a/asphalt_snow | CC0 1.0 | 77.1 KB | Карта нормалей заснеженного асфальта |
| `brick_old_diff.jpg` | Dario Barresi, Dimitrios Savva, Rico Cilliers | https://polyhaven.com/a/brick_wall_04 | CC0 1.0 | 74.6 KB | Трипланарная кладка советских кирпичных домов |
| `brick_old_nor.jpg` | Dario Barresi, Dimitrios Savva, Rico Cilliers | https://polyhaven.com/a/brick_wall_04 | CC0 1.0 | 98.5 KB | Карта нормалей старого кирпича |
| `corrugated_metal_diff.jpg` | Amal Kumar | https://polyhaven.com/a/box_profile_metal_sheet | CC0 1.0 | 12.8 KB | Профилированный металл гаражей, складов, ангаров |
| `corrugated_metal_nor.jpg` | Amal Kumar | https://polyhaven.com/a/box_profile_metal_sheet | CC0 1.0 | 26.8 KB | Карта нормалей профлиста |
| `slate_roof_diff.jpg` | Amal Kumar | https://polyhaven.com/a/asbestos_sheet | CC0 1.0 | 42.0 KB | Шиферная кровля деревенских домов и цехов |
| `plaster_facade_diff.jpg` | Amal Kumar | https://polyhaven.com/a/blue_plaster_weathered | CC0 1.0 | 40.5 KB | Обветренная штукатурка и бетонные панели фасадов |
| `slush_mud_diff.jpg` | Rob Tuytel | https://polyhaven.com/a/brown_mud_02 | CC0 1.0 | 69.4 KB | Зимняя слякоть, реагенты и грязь у цоколей |

### Существующие PBR-текстуры мира (v2.8.2, сохранены в `public/textures/world/`):
- `asphalt_diff.jpg`, `asphalt_nor.jpg`, `concrete_diff.jpg`, `concrete_nor.jpg`, `snow_diff.jpg`, `snow_nor.jpg`, `wood_diff.jpg`, `wood_nor.jpg` (Poly Haven CC0, интегрированы в v2.8.2).

---

## 3. Аутентичные советские 3D-модели и транспорт 90-х (v2.9 — 15 реальных CC BY / CC BY-SA GLB из Sketchfab Archive Mirror)

Скачаны напрямую из публичного зеркала открытых Creative Commons моделей [traines-source/sketchfab-backup](https://github.com/traines-source/sketchfab-backup) (`https://mirror.traines.eu/sketchfab-backup/`). У каждого архива проверен встроенный `license.txt`, исходные `scene.gltf + scene.bin + textures` перепакованы в компактный бинарный `.glb` (текстуры сжаты до 512px JPEG, удалены лишние вспомогательные карты и негражданские/напольные примитивы), выровнены по опоре `minY = 0` и адаптированы под зимний ночной шейдер игры.

### 3.1 Советская архитектура и инфраструктура (`public/models/buildings/` & `public/models/environment/` — 7 GLB)

| Файл | Автор | Оригинальная ссылка (Sketchfab) | Архив (Mirror) | Лицензия | Треугольники | Размер | Изменения |
|---|---|---|---|---|---:|---:|---|
| `soviet_1lg600a.glb` | **Shotkey** | https://sketchfab.com/3d-models/1lg-600a-lite-ussr-panel-house-from-leningrad-fc32a61113be40c89f2c65015e03e93c | `fc/fc32a61113be40c89f2c65015e03e93c.zip` | **CC BY-SA 4.0** | 1,646 | 217.1 KB | glTF→GLB, сжатие текстур 512px JPEG, масштаб 19.5м, снежная крыша, ночная подсветка окон (доминанта Невска) |
| `soviet_khrushchevka.glb` | **Anthony36** | https://sketchfab.com/3d-models/khrushchevka-ussr-building-a9b9f378081e456b8b5e221a8eb1546e | `a9/a9b9f378081e456b8b5e221a8eb1546e.zip` | **CC BY 4.0** | 7,083 | 453.2 KB | glTF→GLB, масштаб 15.2м, разметка `Glass`/`BalconGlass`/`FloorWindow` под многотемпературные шейдерные окна, снежная кровля |
| `soviet_panel_big.glb` | **irmich5546** | https://sketchfab.com/3d-models/big-soviet-panel-house-lowpoly-a3508b75378948669c3155678b87f25b | `a3/a3508b75378948669c3155678b87f25b.zip` | **CC BY 4.0** | 7,240 | 690.1 KB | glTF→GLB, сжатие текстур 512px JPEG, масштаб 22.8м, зимний ночной шейдер и тёплая подсветка окон |
| `soviet_brick_garage.glb` | **mindchamber222** | https://sketchfab.com/3d-models/soviet-brick-storage-garage-low-poly-c1e93ea3b27747d2a05f28c59d426600 | `c1/c1e93ea3b27747d2a05f28c59d426600.zip` | **CC BY 4.0** | 10,734 | 1,032.4 KB | glTF→GLB, сжатие текстур 512px JPEG, ряд кирпичных гаражей ГСК (3.3м), снежная крыша |
| `soviet_bus_stop.glb` | **GameDev Nick** | https://sketchfab.com/3d-models/old-soviet-bus-stop-fe4d132434c24e1c8447a6d1190e8c6d | `fe/fe4d132434c24e1c8447a6d1190e8c6d.zip` | **CC BY 4.0** | 4,364 | 392.4 KB | glTF→GLB, сжатие 5 карт до 512px JPEG, разворот открытой стороной к дороге, масштаб 3.15м, снег на козырьке |
| `soviet_payphone.glb` | **Richard Speight** | https://sketchfab.com/3d-models/old-soviet-payphone-5dbd7fd069744e55869c66566c981d4c | `5d/5dbd7fd069744e55869c66566c981d4c.zip` | **CC BY 4.0** | 3,846 | 194.7 KB | glTF→GLB, сжатие текстур 512px JPEG, таксофон (2.05м), GPU InstancedMesh у остановок |
| `soviet_fence_po2.glb` | **Reinaw13** | https://sketchfab.com/3d-models/soviet-concrete-fence-po-2-98c8cbdb155c4552acad324e935053de | `98/98c8cbdb155c4552acad324e935053de.zip` | **CC BY 4.0** | 222 | 106.2 KB | glTF→GLB, сжатие текстур 512px JPEG, бетонный забор ПО-2 (2.35м), GPU InstancedMesh вдоль промзоны |

### 3.2 Советский трафик и автомобили 90-х (`public/models/traffic/` — 8 новых GLB)

| Файл | Автор | Оригинальная ссылка (Sketchfab) | Архив (Mirror) | Лицензия | Треугольники | Размер | Изменения |
|---|---|---|---|---|---:|---:|---|
| `gaz24_volga.glb` | **Vlasov Konstantin** | https://sketchfab.com/3d-models/gaz24-f260c6f6f3f740e983aea1aab289ae9d | `f2/f260c6f6f3f740e983aea1aab289ae9d.zip` | **CC BY 4.0** | 3,641 | 300.1 KB | glTF→GLB, сжатие 9 карт до 512px JPEG, разворот на `-Z`, привязка фар/стопов/стёкол/деформации (4.72м) |
| `gaz2402_wagon.glb` | **Lertys245** | https://sketchfab.com/3d-models/gaz-volga-2402low-poly-9e0b017c12c44949aaccfe819903878d | `9e/9e0b017c12c44949aaccfe819903878d.zip` | **CC BY 4.0** | 4,002 | 225.4 KB | glTF→GLB, сжатие текстур 512px JPEG, поворот на `+90°` (`+X→-Z`), масштаб 4.74м, интеграция в трафик и дворы |
| `vaz2121_niva.glb` | **kuwalol93** | https://sketchfab.com/3d-models/lada-niva-low-poly-f685db8377ef4979839d7a99d63aeb8f | `f6/f685db8377ef4979839d7a99d63aeb8f.zip` | **CC BY 4.0** | 10,161 | 706.8 KB | glTF→GLB, поворот на `+90°` (`+X→-Z`), разметка кузова/стёкол/фар/стопов, масштаб 3.74м |
| `vaz2101_kopeika.glb` | **PRO_privalov** | https://sketchfab.com/3d-models/vaz-2101-low-poly-6a9bfb535ffc4647bb2140cc5f90cde7 | `6a/6a9bfb535ffc4647bb2140cc5f90cde7.zip` | **CC BY 4.0** | 4,986 | 310.3 KB | glTF→GLB, разметка окраски/хрома/стёкол/фар/стопов/поворотников, масштаб 4.08м |
| `uaz469.glb` | **ToporEnterprise** | https://sketchfab.com/3d-models/uaz-469-low-poly-77bdfa6804334b2794e65654e9dd8f3a | `77/77bdfa6804334b2794e65654e9dd8f3a.zip` | **CC BY 4.0** | 5,650 | 351.8 KB | glTF→GLB, удалены военные узлы (`CannonBase`, `Cannon`, `MG42`) для гражданской версии 1995 года, разворот на `-Z` |
| `paz3205.glb` | **kuwalol93** | https://sketchfab.com/3d-models/paz-bus-low-poly-4825afa584c74401898fb4ea83459e38 | `48/4825afa584c74401898fb4ea83459e38.zip` | **CC BY 4.0** | 12,662 | 879.7 KB | glTF→GLB, разметка кузова/окон/фар/стопов/поворотников, масштаб 7.20м (автобусный трафик и остановки) |
| `kamaz5320.glb` | **kuwalol93** | https://sketchfab.com/3d-models/kamaz-low-poly-70984cdb516d44509ba22e287fa668c6 | `70/70984cdb516d44509ba22e287fa668c6.zip` | **CC BY 4.0** | 25,286 | 1,755.7 KB | glTF→GLB, разворот на `-Z`, разметка кабины/стёкол/фар/стопов/хрома, масштаб 7.10м |
| `vw_golf2.glb` | **shazammm** | https://sketchfab.com/3d-models/stylized-low-poly-volkswagen-golf-2-generation-5a707141a9ff4ec78c70b44868f3100c | `5a/5a707141a9ff4ec78c70b44868f3100c.zip` | **CC BY 4.0** | 491 | 46.4 KB | glTF→GLB, удалена плоскость пола (`floor`), сжатие текстур 512px JPEG, масштаб 3.98м |

### 3.3 Проверка лицензий и отклонённые модели

- **`bbf751f299d74186a79446b92cc21d73` — «LowPoly Panelka psX» (Ferya1L)**: проверка встроенного `license.txt` в архиве показала лицензию **`CC-BY-ND-4.0` (NoDerivatives — запрещено распространение изменённых версий)**. Чтобы строго соблюсти условия Creative Commons, эта модель **не включена** в публичный репозиторий и заменена на две проверенные **CC BY 4.0** советские панельки (`soviet_khrushchevka.glb` от Anthony36 и `soviet_panel_big.glb` от irmich5546).
- **`ca702aaa65714b9a9fe8392397141ee1` — «LiAZ-677»**: 74,600 треугольников (превышает мобильный WebGL-бюджет) — заменена на **CC BY 4.0** `PAZ Bus Low Poly` (`paz3205.glb`, 12,662 треугольника).
- **Примечание по CC BY-SA 4.0**: производный файл `public/models/buildings/soviet_1lg600a.glb` распространяется на условиях **CC BY-SA 4.0** (ShareAlike) с указанием оригинального автора Shotkey и ссылки на оригинал.

