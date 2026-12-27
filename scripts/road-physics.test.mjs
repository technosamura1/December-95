import { createRoad as northernRoad } from '../src/game/road.js';
import { createWinterFronts } from '../src/game/winter.js';
// Node 24: exercise the shipped integrator without a canvas or a replacement physics model.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as tuning from '../src/game/tuningCatalog.ts';
import * as handling from '../src/game/handlingUpgrade.ts';
import { parseGlb } from '../src/game/glbParser.ts';
import { deformGlbBuffer } from '../src/game/destructibility.ts';

const engine = readFileSync('public/december95-engine.js', 'utf8');
const start = engine.indexOf('var $t=(i,t=0,e=1)');
const end = engine.indexOf(';var ih={source:', start);
const curve = engine.match(/var er=i=>[^;]+;/);
assert.ok(start >= 0 && end > start && curve);
const clock = { value: 0 };
const Car = vm.runInNewContext(engine.slice(start, end) + ';' + curve[0] + 'ml', {
  window: { __D95_TUNE__: tuning, __D95_UPGRADE__: handling },
  Sh: () => ({}), re: { clock },
});
function drive(parts, friction = 0.81) {
  const car = new Car(0, 0, 0);
  Object.assign(car.tune, parts);
  car.reset(0, 0, 0);
  const surface = () => friction;
  function step(frames, input, obstacles = []) {
    const pedals = { gas: 0, brake: 0, hand: false, turn: 0, ...input };
    for (let i = 0; i < frames; i++) {
      clock.value += 1 / 120;
      car.step(pedals, surface, obstacles);
    }
    assert.ok([car.x, car.z, car.angle, car.speed, car.yaw].every(Number.isFinite));
  }
  return { car, step };
}

test('six engines use garage speeds, including below and above the old limit', () => {
  let last = 0;
  for (let engine = 0; engine < 6; engine++) {
    const {car, step} = drive({ engine, nos: 3 });
    const top = tuning.computePerformanceStats(car.tune).topSpeedKmh;
    assert.ok(top > last);
    last = top;
    car.vz = -(top - 4) / 3.6;
    step(600, {gas: 1});
    assert.ok(Math.abs(car.speed * 3.6 - top) < 0.1);
    step(150, {gas: 1, nos: true});
    assert.ok(car.speed * 3.6 > top + 1);
    step(700, {gas: 1});
    assert.equal(car.nosActive, false);
    assert.ok(Math.abs(car.speed * 3.6 - top) < 0.1);
  }
});

test('brake upgrades shorten stopping distance with ABS', () => {
  let previous = Infinity;
  for (let brakes = 0; brakes <= 3; brakes++) {
    const {car, step} = drive({ brakes });
    car.vz = -100 / 3.6;
    for (let i = 0; car.vz < -0.35 && i < 1400; i++) step(1, {brake: 1});
    assert.ok(car.speed < 0.36 && -car.z < previous);
    previous = -car.z;
  }
});

test('studs bite on ice, camber increases side slip and drift tires add rotation', () => {
  function launch(tires) {
    const {car, step} = drive({tires}, 0.25);
    step(360, {gas: 1});
    return car.speed;
  }
  assert.ok(launch(1) > launch(0) && launch(0) > launch(2));
  function slide(camber, tires) {
    const {car, step} = drive({camber, tires});
    car.vz = -20;
    step(120, {gas: 0.55, turn: 0.5});
    return Math.abs(car.side);
  }
  assert.ok(slide(5, 0) > slide(1, 0) * 1.2);
  assert.ok(slide(3, 3) > slide(3, 0));
});

test('wall impact deforms the actual E34 body, disables propulsion and repair restores vertices', () => {
  const {car, step} = drive({engine: 5});
  car.vz = -55;
  step(1, {}, [{x: 0, z: -3.2, w: 8, h: 0.6, c: 1, s: 0, bound: 10}]);
  assert.ok(car.disabled && car.damage.split && car.damage.dents.length > 0);
  const body = parseGlb(readFileSync('public/models/e34/e34-body.glb'));
  const original = body.primitives.find(p => p.materialName === 'body-white' && p.nodeName === 'e34-body-17').positions;
  const moved = new Float32Array(original.length);
  const wear = new Float32Array(original.length / 3);
  assert.ok(deformGlbBuffer(original, moved, wear, car.damage));
  assert.ok(moved.every(Number.isFinite) && wear.some(x => x > 0));
  assert.ok(moved.some((n,i) => Math.abs(n-original[i]) > 0.1));
  car.vx = car.vz = 0;
  step(120, {gas: 1});
  assert.equal(car.speed, 0);
  car.repair();
  assert.equal(deformGlbBuffer(original, moved, wear, car.damage), false);
  assert.deepEqual(moved, original);
  assert.ok(wear.every(x => x === 0));
  step(120, {gas: 1});
  assert.ok(car.speed > 1);
});

