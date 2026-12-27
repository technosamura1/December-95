import { STAKES } from './career.js?v=c7030df14bbc';
const clamp = (x, a, b)=>Math.min(b, Math.max(a, x));
export const OFFER_SECONDS = 8;
export class NightRace {
    rival = {
        name: 'Уличный',
        tier: 1,
        pace: 38,
        bonus: 0,
        rep: 0
    };
    stake = 0;
    payout = '';
    career;
    constructor(career){
        this.career = career;
    }
    cycleStake() {
        if (!this.career || this.career.free || this.phase !== 'offer') return;
        this.stake = STAKES.find((v)=>v > this.stake && v <= this.career.data.cash) ?? 0;
    }
    phase = 'idle';
    elapsed = 0;
    lastLeg = -1;
    finish = 0;
    city = '';
    result = '';
    resultTime = 0;
    lane = -1;
    speed = 0;
    s = 0;
    stop = 0;
    previous = 0;
    pace = 0;
    braking = false;
    damage = null;
    slow = 0;
    targetLane = -1;
    think = 0;
    target = 0;
    launchSpeed = 0;
    change(phase) {
        this.phase = phase;
        this.elapsed = 0;
        this.think = 0;
        this.slow = 0;
    }
    reset() {
        if (this.phase === 'race') this.career?.finish('cancel');
        this.change('idle');
        this.result = '';
        this.resultTime = 0;
        this.speed = 0;
    }
    get flashing() {
        if (this.phase !== 'signal' && this.phase !== 'offer') return false;
        const time = this.elapsed + (this.phase === 'offer' ? .68 : 0);
        return time < 2.04 && time % .68 < .34;
    }
    accept() {
        if (this.phase !== 'offer') return false;
        if (this.career && !this.career.start(this.city, this.rival.tier, this.stake)) return false;
        this.launchSpeed = this.speed;
        this.change('race');
        return true;
    }
    depart(message = '', outcome = 'cancel') {
        if (this.phase === 'race') this.payout = this.career?.finish(outcome) || '';
        this.change('leaving');
        this.result = message;
        this.resultTime = message ? 3.5 : 0;
    }
    step(path, info, p, x, dt, traffic, rail, chase) {
        if (this.resultTime > 0 && (this.resultTime -= dt) <= 0) this.result = '';
        const r = info.route, leg = r ? info.i - r.phase : -1;
        const lost = p.disabled || !!p.crash || p.fuel <= 0;
        if (this.phase === 'idle') {
            if (!r || leg <= this.lastLeg || r.phase < 6 || r.phase > 11 || lost || p.ignitionOff || chase || -p.vz < 9 || info.kind === 'rail' || rail?.avoid || x < leg * 120 + 780 + path.random(leg + 216) * 85) return;
            const offset = (p.x - path.center(x)) / path.stretch(x);
            if (Math.abs(offset) > path.roadHalf(x) - .3) return;
            const side = offset < 0 ? 1 : -1;
            for (const other of traffic){
                if (other.active === false || other.state === 'idle') continue;
                const gap = other.s - x;
                if (gap > -62 && gap < (other.dir === -1 && side < 0 ? Math.max(155, p.speed * 4 + 110) : 56)) return;
            }
            this.lastLeg = leg;
            this.s = x - 44;
            this.speed = p.speed + 15;
            this.lane = this.targetLane = side;
            this.finish = (leg + r.span + 1) * 120;
            this.city = path.cities[r.to].name;
            const roll = path.random(leg + 847);
            this.stake = 0;
            this.payout = '';
            if (this.career) this.rival = this.career.rival(this.city, roll);
            this.pace = this.career ? this.rival.pace + path.random(leg + 481) * 2 : 34 + roll * 8;
            this.damage = null;
            this.stop = 0;
            this.change('passing');
        }
        this.elapsed += dt;
        this.stop = Math.max(0, this.stop - dt);
        this.previous = this.s;
        const gap = this.s - x;
        const wreck = !!this.damage?.wrecked;
        if (this.phase === 'leaving') {
            if (Math.abs(gap) > 115 || x > this.finish + 350) {
                this.change('idle');
                return;
            }
        } else if (this.phase === 'race') {
            this.slow = p.speed < 1.5 && !rail?.avoid ? this.slow + dt : 0;
            if (lost || this.slow > 10 || x < this.lastLeg * 120 + 720) this.depart('Заезд прерван');
            else if (wreck) this.depart('Соперник сошёл', 'withdraw');
        } else if (lost || wreck || p.ignitionOff || p.speed < 4 || this.stop > 0 || chase || gap > 38 || x > this.finish - 400 || gap < -64 || this.phase !== 'passing' && gap < -3) {
            this.depart();
        } else if (this.phase === 'passing') {
            if (gap >= 5.8) this.change('signal');
            else if (this.elapsed > 9) this.depart();
        } else if (this.phase === 'signal' && this.elapsed >= .68) this.change('offer');
        else if (this.phase === 'offer' && this.elapsed >= OFFER_SECONDS) this.depart();
        if ((this.think -= dt) <= 0) {
            this.think = .1;
            let target = p.speed + clamp((8 - gap) * 1.5, -8, 15);
            if (this.phase === 'race') {
                const curve = Math.abs(path.slope(this.s + 25) - path.slope(this.s + 3));
                target = this.elapsed < 1.15 ? this.launchSpeed : this.pace - clamp(curve * 17, 0, 15);
            } else if (this.phase === 'leaving') target = Math.max(this.pace, p.speed + 6);
            let incoming = Infinity, ahead = Infinity, leader = 0;
            let rightClear = true, leftClear = true;
            for (const other of traffic){
                if (other.active === false || other.state === 'idle') continue;
                const d = other.s - this.s;
                if (d < -18 || d > 175) continue;
                const left = other.dir ? other.dir < 0 : other.hit.x < path.center(other.s);
                if (left) {
                    if (d < 100) leftClear = false;
                    if (d >= -8) incoming = Math.min(incoming, d);
                } else {
                    if (d < 18) rightClear = false;
                    if (d > 0 && d < ahead) {
                        ahead = d;
                        leader = other.speed ?? 0;
                    }
                }
            }
            if (Math.abs(gap) < 6.5) {
                if (p.x < path.center(x)) leftClear = false;
                else rightClear = false;
            }
            const playerRight = p.x >= path.center(x);
            const canPass = leftClear && incoming > 155;
            if (incoming < 125 && rightClear) this.targetLane = 1;
            else if (this.phase === 'race' && gap < -7 && gap > -48 && playerRight && p.speed < target && canPass) this.targetLane = -1;
            else if (ahead < Math.max(39, this.speed * 1.7) && canPass) this.targetLane = -1;
            else if ((this.phase === 'race' || this.phase === 'leaving') && Math.abs(gap) > 19 && ahead > 75 && rightClear) this.targetLane = 1;
            if (this.targetLane > 0) target = Math.min(target, Math.sqrt(Math.max(0, leader * leader + 22 * (ahead - 10))));
            if (gap < -4 && playerRight === this.targetLane > 0) target = Math.min(target, Math.max(0, p.speed + (-gap - 9) * .95));
            this.target = clamp(target, 0, 82);
        }
        const before = this.speed;
        const accel = this.phase === 'race' ? 4.7 : 8;
        const goal = this.stop > 0 || wreck ? 0 : this.target;
        this.speed += clamp(goal - before, -12 * dt, accel * dt);
        this.braking = this.speed < before - .5 * dt;
        this.lane += clamp(this.targetLane - this.lane, -2.15 * dt, 2.15 * dt);
        this.s += this.speed * dt / path.stretch(this.s);
        if (rail?.avoid && this.previous < rail.station - 7 && this.s >= rail.station - 9) {
            this.s = Math.max(this.previous, rail.station - 9);
            this.speed = 0;
        }
    }
    checkFinish(from, to) {
        if (this.phase !== 'race' || Math.max(to, this.s) < this.finish) return;
        const a = to >= this.finish ? (this.finish - from) / Math.max(.00001, to - from) : Infinity;
        const b = this.s >= this.finish ? (this.finish - this.previous) / Math.max(.00001, this.s - this.previous) : Infinity;
        this.depart(a === b ? 'Ничья' : a < b ? 'Победа' : 'Соперник финишировал первым', a === b ? 'draw' : a < b ? 'win' : 'loss');
    }
}
