import { parseGlb } from './glbParser.js?v=fe81c9d5af03';
import { MeshAcc, computeVertexNormals, addFrontLip, addRearValance, e34RoofY, e34TrunkY } from './e34BodyKitBuilder.js?v=fe81c9d5af03';
import { packedRim, vertexCount } from './monoblock.js?v=fe81c9d5af03';
function makeAtlas() {
    const layer = ()=>{
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 1024;
        return canvas.getContext('2d');
    };
    const albedo = layer(), mask = layer(), light = layer();
    const colors = [
        '#dddddd',
        '#10131a',
        '#c7ced7',
        '#252936',
        '#384156',
        '#939897',
        '#a00c13',
        '#db7611',
        '#af9172',
        '#6b341e',
        '#6f767d',
        '#272c31',
        '#dcdee2',
        '#f0e8cd',
        '#191f24',
        '#640209'
    ];
    const tasks = [];
    let leather;
    let selected = 0;
    function upholstery(index) {
        selected = index;
        if (!leather) return;
        albedo.save();
        albedo.drawImage(leather, 0, 512, 256, 256);
        albedo.globalCompositeOperation = 'multiply';
        albedo.fillStyle = [
            '#b99976',
            '#323138',
            '#c7cbd1',
            '#752923',
            '#76452d',
            '#e8dabf',
            '#253644',
            '#244739',
            '#502337',
            '#cf823d'
        ][index];
        albedo.fillRect(0, 512, 256, 256);
        albedo.restore();
    }
    colors.forEach((color, id)=>{
        const x = id % 4 * 256, y = Math.floor(id / 4) * 256;
        for (const [ctx, c] of [
            [
                albedo,
                color
            ],
            [
                mask,
                id === 0 ? '#ff0000' : [
                    2,
                    5,
                    6,
                    7,
                    10,
                    12,
                    13
                ].includes(id) ? '#00ff00' : '#000'
            ],
            [
                light,
                id === 5 ? '#00ff00' : id === 6 ? '#ff0000' : id === 7 ? '#0000ff' : '#000'
            ]
        ]){
            ctx.fillStyle = c;
            ctx.fillRect(x, y, 256, 256);
        }
        if (id >= 8 && id <= 10) {
            tasks.push(new Promise((resolve)=>{
                const img = new Image();
                img.onload = ()=>{
                    albedo.save();
                    albedo.drawImage(img, x, y, 256, 256);
                    albedo.globalCompositeOperation = 'multiply';
                    albedo.fillStyle = [
                        '#b99976',
                        '#be7650',
                        '#abb4bc'
                    ][id - 8];
                    albedo.fillRect(x, y, 256, 256);
                    albedo.restore();
                    if (id === 8) {
                        leather = img;
                        upholstery(selected);
                    }
                    resolve();
                };
                img.onerror = ()=>resolve();
                img.src = './models/w140/' + [
                    'leather_white',
                    'wood_table_001',
                    'metal_plate_03'
                ][id - 8] + '.jpg';
            }));
        }
        if ([
            5,
            6,
            7,
            13
        ].includes(id)) {
            const g = albedo.createLinearGradient(x, y, x, y + 256);
            [
                '#000b',
                '#fff6',
                '#0004',
                '#fffa',
                '#0009'
            ].forEach((c, j)=>g.addColorStop(j / 4, c));
            albedo.fillStyle = g;
            albedo.fillRect(x, y, 256, 256);
            for(let j = 0; j < 256; j += 8){
                albedo.fillStyle = '#1115';
                albedo.fillRect(x + j, y, 2, 256);
                albedo.fillStyle = '#fff4';
                albedo.fillRect(x + j + 2, y, 2, 256);
            }
            for(let j = 6; j < 256; j += id === 5 ? 78 : 34){
                albedo.fillStyle = '#1008';
                albedo.fillRect(x, y + j, 256, 6);
            }
        }
        if (id === 14) {
            albedo.font = 'italic bold 65px sans-serif';
            albedo.fillStyle = '#edecea';
            albedo.textAlign = 'center';
            albedo.fillText('S 600', x + 128, y + 164, 223);
        }
    });
    return {
        albedoCanvas: albedo.canvas,
        maskCanvas: mask.canvas,
        emissiveCanvas: light.canvas,
        ready: Promise.all(tasks),
        upholstery
    };
}
function bonnetHeight(x, z) {
    return .953 - .115 * Math.max(0, Math.min(1, (-z - .86) / 1.32)) - .035 * (x / .7) ** 2;
}
export function bodyGeometry() {
    const groups = new Map();
    function quad(role, tile, a, b, c, d) {
        if (!groups.has(role)) groups.set(role, {
            p: [],
            uv: [],
            idx: []
        });
        const { p, uv, idx } = groups.get(role);
        const n = p.length / 3;
        for (const [x, y, z] of [
            a,
            b,
            c,
            d
        ])p.push((z + .035) / .862, (y - .048) / .862, -x / .862);
        const u = (tile % 4 + .04) / 4, v = 1 - (Math.floor(tile / 4) + .96) / 4;
        uv.push(u, v, u + .23, v, u + .23, v + .23, u, v + .23);
        idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
    }
    function box(role, tile, x, y, z, w, h, l) {
        const p = (i, j, k)=>[
                x + i * w / 2,
                y + j * h / 2,
                z + k * l / 2
            ];
        for (const s of [
            -1,
            1
        ]){
            quad(role, tile, p(-s, -1, s), p(s, -1, s), p(s, 1, s), p(-s, 1, s));
            quad(role, tile, p(s, -1, s), p(s, -1, -s), p(s, 1, -s), p(s, 1, s));
            quad(role, tile, p(-1, s, s), p(1, s, s), p(1, s, -s), p(-1, s, -s));
        }
    }
    const body = 'body', inside = 'interior', glass = 'glass', tail = 'taillightOuter', head = 'headlight';
    const clamp = (x)=>Math.max(0, Math.min(x, 1));
    const belt = (z)=>.928 + .096 * clamp((z + .86) / 2.6) - .115 * clamp((-z - .86) / 1.32) - .047 * clamp((z - 1.82) / .62);
    const width = (z)=>.864 - .107 * clamp((-z - 1.91) / .31) - .06 * clamp((z - 2.17) / .28);
    const hoodY = bonnetHeight;
    const axles = [
        -1.434,
        1.364
    ];
    const cut = (z)=>{
        const dz = Math.min(...axles.map((a)=>Math.abs(z - a)));
        return dz > .377 ? .195 : .335 + Math.sqrt(Math.max(0, .377 ** 2 - dz * dz));
    };
    const zs = [
        -2.204,
        -2.128,
        -1.94,
        -.862,
        .253,
        .94,
        1.804,
        2.19,
        2.43,
        ...axles.flatMap((a)=>[
                -.382,
                -.376,
                -.36,
                -.30,
                -.21,
                -.11,
                0,
                .11,
                .21,
                .30,
                .36,
                .376,
                .382
            ].map((d)=>d + a))
    ].sort((a, b)=>a - b);
    for (const s of [
        -1,
        1
    ]){
        function side(z) {
            const x = width(z), y = belt(z), low = cut(z);
            return [
                [
                    s * (x - .029),
                    low,
                    z
                ],
                [
                    s * x,
                    Math.max(low + .002, .485),
                    z
                ],
                [
                    s * x,
                    Math.max(low + .004, .543),
                    z
                ],
                [
                    s * (x - .011),
                    y - .054,
                    z
                ],
                [
                    s * (x - .054),
                    y,
                    z
                ],
                [
                    s * .69,
                    y,
                    z
                ]
            ];
        }
        for(let j = 1; j < zs.length; j++){
            const z = zs[j - 1], next = zs[j], a = side(z), b = side(next);
            for(let k = 0; k < 5; k++)quad(body, k === 1 ? 3 : 0, a[k], b[k], b[k + 1], a[k + 1]);
            if (cut(z) > .2 || cut(next) > .2) {
                quad(body, 1, a[0], b[0], [
                    s * .54,
                    cut(next),
                    next
                ], [
                    s * .54,
                    cut(z),
                    z
                ]);
                quad(body, 1, [
                    s * .54,
                    .19,
                    z
                ], [
                    s * .54,
                    .19,
                    next
                ], [
                    s * .54,
                    cut(next),
                    next
                ], [
                    s * .54,
                    cut(z),
                    z
                ]);
            } else {
                quad(body, 2, [
                    s * width(z),
                    .527,
                    z
                ], [
                    s * width(next),
                    .527,
                    next
                ], [
                    s * width(next),
                    .54,
                    next
                ], [
                    s * width(z),
                    .54,
                    z
                ]);
            }
        }
        for (const z of [
            -.815,
            .24,
            .954
        ]){
            box(body, 1, s * .864, .528, z, .009, .59, .009);
            quad(body, 1, [
                s * .859,
                .818,
                z
            ], [
                s * .859,
                .818,
                z + .009
            ], [
                s * .817,
                belt(z),
                z + .009
            ], [
                s * .817,
                belt(z),
                z
            ]);
        }
        for (const z of [
            .065,
            .824
        ]){
            box(body, 1, s * .859, .818, z, .019, .047, .192);
            box(body, 2, s * .873, .827, z, .017, .021, .166);
        }
        const point = (z, h)=>[
                s * (.805 - h * .136),
                belt(z) + h * (1.355 - belt(z)),
                z
            ];
        const pane = (role, tile, l, r, t, u, lo = 0, hi = 1)=>{
            quad(role, tile, point(l, lo), point(r, lo), point(u, hi), point(t, hi));
        };
        pane(body, 0, -.86, -.765, -.12, -.064);
        pane(glass, 4, -.765, .241, -.064, .28);
        pane(body, 1, .241, .32, .28, .361);
        pane(glass, 4, .32, 1.077, .361, 1.007);
        pane(body, 1, 1.077, 1.096, 1.007, 1.028);
        pane(glass, 4, 1.096, 1.48, 1.028, 1.121);
        pane(body, 0, 1.48, 1.804, 1.121, 1.217);
        pane(body, 2, -.858, 1.799, -.832, 1.78, 0, .039);
        pane(body, 2, -.145, 1.239, -.12, 1.217, .966, 1);
        box(body, 1, s * .828, .99, -.63, .118, .086, .125);
        box(body, 0, s * .93, 1.011, -.62, .19, .108, .121);
        box(body, 2, s * .93, 1.012, -.555, .162, .077, .009);
        box(inside, 9, s * .749, .918, .414, .064, .049, 1.88);
        for (const z of [
            .087,
            1.08
        ]){
            box(inside, 8, s * .384, .629, z, .558, .163, .52);
            box(inside, 8, s * .384, .864, z + .23, .531, .453, .146);
            box(inside, 8, s * .384, 1.132, z + .254, .292, .141, .109);
            for(let k = -2; k <= 2; k++)box(inside, 8, s * .384 + k * .087, .88, z + .151, .078, .341, .033);
        }
    }
    box(inside, 1, 0, .244, .09, 1.42, .079, 3.66);
    box(inside, 3, 0, .853, -.641, 1.54, .175, .397);
    box(inside, 9, 0, .872, -.435, 1.434, .071, .038);
    box(inside, 1, -.382, .915, -.302, .056, .065, .292);
    for(let i = 0; i < 16; i++){
        const a = i * Math.PI / 8, b = a + Math.PI / 8;
        const wheel = (t, r)=>[
                -.382 + Math.sin(t) * r,
                .97 + Math.cos(t) * r,
                -.245 + Math.cos(t) * .04
            ];
        quad(inside, 9, wheel(a, .172), wheel(b, .172), wheel(b, .146), wheel(a, .146));
    }
    box(inside, 1, -.382, .97, -.245, .285, .052, .031);
    box(inside, 9, 0, .66, .042, .24, .091, .94);
    box(inside, 10, 0, .383, -1.455, 1.29, .061, 1.25);
    box(inside, 1, 0, .55, 1.966, 1.286, .082, .762);
    quad(glass, 4, [
        -.805,
        .928,
        -.86
    ], [
        .805,
        .928,
        -.86
    ], [
        .669,
        1.355,
        -.12
    ], [
        -.669,
        1.355,
        -.12
    ]);
    quad(glass, 4, [
        -.805,
        1.024,
        1.804
    ], [
        .805,
        1.024,
        1.804
    ], [
        .669,
        1.355,
        1.217
    ], [
        -.669,
        1.355,
        1.217
    ]);
    function deck(role, stations, xs, height, tab) {
        for(let j = 1; j < stations.length; j++)for(let k = 1; k < xs.length; k++){
            const p = (i, h)=>[
                    xs[i],
                    height(xs[i], stations[h]),
                    stations[h]
                ];
            quad(role, tab, p(k - 1, j), p(k, j), p(k, j - 1), p(k - 1, j - 1));
        }
    }
    const xs = [
        -.669,
        -.59,
        -.414,
        0,
        .414,
        .59,
        .669
    ];
    deck(body, [
        -.12,
        .03,
        .5,
        .97,
        1.217
    ], xs, (x, z)=>Math.max(1.355, e34RoofY(x, z)), 0);
    for (const z of [
        -.12,
        1.217
    ])for(let k = 1; k < xs.length; k++){
        const a = xs[k - 1], b = xs[k];
        quad(body, 0, [
            a,
            1.354,
            z
        ], [
            b,
            1.354,
            z
        ], [
            b,
            Math.max(1.355, e34RoofY(b, z)),
            z
        ], [
            a,
            Math.max(1.355, e34RoofY(a, z)),
            z
        ]);
    }
    deck('hood', [
        -2.204,
        -2.11,
        -1.8,
        -1.32,
        -.86
    ], [
        -.696,
        -.573,
        -.49,
        -.389,
        0,
        .389,
        .49,
        .573,
        .696
    ], hoodY, 0);
    deck('trunk', [
        1.804,
        2,
        2.25,
        2.43
    ], [
        -.70,
        -.51,
        0,
        .51,
        .7
    ], e34TrunkY, 0);
    for (const s of [
        -1,
        1
    ]){
        quad(body, 1, [
            s * .685,
            .815,
            -2.204
        ], [
            s * .685,
            .928,
            -.86
        ], [
            s * .7,
            .928,
            -.86
        ], [
            s * .7,
            .815,
            -2.204
        ]);
        box(body, 0, s * .68, .952, 2.12, .07, .082, .617);
    }
    box(body, 0, 0, .456, -2.15, 1.531, .511, .112);
    box('plate', 1, 0, .38, -2.277, .53, .145, .013);
    box(body, 1, 0, .652, -2.186, 1.521, .302, .05);
    box(body, 0, 0, .42, 2.359, 1.596, .429, .142);
    box('trunk', 0, 0, .795, 2.399, .778, .398, .066);
    box('trunk', 1, 0, .732, 2.435, .62, .174, .008);
    box('trunk', 2, 0, .84, 2.443, .78, .019, .022);
    box('trunk', 14, -.281, .927, 2.437, .141, .041, .012);
    for (const s of [
        -1,
        1
    ]){
        box(head, 5, s * .547, .666, -2.22, .334, .215, .033);
        box(body, 7, s * .754, .667, -2.199, .079, .207, .083);
        box(head, 5, s * .788, .664, -2.128, .051, .197, .123);
        box(body, 0, s * .561, .518, -2.222, .379, .07, .046);
        box(body, 0, s * .584, .796, -2.209, .432, .037, .059);
        box(body, 0, s * .59, .922, 2.394, .412, .127, .077);
        box(tail, 15, s * .593, .748, 2.412, .415, .25, .058);
        box(tail, 6, s * .592, .713, 2.447, .395, .143, .029);
        box(tail, 7, s * .693, .815, 2.447, .193, .056, .029);
        box(tail, 13, s * .497, .815, 2.447, .189, .056, .029);
        box(tail, 6, s * .803, .744, 2.347, .032, .194, .191);
    }
    return [
        ...groups
    ].map(([nodeName, g])=>({
            nodeName,
            materialName: nodeName,
            positions: new Float32Array(g.p),
            uvs: new Float32Array(g.uv),
            indices: new Uint32Array(g.idx)
        }));
}
function star(acc, x, y, z, r, mat = 'chrome') {
    const p = (a, k)=>[
            x + Math.sin(a) * r * k,
            y + Math.cos(a) * r * k,
            z
        ];
    for(let j = 0; j < 24; j++){
        const a = Math.PI * j / 12, b = a + Math.PI / 12;
        acc.addQuad(mat, p(a, 1), p(b, 1), p(b, .805), p(a, .805));
        if (j % 8 === 0) acc.addQuad(mat, p(a - 1, .22), p(a, .99), p(a + 1, .22), [
            x,
            y,
            z
        ]);
    }
}
function grille(i) {
    const a = new MeshAcc();
    const metal = i === 4 ? 'gold' : i === 1 || i === 8 ? 'titanium' : 'chrome';
    const rim = i === 5 ? 'body' : i === 3 ? 'carbon' : metal;
    const z = -2.257;
    a.addBox('black', 0, .665, z + .023, .765, .325, .033);
    for (const s of [
        -1,
        1
    ]){
        a.addBox(rim, 0, .665 + s * .158, z, .771, .028, .031);
        a.addBox(rim, s * .37, .664, z, .028, .30, .032, 0, 0, -s * .047);
    }
    const n = [
        6,
        6,
        3,
        4,
        6,
        5,
        11,
        2,
        8,
        14
    ][i];
    for(let k = 1; k <= n; k++){
        const v = k / (n + 1) - .5;
        if (i === 9) a.addBox(metal, v * .742, .665, z, .011, .287, .014);
        else a.addBox(metal, 0, .665 + v * .298, z, .72, i === 7 ? .042 : i === 2 ? .025 : .011, .013);
    }
    if ([
        0,
        1,
        4,
        5,
        6,
        8
    ].includes(i)) a.addBox(metal, 0, .665, z - .004, .017, .289, .023);
    if ([
        2,
        3,
        7,
        9
    ].includes(i)) {
        a.addTubeZ('black', 0, .665, z - .036, z - .015, .118, .118, 32);
        star(a, 0, .665, z - .038, .11, metal);
    } else {
        a.addBox(metal, 0, .846, -2.176, .024, .04, .021);
        star(a, 0, .919, -2.176, .061, metal);
    }
    return a.finish();
}
function front(i) {
    const a = new MeshAcc(), lip = [
        .188,
        .151,
        .143,
        .152,
        .132,
        .145,
        .16,
        .129,
        .14,
        .126
    ][i];
    const finish = i === 0 ? 'trim' : i === 4 ? 'carbon' : 'body';
    addFrontLip(a, finish, .058, lip, .323);
    a.addBox(finish, 0, .405, -2.202, 1.605, .165, .13);
    a.addBox(i === 4 ? 'carbon' : 'chrome', 0, .461, -2.273, 1.593, .018, .014);
    a.addBox('black', 0, .254, -2.269, [
        .73,
        .791,
        .84,
        .62,
        .91,
        .764,
        .7,
        .93,
        .68,
        .9
    ][i], .087, .019);
    for (const s of [
        -1,
        1
    ]){
        a.addBox(finish, s * .798, .388, -2.055, .1, .192, .379, 0, -s * .23);
        a.addBox('black', s * .594, .256, -2.221, .26, .092, .052);
        if (i === 3 || i === 8) {
            for (const x of [
                .537,
                .653
            ])a.addTubeZ(i === 8 ? 'gold' : 'chrome', s * x, .257, -2.279, -2.233, .048, .044);
        } else if (i !== 4 && i !== 7) {
            a.addBox(i === 5 ? 'gold' : 'chrome', s * .597, .257, -2.253, i === 0 ? .174 : .213, i === 6 ? .035 : .063, .026);
        }
        if (i === 7 || i === 9) a.addBox('carbon', s * .759, .204, -2.232, .106, .027, .214, 0, -s * .25);
    }
    if (i > 0) addFrontLip(a, i === 2 || i === 4 || i >= 7 ? 'carbon' : i === 6 ? 'chrome' : 'body', .112, lip - .016, lip + .012);
    for(let j = -1; j <= 1; j++)a.addBox(i === 6 ? 'chrome' : 'black', 0, .25 + j * .022, -2.284, .668, .008, .01);
    return a.finish();
}
function rear(i) {
    const a = new MeshAcc(), mat = i === 0 ? 'trim' : i === 4 ? 'carbon' : 'body';
    a.addBox(mat, 0, .504, 2.407, 1.625, .215, .155);
    a.addBox(i === 5 ? 'gold' : i === 4 ? 'black' : 'chrome', 0, .561, 2.489, 1.622, .017, .012);
    addRearValance(a, mat, .004, .195, .414, .831);
    const n = [
        0,
        2,
        4,
        6,
        5,
        0,
        0,
        8,
        3,
        7
    ][i];
    if (i) a.addBox(i === 6 ? 'chrome' : i === 5 ? 'gold' : 'carbon', 0, .235, 2.488, 1.236, .095, .063);
    for(let j = 0; j < n; j++)a.addBox(i === 3 ? 'titanium' : 'black', .776 * (j / (n - 1) - .5), .196, 2.465, .02, .132, .18, -.25);
    return a.finish();
}
function engine(stage) {
    const a = new MeshAcc();
    a.addBox('black', 0, .466, -1.444, 1.408, .215, 1.259);
    a.addBox('black', 0, .609, -1.432, .594, .227, .804);
    a.addBox('black', 0, .753, -1.423, .157, .069, .737);
    for (const s of [
        -1,
        1
    ]){
        a.addBox('black', s * .314, .649, -1.432, .159, .143, .809, 0, 0, s * .24);
        a.addBox('chrome', s * .32, .733, -1.432, .011, .01, .737);
        a.addBox('black', s * .527, .598, -1.728, .201, .206, .378);
        for(let j = 0; j < 6; j++){
            a.addBox('chrome', s * .177, .727, -1.745 + j * .12, .205, .096, .082, 0, 0, -s * .29);
            a.addBox('black', s * .532, .706, -1.85 + j * .05, .156, .015, .026);
        }
        a.addTubeZ(stage ? 'chrome' : 'black', s * .493, .638, -1.589, -1.019, .053, .071, 12, 0, s * .19);
        if (stage >= 3) a.addTubeZ('gold', s * .438, .654, -1.368, -1.233, .089, .075);
        a.addBox('chrome', s * .03, .79, -1.52, .012, .007, .385);
    }
    return a.finish();
}
function rims(style, s, base) {
    if (style !== 0 && style !== 7) return base.buildRimStyle(style, s);
    const a = new MeshAcc();
    if (style === 7) {
        a.addLatheX('rimFace', [
            [
                .038,
                .223
            ],
            [
                .076,
                .215
            ],
            [
                .085,
                .076
            ],
            [
                .089,
                .003
            ],
            [
                .038,
                .003
            ]
        ], 32, s);
        for(let j = 0; j < 8; j++){
            const r = j * Math.PI / 4;
            a.addBox('black', s * .083, .153 * Math.cos(r), .153 * Math.sin(r), .009, .046, .071, r);
        }
        return a.finish();
    }
    const bin = Uint8Array.from(atob(packedRim), (c)=>c.charCodeAt(0)).buffer;
    const positions = Float32Array.from(new Int16Array(bin, 0, vertexCount * 3), (v, i)=>v * (i % 3 === 0 ? s : 1) / 100000);
    const indices = Uint32Array.from(new Uint16Array(bin, vertexCount * 6));
    if (s < 0) for(let i = 0; i < indices.length; i += 3)[indices[i], indices[i + 1]] = [
        indices[i + 1],
        indices[i]
    ];
    return [
        {
            mat: 'rimFace',
            positions,
            indices,
            normals: computeVertexNormals(positions, indices)
        }
    ];
}
function stockGrille(i) {
    const a = new MeshAcc();
    const metal = i === 4 ? 'gold' : i === 1 || i === 8 ? 'black' : 'chrome';
    const rim = i === 5 ? 'body' : i === 3 ? 'carbon' : metal;
    const z = (x, y)=>-2.193 + .18 * Math.abs(x) + .38 * (y - .526);
    function ribbon(m, x, y, w, h, depth) {
        const rings = [
            x - w / 2,
            x + w / 2
        ].map((s)=>[
                [
                    s,
                    y - h / 2,
                    z(s, y - h / 2) - depth
                ],
                [
                    s,
                    y + h / 2,
                    z(s, y + h / 2) - depth
                ],
                [
                    s,
                    y + h / 2,
                    z(s, y + h / 2) + .016
                ],
                [
                    s,
                    y - h / 2,
                    z(s, y - h / 2) + .016
                ]
            ]);
        a.addLoft(m, rings);
    }
    for (const side of [
        -1,
        1
    ]){
        ribbon('black', side * .179, .65, .358, .25, 0);
        ribbon(rim, side * .18, .526, .36, .017, .017);
        ribbon(rim, side * .18, .773, .36, .018, .017);
        ribbon(rim, side * .361, .65, .019, .26, .017);
        const bars = [
            6,
            6,
            3,
            4,
            6,
            5,
            11,
            2,
            8,
            14
        ][i];
        if (i === 9) {
            for(let j = 1; j <= 7; j++)ribbon(metal, side * .045 * j, .65, .012, .24, .011);
        } else for(let j = 1; j <= bars; j++){
            ribbon(metal, side * .177, .532 + j * .235 / (bars + 1), .352, i === 7 ? .038 : i === 2 ? .022 : .009, .01);
        }
    }
    if ([
        2,
        3,
        7,
        9
    ].includes(i)) {
        a.addTubeZ('black', 0, .649, -2.204, -2.144, .104, .104, 32, .32);
        star(a, 0, .649, -2.24, .101, metal);
    } else ribbon(metal, 0, .65, .014, .235, .018);
    return a.finish();
}
function stockFront(i) {
    const a = new MeshAcc();
    if (!i) return [];
    const y = [
        0,
        .169,
        .145,
        .159,
        .153,
        .15,
        .176,
        .13,
        .154,
        .129
    ][i];
    const mat = i === 6 ? 'chrome' : i === 4 || i === 7 ? 'carbon' : 'body';
    addFrontLip(a, mat, .046, y, .211, .843, .195);
    if ([
        2,
        4,
        7,
        9
    ].includes(i)) addFrontLip(a, 'carbon', .086, y - .015, y + .008, .851);
    for (const s of [
        -1,
        1
    ]){
        if (i === 3 || i === 8) {
            for (const x of [
                .516,
                .644
            ]){
                a.addTubeZ('black', s * x, .305, -2.204, -2.102, .071, .074, 20);
                a.addTubeZ(i === 8 ? 'gold' : 'chrome', s * x, .305, -2.215, -2.205, .057, .057, 20);
            }
        } else if (i === 5) a.addBox('gold', s * .563, .316, -2.154, .198, .052, .02, 0, -s * .27);
        if (i === 7 || i === 9) {
            a.addBox('carbon', s * .756, .22, -2.113, .125, .033, .208, 0, -s * .3);
            a.addBox(i === 7 ? 'chrome' : 'gold', s * .328, .21, -2.218, .012, .123, .017, .42);
        }
    }
    return a.finish();
}
function stockRear(i) {
    if (i === 0) return [];
    const a = new MeshAcc(), n = [
        0,
        2,
        4,
        6,
        5,
        0,
        0,
        8,
        3,
        7
    ][i];
    addRearValance(a, i === 4 ? 'carbon' : 'body', -.037, .192, .352, .82);
    a.addBox(i === 6 ? 'chrome' : i === 5 ? 'gold' : 'carbon', 0, .248, 2.451, 1.209, .104, .048);
    for(let j = 0; j < n; j++)a.addBox(i === 3 ? 'chrome' : 'black', .776 * (j / (n - 1) - .5), .205, 2.42, .02, .142, .17, -.25);
    return a.finish();
}
function fittedHeight(x, z) {
    const t = Math.max(0, Math.min(1, (-z - .9) / 1.124));
    return .963 - .112 * t - .062 * t * t - .135 * x * x;
}
export function readW140(bytes) {
    const data = parseGlb(bytes);
    for (const role of [
        'body',
        'cladding',
        'glass',
        'hood',
        'trunk',
        'frontShell',
        'rearShell',
        'interior',
        'headlight',
        'taillightOuter'
    ]){
        if (!data.primitives.some((p)=>p.nodeName === role && p.uvs && p.indices?.length)) throw Error('W140 missing ' + role);
    }
    return data;
}
export function installW140(base) {
    let stock;
    const kit = {
        ...base,
        buildFrontBumper: front,
        buildRearBumper: rear,
        buildGrilleAddon: grille,
        buildEngineBay: engine,
        buildRimStyle: (i, s)=>rims(i, s, base),
        buildHoodAddon (i) {
            const parts = base.buildHoodAddon(i);
            for (const part of parts){
                const p = part.positions;
                for(let j = 0; j < p.length; j += 3)p[j + 1] += (stock ? fittedHeight : bonnetHeight)(p[j], p[j + 2]) - base.e34HoodY(p[j], p[j + 2]);
                part.normals = computeVertexNormals(p, part.indices);
            }
            return parts;
        },
        buildSideSkirts (i) {
            if (stock) return base.buildSideSkirts(i);
            const a = new MeshAcc();
            for (const s of [
                -1,
                1
            ]){
                a.addBox(i === 0 ? 'trim' : 'body', s * .843, .366, -.031, .052, .278, 1.989);
                a.addBox('chrome', s * .872, .497, -.031, .012, .014, 1.989);
                const panel = i === 0 ? 'trim' : 'body';
                a.addBox(panel, s * .84, .365, -1.93, .052, .247, .209);
                a.addBox(panel, s * .84, .365, 1.987, .052, .26, .47);
                a.addBox(panel, s * .825, .365, 2.302, .059, .26, .169, 0, -s * .179);
                a.addBox('chrome', s * .868, .497, 1.98, .01, .014, .46);
                for (const z of [
                    -.812,
                    .244,
                    .949
                ])a.addBox('black', s * .871, .364, z, .007, .258, .008);
            }
            return [
                ...a.finish(),
                ...base.buildSideSkirts(i)
            ];
        },
        buildSpoiler (i) {
            if (stock) return base.buildSpoiler(i);
            const a = new MeshAcc();
            star(a, 0, .931, 2.45, .041);
            return [
                ...a.finish(),
                ...base.buildSpoiler(i)
            ];
        }
    };
    const ready = typeof document === 'undefined' ? Promise.resolve() : fetch('./models/w140/w140-body.glb', {
        signal: AbortSignal.timeout(15000)
    }).then((response)=>{
        if (!response.ok) throw Error('W140 HTTP ' + response.status);
        return response.arrayBuffer();
    }).then((bytes)=>{
        stock = readW140(bytes);
        kit.buildFrontBumper = stockFront;
        kit.buildRearBumper = stockRear;
        kit.buildGrilleAddon = stockGrille;
    }).catch((error)=>console.warn('W140 offline fallback:', error));
    const api = {
        kit,
        ready,
        build () {
            const atlas = makeAtlas();
            return {
                exterior: atlas,
                interior: atlas,
                wheelTex: atlas,
                wheel: {
                    primitives: []
                },
                stock: !!stock,
                body: stock ?? {
                    primitives: bodyGeometry()
                },
                classifyE34PartRole: (name)=>name
            };
        }
    };
    window.__D95_W140__ = api;
    return ready;
}