test('street engines have distinct launches without extra traction on ice', () => {
  function launch(engine, friction) {
    const {car,step} = drive({engine},friction);
    step(600,{gas:1});
    return car.speed*3.6;
  }
  const speeds = [0,1,2,3,4,5].map(e=>launch(e,0.81));
  for (let i=1;i<speeds.length;i++) assert.ok(speeds[i] > speeds[i-1]+3);
  assert.ok(Math.abs(launch(5,0.25)-launch(2,0.25)) < 2);
});

test('model badges match the installed engine and saved tunes round trip', () => {
  const models = ['BMW 525i E34','BMW 525i E34','BMW M5 E34','BMW M5 E34','BMW E34 V8','BMW E34 Bi-Turbo'];
  models.forEach((name,i)=>assert.equal(tuning.modelName(i), name));
  for (let i=0;i<10;i++) {
    const state=tuning.normalizeTuneState({engine:i%6,paint:26+i,widebody:i,exhaust:i,spoiler:i,rims:i});
    assert.equal(state.exhaust,i);
    assert.deepEqual(tuning.normalizeTuneState(JSON.parse(JSON.stringify(state))),state);
    const {car}=drive(state);
    assert.equal(car.maxKmh,tuning.computePerformanceStats(state).topSpeedKmh);
  }
});

test('split collision renders both bodies and fragments, then releases them after repair', () => {
  const {car,step}=drive({});
  car.vz=-40;
  step(1,{},[{x:0,z:-4,w:.89,h:2.12,c:-1,s:0,bound:5.3,vz:17,vx:0,driver:{stop:0}}]);
  assert.ok(car.disabled && car.damage.split);
  // Exercise the shipped render functions without requiring WebGL in the physics suite.
  const start=engine.indexOf(' function updateWreck(P){');
  const end=engine.indexOf(' let _t=new N;',start);
  assert.ok(start>0 && end>start);
  const vec=()=>({
    set(x,y,z){Object.assign(this,{x,y,z});return this},
    copy(v){Object.assign(this,v);return this},
    applyQuaternion(){return this}
  });
  const head={position:vec(),quaternion:vec()},back={position:vec(),quaternion:vec()};
  const dt=[];
  const ctx={
    dt,head,back,burst:null,wreck:null,rearPivotZ:1.19,
    fracture(){ctx.wreck={head,back}},restoreShell(){ctx.wreck=null},
    t:{position:{x:0,y:0,z:0},quaternion:{w:1}},
    co:[[0,0]],xn:()=>({position:vec()}),Ie:class{},N:class{},me:{add(){}}
  };
  const render=vm.runInNewContext(engine.slice(start,end)+'; P=>{fragments(P);updateWreck(P)}',ctx);
  car.tail={x:car.x+1,z:car.z+3,crash:{y:.65,q:{w:1}}};
  render(car);
  assert.equal(dt.length,26);
  assert.ok(dt.every(({piece:{position:p}})=>Number.isFinite(p.x+p.y+p.z)));
  assert.equal(back.position.z,car.tail.z-1.19);
  car.tail.x+=2;
  render(car);
  assert.equal(back.position.x,car.tail.x);
  assert.equal(dt.length,26);
  car.repair();
  render(car);
  assert.equal(ctx.wreck,null);
  assert.equal(ctx.burst,null);
  assert.equal(car.tail,null);
});

test('W140 has its own V12 range, four ratios and heavier dynamics', () => {
  const spec=tuning.normalizeTuneState({vehicle:1});
  assert.equal(spec.plateNum,'С 600 СС');
  assert.equal(tuning.computePerformanceStats(spec).hp,394);
  const distances=[];
  for(const parts of [tuning.DEFAULT_M5_TUNE,spec]){
    const {car,step}=drive(parts);
    car.vz=-100/3.6;
    for(let f=0;car.vz<-.35&&f<1500;f++)step(1,{brake:1});
    assert.ok(car.speed<.36);
    distances.push(-car.z);
  }
  console.log('BMW / S600 100-0 m',distances);
  assert.ok(distances[1]>distances[0]);
  for(let engine=0;engine<6;engine++){
    const {car,step}=drive({...spec,engine});
    const limit=tuning.computePerformanceStats(car.tune).topSpeedKmh;
    if(!engine)assert.equal(limit,250);
    car.vz=-(limit-3)/3.6;
    step(550,{gas:1});
    assert.equal(car.gear,4);
    assert.ok(Math.abs(car.speed*3.6-limit)<.1);
  }
});

