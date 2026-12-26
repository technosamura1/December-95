export const DEFAULT_PLATE = {
    number: 'А 525 ЕМ',
    region: '78'
};
export const PLATE_PRESETS = [
    {
        label: 'А 525 ЕМ · 78 (Питер)',
        number: 'А 525 ЕМ',
        region: '78'
    },
    {
        label: 'Е 777 КХ · 77 (Москва)',
        number: 'Е 777 КХ',
        region: '77'
    },
    {
        label: 'М 500 ВМ · 95 (E34 M5)',
        number: 'М 500 ВМ',
        region: '95'
    },
    {
        label: 'В 666 ОР · 78 (Ночь)',
        number: 'В 666 ОР',
        region: '78'
    },
    {
        label: 'А 001 МР · 77 (Спец)',
        number: 'А 001 МР',
        region: '77'
    },
    {
        label: 'Х 034 АМ · 50 (Подм.)',
        number: 'Х 034 АМ',
        region: '50'
    }
];
const LATIN_TO_CYRILLIC_PLATE = {
    A: 'А',
    B: 'В',
    E: 'Е',
    K: 'К',
    M: 'М',
    H: 'Н',
    O: 'О',
    P: 'Р',
    C: 'С',
    T: 'Т',
    Y: 'У',
    X: 'Х'
};
const VALID_PLATE_LETTERS = new Set(Object.values(LATIN_TO_CYRILLIC_PLATE));
export function formatRussianPlate(rawNumber, rawRegion) {
    const numStr = typeof rawNumber === 'string' ? rawNumber : DEFAULT_PLATE.number;
    const regStr = typeof rawRegion === 'string' ? rawRegion : DEFAULT_PLATE.region;
    let cleaned = '';
    for (const ch of numStr.toUpperCase()){
        if (ch >= '0' && ch <= '9') {
            cleaned += ch;
        } else if (LATIN_TO_CYRILLIC_PLATE[ch]) {
            cleaned += LATIN_TO_CYRILLIC_PLATE[ch];
        } else if (VALID_PLATE_LETTERS.has(ch)) {
            cleaned += ch;
        } else if (ch >= 'А' && ch <= 'Я') {
            cleaned += ch;
        }
        if (cleaned.length >= 6) break;
    }
    let formatted = cleaned;
    if (cleaned.length === 0) {
        formatted = DEFAULT_PLATE.number;
    } else if (/^[А-Я]\d{3}[А-Я]{2}$/.test(cleaned)) {
        formatted = `${cleaned[0]} ${cleaned.slice(1, 4)} ${cleaned.slice(4)}`;
    } else if (/^[А-Я]\d{3}[А-Я]$/.test(cleaned)) {
        formatted = `${cleaned[0]} ${cleaned.slice(1, 4)} ${cleaned[4]}`;
    } else if (/^[А-Я]\d{1,3}$/.test(cleaned)) {
        formatted = `${cleaned[0]} ${cleaned.slice(1)}`;
    }
    const digitsOnly = regStr.replace(/\D+/g, '').slice(0, 3);
    const region = digitsOnly.length > 0 ? digitsOnly : DEFAULT_PLATE.region;
    return {
        number: formatted,
        region
    };
}
export function getExhaustTipPositions(exhaustIdx) {
    switch(exhaustIdx){
        case 7:
            return [
                {
                    x: -.50,
                    y: .232,
                    z: 2.594
                }
            ];
        case 8:
            return [
                -.535,
                .535
            ].map((x)=>({
                    x,
                    y: .231,
                    z: 2.585
                }));
        case 9:
            return [
                -.104,
                0,
                .104
            ].map((x)=>({
                    x,
                    y: .226,
                    z: 2.608
                }));
        case 1:
            return [
                {
                    x: -0.55,
                    y: 0.242,
                    z: 2.54
                },
                {
                    x: -0.458,
                    y: 0.242,
                    z: 2.54
                }
            ];
        case 2:
        case 3:
            return [
                {
                    x: -0.56,
                    y: 0.242,
                    z: 2.54
                },
                {
                    x: -0.47,
                    y: 0.242,
                    z: 2.54
                },
                {
                    x: 0.47,
                    y: 0.242,
                    z: 2.54
                },
                {
                    x: 0.56,
                    y: 0.242,
                    z: 2.54
                }
            ];
        case 4:
            return [
                {
                    x: -0.55,
                    y: 0.285,
                    z: 2.56,
                    pitch: -0.24
                },
                {
                    x: -0.458,
                    y: 0.285,
                    z: 2.56,
                    pitch: -0.24
                }
            ];
        case 5:
            return [
                {
                    x: -0.555,
                    y: 0.296,
                    z: 2.62,
                    pitch: -0.18,
                    yaw: -0.10
                },
                {
                    x: -0.459,
                    y: 0.296,
                    z: 2.62,
                    pitch: -0.18,
                    yaw: -0.10
                }
            ];
        case 6:
            return [
                {
                    x: -0.056,
                    y: 0.238,
                    z: 2.56
                },
                {
                    x: 0.056,
                    y: 0.238,
                    z: 2.56
                }
            ];
        case 0:
        default:
            return [
                {
                    x: -0.55,
                    y: 0.242,
                    z: 2.52
                },
                {
                    x: -0.462,
                    y: 0.242,
                    z: 2.52
                }
            ];
    }
}
export function createE34LiveEffectsState() {
    return {
        prevGas: 0,
        prevGear: 1,
        boost: 0,
        turboSpool: 0,
        backfire: 0,
        backfireCooldown: 0,
        backfireBurstsLeft: 0,
        backfireBurstTimer: 0,
        rotorHeat: 0,
        bodyFrost: 0,
        salt: 0,
        hoodOpen: 0,
        trunkOpen: 0,
        hoodTarget: 0,
        trunkTarget: 0,
        highFlashTimer: 0
    };
}
function clamp01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
}
export function stepE34LiveEffects(st, inp) {
    const dt = Math.max(0, Math.min(0.05, inp.dt));
    let triggerBackfirePop = false;
    let backfirePopStrength = 0;
    let triggerBov = false;
    let bovStrength = 0;
    if (!inp.inGarage && inp.speed > 4.5) {
        st.hoodTarget = 0;
        st.trunkTarget = 0;
    }
    const lidK = 1 - Math.exp(-7.5 * dt);
    st.hoodOpen += (st.hoodTarget - st.hoodOpen) * lidK;
    st.trunkOpen += (st.trunkTarget - st.trunkOpen) * lidK;
    if (Math.abs(st.hoodOpen - st.hoodTarget) < 0.002) st.hoodOpen = st.hoodTarget;
    if (Math.abs(st.trunkOpen - st.trunkTarget) < 0.002) st.trunkOpen = st.trunkTarget;
    if (st.highFlashTimer > 0) {
        st.highFlashTimer = Math.max(0, st.highFlashTimer - dt);
    }
    const gas = clamp01(Math.abs(inp.gas));
    const rpmNorm = clamp01((inp.rpm - 1100) / 5700);
    const upshift = inp.running && inp.gear > st.prevGear && inp.gear >= 2 && inp.rpm > 2600;
    const hardLift = inp.running && st.prevGas > 0.48 && gas < 0.14 && inp.rpm > 3100;
    if (inp.running && inp.turboStage > 0) {
        const turboPower = 0.55 + 0.15 * inp.turboStage;
        const targetBoost = clamp01((gas * 0.85 + (inp.nosActive ? 0.35 : 0)) * Math.pow(rpmNorm, 0.85) * turboPower);
        const rate = targetBoost > st.boost ? 3.8 : 6.2;
        const prevBoost = st.boost;
        st.boost += (targetBoost - st.boost) * (1 - Math.exp(-rate * dt));
        st.turboSpool = clamp01(st.boost * 0.92 + rpmNorm * 0.14 * gas);
        if ((hardLift || upshift) && prevBoost > 0.30) {
            triggerBov = true;
            bovStrength = clamp01(prevBoost * (0.65 + 0.14 * inp.turboStage));
            st.boost *= 0.28;
        }
    } else {
        st.boost *= Math.exp(-8 * dt);
        st.turboSpool *= Math.exp(-8 * dt);
    }
    st.backfireCooldown = Math.max(0, st.backfireCooldown - dt);
    st.backfire = Math.max(0, st.backfire - dt * 5.6);
    const exhaustAggression = (inp.exhaustStage >= 1 ? 0.25 : 0.08) + (inp.exhaustStage === 5 || inp.exhaustStage === 6 ? 0.25 : 0) + inp.engineStage * 0.14 + inp.turboStage * 0.16;
    if (inp.running && !inp.inGarage && st.backfireCooldown <= 0) {
        if (upshift && exhaustAggression >= 0.30) {
            st.backfire = clamp01(0.62 + exhaustAggression * 0.45);
            st.backfireCooldown = 0.26;
            triggerBackfirePop = true;
            backfirePopStrength = st.backfire;
        } else if (hardLift && exhaustAggression >= 0.22) {
            st.backfireBurstsLeft = exhaustAggression > 0.65 ? 3 : exhaustAggression > 0.40 ? 2 : 1;
            st.backfireBurstTimer = 0.01;
            st.backfireCooldown = 0.42;
        }
    }
    if (st.backfireBurstsLeft > 0 && inp.running && !inp.inGarage) {
        st.backfireBurstTimer -= dt;
        if (st.backfireBurstTimer <= 0) {
            st.backfireBurstsLeft--;
            st.backfireBurstTimer = 0.095 + st.backfireBurstsLeft % 2 * 0.055;
            st.backfire = clamp01(0.58 + exhaustAggression * 0.40);
            triggerBackfirePop = true;
            backfirePopStrength = st.backfire;
        }
    } else if (gas > 0.35 || !inp.running) {
        st.backfireBurstsLeft = 0;
    }
    const brakingLoad = inp.inGarage ? 0 : clamp01((inp.brake * 0.95 + inp.handbrake * 0.45) * clamp01((inp.speed - 5) / 26));
    if (brakingLoad > 0.08) {
        st.rotorHeat = clamp01(st.rotorHeat + dt * brakingLoad * 0.72);
    } else {
        const coolRate = 0.11 + clamp01(inp.speed / 35) * 0.16;
        st.rotorHeat = Math.max(0, st.rotorHeat - dt * coolRate);
    }
    if (inp.inGarage) {
        st.bodyFrost = Math.max(0, st.bodyFrost - dt * 0.015);
    } else if (inp.speed > 1.5) {
        const surfaceFactor = inp.surface === 'snow' ? 2.4 : inp.surface === 'ice' ? 1.5 : 0.85;
        const snowBonus = 0.55 + clamp01(inp.snowIntensity) * 0.95;
        const speedFactor = clamp01(inp.speed / 28);
        const grit = inp.surface === "sand" ? 1 : inp.surface === "asphalt" ? .19 : .025;
        st.salt = Math.min(.58, st.salt + dt * speedFactor * grit * .016);
        st.bodyFrost = clamp01(st.bodyFrost + dt * 0.011 * surfaceFactor * snowBonus * (0.35 + speedFactor));
    }
    const driftPlumeRate = inp.inGarage || !inp.running ? 0 : clamp01((inp.slip - 0.18) * 1.45 * clamp01(inp.speed / 5.5) + (inp.handbrake > 0.2 && inp.speed > 5 ? 0.55 : 0));
    st.prevGas = gas;
    st.prevGear = inp.gear;
    return {
        triggerBackfirePop,
        backfirePopStrength,
        triggerBov,
        bovStrength,
        reverseLit: inp.running && inp.reverse,
        highFlashActive: st.highFlashTimer > 0,
        driftPlumeRate
    };
}
export function installE34LiveFeatures() {
    const api = {
        DEFAULT_PLATE,
        PLATE_PRESETS,
        formatRussianPlate,
        getExhaustTipPositions,
        createE34LiveEffectsState,
        stepE34LiveEffects
    };
    window.__D95_LIVE__ = api;
    return api;
}
