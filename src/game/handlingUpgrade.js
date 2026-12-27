export const VEHICLE_HANDLING_PROFILES = {
    e34: {
        id: 'e34',
        label: 'BMW 5-Series E34',
        mass: 1510,
        yawInertia: 2280,
        wheelbaseFront: 1.31,
        wheelbaseRear: 1.45,
        trackHalf: 0.755,
        springRate: 345,
        damping: 24.5,
        rollGain: 0.064,
        arcadeGripBoost: 1.22,
        frontStiffness: 66000,
        rearStiffness: 75000,
        tireDropoff: 0.08,
        steerSpeedMult: 1.24,
        steerReturnMult: 1.42,
        maxSteerAngle: 0.62,
        highSpeedSteerFloor: 0.112,
        counterSteerGain: 0.30,
        driftStability: 1.16,
        lateralDamping: 1.30,
        turnInTorque: 1.12,
        throttleResponse: 6.4,
        brakeResponse: 1.08,
        handbrakeKick: 1.14,
        rearRecoveryRate: 5.9,
        driveBoost: 1.08
    },
    w140: {
        id: 'w140',
        label: 'Mercedes-Benz S600 W140',
        mass: 2240,
        yawInertia: 4480,
        wheelbaseFront: 1.48,
        wheelbaseRear: 1.60,
        trackHalf: 0.79,
        springRate: 230,
        damping: 16.8,
        rollGain: 0.092,
        arcadeGripBoost: 1.12,
        frontStiffness: 55500,
        rearStiffness: 71000,
        tireDropoff: 0.10,
        steerSpeedMult: 0.86,
        steerReturnMult: 1.06,
        maxSteerAngle: 0.57,
        highSpeedSteerFloor: 0.090,
        counterSteerGain: 0.24,
        driftStability: 1.05,
        lateralDamping: 0.88,
        turnInTorque: 0.86,
        throttleResponse: 4.1,
        brakeResponse: 0.90,
        handbrakeKick: 1.04,
        rearRecoveryRate: 3.9,
        driveBoost: 1.04
    },
    lightweight: {
        id: 'lightweight',
        label: 'Lightweight Agile',
        mass: 1060,
        yawInertia: 1480,
        wheelbaseFront: 1.18,
        wheelbaseRear: 1.28,
        trackHalf: 0.72,
        springRate: 385,
        damping: 28.0,
        rollGain: 0.046,
        arcadeGripBoost: 1.30,
        frontStiffness: 76000,
        rearStiffness: 84000,
        tireDropoff: 0.05,
        steerSpeedMult: 1.46,
        steerReturnMult: 1.68,
        maxSteerAngle: 0.65,
        highSpeedSteerFloor: 0.132,
        counterSteerGain: 0.34,
        driftStability: 1.24,
        lateralDamping: 1.65,
        turnInTorque: 1.34,
        throttleResponse: 8.2,
        brakeResponse: 1.22,
        handbrakeKick: 1.26,
        rearRecoveryRate: 7.6,
        driveBoost: 1.12
    }
};
export function getVehicleHandlingProfile(vehicleId = 0) {
    if (typeof vehicleId === 'string') {
        return VEHICLE_HANDLING_PROFILES[vehicleId] ?? VEHICLE_HANDLING_PROFILES.e34;
    }
    if (vehicleId === 1) return VEHICLE_HANDLING_PROFILES.w140;
    if (vehicleId === 2) return VEHICLE_HANDLING_PROFILES.lightweight;
    return VEHICLE_HANDLING_PROFILES.e34;
}
export const ARCADE_RESPONSE = 1.32;
const clamp = (v, lo = 0, hi = 1)=>Math.max(lo, Math.min(hi, v));
const moveToward = (cur, target, maxDelta)=>cur + clamp(target - cur, -maxDelta, maxDelta);
export function computeSteeringAssist(inp) {
    const { rawTurn, speed, forwardSpeed, lateralSpeed, yawRate, rearGrip, handbrake, drift, steering, wheelDamageFrontMax, wheelPull, wheelShudder, currentSteer, dt } = inp;
    const prof = inp.profile ?? VEHICLE_HANDLING_PROFILES.e34;
    const absTurn = Math.abs(rawTurn);
    const shapedTurn = Math.sign(rawTurn) * (0.72 * absTurn + 0.28 * Math.pow(absTurn, 1.32));
    const driftSignal = clamp((lateralSpeed * rawTurn - 0.35) * 0.36, 0, 1) * clamp(forwardSpeed * 0.25, 0, 1);
    const baseLimit = prof.maxSteerAngle + 0.04 * drift;
    const lowSpan = Math.max(0.36, baseLimit - prof.highSpeedSteerFloor);
    const speedKnee = prof.id === 'w140' ? 10.2 : prof.id === 'lightweight' ? 13.0 : 11.8;
    const speedScale = prof.highSpeedSteerFloor + lowSpan / (1 + Math.pow(speed / speedKnee, 1.52));
    const maxAngle = Math.min(baseLimit, speedScale + driftSignal * 0.36);
    const movingForward = clamp((forwardSpeed - 2.0) / 5.5, 0, 1);
    const slipRatio = movingForward > 0 ? Math.atan2(lateralSpeed, Math.max(3.5, Math.abs(forwardSpeed))) : 0;
    const assistGain = prof.counterSteerGain * ARCADE_RESPONSE * (1 - drift * 0.28);
    const counterSteerAmt = clamp(slipRatio * assistGain - yawRate * 0.025, -0.22, 0.22) * movingForward * (1 - handbrake * 0.62) * (1.18 - rearGrip * 0.42);
    const damagedTurn = shapedTurn * (1 - 0.34 * wheelDamageFrontMax);
    const targetSteer = clamp((damagedTurn + wheelPull + wheelShudder) * maxAngle + counterSteerAmt, -0.66, 0.66);
    const reversingSteer = targetSteer * currentSteer <= 0;
    const baseRate = reversingSteer ? 4.6 * prof.steerReturnMult : (2.65 + driftSignal * 1.85) * prof.steerSpeedMult;
    const rate = baseRate * ARCADE_RESPONSE * steering / (1 + speed * 0.036);
    const nextSteer = moveToward(currentSteer, targetSteer, dt * rate);
    return {
        targetSteer,
        nextSteer,
        counterSteerAmt
    };
}
export function computeAbsBraking(inp) {
    const { brake, handbrake, forwardSpeed, frontMaxForce, rearMaxForce, motorForce, mass, surfaceMu, clock, brakeMult } = inp;
    const prof = inp.profile ?? VEHICLE_HANDLING_PROFILES.e34;
    const dirSign = clamp(forwardSpeed * 4, -1, 1);
    const rawBrakeForce = brake * mass * 8.9 * prof.brakeResponse * brakeMult * dirSign;
    const lowGrip = surfaceMu < 0.62;
    const absActive = brake > 0.30 && Math.abs(forwardSpeed) > 2.5 && handbrake < 0.25 && (lowGrip || brake > 0.76);
    const absCap = absActive ? (lowGrip ? 0.78 : 0.81) + (brakeMult - 1) * 0.08 + 0.028 * Math.sin(clock * 69.0) : 0.90;
    const frontLongForce = clamp(-rawBrakeForce * 0.63, -frontMaxForce * absCap, frontMaxForce * absCap);
    const rearCap = handbrake > 0.15 ? 0.93 : absActive ? 0.80 + (brakeMult - 1) * 0.10 : 0.91;
    const rearLongForce = clamp(motorForce * (1 - handbrake) - rawBrakeForce * 0.37 - handbrake * rearMaxForce * prof.handbrakeKick * dirSign, -rearMaxForce * rearCap, rearMaxForce * rearCap);
    return {
        frontLongForce,
        rearLongForce,
        absActive
    };
}
export function computeYawStabilization(inp) {
    const { yawRate, speed, forwardSpeed, lateralSpeed, rearSlipAngle, handbrake, gas, drift, rawTurn = 0, steer = 0, surfaceMu = 0.65 } = inp;
    const prof = inp.profile ?? VEHICLE_HANDLING_PROFILES.e34;
    const inertiaScale = prof.yawInertia / 2280;
    const dampFactor = 1.02 * ARCADE_RESPONSE * prof.driftStability * (1 - 0.34 * drift);
    const baseDamp = -yawRate * (250 + speed * 38) * dampFactor * Math.pow(inertiaScale, 0.56);
    const slipEnvelope = 0.38 + 0.18 * drift;
    const excessSlip = Math.max(0, Math.abs(rearSlipAngle) - slipEnvelope);
    const spinCatchGain = 1480 * ARCADE_RESPONSE * prof.driftStability * (1 - 0.42 * drift) * inertiaScale;
    const movingFwd = clamp(forwardSpeed / 5.5, 0, 1);
    const handSuppression = 1 - handbrake * 0.68;
    const spinCatch = -Math.sign(yawRate) * Math.min(Math.abs(yawRate), 2.8) * excessSlip * spinCatchGain * movingFwd * handSuppression;
    const lsdStabilize = -yawRate * Math.abs(gas) * (88 - drift * 38) * movingFwd * Math.pow(inertiaScale, 0.55);
    const turnSpeedWindow = clamp((forwardSpeed - 2.0) / 8.0, 0, 1) * (1 / (1 + speed * 0.032));
    const gripFactor = clamp(surfaceMu / 0.55, 0.45, 1.15);
    const counterSteering = clamp((rawTurn * lateralSpeed - 0.4) * 0.75, 0, 1);
    const turnInput = clamp(rawTurn * 0.7 + steer * 1.4, -1.2, 1.2);
    const turnInAssist = Math.abs(rawTurn) > 0.02 ? turnInput * 620 * prof.turnInTorque * turnSpeedWindow * gripFactor * (1 - counterSteering * 0.72) * (1 - excessSlip * 1.4) * Math.pow(inertiaScale, 0.55) : 0;
    const handKick = handbrake > 0.15 && Math.abs(rawTurn) > 0.1 ? Math.sign(rawTurn) * handbrake * 840 * prof.handbrakeKick * Math.pow(inertiaScale, 0.72) * clamp(forwardSpeed / 9.0, 0, 1) * (1 - excessSlip * 1.1) : 0;
    return baseDamp + spinCatch + lsdStabilize + turnInAssist + handKick;
}
export function computeSimcadeForces(inp) {
    const { rawTurn, forwardSpeed, lateralSpeed, gas, handbrake, rearSlipAngle, surfaceMu, drift } = inp;
    const prof = inp.profile ?? VEHICLE_HANDLING_PROFILES.e34;
    const movingFwd = clamp((forwardSpeed - 1.5) / 5.0, 0, 1);
    const slipAbs = Math.abs(rearSlipAngle);
    const activeSlide = clamp((slipAbs - 0.12) * 2.8, 0, 1) * (handbrake > 0.1 || Math.abs(rawTurn) > 0.2 ? 1 : 0.25);
    const straightness = 1 - clamp(Math.abs(rawTurn) * 0.72, 0, 0.72);
    const gripScale = clamp(surfaceMu / 0.52, 0.48, 1.18);
    const driftRelease = 1 - clamp(activeSlide * 0.85 + drift * 0.45 * clamp(Math.abs(rawTurn) + handbrake, 0, 1), 0, 0.92);
    const latDampCoeff = prof.lateralDamping * driftRelease * straightness * gripScale;
    const maxLatForce = prof.mass * 3.4 * prof.arcadeGripBoost;
    const lateralForce = clamp(-lateralSpeed * prof.mass * 1.65 * latDampCoeff * movingFwd, -maxLatForce, maxLatForce);
    const driftArc = clamp((slipAbs - 0.14) / 0.22, 0, 1) * clamp((0.82 - slipAbs) / 0.28, 0, 1);
    const forwardForce = gas > 0.2 && forwardSpeed > 4 && handbrake < 0.2 ? prof.mass * 1.55 * gas * driftArc * prof.driveBoost * clamp(surfaceMu / 0.45, 0.55, 1.0) : 0;
    return {
        lateralForce,
        forwardForce
    };
}
export function installHandlingUpgrade() {
    const api = {
        assistCorner,
        createWheelRig,
        stepWheels,
        axleForce,
        computeSteeringAssist,
        computeAbsBraking,
        computeYawStabilization,
        computeSimcadeForces,
        getVehicleHandlingProfile,
        VEHICLE_HANDLING_PROFILES
    };
    window.__D95_UPGRADE__ = api;
    return api;
}
export function createWheelRig() {
    const wheels = Array.from({
        length: 4
    }, ()=>({
            x: 0,
            z: 0,
            distance: 0,
            kind: '',
            rut: 0,
            mu: 0,
            load: 1,
            travel: 0,
            velocity: 0,
            capacity: 0
        }));
    return {
        wheels,
        turn: 0,
        alignTime: 0,
        driftTime: 0,
        front: 0,
        rear: 0,
        yaw: 0,
        drag: 0,
        heave: 0,
        pitch: 0,
        roll: 0
    };
}
export function stepWheels(rig, car, sample, sin, cos, front, rear, speed, heavyOrProfile, dt) {
    const prof = typeof heavyOrProfile === 'object' && heavyOrProfile !== null ? heavyOrProfile : heavyOrProfile ? VEHICLE_HANDLING_PROFILES.w140 : VEHICLE_HANDLING_PROFILES.e34;
    const d = car.damage;
    const lateral = clamp(car.ay * prof.rollGain, -.62, .62);
    const transfer = clamp(car.ax * (prof.id === 'w140' ? .044 : prof.id === 'lightweight' ? .028 : .036), -.3, .3);
    const track = prof.trackHalf;
    rig.drag = rig.yaw = 0;
    for(let j = 0; j < 4; j++){
        const w = rig.wheels[j], side = j < 2 ? -1 : 1, axle = j % 2 ? -rear : front;
        w.x = car.x + sin * axle + cos * side * track;
        w.z = car.z - cos * axle + sin * side * track;
        w.distance = -w.z;
        w.kind = '';
        w.rut = 0;
        w.mu = sample(w.x, w.z, w);
        const rough = w.kind === 'snow' ? .036 : w.kind === 'rut' ? .018 : .004;
        const s = w.distance;
        const seam = Math.max(0, 1 - Math.abs(s - Math.round(s / 47) * 47) / .64);
        const ground = rough * (Math.sin(s * 1.91 + w.x) + .47 * Math.sin(s * 5.2 - w.x)) + .028 * seam * seam - w.rut * .031;
        const load = (1 - side * lateral) * (1 + (j % 2 ? transfer : -transfer));
        const target = ground - (load - 1) * .046 - d.strut[j] * .041 - (d.lost[j] ? .122 : d.flat[j] ? .064 : 0);
        const spring = prof.springRate * (1 - .5 * d.strut[j]);
        const damping = prof.damping * (1 - .72 * d.strut[j]);
        const accel = spring * (target - w.travel) - damping * w.velocity;
        w.velocity += accel * dt;
        w.travel = clamp(w.travel + dt * w.velocity, -.19, .145);
        w.load = clamp(1 - side * lateral + accel * .015, .18, 1.84);
        w.capacity = w.mu * w.load * (d.lost[j] ? .055 : d.flat[j] ? .48 : 1 - d.strut[j] * .19);
        const drag = (d.lost[j] ? 1700 : d.flat[j] ? 410 : 0) + d.strut[j] * 96;
        rig.drag += drag;
        rig.yaw += side * drag * track;
    }
    const [a, b, c, dw] = rig.wheels;
    rig.front = (a.capacity + c.capacity) * .5;
    rig.rear = (b.capacity + dw.capacity) * .5;
    rig.heave = (a.travel + b.travel + c.travel + dw.travel) * .25;
    rig.pitch = (a.travel + c.travel - b.travel - dw.travel) / (2 * (front + rear));
    rig.roll = (c.travel + dw.travel - a.travel - b.travel) / (4 * track);
    rig.yaw *= clamp(speed, -1, 1);
    return rig;
}
export function axleForce(rig, axle, force, slip, max, longitudinal, stiffness) {
    const a = rig.wheels[axle], b = rig.wheels[axle + 2];
    const left = a.capacity / Math.max(.001, a.capacity + b.capacity);
    rig.yaw += longitudinal * (2 * left - 1) * .54;
    return force(slip, max * left, longitudinal * left, stiffness * .5) + force(slip, max * (1 - left), longitudinal * (1 - left), stiffness * .5);
}
export function assistCorner(car, turn, heavy, dt) {
    const { rig, performance: tune } = car;
    const sin = Math.sin(car.angle), cos = Math.cos(car.angle);
    const forward = sin * car.vx - cos * car.vz;
    if (forward <= 3 || car.disabled || car.ignitionOff || car.hit > 1 || car.damage.lost.includes(true)) {
        rig.turn = rig.alignTime = rig.driftTime = 0;
        return;
    }
    const side = cos * car.vx + sin * car.vz;
    const slip = Math.atan2(side, forward);
    const drift = tune.drift;
    const roadGrip = Math.min(rig.front, rig.rear);
    const loose = clamp((.65 - roadGrip) / .38);
    const grip = clamp(roadGrip * (1 + tune.gripBonus) * (1 + tune.snowTraction * loose), 0, 1.12);
    const w = car.damage.wheels;
    const condition = (car.damage.flat.includes(true) ? .48 : 1) * (1 - .65 * Math.max(w[0], w[1], w[2], w[3]));
    if (car.hand > .25) rig.driftTime = .18 + drift * .85;
    else rig.driftTime = Math.max(0, rig.driftTime - dt);
    const assist = clamp(1 - rig.driftTime * 6) * clamp((forward - 3) / 6) * clamp(1 - car.hand * 2) * condition * (1 - .82 * drift) * clamp((1.28 - Math.abs(slip)) / .65);
    const demand = turn * (.76 + .24 * Math.abs(turn));
    const releasing = demand * rig.turn < 0 || Math.abs(demand) < Math.abs(rig.turn);
    const heading = car.roadAssist ? Math.atan(car.curveAhead) - car.angle : 0;
    const bend = clamp((Math.sin(heading) * turn - .06) * 3.4) * clamp(Math.cos(heading) * 2);
    const rate = (releasing ? 12 : 6.2 - 2.7 * clamp((forward - 10) / 28)) * (1 + bend);
    rig.turn = moveToward(rig.turn, demand, dt * rate * tune.steering);
    if (Math.abs(turn) > .04) rig.alignTime = 1.18;
    else rig.alignTime = Math.max(0, rig.alignTime - dt);
    if (!assist) return;
    const lock = Math.min(1.12, (7.5 + 20 * grip) / forward);
    const maxYaw = Math.min(2.15, lock * (1 + 2.25 * bend)) * (heavy ? .91 : 1);
    let target = rig.turn * maxYaw;
    if (car.roadAssist && rig.alignTime > 0 && Math.abs(turn) < .04) {
        const delta = Math.atan(car.roadSlope) - car.angle;
        const error = Math.atan2(Math.sin(delta), Math.cos(delta));
        const fade = clamp((.52 - Math.abs(error)) / .23) * clamp(rig.alignTime * 3);
        target += clamp(error * 5.5, -.54, .54) * fade * (1 - Math.abs(rig.turn));
    }
    const recovery = clamp(slip * 2.4, -.72, .72);
    const response = (heavy ? 8.5 : 10.5) * (.68 + .42 * grip) * (1 + .9 * bend);
    car.yaw += (target + recovery - car.yaw) * (1 - Math.exp(-response * dt * assist));
    const correction = clamp(-slip * (7.5 + 10 * bend), -maxYaw * 1.28, maxYaw * 1.28) * assist * dt;
    const c = Math.cos(correction), s = Math.sin(correction);
    const x = car.vx, z = car.vz;
    car.vx = x * c - z * s;
    car.vz = z * c + x * s;
}