test('W140 body, stock Monoblocks and ten variants per body slot have valid indexed geometry',async()=>{
  const {readW140,installW140}=await import('../src/game/w140.ts');
  const {installE34BodyKitBuilder}=await import('../src/game/e34BodyKitBuilder.ts');
  const primitives=readW140(readFileSync('public/models/w140/w140-body.glb')).primitives;
  assert.ok(primitives.reduce((sum,p)=>sum+p.indices.length/3,0)>50000);
  assert.ok(['hood','trunk','glass','interior','headlight','taillightOuter'].every(role=>primitives.some(m=>m.nodeName===role)));
  globalThis.window={};
  try{
    installW140(installE34BodyKitBuilder());
    const kit=window.__D95_W140__.kit;
    for(let i=0;i<10;i++){
      for(const part of ['FrontBumper','SideSkirts','RearBumper','GrilleAddon','HoodAddon','Spoiler','Exhaust','RoofScoop','Widebody'])
        primitives.push(...kit['build'+part](i));
      for(const sign of [-1,1])primitives.push(...kit.buildRimStyle(i,sign));
    }
    for(const mesh of primitives){
      assert.ok(mesh.positions.every(Number.isFinite));
      assert.ok(mesh.indices.every(i=>i<mesh.positions.length/3));
      if(mesh.normals)assert.ok(mesh.normals.every(Number.isFinite));
    }
    assert.ok(kit.buildRimStyle(0,1)[0].indices.length/3>5000);
  }finally{delete globalThis.window}
});

test('W140 GLB crushes at the front, then all panels return to the original shape',()=>{
  const {car,step}=drive(tuning.DEFAULT_W140_TUNE);
  const {primitives}=parseGlb(readFileSync('public/models/w140/w140-body.glb'));
  car.vz=-47;
  step(1,{},[{x:0,z:-3.2,w:8,h:.6,c:1,s:0,bound:10}]);
  assert.ok(car.disabled&&car.damage.dents.length>0);
  const damaged=car.damage;
  car.repair();
  for(const part of primitives){
    const original=part.positions;
    const moved=new Float32Array(original.length),wear=new Float32Array(original.length/3);
    const role=['hood','trunk','glass'].includes(part.nodeName)?part.nodeName:'body';
    deformGlbBuffer(original,moved,wear,damaged,role);
    assert.ok(moved.every(Number.isFinite));
    if(['hood','frontShell','body'].includes(part.nodeName)){
      assert.ok(moved.some((v,i)=>Math.abs(v-original[i])>.05),part.nodeName);
      assert.ok(wear.some(v=>v>.05),part.nodeName);
    }
    deformGlbBuffer(original,moved,wear,car.damage,role);
    assert.deepEqual(moved,original);
    assert.ok(wear.every(v=>v===0));
  }
});

for (const vehicle of [0,1]) {
  const name = vehicle ? 'W140' : 'E34';
  test(name+' uses four contacts on split ice, loads outside wheels and settles after a bump', () => {
    const { car } = drive({vehicle});
    car.vz = -12;
    car.ay = 4;
    const mixed = (x,z,w) => {
      w.kind = x<0 ? 'ice' : 'rut';
      w.rut = x>0 && z<0 ? 1 : 0;
      w.distance = 9-z;
      return x<0 ? .25 : .76;
    };
    car.step({turn:0,gas:0,brake:1,hand:false},mixed);
    const [fl,rl,fr,rr] = car.rig.wheels;
    assert.ok(fl.z < rl.z && fr.z < rr.z && fl.x < fr.x);
    assert.ok(fl.load>fr.load && fl.mu<fr.mu && fr.travel<rr.travel);
    assert.ok(car.rig.yaw>0 && Number.isFinite(car.yaw));
    const flat = (_x,_z,w) => { w.distance=10; return .72; };
    for(let i=0;i<240;i++)
      handling.stepWheels(car.rig,{...car,ax:0,ay:0},flat,0,1,1.31,1.45,0,!!vehicle,1/120);
    assert.ok(car.rig.wheels.every(w=>Math.abs(w.travel)<.01));
  });
  test(name+' puncture is local, the car can limp home, wheel loss disables drive until repair', () => {
    const {car,step} = drive({vehicle});
    car.impact(13,0,1,1.42,.8);
    assert.deepEqual([...car.damage.flat],[false,false,true,false]);
    assert.ok(!car.disabled && car.damage.strut[2]>0);
    step(120,{gas:1});
    assert.ok(car.speed>.25 && car.rig.drag>350 && car.rig.wheels[2].capacity<car.rig.wheels[0].capacity);
    car.impact(26,0,1,1.42,.8);
    assert.ok(car.damage.lost[2]&&car.disabled);
    step(150,{gas:1});
    assert.equal(car.gas,0);
    car.repair();
    assert.ok(!car.disabled && !car.damage.flat.some(Boolean) && !car.damage.lost.some(Boolean));
    step(120,{gas:1});
    assert.equal(car.rig.drag,0);
    assert.ok(car.speed>1);
  });
}

