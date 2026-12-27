import test from 'node:test';
import assert from 'node:assert/strict';
import {Career, TEST_CASH, FUEL_PRICE} from './career.ts';
import {NightRace} from './nightRace.ts';

function session(){
  const data = new Map<string,string>();
  const store={getItem:(k:string)=>data.get(k)??null,setItem:(k:string,s:string)=>{data.set(k,s)}};
  return {store,c:new Career(store)};
}

test('test money can be added repeatedly without resetting reputation, even above signed 32-bit range',()=>{
  const {store,c}=session();
  assert.equal(c.data.cash,TEST_CASH);
  c.start('Невск',1,0);c.finish('win');
  const before=c.data.cash;
  c.grant();c.grant();
  const after=new Career(store);
  assert.equal(after.data.cash,before+2_000_000_000);
  assert.equal(after.rep,12);
  assert.equal(after.city('Невск').wins,1);
});

function offer(c:Career){
  const q=new NightRace(c);
  q.city='Рудный';q.rival=c.rival(q.city,.1);q.finish=500;q.phase='offer';
  return q;
}
test('stake is charged only on acceptance and the win is paid exactly once',()=>{
  const {c}=session(),q=offer(c);
  q.cycleStake();q.cycleStake();assert.equal(q.stake,250000);
  assert.equal(c.data.cash,TEST_CASH);
  assert.ok(q.accept());assert.equal(q.accept(),false);
  assert.equal(c.data.cash,TEST_CASH-250000);
  assert.equal(c.switchMode(),false);
  q.checkFinish(499.9,500.3);q.checkFinish(499.9,500.3);q.reset();
  assert.equal(c.data.cash,TEST_CASH+250000+q.rival.bonus);
  assert.equal(c.rep,q.rival.rep);
  assert.equal(c.data.ticket,null);
});

test('loss, withdrawal, draw and interrupted races account for stakes without duplicates',()=>{
  for(const outcome of ['loss','withdraw','draw','cancel'] as const){
    const {c,store}=session();
    c.start('Приморск',1,50000);c.finish(outcome);c.finish('win');
    assert.equal(c.data.cash,TEST_CASH-(['loss','cancel'].includes(outcome)?50000:0));
    assert.equal(c.rep,0);
    const q=offer(c);q.cycleStake();q.accept();
    const reload=new Career(store);
    assert.equal(reload.data.cash,c.data.cash);
    assert.equal(reload.data.ticket,null);
    assert.equal(reload.finish('win'),'');
  }
});
test('opponents become faster with regional wins and overall rank',()=>{
  const {c}=session();
  const initial=c.rival('Ладожск',.2);
  for(let i=0;i<2;i++){c.start('Ладожск',0,0);c.finish('win')}
  assert.ok(c.rival('Ладожск',.2).pace>initial.pace);
  assert.equal(c.city('Невск').wins,0);
  for(let i=0;i<8;i++){c.start('Рудный',2,0);c.finish('win')}
  assert.equal(c.rival('Невск',.1).tier,3);
  assert.equal(c.level,3);
});
test('preview is free, purchased parts are tied to the car, stored and reusable',()=>{
  const {store,c}=session();
  const old={vehicle:0,engine:2,rims:1,paint:0};
  c.register(old);
  const next={...old,engine:4,paint:9};
  const due=c.price(next);
  assert.ok(due>0);assert.equal(c.data.cash,TEST_CASH);
  assert.equal(c.price(old),0);
  assert.ok(c.checkout([next]));
  const reload=new Career(store);
  assert.equal(reload.data.cash,TEST_CASH-due);
  assert.equal(reload.price(next),0);assert.equal(reload.price(old),0);
  assert.ok(reload.price({...next,vehicle:1})>0);
});
test('fuel is paid by volume at different tick rates and limited to remaining cash',()=>{
  for(const frames of [1,30,120,600]){
    const {c}=session();
    for(let i=0;i<frames;i++)c.pump(17/frames);
    assert.equal(c.data.cash,TEST_CASH-17*FUEL_PRICE);
    c.data.cash=500;
    assert.ok(Math.abs(c.pump(6)-.25)<.00001);
    assert.equal(c.data.cash,0);assert.equal(c.pump(3),0);
    assert.equal(c.spend(1),false);assert.equal(c.start('Невск',0,50000),false);
    assert.equal(c.checkout([{vehicle:0,engine:5}]),false);
    assert.equal(c.data.cash,0);
  }
});
test('free mode separates builds and never changes the career wallet or reputation',()=>{
  const {c,store}=session();
  assert.ok(c.switchMode());
  const free=new Career(store);
  assert.ok(free.free);assert.notEqual(free.key('tune'),'tune');
  assert.equal(free.repairPrice(.8,true),0);assert.equal(free.pump(11),11);
  assert.ok(free.checkout([{vehicle:1,engine:5}]));
  const q=offer(free);q.cycleStake();assert.equal(q.stake,0);q.accept();q.checkFinish(499,501);
  assert.ok(free.switchMode());
  const after=new Career(store);
  assert.equal(after.data.cash,TEST_CASH);assert.equal(after.rep,0);
  assert.equal(after.key('tune'),'tune');
  assert.ok(after.price({vehicle:1,engine:5})>0);
});

