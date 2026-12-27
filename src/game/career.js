export const TEST_CASH = 999_999_999;
export const FUEL_PRICE = 2_000;
export const STAKES = [
    0,
    50_000,
    250_000,
    1_000_000
];
const DRIVERS = [
    {
        name: 'Новичок',
        pace: 32,
        bonus: 80_000,
        rep: 8
    },
    {
        name: 'Уличный',
        pace: 38,
        bonus: 160_000,
        rep: 12
    },
    {
        name: 'Профи',
        pace: 45,
        bonus: 320_000,
        rep: 18
    },
    {
        name: 'Лидер',
        pace: 52,
        bonus: 600_000,
        rep: 25
    }
];
const levels = [
    0,
    20,
    60,
    130
];
const ranks = [
    'Новичок',
    'Свой',
    'Уличный гонщик',
    'Легенда области'
];
const prices = {
    engine: 1_400_000,
    turbo: 650_000,
    nos: 310_000,
    tires: 150_000,
    brakes: 235_000,
    paint: 230_000,
    widebody: 500_000,
    rims: 280_000,
    leather: 360_000,
    exhaust: 170_000,
    hood: 180_000,
    frontBumper: 140_000,
    rearBumper: 120_000,
    neon: 85_000,
    camber: 35_000,
    rideHeight: 85_000,
    tint: 50_000,
    livery: 125_000
};
export const rub = (n)=>Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' р.';
const int = (v, fallback = 0)=>typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 ? v : fallback;
const KEY = 'd95-career28';
export class Career {
    data;
    storage;
    saved = true;
    parts;
    snapshot = null;
    unreadable = false;
    conflict = false;
    onConflict;
    constructor(storage){
        this.storage = storage;
        let raw = {};
        try {
            this.snapshot = storage?.getItem(KEY) ?? null;
            const parsed = JSON.parse(this.snapshot ?? '{}');
            if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw Error('invalid career');
            raw = parsed;
        } catch  {
            this.unreadable = true;
            this.saved = false;
        }
        const towns = {};
        for (const [name, v] of Object.entries(raw.towns || {})){
            if (/^[А-ЯЁ][а-яё]{1,30}$/.test(name)) towns[name] = {
                rep: int(v?.rep),
                wins: int(v?.wins),
                losses: int(v?.losses)
            };
        }
        const owned = Array.isArray(raw.owned) ? raw.owned.filter((v)=>typeof v === 'string') : [];
        this.parts = new Set(owned);
        this.data = {
            cash: int(raw.cash, TEST_CASH),
            towns,
            owned,
            ticket: null,
            fraction: typeof raw.fraction === 'number' && raw.fraction >= 0 && raw.fraction < 1 ? raw.fraction : 0,
            garage: {
                active: raw.garage?.active === 1 ? 1 : raw.garage?.active === 0 ? 0 : undefined,
                cars: {}
            },
            last: typeof raw.last === 'string' ? raw.last : '',
            mode: raw.mode === 'free' ? 'free' : 'career',
            fuel: [
                0,
                1
            ].map((i)=>{
                const f = raw.fuel?.[i];
                return typeof f === 'number' && Number.isFinite(f) ? Math.min(60, Math.max(0, f)) : 60;
            })
        };
        for (const id of [
            0,
            1
        ]){
            const car = raw.garage?.cars?.[id];
            if (car?.vehicle === id) this.data.garage.cars[id] = car;
        }
        const ticket = raw.ticket;
        if (ticket && !this.free && typeof ticket.city === 'string' && /^[А-ЯЁ][а-яё]{1,30}$/.test(ticket.city) && Number.isInteger(ticket.tier) && DRIVERS[ticket.tier] && STAKES.some((x)=>x === ticket.stake)) {
            this.data.ticket = ticket;
            this.finish('cancel');
        } else if (!this.snapshot || this.unreadable) this.save();
    }
    save() {
        if (!this.storage || this.unreadable || this.conflict) return this.saved = false;
        try {
            if (this.storage.getItem(KEY) !== this.snapshot) {
                this.conflict = true;
                this.saved = false;
                this.onConflict?.();
                return false;
            }
            const next = JSON.stringify(this.data);
            if (next !== this.snapshot) this.storage.setItem(KEY, next);
            this.snapshot = next;
            this.saved = true;
        } catch  {
            this.saved = false;
        }
        return this.saved;
    }
    commit() {
        return this.save() || !this.conflict && (!this.storage || this.unreadable);
    }
    garageValue(key) {
        if (this.free) return undefined;
        const g = this.data.garage;
        if (key === 'activeVehicle' && g.active !== undefined) return {
            id: g.active
        };
        if (key === 'tune' || key === 'tuneW140') return g.cars[key === 'tune' ? 0 : 1];
    }
    setPlate(tune) {
        if (this.free) return true;
        const cars = this.data.garage.cars, id = Number(tune.vehicle), prior = cars[id];
        cars[id] = {
            ...tune
        };
        if (this.commit()) return true;
        if (prior) cars[id] = prior;
        else delete cars[id];
        return false;
    }
    get free() {
        return this.data.mode === 'free';
    }
    get rep() {
        return Object.values(this.data.towns).reduce((a, c)=>a + c.rep, 0);
    }
    get level() {
        return levels.filter((n)=>this.rep >= n).length - 1;
    }
    get rank() {
        return ranks[this.level];
    }
    get next() {
        return levels[this.level + 1];
    }
    get balance() {
        return this.free ? 'Свободная езда' : rub(this.data.cash);
    }
    city(name) {
        return this.data.towns[name] || {
            wins: 0,
            losses: 0,
            rep: 0
        };
    }
    key(name) {
        return this.free && [
            'tune',
            'tuneW140',
            'activeVehicle',
            'region26'
        ].includes(name) ? 'free-' + name : name;
    }
    switchMode() {
        if (this.data.ticket) return false;
        const before = this.data.mode;
        this.data.mode = this.free ? 'career' : 'free';
        if (this.save()) return true;
        this.data.mode = before;
        return false;
    }
    grant() {
        if (this.free || this.data.cash > Number.MAX_SAFE_INTEGER - 1_000_000_000) return false;
        const last = this.data.last;
        this.data.cash += 1_000_000_000;
        this.data.last = 'Тестовое пополнение · +1 000 000 000 р.';
        if (this.commit()) return true;
        this.data.cash -= 1_000_000_000;
        this.data.last = last;
        return false;
    }
    rival(city, roll) {
        const local = this.city(city);
        const tier = this.free ? Math.min(3, Math.floor(roll * 4)) : Math.min(3, this.level + (local.wins >= 2 ? 1 : 0) + (roll > .68 ? 1 : 0));
        return {
            ...DRIVERS[tier],
            tier
        };
    }
    start(city, tier, stake) {
        if (this.free) return true;
        if (this.data.ticket || !DRIVERS[tier] || !STAKES.some((v)=>v === stake) || stake > this.data.cash) return false;
        this.data.ticket = {
            city,
            tier,
            stake
        };
        this.data.cash -= stake;
        if (this.commit()) return true;
        this.data.ticket = null;
        this.data.cash += stake;
        return false;
    }
    finish(outcome) {
        const ticket = this.data.ticket;
        if (!ticket || this.free) return '';
        this.data.ticket = null;
        const { city, tier, stake } = ticket, rival = DRIVERS[tier], local = this.city(city);
        let note = '';
        if (outcome === 'win') {
            local.wins++;
            local.rep += rival.rep;
            this.data.cash += 2 * stake + rival.bonus;
            note = '+' + rub(stake + rival.bonus) + ' · +' + rival.rep + ' реп.';
        } else if (outcome === 'loss' || outcome === 'cancel') {
            local.losses++;
            note = stake ? '−' + rub(stake) : 'Без ставки';
        } else {
            this.data.cash += stake;
            note = stake ? 'Ставка возвращена' : 'Без ставки';
        }
        this.data.towns[city] = local;
        const title = {
            win: 'Победа',
            loss: 'Поражение',
            cancel: 'Сход',
            draw: 'Ничья',
            withdraw: 'Соперник сошёл'
        }[outcome];
        this.data.last = city + ' · ' + title + ' · ' + note;
        this.save();
        return note;
    }
    spend(amount) {
        if (this.free) return true;
        if (!Number.isSafeInteger(amount) || amount < 0 || this.data.cash < amount) return false;
        this.data.cash -= amount;
        if (this.commit()) return true;
        this.data.cash += amount;
        return false;
    }
    repairPrice(wear, needsRepair) {
        return this.free || !needsRepair ? 0 : 20_000 + Math.ceil(Math.min(1, Math.max(0, wear)) * 160) * 5000;
    }
    pump(litres) {
        if (this.free) return litres;
        if (!(litres > 0) || !this.data.cash) return 0;
        const supplied = Math.min(litres, (this.data.cash - this.data.fraction) / FUEL_PRICE);
        const cost = supplied * FUEL_PRICE + this.data.fraction;
        const bill = Math.floor(cost + 1e-7);
        this.data.cash -= bill;
        this.data.fraction = Math.max(0, cost - bill);
        return supplied;
    }
    ids(t) {
        return Object.keys(t).filter((k)=>![
                'vehicle',
                'kit',
                'plateReg',
                'plateNum'
            ].includes(k) && Number.isInteger(t[k])).map((key)=>[
                t.vehicle,
                key,
                t[key]
            ].join('/'));
    }
    register(t) {
        if (this.free) return;
        for (const id of this.ids(t))this.parts.add(id);
        this.data.owned = [
            ...this.parts
        ];
    }
    price(t) {
        if (this.free) return 0;
        let total = 0;
        for (const id of this.ids(t)){
            if (this.parts.has(id)) continue;
            const [vehicle, k, index] = id.split('/');
            const base = prices[k] ?? 65_000;
            const scale = [
                'engine',
                'turbo',
                'brakes',
                'nos'
            ].includes(k) ? 1 + Number(index) * .4 : 1;
            total += Math.round(base * scale * (vehicle === '1' ? 1.25 : 1) / 1000) * 1000;
        }
        return total;
    }
    checkout(cars, active = Number(cars[0]?.vehicle)) {
        if (this.free) return true;
        if (!cars.some((t)=>t.vehicle === active) || cars.some((t)=>t.vehicle !== 0 && t.vehicle !== 1)) return false;
        const total = cars.reduce((sum, t)=>sum + this.price(t), 0);
        if (total > this.data.cash) return false;
        const previous = this.data;
        const garage = {
            active,
            cars: {
                ...previous.garage.cars
            }
        };
        this.data = {
            ...previous,
            cash: previous.cash - total,
            garage
        };
        for (const tune of cars){
            this.register(tune);
            garage.cars[Number(tune.vehicle)] = {
                ...tune
            };
        }
        if (this.commit()) return true;
        this.data = previous;
        this.parts = new Set(previous.owned);
        return false;
    }
}