test('120 km route retains chosen branches, road geometry and tire surfaces on a return trip', () => {
  const path=northernRoad(1995);
  const checkpoints=[],kinds=new Set();
  let forks=0;
  for(let i=0;i<1000;i++){
    const d=path.district(i);
    if(d.fork) path.commitFork(i,++forks%2?1:-1);
    kinds.add(d.kind);
    const s=i*120+71,x=path.center(s);
    assert.ok(Number.isFinite(x) && Number.isFinite(path.slope(s)));
    const wheel={};
    path.grip(x,s,wheel);
    checkpoints.push([x,d.kind,d.fork?.chosen,wheel.kind]);
  }
  assert.ok(forks>10 && ['rest','works','town','forest','field','stop'].every(kind=>kinds.has(kind)));
  for(let i=999;i>=0;i--){
    const d=path.district(i),s=i*120+71,x=path.center(s),wheel={};
    path.grip(x,s,wheel);
    assert.deepEqual([x,d.kind,d.fork?.chosen,wheel.kind],checkpoints[i]);
  }
  console.log('Road segments, forks and district types',checkpoints.length,forks,kinds.size);
});

test('both cars can hold a throttle slide and recover with countersteer',()=>{
  for(const vehicle of [0,1]){
    const {car,step}=drive({vehicle,tires:3},.54);
    car.vz=-21;
    step(56,{turn:.65,gas:.82});
    step(24,{turn:.65,gas:.75,hand:true});
    step(42,{turn:-.57,gas:.79});
    assert.ok(Math.abs(car.side)>3 && car.forward>16);
    step(204,{gas:.15});
    assert.ok(Math.abs(car.yaw)<.055 && Math.abs(car.side)<.3 && car.forward>16);
  }
});

test('snow can stop completely, and a storm produces gusts and ground spray',()=>{
  const options={snowFreq:0,snowAmt:100,snowRate:100};
  const uniforms={snowFall:{value:0},driftWind:{value:{x:0,y:0}},flurry:{value:0},
    winter:{value:{set(x,y,z,w){Object.assign(this,{x,y,z,w})}}}};
  const advance=createWinterFronts(options,uniforms,()=>.96);
  assert.equal(advance(.1,.8,0),0);
  assert.equal(uniforms.winter.value.y,0);
  options.snowFreq=100;
  let maxDrift=0,minWind=Infinity,maxWind=-Infinity;
  for(let n=0;n<940;n++){
    const amount=advance(.1,.8,n*.1);
    const {x,y,z,w}=uniforms.winter.value;
    assert.ok([amount,x,y,z,w].every(Number.isFinite));
    maxDrift=Math.max(maxDrift,y);
    if(advance.state.label==='Метель'){maxWind=Math.max(maxWind,x);minWind=Math.min(minWind,x)}
  }
  assert.ok(maxDrift>.75 && maxWind-minWind>2);
  options.snowFreq=0;
  assert.equal(advance(.1,.8,94),0);
  assert.equal(uniforms.winter.value.y,0);
});

test('grit accumulates faster on treated roads and survives warming in the garage',async()=>{
  const {createE34LiveEffectsState,stepE34LiveEffects}=await import('../src/game/e34LiveFeatures.ts');
  function driveOn(surface,speed){
    const state=createE34LiveEffectsState();
    const input={surface,speed,dt:.05,rpm:2400,gas:.4,brake:0,handbrake:0,slip:0,gear:3,
      reverse:false,running:true,snowIntensity:.6,inGarage:false,engineStage:1,turboStage:0,
      exhaustStage:0,nosActive:false};
    for(let i=0;i<500;i++)stepE34LiveEffects(state,input);
    const salt=state.salt;
    for(let i=0;i<600;i++)stepE34LiveEffects(state,{...input,inGarage:true,speed:0,running:false});
    assert.equal(state.salt,salt);
    return salt;
  }
  assert.equal(driveOn('sand',0),0);
  assert.ok(driveOn('sand',22)>driveOn('snow',22));
});