test('old tab cannot restore an older wallet or replace purchased builds on pagehide',()=>{
  const {c,store}=session();
  const newer=new Career(store);
  newer.grant();
  let notices=0;
  c.onConflict=()=>notices++;
  assert.equal(c.save(),false);
  assert.equal(c.checkout([{vehicle:0,engine:4}]),false);
  assert.equal(c.start('Рудный',0,50_000),false);
  assert.equal(c.switchMode(),false);
  assert.equal(notices,1);
  assert.equal(new Career(store).data.cash,TEST_CASH+1_000_000_000);
});

test('both builds, the active car, number and prices survive a single transaction',()=>{
  const {c,store}=session();
  const a={vehicle:0,engine:3},b={vehicle:1,engine:4};
  const due=c.price(a)+c.price(b);
  assert.ok(c.checkout([a,b],1));
  assert.ok(c.setPlate({...b,plateNum:'В 555 ОР'}));
  const copy=new Career(store);
  assert.equal(copy.data.cash,TEST_CASH-due);
  assert.deepEqual(copy.garageValue('activeVehicle'),{id:1});
  assert.deepEqual(copy.garageValue('tune'),a);
  assert.deepEqual(copy.garageValue('tuneW140'),{...b,plateNum:'В 555 ОР'});
  assert.equal(copy.price(a)+copy.price(b),0);
  assert.ok(copy.switchMode());
  assert.equal(copy.garageValue('tune'),undefined);
});

test('quota failure rolls back cash, tickets, ownership and builds',()=>{
  const {c,store}=session();
  const next={vehicle:0,engine:4};
  const before=c.price(next);
  store.setItem=()=>{throw new Error('quota')};
  assert.equal(c.checkout([next]),false);
  assert.equal(c.saved,false);
  assert.equal(c.price(next),before);
  assert.equal(c.garageValue('tune'),undefined);
  assert.equal(c.spend(120000),false);
  assert.equal(c.grant(),false);
  assert.equal(c.start('Рудный',0,50000),false);
  assert.equal(c.data.ticket,null);
  assert.equal(c.data.cash,TEST_CASH);
});

test('unreadable saves are preserved and unchanged state avoids redundant writes',()=>{
  let writes=0,raw:string|null='{invalid';
  const store={getItem:()=>raw,setItem:(_k:string,v:string)=>{writes++;raw=v}};
  const damaged=new Career(store);
  assert.equal(damaged.saved,false);
  damaged.save();
  assert.equal(raw,'{invalid');
  raw=null;
  const fresh=new Career(store);
  fresh.save();fresh.save();
  assert.equal(writes,1);
});

test('interrupted zero-stake race recorded once without a phantom charge',()=>{
  const {c,store}=session();
  c.start('Невск',0,0);
  const resumed=new Career(store);
  assert.equal(resumed.city('Невск').losses,1);
  assert.equal(resumed.data.cash,TEST_CASH);
  assert.match(resumed.data.last,/Без ставки/);
  assert.equal(new Career(store).city('Невск').losses,1);
});
