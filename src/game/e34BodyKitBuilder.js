export function e34HoodY(x, z) {
    const t = Math.max(0, Math.min(1.1, (-0.88 - z) / 1.24));
    const centerY = 0.941 - 0.082 * t - 0.072 * t * t;
    const crownDrop = 0.044 * (x / 0.48) * (x / 0.48);
    return centerY - crownDrop;
}
export function e34FrontZ(x) {
    const nx = Math.min(1.08, Math.abs(x) / 0.82);
    return -2.272 + 0.148 * nx * nx;
}
export function e34RearZ(x) {
    const nx = Math.min(1.08, Math.abs(x) / 0.78);
    return 2.492 - 0.056 * nx * nx;
}
export function e34RoofY(x, z) {
    const dz = (z - 0.58) / 0.72;
    const base = 1.425 - 0.026 * dz * dz;
    const crown = 0.032 * (x / 0.56) * (x / 0.56);
    return base - crown;
}
export function e34TrunkY(x, z) {
    const t = Math.max(0, Math.min(1.1, (z - 1.90) / 0.50));
    const base = 1.050 - 0.038 * t;
    const crown = 0.016 * (x / 0.65) * (x / 0.65);
    return base - crown;
}
export class MeshAcc {
    buckets = new Map();
    get(mat) {
        let b = this.buckets.get(mat);
        if (!b) {
            b = {
                pos: [],
                idx: []
            };
            this.buckets.set(mat, b);
        }
        return b;
    }
    addQuad(mat, a, b, c, d) {
        const bk = this.get(mat);
        const base = bk.pos.length / 3;
        bk.pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]);
        bk.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    addTri(mat, a, b, c) {
        const bk = this.get(mat);
        const base = bk.pos.length / 3;
        bk.pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
        bk.idx.push(base, base + 1, base + 2);
    }
    addLoft(mat, rings, capEnds = true) {
        if (rings.length < 2) return;
        const M = rings[0].length;
        const bk = this.get(mat);
        const startV = bk.pos.length / 3;
        const startIdx = bk.idx.length;
        for (const ring of rings){
            for(let j = 0; j < M; j++){
                bk.pos.push(ring[j][0], ring[j][1], ring[j][2]);
            }
        }
        for(let i = 0; i < rings.length - 1; i++){
            const r0 = startV + i * M;
            const r1 = startV + (i + 1) * M;
            for(let j = 0; j < M; j++){
                const jn = (j + 1) % M;
                bk.idx.push(r0 + j, r1 + j, r1 + jn, r0 + j, r1 + jn, r0 + jn);
            }
        }
        if (capEnds && M >= 3) {
            const c0 = avgVec(rings[0]);
            const ci0 = bk.pos.length / 3;
            bk.pos.push(c0[0], c0[1], c0[2]);
            for(let j = 0; j < M; j++){
                const jn = (j + 1) % M;
                bk.idx.push(ci0, startV + j, startV + jn);
            }
            const last = rings.length - 1;
            const c1 = avgVec(rings[last]);
            const ci1 = bk.pos.length / 3;
            bk.pos.push(c1[0], c1[1], c1[2]);
            const rl = startV + last * M;
            for(let j = 0; j < M; j++){
                const jn = (j + 1) % M;
                bk.idx.push(ci1, rl + jn, rl + j);
            }
            const endV = bk.pos.length / 3;
            let cx = 0, cy = 0, cz = 0;
            const nv = endV - startV;
            for(let v = startV; v < endV; v++){
                cx += bk.pos[v * 3];
                cy += bk.pos[v * 3 + 1];
                cz += bk.pos[v * 3 + 2];
            }
            cx /= nv;
            cy /= nv;
            cz /= nv;
            let vol6 = 0;
            for(let k = startIdx; k < bk.idx.length; k += 3){
                const i0 = bk.idx[k] * 3, i1 = bk.idx[k + 1] * 3, i2 = bk.idx[k + 2] * 3;
                const ax = bk.pos[i0] - cx, ay = bk.pos[i0 + 1] - cy, az = bk.pos[i0 + 2] - cz;
                const bx = bk.pos[i1] - cx, by = bk.pos[i1 + 1] - cy, bz = bk.pos[i1 + 2] - cz;
                const dx = bk.pos[i2] - cx, dy = bk.pos[i2 + 1] - cy, dz = bk.pos[i2 + 2] - cz;
                vol6 += ax * (by * dz - bz * dy) + ay * (bz * dx - bx * dz) + az * (bx * dy - by * dx);
            }
            if (vol6 < 0) {
                for(let k = startIdx; k < bk.idx.length; k += 3){
                    const tmp = bk.idx[k + 1];
                    bk.idx[k + 1] = bk.idx[k + 2];
                    bk.idx[k + 2] = tmp;
                }
            }
        }
    }
    addBox(mat, cx, cy, cz, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
        const hx = sx * 0.5;
        const hy = sy * 0.5;
        const hz = sz * 0.5;
        const pts = [
            [
                -hx,
                -hy,
                -hz
            ],
            [
                hx,
                -hy,
                -hz
            ],
            [
                hx,
                hy,
                -hz
            ],
            [
                -hx,
                hy,
                -hz
            ],
            [
                -hx,
                -hy,
                hz
            ],
            [
                hx,
                -hy,
                hz
            ],
            [
                hx,
                hy,
                hz
            ],
            [
                -hx,
                hy,
                hz
            ]
        ].map((p)=>{
            const r = rotEuler(p, rx, ry, rz);
            return [
                r[0] + cx,
                r[1] + cy,
                r[2] + cz
            ];
        });
        const faces = [
            [
                0,
                3,
                2,
                1
            ],
            [
                4,
                5,
                6,
                7
            ],
            [
                0,
                1,
                5,
                4
            ],
            [
                3,
                7,
                6,
                2
            ],
            [
                0,
                4,
                7,
                3
            ],
            [
                1,
                2,
                6,
                5
            ]
        ];
        for (const [i0, i1, i2, i3] of faces){
            this.addQuad(mat, pts[i0], pts[i1], pts[i2], pts[i3]);
        }
    }
    addTubeZ(mat, cx, cy, z0, z1, r0, r1, segs = 18, pitch = 0, yaw = 0, capFront = true, capBack = true) {
        const len = z1 - z0;
        const cz = (z0 + z1) * 0.5;
        const rings = [];
        for(let s = 0; s <= 1; s++){
            const lz = (s - 0.5) * len;
            const rad = s === 0 ? r0 : r1;
            const ring = [];
            for(let k = 0; k < segs; k++){
                const a = k / segs * Math.PI * 2;
                const p = rotEuler([
                    Math.cos(a) * rad,
                    Math.sin(a) * rad,
                    lz
                ], pitch, yaw, 0);
                ring.push([
                    p[0] + cx,
                    p[1] + cy,
                    p[2] + cz
                ]);
            }
            rings.push(ring);
        }
        this.addLoft(mat, rings, capFront && capBack);
    }
    addLatheX(mat, profile, segs = 32, sideSign = 1) {
        const bk = this.get(mat);
        const startV = bk.pos.length / 3;
        const P = profile.length;
        for(let s = 0; s < segs; s++){
            const a = s / segs * Math.PI * 2;
            const ca = Math.cos(a);
            const sa = Math.sin(a);
            for(let i = 0; i < P; i++){
                const x = profile[i][0] * sideSign;
                const r = profile[i][1];
                bk.pos.push(x, sa * r, ca * r);
            }
        }
        for(let s = 0; s < segs; s++){
            const sn = (s + 1) % segs;
            for(let i = 0; i < P - 1; i++){
                const a0 = startV + s * P + i;
                const a1 = startV + s * P + i + 1;
                const b0 = startV + sn * P + i;
                const b1 = startV + sn * P + i + 1;
                if (sideSign > 0) {
                    bk.idx.push(a0, a1, b1, a0, b1, b0);
                } else {
                    bk.idx.push(a0, b0, b1, a0, b1, a1);
                }
            }
        }
    }
    finish() {
        const out = [];
        for (const [mat, bk] of this.buckets.entries()){
            if (bk.idx.length === 0) continue;
            const positions = new Float32Array(bk.pos);
            const indices = new Uint32Array(bk.idx);
            const normals = computeVertexNormals(positions, indices);
            out.push({
                mat,
                positions,
                normals,
                indices
            });
        }
        return out;
    }
}
function avgVec(pts) {
    let x = 0, y = 0, z = 0;
    for (const p of pts){
        x += p[0];
        y += p[1];
        z += p[2];
    }
    const inv = 1 / Math.max(1, pts.length);
    return [
        x * inv,
        y * inv,
        z * inv
    ];
}
function rotEuler(p, rx, ry, rz) {
    let [x, y, z] = p;
    if (rx) {
        const c = Math.cos(rx), s = Math.sin(rx);
        const ny = y * c - z * s, nz = y * s + z * c;
        y = ny;
        z = nz;
    }
    if (ry) {
        const c = Math.cos(ry), s = Math.sin(ry);
        const nx = x * c + z * s, nz = -x * s + z * c;
        x = nx;
        z = nz;
    }
    if (rz) {
        const c = Math.cos(rz), s = Math.sin(rz);
        const nx = x * c - y * s, ny = x * s + y * c;
        x = nx;
        y = ny;
    }
    return [
        x,
        y,
        z
    ];
}
export function computeVertexNormals(pos, idx) {
    const n = new Float32Array(pos.length);
    for(let i = 0; i < idx.length; i += 3){
        const i0 = idx[i] * 3, i1 = idx[i + 1] * 3, i2 = idx[i + 2] * 3;
        const ax = pos[i1] - pos[i0], ay = pos[i1 + 1] - pos[i0 + 1], az = pos[i1 + 2] - pos[i0 + 2];
        const bx = pos[i2] - pos[i0], by = pos[i2 + 1] - pos[i0 + 1], bz = pos[i2 + 2] - pos[i0 + 2];
        const nx = ay * bz - az * by;
        const ny = az * bx - ax * bz;
        const nz = ax * by - ay * bx;
        n[i0] += nx;
        n[i0 + 1] += ny;
        n[i0 + 2] += nz;
        n[i1] += nx;
        n[i1 + 1] += ny;
        n[i1 + 2] += nz;
        n[i2] += nx;
        n[i2 + 1] += ny;
        n[i2 + 2] += nz;
    }
    for(let i = 0; i < n.length; i += 3){
        const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
        n[i] /= l;
        n[i + 1] /= l;
        n[i + 2] /= l;
    }
    return n;
}
export function addFrontLip(acc, mat, fwdExtend, yBot, yTop, maxX = 0.835, wrapBack = 0.24) {
    const xs = [
        -maxX,
        -0.78,
        -0.73,
        -0.64,
        -0.48,
        -0.25,
        0,
        0.25,
        0.48,
        0.64,
        0.73,
        0.78,
        maxX
    ];
    const blade = yTop < 0.17;
    const rings = xs.map((x)=>{
        const end = Math.max(0, (Math.abs(x) - 0.66) / (maxX - 0.66));
        const z = e34FrontZ(x) + 0.07 + 0.12 * end ** 2 - fwdExtend;
        const inner = x * (1 - 0.105 * end);
        const base = yBot + 0.024 * end;
        const tip = yTop + 0.024 * end;
        const back = Math.min(-1.85, z + wrapBack);
        if (blade) return [
            [
                x,
                base,
                z
            ],
            [
                x,
                tip + 0.006,
                z + 0.012
            ],
            [
                inner,
                tip + 0.006,
                back
            ],
            [
                inner,
                base,
                back
            ]
        ];
        return [
            [
                x,
                base,
                z
            ],
            [
                x,
                tip,
                z + 0.013
            ],
            [
                inner,
                0.303,
                z + 0.042
            ],
            [
                inner,
                0.305,
                back
            ],
            [
                inner,
                base + 0.012,
                back
            ],
            [
                x,
                base,
                z + 0.07
            ]
        ];
    });
    acc.addLoft(mat, rings, true);
}
export function addRearValance(acc, mat, backExtend, yBot, yTop, maxX = 0.79) {
    const xs = [
        -maxX,
        -0.72,
        -0.62,
        -0.45,
        -0.20,
        0,
        0.20,
        0.45,
        0.62,
        0.72,
        maxX
    ];
    const rings = xs.map((x)=>{
        const end = Math.max(0, (Math.abs(x) - 0.60) / (maxX - 0.60));
        const zr = e34RearZ(x) + backExtend - 0.105 * end ** 2;
        const inside = x * (1 - 0.10 * end);
        const zf = zr - 0.22;
        const upper = yTop > 0.25 ? 0.369 : yTop + 0.004;
        return [
            [
                inside,
                yBot + 0.01,
                zf
            ],
            [
                inside,
                upper,
                zf
            ],
            [
                inside,
                upper,
                zr - 0.06
            ],
            [
                x,
                yTop,
                zr - 0.009
            ],
            [
                x,
                yBot,
                zr
            ]
        ];
    });
    acc.addLoft(mat, rings, true);
}
export function buildFrontBumper(idx) {
    const acc = new MeshAcc();
    if (idx === 1) return [];
    if (idx >= 7) {
        if (idx === 7) {
            addFrontLip(acc, 'black', .024, .158, .215);
            acc.addBox('black', 0, .342, -2.282, 1.02, .034, .084);
            for (const x of [
                -.39,
                -.13,
                .13,
                .39
            ]){
                acc.addBox('chrome', x, .38, -2.28, .036, .08, .08);
                acc.addTubeZ('black', x, .47, -2.355, -2.247, .108, .091, 18);
                acc.addTubeZ('chrome', x, .47, -2.36, -2.348, .095, .095, 18);
                acc.addTubeZ('gold', x, .47, -2.365, -2.355, .083, .083, 18);
            }
        } else if (idx === 8) {
            addFrontLip(acc, 'body', .049, .148, .225, .86);
            addFrontLip(acc, 'carbon', .106, .124, .15, .875);
            for (const sign of [
                -1,
                1
            ]){
                acc.addBox('trim', sign * .356, .229, -2.285, .016, .204, .028, .2);
                acc.addBox('black', sign * .60, .212, -2.17, .202, .076, .066, 0, sign * .25);
                acc.addBox('carbon', sign * .85, .198, -2.01, .021, .099, .196, .19);
            }
        } else {
            addFrontLip(acc, 'black', .046, .155, .24);
            acc.addBox('trim', 0, .175, -2.257, .98, .092, .16, -.24);
            for(let j = -3; j <= 3; j++)acc.addBox('black', j * .114, .18, -2.332, .069, .035, .028, -.24);
            for (const sign of [
                -1,
                1
            ])acc.addBox('mRed', sign * .56, .206, -2.21, .049, .144, .082, .24);
        }
        return acc.finish();
    }
    if (idx === 0) {
        addFrontLip(acc, 'trim', 0.008, 0.156, 0.194, 0.825);
    } else if (idx === 2) {
        addFrontLip(acc, 'body', 0.022, 0.148, 0.198, 0.835);
        addFrontLip(acc, 'carbon', 0.044, 0.135, 0.150, 0.842);
    } else if (idx === 3) {
        addFrontLip(acc, 'body', 0.036, 0.138, 0.202, 0.840);
        addFrontLip(acc, 'trim', 0.040, 0.132, 0.146, 0.835);
        for (const s of [
            -1,
            1
        ]){
            acc.addBox('black', s * 0.56, 0.172, -2.230, 0.22, 0.042, 0.04, 0, -s * 0.22, 0);
        }
    } else if (idx === 4) {
        addFrontLip(acc, 'body', 0.030, 0.146, 0.200, 0.840);
        addFrontLip(acc, 'carbon', 0.056, 0.130, 0.146, 0.855);
        for (const s of [
            -1,
            1
        ]){
            acc.addBox('trim', s * 0.30, 0.175, -2.258, 0.022, 0.064, 0.058);
            acc.addBox('carbon', s * 0.824, 0.191, -1.937, 0.039, 0.088, 0.22, 0, -s * 0.08, 0);
        }
    } else if (idx === 5) {
        addFrontLip(acc, 'body', 0.028, 0.148, 0.202, 0.840);
        addFrontLip(acc, 'carbon', 0.062, 0.130, 0.146, 0.860);
        acc.addBox('chrome', 0, 0.220, -2.225, 0.72, 0.100, 0.036);
        for(let f = 0; f < 5; f++){
            acc.addBox('black', 0, 0.180 + f * 0.019, -2.245, 0.68, 0.006, 0.010);
        }
        for (const s of [
            -1,
            1
        ]){
            acc.addBox('chrome', s * 0.39, 0.220, -2.228, 0.052, 0.096, 0.044);
            acc.addTubeZ('chrome', s * 0.28, 0.174, -2.29, -2.235, 0.005, 0.005, 8, -0.56, 0);
            acc.addBox('carbon', s * 0.790, 0.257, -1.99, 0.138, 0.012, 0.17, 0.16, -s * 0.28, -s * 0.14);
            acc.addBox('carbon', s * 0.796, 0.208, -2.00, 0.134, 0.012, 0.16, 0.14, -s * 0.26, -s * 0.12);
        }
    } else {
        addFrontLip(acc, 'body', 0.036, 0.146, 0.208, 0.855);
        addFrontLip(acc, 'carbon', 0.068, 0.128, 0.146, 0.875);
        acc.addBox('black', 0, 0.183, -2.225, 0.82, 0.068, 0.030);
        acc.addBox('chrome', 0, 0.186, -2.238, 0.68, 0.056, 0.020);
        for (const s of [
            -1,
            1
        ]){
            acc.addBox('carbon', s * 0.850, 0.191, -1.93, 0.032, 0.112, 0.21, 0, -s * 0.06, 0);
            acc.addBox('carbon', s * 0.800, 0.263, -2.00, 0.154, 0.013, 0.19, 0.18, -s * 0.26, -s * 0.14);
            acc.addTubeZ('chrome', s * 0.32, 0.175, -2.30, -2.24, 0.005, 0.005, 8, -0.60, 0);
        }
    }
    return acc.finish();
}
export function buildSideSkirts(idx) {
    const acc = new MeshAcc();
    if (idx === 1) return [];
    const reach = [
        0.84,
        0,
        0.851,
        0.862,
        0.875,
        0.895,
        .844,
        .87,
        .879,
        .86
    ][idx] ?? 0.84;
    const drop = [
        0.167,
        0,
        0.157,
        0.151,
        0.143,
        0.139,
        .16,
        .144,
        .137,
        .156
    ][idx] ?? 0.167;
    const stations = [
        -1.036,
        -0.98,
        -0.78,
        -0.43,
        0.15,
        0.53,
        0.78,
        0.905,
        0.963
    ];
    for (const side of [
        -1,
        1
    ]){
        const shell = [], strip = [];
        for (const z of stations){
            const flare = Math.max(0, (Math.abs(z + 0.04) - 0.68) / 0.33);
            const kick = idx >= 3 ? Math.max(0, (z - 0.48) / 0.49) : 0;
            const x = reach + 0.011 * flare + 0.012 * kick;
            const low = drop + (idx === 8 ? .048 * (1 - z) / 2 : 0) + 0.012 * (z + 1) + 0.009 * flare;
            const high = 0.253 + 0.017 * flare + 0.031 * kick;
            shell.push([
                [
                    side * 0.766,
                    high,
                    z
                ],
                [
                    side * (0.825 + 0.004 * flare),
                    high,
                    z
                ],
                [
                    side * x,
                    low + 0.047 + 0.025 * kick,
                    z
                ],
                [
                    side * (x + 0.002),
                    low + 0.012,
                    z
                ],
                [
                    side * (x - 0.013),
                    low,
                    z
                ],
                [
                    side * 0.766,
                    low + 0.01,
                    z
                ]
            ]);
            const lip = idx >= 3 ? 0.028 + 0.012 * kick : 0.006;
            strip.push([
                [
                    side * (x - 0.028),
                    low + 0.024,
                    z
                ],
                [
                    side * (x + lip),
                    low + 0.019 + kick * 0.036,
                    z
                ],
                [
                    side * (x + lip),
                    low + kick * 0.033,
                    z
                ],
                [
                    side * (x - 0.028),
                    low - 0.002,
                    z
                ]
            ]);
        }
        acc.addLoft('body', shell);
        acc.addLoft(idx === 6 ? 'chrome' : idx === 9 ? 'black' : idx >= 3 ? 'carbon' : 'trim', strip);
        if (idx === 7) {
            for(let i = 0; i < 4; i++)acc.addBox('black', side * .87, .219 + i * .004, .46 + i * .102, .042, .08, .036, -.38);
        }
        if (idx === 9) {
            acc.addBox('trim', side * .867, .211, -.038, .038, .05, 1.89, -.012);
            for(let i = -3; i <= 3; i++)acc.addBox('black', side * .886, .211 + i * .003, i * .263, .01, .027, .047);
        }
        if (idx === 4 || idx === 5 || idx === 8) {
            const fin = [
                0.52,
                0.74,
                0.92
            ].map((z, i)=>{
                const y = drop + 0.029, h = [
                    0.022,
                    0.061,
                    idx === 5 ? 0.123 : 0.094
                ][i];
                return [
                    [
                        side * reach,
                        y,
                        z
                    ],
                    [
                        side * (reach + 0.047),
                        y,
                        z
                    ],
                    [
                        side * (reach + 0.046),
                        y + h,
                        z
                    ],
                    [
                        side * (reach + 0.033),
                        y + h,
                        z
                    ]
                ];
            });
            acc.addLoft('carbon', fin);
        }
    }
    return acc.finish();
}
export function buildRearBumper(idx) {
    const acc = new MeshAcc();
    if (idx === 1) return [];
    if (idx >= 6) {
        addRearValance(acc, idx === 8 ? 'black' : 'body', .024, .207, .286, .807);
        if (idx === 6) addRearValance(acc, 'chrome', .034, .216, .239, .808);
        if (idx === 7) for (const sign of [
            -1,
            1
        ]){
            acc.addBox('black', sign * .273, .257, 2.505, .37, .084, .052);
            acc.addBox('trim', sign * .273, .222, 2.52, .37, .013, .06);
        }
        if (idx === 8) {
            acc.addBox('trim', 0, .235, 2.498, .75, .117, .079, .15);
            for (const sign of [
                -1,
                1
            ])acc.addBox('mRed', sign * .69, .274, 2.414, .13, .037, .09, 0, sign * .32);
        }
        if (idx === 9) {
            addRearValance(acc, 'carbon', .04, .18, .225, .793);
            for (const x of [
                -.72,
                -.67,
                -.35,
                -.29,
                .29,
                .35,
                .67,
                .72
            ])acc.addBox('carbon', x, .23, e34RearZ(x) + .015, .022, .165, .166, -.23);
        }
        return acc.finish();
    }
    if (idx === 0) {
        addRearValance(acc, 'trim', 0.014, 0.236, 0.282, 0.78);
        acc.addBox('black', 0.08, 0.256, 2.488, 0.96, 0.044, 0.036);
    } else if (idx === 2) {
        addRearValance(acc, 'body', 0.022, 0.228, 0.286, 0.79);
        addRearValance(acc, 'carbon', 0.034, 0.214, 0.234, 0.76);
    } else if (idx === 3) {
        addRearValance(acc, 'trim', 0.024, 0.222, 0.288, 0.79);
        acc.addBox('black', 0, 0.244, 2.498, 1.32, 0.056, 0.042);
        for (const fx of [
            -0.26,
            0,
            0.26
        ]){
            acc.addBox('carbon', fx, 0.234, 2.512, 0.018, 0.070, 0.068);
        }
    } else if (idx === 4) {
        addRearValance(acc, 'carbon', 0.036, 0.214, 0.288, 0.80);
        for (const fx of [
            -0.46,
            -0.16,
            0.16,
            0.46
        ]){
            acc.addBox('carbon', fx, 0.228, 2.526, 0.020, 0.088, 0.095);
        }
        for (const s of [
            -1,
            1
        ]){
            acc.addBox('carbon', s * 0.775, 0.278, 2.26, 0.113, 0.136, 0.34);
        }
    } else {
        addRearValance(acc, 'carbon', 0.052, 0.198, 0.292, 0.82);
        for (const fx of [
            -0.56,
            -0.34,
            -0.11,
            0.11,
            0.34,
            0.56
        ]){
            acc.addBox('carbon', fx, 0.224, 2.548, 0.020, 0.106, 0.125);
        }
        for (const s of [
            -1,
            1
        ]){
            acc.addBox('body', s * 0.793, 0.271, 2.22, 0.135, 0.138, 0.40);
            acc.addBox('carbon', s * 0.848, 0.212, 2.22, 0.036, 0.018, 0.42);
        }
    }
    return acc.finish();
}
export function buildHoodAddon(idx) {
    const acc = new MeshAcc();
    if (idx >= 7) {
        const vent = (x, w, z, length, h, mat)=>{
            const rings = [
                0,
                .18,
                .54,
                1
            ].map((t, i)=>{
                const zz = z + t * length, half = w * (1 - .31 * t);
                const y = (u)=>e34HoodY(u, zz);
                const top = [
                    .84,
                    1,
                    .64,
                    .04
                ][i] * h;
                return [
                    [
                        x - half,
                        y(x - half) - .012,
                        zz
                    ],
                    [
                        x - half * .86,
                        y(x - half * .86) + top,
                        zz
                    ],
                    [
                        x,
                        y(x) + top,
                        zz
                    ],
                    [
                        x + half * .86,
                        y(x + half * .86) + top,
                        zz
                    ],
                    [
                        x + half,
                        y(x + half) - .012,
                        zz
                    ]
                ];
            });
            acc.addLoft(mat, rings, true);
        };
        if (idx === 8) {
            vent(0, .248, -1.79, .77, .057, 'body');
            acc.addBox('black', 0, e34HoodY(0, -1.79) + .019, -1.791, .37, .035, .014);
        } else for (const sign of [
            -1,
            1
        ]){
            if (idx === 7) for(let i = 0; i < 5; i++)vent(sign * .278, .119, -1.69 + i * .123, .097, .031, 'carbon');
            else vent(sign * .22, .059, -1.94, 1.01, .041, 'body');
        }
        return acc.finish();
    }
    if (idx === 0 || idx === 1) return [];
    if (idx === 2) {
        for (const s of [
            -1,
            1
        ]){
            const xIn = s * 0.22;
            const xOut = s * 0.46;
            const zPts = [
                -1.68,
                -1.52,
                -1.36,
                -1.20
            ];
            const rings = zPts.map((z)=>{
                const yIn = e34HoodY(xIn, z);
                const yOut = e34HoodY(xOut, z);
                return [
                    [
                        xIn,
                        yIn - 0.008,
                        z
                    ],
                    [
                        xIn,
                        yIn + 0.007,
                        z
                    ],
                    [
                        xOut,
                        yOut + 0.007,
                        z
                    ],
                    [
                        xOut,
                        yOut - 0.008,
                        z
                    ]
                ];
            });
            acc.addLoft('black', rings, true);
            for(let k = 0; k < 4; k++){
                const z0 = -1.62 + k * 0.105;
                const z1 = z0 + 0.048;
                const y0In = e34HoodY(xIn, z0) + 0.004;
                const y0Out = e34HoodY(xOut, z0) + 0.004;
                const y1In = e34HoodY(xIn, z1) + 0.013;
                const y1Out = e34HoodY(xOut, z1) + 0.013;
                acc.addLoft('carbon', [
                    [
                        [
                            xIn,
                            y0In - 0.005,
                            z0
                        ],
                        [
                            xIn,
                            y0In + 0.004,
                            z0
                        ],
                        [
                            xOut,
                            y0Out + 0.004,
                            z0
                        ],
                        [
                            xOut,
                            y0Out - 0.005,
                            z0
                        ]
                    ],
                    [
                        [
                            xIn,
                            y1In - 0.005,
                            z1
                        ],
                        [
                            xIn,
                            y1In + 0.004,
                            z1
                        ],
                        [
                            xOut,
                            y1Out + 0.004,
                            z1
                        ],
                        [
                            xOut,
                            y1Out - 0.005,
                            z1
                        ]
                    ]
                ], true);
            }
        }
    } else if (idx === 3) {
        const zs = [
            -1.92,
            -1.72,
            -1.48,
            -1.22,
            -0.96
        ];
        const heights = [
            0.002,
            0.022,
            0.036,
            0.038,
            0.008
        ];
        const halfWs = [
            0.16,
            0.23,
            0.26,
            0.25,
            0.20
        ];
        const rings = zs.map((z, i)=>{
            const h = heights[i];
            const w = halfWs[i];
            const wTop = w * 0.54;
            return [
                [
                    -w,
                    e34HoodY(-w, z) - 0.012,
                    z
                ],
                [
                    -w,
                    e34HoodY(-w, z) + 0.002,
                    z
                ],
                [
                    -wTop,
                    e34HoodY(-wTop, z) + h,
                    z
                ],
                [
                    wTop,
                    e34HoodY(wTop, z) + h,
                    z
                ],
                [
                    w,
                    e34HoodY(w, z) + 0.002,
                    z
                ],
                [
                    w,
                    e34HoodY(w, z) - 0.012,
                    z
                ]
            ];
        });
        acc.addLoft('body', rings, true);
        for (const s of [
            -1,
            1
        ]){
            const z0 = -1.46, z1 = -1.20;
            const xA = s * 0.28, xB = s * 0.37;
            acc.addLoft('black', [
                [
                    [
                        xA,
                        e34HoodY(xA, z0) - 0.006,
                        z0
                    ],
                    [
                        xA,
                        e34HoodY(xA, z0) + 0.006,
                        z0
                    ],
                    [
                        xB,
                        e34HoodY(xB, z0) + 0.006,
                        z0
                    ],
                    [
                        xB,
                        e34HoodY(xB, z0) - 0.006,
                        z0
                    ]
                ],
                [
                    [
                        xA,
                        e34HoodY(xA, z1) - 0.006,
                        z1
                    ],
                    [
                        xA,
                        e34HoodY(xA, z1) + 0.008,
                        z1
                    ],
                    [
                        xB,
                        e34HoodY(xB, z1) + 0.008,
                        z1
                    ],
                    [
                        xB,
                        e34HoodY(xB, z1) - 0.006,
                        z1
                    ]
                ]
            ], true);
        }
    } else if (idx === 4) {
        for (const s of [
            -1,
            1
        ]){
            const cx = s * 0.28;
            const zs = [
                -1.74,
                -1.58,
                -1.42,
                -1.28
            ];
            const ws = [
                0.024,
                0.055,
                0.088,
                0.095
            ];
            const hs = [
                0.003,
                0.006,
                0.012,
                0.014
            ];
            const rings = zs.map((z, i)=>{
                const w = ws[i], h = hs[i];
                return [
                    [
                        cx - w,
                        e34HoodY(cx - w, z) - 0.008,
                        z
                    ],
                    [
                        cx - w,
                        e34HoodY(cx - w, z) + h,
                        z
                    ],
                    [
                        cx + w,
                        e34HoodY(cx + w, z) + h,
                        z
                    ],
                    [
                        cx + w,
                        e34HoodY(cx + w, z) - 0.008,
                        z
                    ]
                ];
            });
            acc.addLoft('carbon', rings, true);
            const zR = -1.275;
            acc.addBox('black', cx, e34HoodY(cx, zR) + 0.008, zR, 0.16, 0.012, 0.032, 0.12);
        }
    } else if (idx === 5) {
        const zs = [
            -2.00,
            -1.72,
            -1.40,
            -1.02
        ];
        const ws = [
            0.19,
            0.23,
            0.25,
            0.27
        ];
        const rings = zs.map((z, i)=>{
            const w = ws[i];
            return [
                [
                    -w,
                    e34HoodY(-w, z) - 0.006,
                    z
                ],
                [
                    -w,
                    e34HoodY(-w, z) + 0.006,
                    z
                ],
                [
                    0,
                    e34HoodY(0, z) + 0.014,
                    z
                ],
                [
                    w,
                    e34HoodY(w, z) + 0.006,
                    z
                ],
                [
                    w,
                    e34HoodY(w, z) - 0.006,
                    z
                ]
            ];
        });
        acc.addLoft('carbon', rings, true);
        for (const s of [
            -1,
            1
        ]){
            for(let k = 0; k < 3; k++){
                const z = -1.56 + k * 0.095;
                const cx = s * 0.14;
                acc.addBox('black', cx, e34HoodY(cx, z) + 0.011, z, 0.12, 0.008, 0.036, 0.14);
            }
        }
    } else {
        const zs = [
            -1.96,
            -1.70,
            -1.42,
            -1.14,
            -0.90
        ];
        const heights = [
            0.003,
            0.018,
            0.034,
            0.048,
            0.052
        ];
        const halfWs = [
            0.18,
            0.25,
            0.29,
            0.32,
            0.33
        ];
        const rings = zs.map((z, i)=>{
            const h = heights[i];
            const w = halfWs[i];
            const wt = w * 0.74;
            return [
                [
                    -w,
                    e34HoodY(-w, z) - 0.012,
                    z
                ],
                [
                    -w,
                    e34HoodY(-w, z) + 0.003,
                    z
                ],
                [
                    -wt,
                    e34HoodY(-wt, z) + h,
                    z
                ],
                [
                    wt,
                    e34HoodY(wt, z) + h,
                    z
                ],
                [
                    w,
                    e34HoodY(w, z) + 0.003,
                    z
                ],
                [
                    w,
                    e34HoodY(w, z) - 0.012,
                    z
                ]
            ];
        });
        acc.addLoft('body', rings, true);
        acc.addBox('black', 0, e34HoodY(0, -0.90) + 0.026, -0.898, 0.44, 0.038, 0.020);
    }
    return acc.finish();
}
function addAirfoilBlade(acc, mat, yCenter, zCenter, halfSpan, chord, thick, aoaRad, sweepBack = 0.04, archDrop = 0.02) {
    const xs = [
        -halfSpan,
        -halfSpan * 0.65,
        -halfSpan * 0.25,
        0,
        halfSpan * 0.25,
        halfSpan * 0.65,
        halfSpan
    ];
    const prof = [
        [
            -0.50,
            0.0
        ],
        [
            -0.25,
            0.55
        ],
        [
            0.10,
            0.48
        ],
        [
            0.50,
            0.05
        ],
        [
            0.50,
            -0.05
        ],
        [
            0.05,
            -0.22
        ],
        [
            -0.35,
            -0.28
        ]
    ];
    const ca = Math.cos(aoaRad), sa = Math.sin(aoaRad);
    const rings = xs.map((x)=>{
        const t = Math.abs(x) / halfSpan;
        const dz = sweepBack * t * t;
        const dy = -archDrop * t * t;
        return prof.map(([pz, py])=>{
            const lz = pz * chord;
            const ly = py * thick;
            const rz = lz * ca - ly * sa;
            const ry = lz * sa + ly * ca;
            return [
                x,
                yCenter + dy + ry,
                zCenter + dz + rz
            ];
        });
    });
    acc.addLoft(mat, rings, true);
}
export function buildSpoiler(idx) {
    const acc = new MeshAcc();
    if (idx === 8) {
        addAirfoilBlade(acc, 'body', 1.113, 2.29, .684, .159, .044, .09);
        for (const sign of [
            -1,
            1
        ])acc.addBox('body', sign * .578, 1.05, 2.30, .059, .118, .153, .16);
        return acc.finish();
    }
    if (idx === 9) {
        acc.addBox('carbon', 0, 1.043, 2.21, .34, .038, .195);
        acc.addBox('body', 0, 1.16, 2.236, .112, .266, .139, .16);
        addAirfoilBlade(acc, 'carbon', 1.286, 2.257, .756, .209, .042, .08);
        for (const sign of [
            -1,
            1
        ])acc.addBox('trim', sign * .75, 1.272, 2.285, .018, .108, .255, .07);
        return acc.finish();
    }
    if (idx === 0) return [];
    if (idx === 1) {
        const xs = [
            -0.65,
            -0.45,
            0,
            0.45,
            0.65
        ];
        const rings = xs.map((x)=>{
            const y = e34TrunkY(x, 2.36);
            const z = 2.345 - 0.018 * (x / 0.65) * (x / 0.65);
            return [
                [
                    x,
                    y - 0.008,
                    z - 0.04
                ],
                [
                    x,
                    y + 0.022,
                    z + 0.02
                ],
                [
                    x,
                    y + 0.014,
                    z + 0.055
                ],
                [
                    x,
                    y - 0.012,
                    z + 0.045
                ]
            ];
        });
        acc.addLoft('body', rings, true);
    } else if (idx === 2) {
        const xs = [
            -0.67,
            -0.44,
            0,
            0.44,
            0.67
        ];
        const rings = xs.map((x)=>{
            const y = e34TrunkY(x, 2.34);
            const z = 2.32 - 0.022 * (x / 0.67) * (x / 0.67);
            return [
                [
                    x,
                    y - 0.012,
                    z - 0.08
                ],
                [
                    x,
                    y + 0.068,
                    z + 0.07
                ],
                [
                    x,
                    y + 0.054,
                    z + 0.10
                ],
                [
                    x,
                    y - 0.014,
                    z + 0.06
                ]
            ];
        });
        acc.addLoft('body', rings, true);
        addAirfoilBlade(acc, 'carbon', 1.076, 2.40, 0.65, 0.055, 0.014, 0.42, 0.018, 0.012);
    } else if (idx === 3) {
        for (const s of [
            -1,
            1
        ]){
            acc.addBox('body', s * 0.64, 1.095, 2.27, 0.048, 0.175, 0.20, 0.14);
            acc.addBox('black', s * 0.32, 1.075, 2.27, 0.028, 0.135, 0.11, 0.14);
        }
        addAirfoilBlade(acc, 'body', 1.168, 2.29, 0.67, 0.21, 0.036, 0.08, 0.015, 0.008);
        addAirfoilBlade(acc, 'carbon', 1.186, 2.38, 0.64, 0.075, 0.016, 0.26, 0.012, 0.006);
    } else if (idx === 4) {
        const xs = [
            -0.67,
            -0.46,
            0,
            0.46,
            0.67
        ];
        const rings = xs.map((x)=>{
            const y = e34TrunkY(x, 2.33);
            const z = 2.31 - 0.02 * (x / 0.67) * (x / 0.67);
            return [
                [
                    x,
                    y - 0.010,
                    z - 0.11
                ],
                [
                    x,
                    y + 0.046,
                    z + 0.03
                ],
                [
                    x,
                    y + 0.044,
                    z + 0.095
                ],
                [
                    x,
                    y - 0.014,
                    z + 0.085
                ]
            ];
        });
        acc.addLoft('black', rings, true);
    } else if (idx === 5) {
        for (const s of [
            -1,
            1
        ]){
            acc.addBox('chrome', s * 0.44, 1.120, 2.22, 0.018, 0.20, 0.11, 0.24);
            acc.addBox('carbon', s * 0.44, 1.028, 2.20, 0.056, 0.014, 0.14);
            acc.addBox('carbon', s * 0.745, 1.215, 2.26, 0.016, 0.125, 0.25, 0.06);
        }
        addAirfoilBlade(acc, 'carbon', 1.215, 2.26, 0.74, 0.21, 0.030, 0.11, 0.035, 0.016);
    } else if (idx === 6) {
        for (const s of [
            -1,
            1
        ]){
            acc.addBox('black', s * 0.46, 1.158, 2.20, 0.022, 0.28, 0.13, 0.22);
            acc.addBox('carbon', s * 0.46, 1.028, 2.18, 0.064, 0.016, 0.16);
            acc.addBox('body', s * 0.805, 1.288, 2.25, 0.018, 0.175, 0.29, 0.08);
        }
        addAirfoilBlade(acc, 'carbon', 1.282, 2.25, 0.80, 0.24, 0.034, 0.13, 0.045, 0.022);
    } else {
        for (const s of [
            -1,
            1
        ]){
            acc.addBox('chrome', s * 0.48, 1.152, 2.20, 0.018, 0.27, 0.12, 0.24);
            acc.addBox('carbon', s * 0.79, 1.285, 2.26, 0.016, 0.20, 0.30, 0.08);
        }
        addAirfoilBlade(acc, 'carbon', 1.258, 2.24, 0.785, 0.21, 0.028, 0.10, 0.032, 0.014);
        addAirfoilBlade(acc, 'carbon', 1.335, 2.31, 0.780, 0.12, 0.020, 0.24, 0.025, 0.010);
    }
    return acc.finish();
}
export function buildWidebody(idx) {
    const acc = new MeshAcc();
    if (idx === 0) return [];
    const mat = idx === 6 ? 'chrome' : idx === 7 || idx === 2 ? 'black' : idx === 9 || idx === 4 ? 'carbon' : 'body';
    const flareOut = [
        0,
        0.022,
        0.036,
        0.044,
        0.050,
        0.058,
        .014,
        .044,
        .055,
        .066
    ][idx] ?? 0.038;
    const rIn = 0.376;
    const rOut = idx === 6 ? .403 : idx === 8 ? .466 : idx === 9 ? .45 : idx === 1 ? 0.415 : idx === 5 ? 0.448 : 0.432;
    const segs = idx === 8 ? 7 : idx === 5 ? 8 : 14;
    for (const s of [
        -1,
        1
    ]){
        for (const [zC, yC] of [
            [
                -1.434,
                0.342
            ],
            [
                1.364,
                0.348
            ]
        ]){
            const rings = [];
            for(let i = 0; i <= segs; i++){
                const a = -0.22 + i / segs * (Math.PI + 0.44);
                const cz = Math.cos(a);
                const sy = Math.sin(a);
                const endTaper = Math.sin(i / segs * Math.PI);
                const outX = 0.866 + flareOut * (0.28 + 0.72 * Math.pow(endTaper, 0.55));
                const inX = 0.790 + 0.022 * endTaper;
                const zIn = zC + cz * rIn;
                const yIn = Math.max(0.175, yC + sy * rIn);
                const zOut = zC + cz * rOut;
                const yOut = Math.max(0.185, yC + sy * rOut);
                rings.push([
                    [
                        s * inX,
                        yIn,
                        zIn
                    ],
                    [
                        s * outX,
                        yIn + 0.008,
                        zIn
                    ],
                    [
                        s * (outX - flareOut * 0.25),
                        yOut,
                        zOut
                    ],
                    [
                        s * (inX - 0.010),
                        yOut,
                        zOut
                    ]
                ]);
            }
            acc.addLoft(mat, rings, true);
            if (idx === 2 || idx === 9) {
                for(let b = 2; b <= segs - 2; b += 2){
                    const a = -0.22 + b / segs * (Math.PI + 0.44);
                    const bx = s * (0.865 + flareOut * (0.21 + 0.72 * Math.sin(b * Math.PI / segs) ** 0.55));
                    const by = yC + Math.sin(a) * (rOut - 0.022);
                    const bz = zC + Math.cos(a) * (rOut - 0.022);
                    acc.addBox('chrome', bx, by, bz, 0.008, 0.009, 0.009);
                }
            }
        }
        if (idx === 7) for (const z of [
            -1.04,
            1.76
        ]){
            acc.addBox('rubber', s * .803, .201, z, .207, .226, .019, .095);
            acc.addBox('mRed', s * .803, .131, z + .009, .201, .026, .019, .095);
        }
        if ([
            4,
            5,
            8,
            9
        ].includes(idx)) {
            acc.addBox('black', s * (0.825 + flareOut * 0.3), 0.34, -0.96, 0.124, 0.20, 0.09, 0, s * 0.12, 0);
        }
    }
    return acc.finish();
}
export function buildRoofScoop(idx) {
    const acc = new MeshAcc();
    if (idx === 0) return [];
    const addRearVisor = (mat)=>{
        const xs = [
            -0.58,
            -0.35,
            0,
            0.35,
            0.58
        ];
        const rings = xs.map((x)=>{
            const y = e34RoofY(x, 1.24);
            const z = 1.22 - 0.025 * (x / 0.58) * (x / 0.58);
            return [
                [
                    x,
                    y - 0.012,
                    z - 0.05
                ],
                [
                    x,
                    y + 0.008,
                    z - 0.02
                ],
                [
                    x,
                    y - 0.004,
                    z + 0.13
                ],
                [
                    x,
                    y - 0.024,
                    z + 0.11
                ]
            ];
        });
        acc.addLoft(mat, rings, true);
    };
    const addScoop = (mat, cx, zFront, len, halfW, height)=>{
        const zs = [
            zFront,
            zFront + len * 0.22,
            zFront + len * 0.62,
            zFront + len
        ];
        const hs = [
            height * 0.85,
            height,
            height * 0.68,
            0.004
        ];
        const ws = [
            halfW * 0.92,
            halfW,
            halfW * 0.82,
            halfW * 0.38
        ];
        const rings = zs.map((z, i)=>{
            const w = ws[i], h = hs[i];
            return [
                [
                    cx - w,
                    e34RoofY(cx - w, z) - 0.010,
                    z
                ],
                [
                    cx - w * 0.72,
                    e34RoofY(cx - w * 0.72, z) + h,
                    z
                ],
                [
                    cx + w * 0.72,
                    e34RoofY(cx + w * 0.72, z) + h,
                    z
                ],
                [
                    cx + w,
                    e34RoofY(cx + w, z) - 0.010,
                    z
                ]
            ];
        });
        acc.addLoft(mat, rings, true);
        acc.addBox('black', cx, e34RoofY(cx, zFront) + height * 0.42, zFront + 0.005, halfW * 1.35, height * 0.62, 0.020);
    };
    if (idx >= 6) {
        if (idx === 8) {
            for(let k = -3; k <= 3; k++)addScoop('carbon', k * .135, .92, .236, .026, .062);
            addRearVisor('black');
        } else {
            for (const z of [
                .156,
                1.003
            ]){
                for (const sign of [
                    -1,
                    1
                ])acc.addBox('black', sign * .496, 1.413, z, .074, .104, .114);
                acc.addBox('trim', 0, 1.466, z, 1.176, .034, .062);
            }
            if (idx === 7) {
                for (const x of [
                    -.5,
                    -.25,
                    0,
                    .25,
                    .5
                ])acc.addBox('black', x, 1.49, .58, .036, .032, 1.25);
                for (const sign of [
                    -1,
                    1
                ]){
                    acc.addBox('chrome', sign * .5, 1.584, .58, .026, .024, 1.25);
                    for (const z of [
                        -.035,
                        .58,
                        1.195
                    ])acc.addBox('black', sign * .5, 1.54, z, .024, .107, .024);
                    acc.addBox('chrome', 0, 1.584, .58 + sign * .613, 1, .024, .024);
                }
            }
            if (idx === 9) {
                for (const sign of [
                    -1,
                    1
                ]){
                    const x = sign * .247;
                    for (const mat of [
                        'mRed',
                        'trim'
                    ]){
                        const y = mat === 'mRed' ? 1.49 : 1.51;
                        const rings = [
                            -.445,
                            -.355,
                            -.26,
                            1.435,
                            1.55
                        ].map((z, i)=>{
                            const h = y + [
                                .069,
                                .014,
                                0,
                                0,
                                .014
                            ][i], w = i === 0 ? .036 : .055;
                            return [
                                [
                                    x - w,
                                    h,
                                    z
                                ],
                                [
                                    x + w,
                                    h,
                                    z
                                ],
                                [
                                    x + w,
                                    h + .016,
                                    z
                                ],
                                [
                                    x - w,
                                    h + .016,
                                    z
                                ]
                            ];
                        });
                        acc.addLoft(mat, rings, true);
                    }
                    for (const z of [
                        .15,
                        .42,
                        .78,
                        1.01
                    ])acc.addBox('black', x, 1.52, z, .122, .076, .07);
                }
            }
        }
        return acc.finish();
    }
    if (idx === 1) {
        addRearVisor('black');
    } else if (idx === 2) {
        addScoop('body', 0, 0.06, 0.44, 0.125, 0.052);
    } else if (idx === 3) {
        addScoop('body', -0.17, 0.08, 0.40, 0.092, 0.044);
        addScoop('body', 0.17, 0.08, 0.40, 0.092, 0.044);
    } else if (idx === 4) {
        addScoop('carbon', 0, 0.05, 0.46, 0.14, 0.054);
        addRearVisor('carbon');
    } else {
        addScoop('carbon', 0, 0.04, 0.50, 0.21, 0.048);
        addRearVisor('body');
        acc.addLoft('black', [
            [
                [
                    -0.014,
                    e34RoofY(0, 0.94) - 0.005,
                    0.94
                ],
                [
                    0,
                    e34RoofY(0, 0.94) + 0.012,
                    0.94
                ],
                [
                    0.014,
                    e34RoofY(0, 0.94) - 0.005,
                    0.94
                ]
            ],
            [
                [
                    -0.016,
                    e34RoofY(0, 1.09) - 0.005,
                    1.09
                ],
                [
                    0,
                    e34RoofY(0, 1.09) + 0.055,
                    1.09
                ],
                [
                    0.016,
                    e34RoofY(0, 1.09) - 0.005,
                    1.09
                ]
            ]
        ], true);
    }
    return acc.finish();
}
export function buildGrilleAddon(idx) {
    const acc = new MeshAcc();
    if (idx === 0) return [];
    const frameMat = idx === 6 ? 'body' : idx === 9 ? 'mRed' : idx === 8 ? 'chrome' : idx === 3 ? 'carbon' : idx === 4 ? 'gold' : 'black';
    for (const s of [
        -1,
        1
    ]){
        const cx = s * 0.102;
        acc.addBox(frameMat, cx, 0.678, -2.218, 0.165, 0.016, 0.018);
        acc.addBox(frameMat, cx, 0.512, -2.218, 0.152, 0.016, 0.018);
        acc.addBox(frameMat, cx - 0.078, 0.595, -2.218, 0.015, 0.175, 0.018);
        acc.addBox(frameMat, cx + 0.078, 0.595, -2.218, 0.015, 0.175, 0.018);
    }
    if (idx >= 6) for (const sign of [
        -1,
        1
    ]){
        const x = .102 * sign;
        acc.addBox('black', x, .595, -2.218, .143, .153, .014);
        if (idx === 7) for(let k = -2; k <= 2; k++)acc.addBox('chrome', x, .595 + k * .031, -2.228, .145, .009, .01);
        else for(let k = -2; k <= 2; k++)acc.addBox(idx === 8 ? 'chrome' : idx === 6 ? 'trim' : 'carbon', x + k * .027, .595, -2.228, .01, .151, .012);
    }
    if (idx === 2) {
        acc.addBox('mSky', 0.062, 0.595, -2.222, 0.014, 0.148, 0.016);
        acc.addBox('mNavy', 0.082, 0.595, -2.222, 0.014, 0.148, 0.016);
        acc.addBox('mRed', 0.102, 0.595, -2.222, 0.014, 0.148, 0.016);
    }
    if (idx === 5) {
        for (const s of [
            -1,
            1
        ]){
            const rings = [
                [
                    [
                        s * 0.22,
                        0.630,
                        -2.185
                    ],
                    [
                        s * 0.22,
                        0.680,
                        -2.180
                    ],
                    [
                        s * 0.22,
                        0.680,
                        -2.130
                    ],
                    [
                        s * 0.22,
                        0.635,
                        -2.130
                    ]
                ],
                [
                    [
                        s * 0.67,
                        0.654,
                        -2.155
                    ],
                    [
                        s * 0.67,
                        0.684,
                        -2.150
                    ],
                    [
                        s * 0.67,
                        0.684,
                        -2.095
                    ],
                    [
                        s * 0.67,
                        0.654,
                        -2.095
                    ]
                ]
            ];
            acc.addLoft('body', rings, true);
        }
    }
    return acc.finish();
}
export function buildExhaust(idx) {
    const acc = new MeshAcc();
    const addTip = (x, y, z0, z1, r, mat, pitch = 0, yaw = 0)=>{
        acc.addTubeZ(mat, x, y, z0, z1, r, r, 16, pitch, yaw, true, true);
        acc.addTubeZ('black', x, y, z1 - 0.012, z1 + 0.004, r * 0.76, r * 0.76, 14, pitch, yaw, true, true);
    };
    if (idx >= 7) {
        if (idx === 7) addTip(-.50, .232, 2.31, 2.589, .068, 'chrome');
        if (idx === 8) for (const sign of [
            -1,
            1
        ])addTip(sign * .535, .231, 2.31, 2.58, .052, 'chrome');
        if (idx === 9) for (const x of [
            -.104,
            0,
            .104
        ])addTip(x, .226, 2.31, 2.603, x === 0 ? .055 : .043, 'titanium');
        return acc.finish();
    }
    if (idx === 0) {
        for(let k = 0; k < 2; k++)addTip(-0.55 + k * 0.088, 0.242, 2.34, 2.515, 0.036, 'chrome');
    } else if (idx === 1) {
        for(let k = 0; k < 2; k++){
            addTip(-0.55 + k * 0.092, 0.242, 2.34, 2.48, 0.038, 'chrome');
            addTip(-0.55 + k * 0.092, 0.242, 2.47, 2.535, 0.040, 'titanium');
        }
    } else if (idx === 2) {
        for (const s of [
            -1,
            1
        ]){
            for(let k = 0; k < 2; k++)addTip(s * (0.47 + k * 0.088), 0.242, 2.34, 2.518, 0.036, 'chrome');
        }
    } else if (idx === 3) {
        for (const s of [
            -1,
            1
        ]){
            for(let k = 0; k < 2; k++){
                const x = s * (0.47 + k * 0.090);
                addTip(x, 0.242, 2.34, 2.48, 0.038, 'chrome');
                addTip(x, 0.242, 2.47, 2.538, 0.040, 'titanium');
            }
        }
    } else if (idx === 4) {
        for(let k = 0; k < 2; k++){
            addTip(-0.55 + k * 0.092, 0.258, 2.35, 2.55, 0.038, 'chrome', -0.24, 0);
        }
    } else if (idx === 5) {
        for(let k = 0; k < 2; k++){
            addTip(-0.54 + k * 0.096, 0.264, 2.35, 2.54, 0.041, 'chrome', -0.18, -0.10);
            addTip(-0.555 + k * 0.096, 0.282, 2.52, 2.61, 0.043, 'titanium', -0.18, -0.10);
        }
    } else {
        for (const x of [
            -0.056,
            0.056
        ]){
            addTip(x, 0.238, 2.38, 2.51, 0.042, 'chrome');
            addTip(x, 0.238, 2.495, 2.558, 0.044, 'titanium');
        }
    }
    return acc.finish();
}
export function buildWheelBaseAssembly(sideSign) {
    const acc = new MeshAcc();
    const tireProfile = [
        [
            -0.110,
            0.236
        ],
        [
            -0.116,
            0.268
        ],
        [
            -0.115,
            0.302
        ],
        [
            -0.102,
            0.320
        ],
        [
            -0.072,
            0.326
        ],
        [
            0.072,
            0.326
        ],
        [
            0.102,
            0.320
        ],
        [
            0.115,
            0.302
        ],
        [
            0.116,
            0.268
        ],
        [
            0.110,
            0.236
        ]
    ];
    acc.addLatheX('rubber', tireProfile, 32, sideSign);
    const lipProfile = [
        [
            0.112,
            0.242
        ],
        [
            0.116,
            0.236
        ],
        [
            0.106,
            0.224
        ],
        [
            0.072,
            0.220
        ],
        [
            0.064,
            0.208
        ],
        [
            -0.095,
            0.208
        ],
        [
            -0.095,
            0.234
        ]
    ];
    acc.addLatheX('rimLip', lipProfile, 36, sideSign);
    const backProfile = [
        [
            -0.088,
            0.210
        ],
        [
            -0.088,
            0.040
        ],
        [
            -0.098,
            0.040
        ],
        [
            -0.098,
            0.210
        ]
    ];
    acc.addLatheX('black', backProfile, 24, sideSign);
    return acc.finish();
}
export function buildBrakeAssembly(sideSign, isFront) {
    const acc = new MeshAcc();
    const rotorProfile = [
        [
            0.002,
            0.184
        ],
        [
            0.024,
            0.184
        ],
        [
            0.022,
            0.082
        ],
        [
            0.002,
            0.082
        ]
    ];
    acc.addLatheX('rotor', rotorProfile, 28, sideSign);
    const hatProfile = [
        [
            0.020,
            0.086
        ],
        [
            0.042,
            0.086
        ],
        [
            0.042,
            0.030
        ],
        [
            0.020,
            0.030
        ]
    ];
    acc.addLatheX('black', hatProfile, 20, sideSign);
    const arcCenter = isFront ? 0.28 : Math.PI - 0.28;
    const segs = 6;
    const rings = [];
    for(let i = 0; i <= segs; i++){
        const a = arcCenter - 0.44 + i / segs * 0.88;
        const ca = Math.cos(a), sa = Math.sin(a);
        const r0 = 0.132, r1 = 0.194;
        rings.push([
            [
                sideSign * -0.008,
                sa * r0,
                ca * r0
            ],
            [
                sideSign * 0.044,
                sa * r0,
                ca * r0
            ],
            [
                sideSign * 0.044,
                sa * r1,
                ca * r1
            ],
            [
                sideSign * -0.008,
                sa * r1,
                ca * r1
            ]
        ]);
    }
    acc.addLoft('caliper', rings, true);
    return acc.finish();
}
function addSculptedSpoke(acc, mat, sideSign, angle, r0, r1, x0, x1, w0, w1, thick0, thick1, latOff0 = 0, latOff1 = 0) {
    const s = Math.sin(angle), c = Math.cos(angle);
    const pt = (r, lat, x)=>[
            x * sideSign,
            s * r + c * lat,
            c * r - s * lat
        ];
    const steps = 3;
    const rings = [];
    for(let i = 0; i <= steps; i++){
        const t = i / steps;
        const r = r0 + (r1 - r0) * t;
        const x = x0 + (x1 - x0) * Math.pow(t, 0.78);
        const w = (w0 + (w1 - w0) * t) * 0.5;
        const th = thick0 + (thick1 - thick0) * t;
        const lat = latOff0 + (latOff1 - latOff0) * t;
        rings.push([
            pt(r, lat - w, x - th),
            pt(r, lat - w * 0.82, x),
            pt(r, lat + w * 0.82, x),
            pt(r, lat + w, x - th)
        ]);
    }
    acc.addLoft(mat, rings, true);
}
export function buildRimStyle(styleIdx, sideSign) {
    const acc = new MeshAcc();
    const hubR = styleIdx === 6 ? 0.088 : styleIdx === 1 ? 0.072 : 0.068;
    const hubX = styleIdx === 2 || styleIdx === 4 ? 0.056 : 0.074;
    acc.addLatheX('rimFace', [
        [
            0.032,
            hubR
        ],
        [
            hubX - 0.014,
            hubR
        ],
        [
            hubX,
            hubR * 0.82
        ],
        [
            hubX,
            0.004
        ],
        [
            0.032,
            0.004
        ]
    ], 24, sideSign);
    if (styleIdx !== 1 && styleIdx !== 5 && styleIdx !== 6) {
        for(let k = 0; k < 5; k++){
            const a = k / 5 * Math.PI * 2;
            acc.addBox('chrome', sideSign * (hubX + 0.002), Math.sin(a) * 0.044, Math.cos(a) * 0.044, 0.014, 0.011, 0.011);
        }
    }
    if (styleIdx === 8 || styleIdx === 9) {
        const paired = styleIdx === 9;
        const count = paired ? 7 : 4;
        for(let k = 0; k < count; k++){
            const angle = (k + .5) * Math.PI * 2 / count;
            if (paired) for (const sign of [
                -1,
                1
            ])addSculptedSpoke(acc, 'rimFace', sideSign, angle, .056, .218, .065, .096, .016, .014, .023, .015, sign * .009, sign * .043);
            else addSculptedSpoke(acc, 'rimFace', sideSign, angle, .054, .217, .065, .092, .061, .089, .032, .022);
        }
        return acc.finish();
    }
    if (styleIdx === 0) {
        for(let p = 0; p < 5; p++){
            const a = p / 5 * Math.PI * 2;
            for (const sgn of [
                -1,
                1
            ]){
                addSculptedSpoke(acc, 'rimFace', sideSign, a, 0.060, 0.214, 0.072, 0.084, 0.021, 0.018, 0.020, 0.016, sgn * 0.027, sgn * 0.029);
            }
        }
    } else if (styleIdx === 1) {
        for(let p = 0; p < 8; p++){
            const a = p / 8 * Math.PI * 2;
            addSculptedSpoke(acc, 'rimFace', sideSign, a, 0.062, 0.212, 0.066, 0.074, 0.015, 0.012, 0.018, 0.014, -0.010, -0.036);
            addSculptedSpoke(acc, 'rimFace', sideSign, a, 0.062, 0.212, 0.066, 0.074, 0.015, 0.012, 0.018, 0.014, 0.010, 0.036);
        }
        acc.addLatheX('chrome', [
            [
                0.068,
                0.056
            ],
            [
                0.074,
                0.056
            ],
            [
                0.088,
                0.044
            ],
            [
                0.088,
                0.004
            ],
            [
                0.068,
                0.004
            ]
        ], 6, sideSign);
        for(let b = 0; b < 24; b++){
            const a = b / 24 * Math.PI * 2;
            acc.addBox('chrome', sideSign * 0.092, Math.sin(a) * 0.212, Math.cos(a) * 0.212, 0.012, 0.008, 0.008);
        }
    } else if (styleIdx === 2) {
        for(let k = 0; k < 6; k++){
            const a = k / 6 * Math.PI * 2;
            addSculptedSpoke(acc, 'rimFace', sideSign, a, 0.054, 0.214, 0.054, 0.088, 0.040, 0.048, 0.022, 0.018);
        }
    } else if (styleIdx === 3) {
        for(let k = 0; k < 5; k++){
            const a = k / 5 * Math.PI * 2;
            addSculptedSpoke(acc, 'rimFace', sideSign, a, 0.056, 0.214, 0.072, 0.086, 0.054, 0.062, 0.022, 0.018);
        }
    } else if (styleIdx === 4) {
        for(let k = 0; k < 5; k++){
            const a = k / 5 * Math.PI * 2;
            addSculptedSpoke(acc, 'rimFace', sideSign, a, 0.054, 0.208, 0.056, 0.070, 0.048, 0.056, 0.024, 0.020);
        }
        for(let b = 0; b < 20; b++){
            const a = b / 20 * Math.PI * 2;
            acc.addBox('chrome', sideSign * 0.084, Math.sin(a) * 0.208, Math.cos(a) * 0.208, 0.012, 0.008, 0.008);
        }
    } else if (styleIdx === 5) {
        for(let k = 0; k < 16; k++){
            const a = k / 16 * Math.PI * 2;
            addSculptedSpoke(acc, 'rimFace', sideSign, a, 0.058, 0.216, 0.070, 0.094, 0.016, 0.013, 0.020, 0.016);
        }
        acc.addLatheX('caliper', [
            [
                0.072,
                0.048
            ],
            [
                0.084,
                0.042
            ],
            [
                0.084,
                0.020
            ],
            [
                0.072,
                0.020
            ]
        ], 16, sideSign);
    } else {
        for(let k = 0; k < 20; k++){
            const a = k / 20 * Math.PI * 2;
            addSculptedSpoke(acc, 'rimFace', sideSign, a, 0.080, 0.216, 0.076, 0.092, 0.012, 0.010, 0.018, 0.014);
        }
    }
    return acc.finish();
}
export function buildEngineBay(turboStage) {
    const acc = new MeshAcc();
    acc.addBox('black', 0, 0.48, -1.48, 1.16, 0.14, 1.08);
    acc.addBox('black', 0, 0.65, -0.98, 1.14, 0.34, 0.08);
    for (const s of [
        -1,
        1
    ]){
        acc.addBox('black', s * 0.56, 0.61, -1.48, 0.08, 0.28, 1.02);
        acc.addTubeZ('body', s * 0.48, 0.66, -1.48, -1.36, 0.11, 0.11, 14, Math.PI / 2, 0);
        acc.addBox('chrome', s * 0.48, 0.752, -1.42, 0.14, 0.022, 0.14);
    }
    acc.addBox('chrome', 0, 0.768, -1.42, 0.96, 0.020, 0.044);
    acc.addBox('mRed', 0, 0.779, -1.42, 0.24, 0.008, 0.046);
    acc.addBox('black', -0.05, 0.59, -1.46, 0.34, 0.20, 0.74);
    acc.addBox('trim', -0.08, 0.715, -1.46, 0.26, 0.072, 0.70);
    acc.addBox('mSky', -0.14, 0.754, -1.26, 0.036, 0.008, 0.22);
    acc.addBox('mNavy', -0.10, 0.754, -1.26, 0.036, 0.008, 0.22);
    acc.addBox('mRed', -0.06, 0.754, -1.26, 0.036, 0.008, 0.22);
    acc.addBox('chrome', -0.08, 0.762, -1.72, 0.065, 0.026, 0.065);
    acc.addBox('black', 0.24, 0.695, -1.46, 0.15, 0.11, 0.66);
    for(let k = 0; k < 6; k++){
        const z = -1.74 + k * 0.112;
        acc.addBox('chrome', 0.11, 0.718, z, 0.20, 0.042, 0.058, 0, 0, -0.16);
    }
    acc.addBox('chrome', 0, 0.61, -1.94, 0.88, 0.24, 0.055);
    acc.addBox('black', 0, 0.74, -1.94, 0.92, 0.036, 0.078);
    acc.addBox('black', -0.36, 0.64, -1.80, 0.14, 0.16, 0.14);
    if (turboStage >= 1) {
        acc.addTubeZ('chrome', -0.32, 0.68, -1.68, -1.56, 0.095, 0.095, 18, 0, 0);
        acc.addTubeZ('titanium', -0.32, 0.68, -1.56, -1.48, 0.072, 0.082, 16, 0, 0);
        acc.addTubeZ('mRed', -0.34, 0.68, -1.86, -1.70, 0.052, 0.078, 14, 0, 0);
        acc.addBox('chrome', -0.04, 0.742, -1.84, 0.56, 0.044, 0.044);
        acc.addBox('titanium', -0.26, 0.742, -1.84, 0.07, 0.050, 0.050);
        acc.addBox('titanium', 0.20, 0.742, -1.84, 0.07, 0.050, 0.050);
        if (turboStage >= 3) {
            acc.addTubeZ('chrome', -0.32, 0.68, -1.36, -1.24, 0.086, 0.086, 16, 0, 0);
            acc.addTubeZ('gold', -0.32, 0.74, -1.46, -1.38, 0.028, 0.028, 10, Math.PI / 2, 0);
        }
    }
    return acc.finish();
}
export function buildTrunkAudioBay(hasNos) {
    const acc = new MeshAcc();
    acc.addBox('black', 0, 0.64, 2.08, 1.14, 0.06, 0.54);
    for (const s of [
        -1,
        1
    ]){
        acc.addBox('black', s * 0.54, 0.74, 2.08, 0.06, 0.22, 0.50);
    }
    acc.addBox('carbon', 0, 0.76, 1.94, 0.98, 0.22, 0.22, -0.32, 0, 0);
    for (const s of [
        -1,
        1
    ]){
        const cx = s * 0.27;
        acc.addTubeZ('chrome', cx, 0.79, 2.02, 2.07, 0.118, 0.118, 22, -0.32, 0);
        acc.addTubeZ('black', cx, 0.79, 2.03, 2.075, 0.098, 0.098, 20, -0.32, 0);
        acc.addTubeZ('trim', cx, 0.79, 2.05, 2.082, 0.042, 0.036, 16, -0.32, 0);
    }
    acc.addBox('chrome', 0, 0.682, 2.21, 0.44, 0.046, 0.18);
    acc.addBox('gold', 0, 0.708, 2.21, 0.34, 0.010, 0.045);
    if (hasNos) {
        for (const s of [
            -1,
            1
        ]){
            const bx = s * 0.39;
            acc.addTubeZ('titanium', bx, 0.735, 2.08, 2.30, 0.052, 0.052, 16, 0.24, s * 0.18);
            acc.addTubeZ('chrome', bx, 0.765, 2.02, 2.09, 0.022, 0.048, 12, 0.24, s * 0.18);
            acc.addBox('chrome', bx, 0.695, 2.18, 0.12, 0.018, 0.028, 0, s * 0.18, 0);
        }
    } else {
        acc.addTubeZ('mRed', 0.38, 0.715, 2.12, 2.28, 0.038, 0.038, 14, 0, 0);
        acc.addBox('chrome', 0.38, 0.715, 2.11, 0.08, 0.06, 0.02);
    }
    return acc.finish();
}
export function installE34BodyKitBuilder() {
    const api = {
        e34HoodY,
        e34FrontZ,
        e34RearZ,
        e34RoofY,
        e34TrunkY,
        buildFrontBumper,
        buildSideSkirts,
        buildRearBumper,
        buildHoodAddon,
        buildSpoiler,
        buildWidebody,
        buildRoofScoop,
        buildGrilleAddon,
        buildExhaust,
        buildWheelBaseAssembly,
        buildBrakeAssembly,
        buildRimStyle,
        buildEngineBay,
        buildTrunkAudioBay
    };
    window.__D95_E34_KIT__ = api;
    return api;
}