test('the ten signed routes lead to the advertised towns and keep all services accessible',()=>{
  const graph=new Set(),sites=new Set(),secrets=new Set(),kinds=new Set();
  for(const sign of [-1,1])for(const seed of [1995,26,33,12]){
    const path=northernRoad(seed);
    let nextCity=0,leg=0,secretCount=0;
    for(let i=0;i<620;i++){
      const d=path.district(i),r=d.route;
      kinds.add(d.kind);
      if(r.phase===0){
        if(i)assert.equal(secretCount,1);
        secretCount=0;leg++;
      }
      if(r.phase===1){
        assert.equal(d.label,path.cities[nextCity].name);
        assert.equal(r.city,nextCity);
      }
      if(d.fork){
        const f=d.fork;
        assert.notEqual(f.leftCity,f.rightCity);
        nextCity=sign<0?f.leftCity:f.rightCity;
        graph.add(r.city+'-'+nextCity);
        assert.equal(sign<0?f.leftLabel:f.rightLabel,path.cities[nextCity].name.toUpperCase());
        path.commitFork(i,sign);
        assert.equal(path.district(i+1).route.to,nextCity);
        assert.equal(path.district(i+1).kind,sign<0?f.leftDest:f.rightDest);
        assert.equal(path.district(i+1).anchorStart,d.anchorEnd);
      }
      if(r.site){
        sites.add(r.site);
        assert.equal(d.kind,'rest');
        const x=d.anchorStart+12.2*d.stopSide,s=i*120+51;
        assert.equal(path.visit(d,s,x).site,r.site);
        assert.equal(path.visit(d,s,d.anchorStart),null);
        assert.equal(path.visit(d,i*120+6,x),null);
        assert.equal(path.surfaceInfo(x,s).kind,'sand');
        assert.equal(path.height(x,s),0);
        if(r.site==='barn'){
          assert.equal(r.find,nextCity);
          secretCount++;secrets.add(r.find);
        }else assert.equal(r.site,path.cities[r.city].sites[r.phase-2]);
      }
      const gas=path.ensureGasStationAhead(i);
      assert.ok(gas>i&&gas-i<=7);
      assert.equal(path.district(gas).kind,'stop');
    }
    assert.ok(leg>=29);
  }
  assert.equal(graph.size,10);
  assert.equal(secrets.size,5);
  assert.equal(sites.size,7);
  for(const kind of ['rest','forest','field','gorge','rail','express','tunnel','works','town','stop','village','bend','bridge','fork'])assert.ok(kinds.has(kind),kind);
});

test('changing a fork after visiting a town updates signs, sites and the secret without changing the approach',()=>{
  const path=northernRoad(95),before=path.district(2);
  for(const side of [-1,1,-1]){
    path.commitFork(5,side);
    const city=side<0?1:2;
    assert.equal(path.district(2),before);
    const end=path.district(5).route.span;
    assert.equal(path.district(end+1).label,path.cities[city].name);
    assert.equal(path.district(end+2).route.site,path.cities[city].sites[0]);
    assert.ok([10,11,12].some(i=>path.district(i).route.find===city));
  }
});
import {NightRace, OFFER_SECONDS} from '../src/game/nightRace.ts';

function nightDrive(side=-1,seed=95,speed=24){
  const road=northernRoad(seed),q=new NightRace();
  road.commitFork(5,side);
  let s=865;
  const player={speed,vz:-speed,fuel:8,disabled:false,crash:null,ignitionOff:false};
  const tick=(others=[],rail=null,chase=false)=>{
    player.x=road.lane(s,1);
    player.vz=-player.speed/road.stretch(s);
    q.step(road,road.district(Math.floor(s/120)),player,s,1/120,others,rail,chase);
    const prev=s;
    s-=player.vz/120;
    q.checkFinish(prev,s);
    assert.ok([q.speed,q.s,q.lane].every(Number.isFinite));
  };
  return {road,q,player,tick,pos:()=>s};
}

test('night challenge requires a real pass and a rear signal on the chosen route',()=>{
  for(const side of [1,-1])for(const speed of [12,25,48,62]){
    const {q,road,tick,pos}=nightDrive(side,95,speed);
    tick();
    assert.equal(q.phase,'passing');
    assert.ok(q.s<pos()-40);
    assert.equal(q.accept(),false);
    let blink=false;
    for(let i=0;i<1100 && q.phase!=='offer';i++){
      if(q.flashing && q.phase==='signal' && q.s>pos())blink=true;
      tick();
    }
    assert.ok(blink);
    assert.equal(q.phase,'offer');
    assert.ok(q.s>pos());
    assert.equal(q.city,side===1?'Рудный':'Ладожск');
    assert.equal(road.district(q.finish/120).label,q.city);
    assert.ok(q.accept());
    assert.equal(q.accept(),false);
  }
});

test('ignoring the button expires once without penalty or repeated calls',()=>{
  const {q,tick}=nightDrive();
  for(let i=0;i<1200&&q.phase!=='offer';i++)tick();
  assert.equal(q.phase,'offer');
  for(let i=0;i<=120*OFFER_SECONDS;i++)tick();
  assert.equal(q.phase,'leaving');
  assert.equal(q.accept(),false);
  for(let i=0;i<3600;i++)tick();
  assert.equal(q.phase,'idle');
  assert.equal(q.result,'');
});

test('real city finishes work for either winner, including close crossings',()=>{
  for(const speed of [18,55]){
    const {q,tick,player}=nightDrive();
    for(let i=0;i<1200&&q.phase!=='offer';i++)tick();
    assert.ok(q.accept());
    player.speed=speed;
    for(let i=0;i<12000&&!q.result;i++)tick();
    assert.equal(q.result,speed===55?'Победа':'Соперник финишировал первым');
  }
  const q=new NightRace();
  Object.assign(q,{phase:'race',finish:100,previous:99.9,s:100.04});
  q.checkFinish(99.5,100.1);
  assert.equal(q.result,'Соперник финишировал первым');
});

test('traffic, a closed crossing, recovery, breakdown and police are respected',()=>{
  const {q,tick,player,pos}=nightDrive();
  const obstacle={s:890,dir:-1,speed:14,hit:{x:0}};
  tick([obstacle]);tick([],null,true);
  assert.equal(q.phase,'idle');
  player.ignitionOff=true;tick();
  assert.equal(q.phase,'idle');
  player.ignitionOff=false;
  for(let i=0;i<1200&&q.phase!=='offer';i++)tick();
  assert.ok(q.accept());
  const rail={station:q.s+16,avoid:true,blocked:true};
  for(let i=0;i<180;i++)tick([],rail);
  assert.ok(q.s<=rail.station-9+.001);
  tick([{s:pos()+10,active:true,hit:{x:1000}}]);
  player.disabled=true;tick();
  assert.equal(q.phase,'leaving');
  q.reset();
  assert.equal(q.phase,'idle');
  assert.equal(q.result,'');
});

test('rival clears the oncoming lane after signalling and can pass the player again',()=>{
  const {q,tick,pos,player}=nightDrive();
  for(let i=0;i<1200&&q.phase!=='offer';i++)tick();
  assert.ok(q.accept());
  for(let i=0;i<155;i++)tick([{dir:-1,s:q.s+119-i*.34,speed:14,hit:{x:0}}]);
  assert.equal(q.lane,1);
  q.s=pos()-32;
  player.speed=19;
  for(let i=0;i<150;i++)tick();
  assert.equal(q.lane,-1);
});

test('tow and map use the nearest actual pump, reserve routing keeps looking forward',()=>{
  for(const side of [-1,1]){
    const path=northernRoad(281);
    for(let i=0;i<145;i++)if(path.district(i).fork)path.commitFork(i,side);
    const stops=[];
    for(let i=0;i<145;i++)if(path.district(i).kind==='stop')stops.push(i);
    for(let x=-30;x<15000;x+=17){
      for(const offset of [34,79]){
        const dist=i=>Math.abs(i*120+offset-x);
        assert.equal(dist(path.closestStop(x,offset)),Math.min(...stops.map(dist)));
      }
      const idx=Math.floor(x/120);
      assert.ok(path.ensureGasStationAhead(idx)>idx);
    }
  }
});

test('short taps trim a line and sustained lock changes lanes without spinning on throttle',()=>{
  for(const vehicle of [0,1]){
    for(const direction of [-1,1]){
      function steer(frames){
        const {car,step}=drive(tuning.normalizeTuneState({vehicle}),.62);
        Object.assign(car,{vz:-110/3.6,gas:1,roadAssist:true});
        step(frames,{turn:direction,gas:1});
        step(192,{gas:1});
        assert.ok(Math.abs(car.angle)<.035 && Math.abs(car.yaw)<.02 && Math.abs(car.side)<.1);
        assert.ok(car.forward>28);
        return car.x*direction;
      }
      const trim=steer(18),change=steer(48);
      assert.ok(trim>.25 && trim<1);
      assert.ok(change>2.5 && change<4.5);
      steer(60);
    }
  }
});

test('steering helps through a forest S-bend with digital inputs at 150 ms intervals',()=>{
  const path=northernRoad(1995), start=12*120;
  for(const vehicle of [0,1]){
    const {car}=drive(tuning.normalizeTuneState({vehicle}));
    car.reset(path.center(start),-start,0);
    car.vz=-110/3.6;
    car.gas=.82;
    let turn=0;
    for(let i=0;i<800&&-car.z<start+120;i++){
      const s=-car.z, sf=path.surfaceInfo(car.x,s);
      car.surface=sf.kind;
      car.rutPull=sf.rutPull;
      car.roadSlope=path.slope(s);
      car.roadAssist=sf.kind!=='snow';
      if(i%18===0){
        const ahead=Math.max(8,-car.vz*.45);
        const delta=Math.atan((path.center(s+ahead)-car.x)/ahead)-car.angle;
        turn=Math.abs(delta)<.048?0:Math.sign(delta);
      }
      car.curveAhead=car.roadAssist&&turn&&s%120<112?path.slope(s+8):car.roadSlope;
      car.step({gas:.82,turn,hand:false,brake:0},(x,z,w)=>path.grip(x,-z,w),[]);
      const offset=Math.abs(car.x-path.center(-car.z))/path.stretch(-car.z);
      assert.ok(offset<path.roadHalf(-car.z)-1);
    }
    assert.ok(-car.z>=start+120);
  }
});

test('braking retains steering and a fork never pulls the car towards a preselected side',()=>{
  for(const vehicle of [0,1]){
    const trajectories=[];
    for(const roadSlope of [-.3,.3]){
      clock.value=0; // Keep the ABS pulse in phase for the comparison.
      const {car,step}=drive(tuning.normalizeTuneState({vehicle}),.58);
      Object.assign(car,{vz:-28,roadSlope,curveAhead:roadSlope,roadAssist:false});
      step(44,{turn:-1,brake:1});
      step(72,{brake:1});
      assert.ok(car.x<-.6 && car.forward<26 && car.forward>12 && Math.abs(car.angle)<.4);
      trajectories.push([car.x,car.z,car.yaw,car.angle]);
    }
    assert.deepEqual(trajectories[0],trajectories[1]);
  }
});

test('assist preserves speed, respects ice and leaves reverse and broken cars alone',()=>{
  const {car}=drive({});
  Object.assign(car,{vx:-4,vz:-24,yaw:.55});
  car.rig.front=car.rig.rear=.63;
  handling.assistCorner(car,1,false,1/120);
  assert.ok(Math.abs(Math.hypot(car.vx,car.vz)-Math.hypot(4,24))<1e-10);
  for(const state of [{vz:24},{vz:-24,disabled:true},{vz:-24,hand:1},{vz:-24,hit:3}]){
    const {car}=drive({});
    Object.assign(car,{vx:-4,yaw:.55,...state});
    handling.assistCorner(car,1,false,1/120);
    assert.deepEqual([car.vx,car.vz,car.yaw],[-4,state.vz,.55]);
  }
  const corner=mu=>{
    const {car,step}=drive({},mu);
    car.vz=-28;
    step(84,{turn:1,gas:1});
    return car.x;
  };
  assert.ok(corner(.71)>corner(.25)*1.25);
});

test('parked cars can pull away in snow in either gear without rocking',()=>{
  for(const vehicle of [0,1]) for(const dir of [-1,1]) for(const tires of [0,1,2,3]){
    const {car}=drive(tuning.normalizeTuneState({vehicle,tires}));
    Object.assign(car,{wear:.30,surface:'snow',temp:80,ignitionOff:false});
    const snow=(x,z,w)=>{w.kind='snow';return .37*.83};
    const controls={gas:+(dir===1),brake:+(dir===-1),turn:0,hand:false};
    for(let i=0;i<480;i++)car.step({...controls,gas:0,brake:0},snow,[]);
    assert.equal(car.speed,0);
    for(let i=0;i<360;i++)car.step(controls,snow,[]);
    assert.ok(-car.z*dir>3 && car.forward*dir>1.7,JSON.stringify({vehicle,dir,tires,z:car.z}));
  }
});

test('both cars steer off either snowy shoulder beside a guardrail under steady throttle',()=>{
  const path=northernRoad(1995),start=8*120+40;
  path.commitFork(5,-1);
  const x=path.center(start),half=path.roadHalf(start);
  for(const vehicle of [0,1]) for(const side of [-1,1]){
    const {car}=drive(tuning.normalizeTuneState({vehicle}));
    car.reset(x+side*(half+1.30),-start,0);
    Object.assign(car,{wear:.30,temp:80,ignitionOff:false});
    const rail={x:x+side*(half+2.35),z:-start,w:.15,h:20,s:0,c:1,bound:24};
    const grip=(x,z,w)=>path.grip(x,-z,w)*.8;
    for(let i=-480;i<420;i++){
      const sf=path.surfaceInfo(car.x,-car.z);
      car.surface=sf.kind;
      car.roadAssist=sf.kind!=='snow';
      if(i===0)assert.equal(car.surface,'snow');
      car.step({gas:+(i>=0),brake:0,hand:false,turn:i>=0?-side:0},grip,[rail]);
      if(Math.abs(car.x-x)<half-1)break;
    }
    assert.ok(!car.disabled && !car.crash && Math.abs(car.x-x)<half-1);
  }
});

test('snow still slows coasting cars and cannot move a car with its engine off',()=>{
  const coast=kind=>{
    const {car}=drive({});
    Object.assign(car,{surface:kind,ignitionOff:true});
    const sample=(x,z,w)=>{w.kind=kind;return kind==='snow'?.37:.62};
    const controls={gas:1,brake:0,turn:0,hand:false};
    for(let i=0;i<240;i++)car.step(controls,sample,[]);
    assert.equal(car.speed,0);
    car.vz=-20;
    for(let i=0;i<120;i++)car.step(controls,sample,[]);
    return car.speed;
  };
  assert.ok(coast('snow')<coast('asphalt')-1);
});

test('partial pedal and full steering clear either snowy rail in forward and reverse',()=>{
  const path=northernRoad(1995),start=1000;
  path.commitFork(5,-1);
  const x=path.center(start),half=path.roadHalf(start);
  const grip=(x,z,w)=>path.grip(x,-z,w)*.8;
  for(const vehicle of [0,1]) for(const side of [-1,1]) for(const dir of [-1,1]){
    const {car}=drive(tuning.normalizeTuneState({vehicle}));
    car.reset(x+side*(half+1.3),-start,0);
    Object.assign(car,{wear:.3,temp:80});
    const rail={x:x+side*(half+2.35),z:-start,w:.15,h:40,s:0,c:1,bound:44};
    const input={gas:dir>0?.4:0,brake:dir<0?.4:0,turn:-side,hand:false};
    for(let i=0;i<780 && Math.abs(car.x-x)>half-1;i++){
      car.surface=path.surfaceInfo(car.x,-car.z).kind;
      car.step(input,grip,[rail]);
      assert.ok(car.shoulderStall<1.5);
    }
    assert.ok(Math.abs(car.x-x)<=half-1 && car.forward*dir>0 && !car.disabled,
      JSON.stringify({vehicle,side,dir,x:car.x}));
  }
});

test('touch recovery waits for a failed pull-away, survives release and clears on reset or exit',()=>{
  const {car}=drive({});
  const sample=(x,z,w)=>{w.kind=z<0?'snow':'asphalt';return w.kind==='snow'?.37:.62};
  const rail={x:0,z:-2.51,w:10,h:.15,s:0,c:1,bound:12};
  function hold(frames,gas,hand=false){
    for(let i=0;i<frames;i++)car.step({gas,turn:0,brake:0,hand},sample,[rail]);
  }
  car.surface='asphalt'; // Only the front wheels are over the edge.
  hold(300,0);
  hold(300,1,true);
  hold(100,1);
  assert.ok(car.shoulderStall<1.5);
  hold(120,1);
  hold(240,0);
  assert.ok(car.shoulderStall>=1.5 && car.speed<.1);
  car.reset(0,0,0);
  assert.equal(car.shoulderStall,0);
  hold(240,1);
  assert.ok(car.shoulderStall>=1.5);
  car.vz=2;
  hold(1,0);
  assert.equal(car.shoulderStall,0);
});

function winterTestScene(options){
  const uniforms={snowFall:{value:0},storm:{value:0},driftWind:{value:{x:0,y:0}},
    flurry:{value:0},winter:{value:{set(x,y,z,w){Object.assign(this,{x,y,z,w})}}}};
  return {advance:createWinterFronts(options,uniforms,()=>.96),uniforms};
}

test('a fixed blizzard persists through dry intervals but visibility varies with gusts',()=>{
  const options={weatherMode:'blizzard',snowFreq:0,snowAmt:100};
  const {advance,uniforms}=winterTestScene(options);
  let min=1,max=0;
  for(let j=0;j<1250;j++){
    assert.ok(advance(.1,.5,.1*j)>1);
    const storm=advance.state.storm;
    assert.equal(uniforms.storm.value,storm);
    assert.ok(storm>.5 && storm<=1);
    min=Math.min(min,storm);
    max=Math.max(max,storm);
  }
  assert.ok(max-min>.25);
  options.snowAmt=0;
  assert.equal(advance(0,.5,125),0);
  assert.equal(uniforms.storm.value,0);
  assert.equal(uniforms.winter.value.y,0);
  options.snowAmt=100;
  advance(.1,.5,125);
  advance.reset();
  assert.equal(uniforms.storm.value,0);
});

test('weather overrides keep fog separate from snow and preserve the auto schedule',()=>{
  const options={weatherMode:'auto',snowFreq:45};
  const {advance,uniforms}=winterTestScene(options);
  const control=winterTestScene({...options});
  for(let i=0;i<180;i++){
    advance(.1,.5,i*.1);
    control.advance(.1,.5,i*.1);
  }
  for(const mode of ['blizzard','snow','light','fog','clear']){
    options.weatherMode=mode;
    const amount=advance(.1,.5,20);
    assert.equal(amount>0,['blizzard','snow','light'].includes(mode));
    assert.equal(uniforms.storm.value>0,mode==='blizzard');
    if(mode==='fog')assert.ok(uniforms.flurry.value>.9);
    if(mode==='clear')assert.ok(uniforms.flurry.value<.1);
    for(let i=0;i<210;i++)advance(.1,.5,20+i*.1);
  }
  options.weatherMode='auto';
  for(let j=0;j<580;j++){
    assert.equal(advance(.1,.5,126+j*.1),control.advance(.1,.5,126+j*.1));
    assert.equal(advance.state.label,control.advance.state.label);
    assert.equal(uniforms.flurry.value,control.uniforms.flurry.value);
  }
});
