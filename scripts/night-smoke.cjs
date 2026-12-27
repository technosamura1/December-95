const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');

(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist']});
 try{
  const page=await browser.newPage({viewport:{width:395,height:748},isMobile:true,hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,200))}});
  page.setDefaultTimeout(18000);
  const snap=async label=>{await page.screenshot({path:'screenshots/'+label+'.jpg'});assert.deepEqual(errors,[])};
  const tap=sel=>page.locator(sel).tap();
  const phase=()=>page.evaluate(()=>window.__D95_DEBUG__.getHighway().nightRace.phase);
  await page.goto('http://127.0.0.1:8722/December-95/');
  await page.waitForFunction(()=>window.__D95_DEBUG__?.getHighway()?.drivers[0].models[1].glbState?.mounted);
  await page.evaluate(()=>{
    const d=window.__D95_DEBUG__,road=d.getHighway(),p=road.path,c=d.car,q=road.nightRace;
    p.commitFork(5,-1);
    // The test jumps from the spawn point to the open road within the same frame.
    document.getElementById('notice').hidden=true;
    road.dps.coolUntil=road.kdm.nextSpawn=road.hazard.nextSpawn=1e6;
    road.drivers[0].s=1350;road.drivers[1].s=550;
    const set=(s,v)=>{
      const a=Math.atan(p.slope(s));
      c.reset(p.lane(s,1),road.originS-s,a);
      Object.assign(c,{speed:v,forward:v,vz:-v*Math.cos(a),vx:v*Math.sin(a),ignitionOff:false,rpm:2600});
    };
    const step=()=>road.step(c,{gas:.2,brake:0,turn:0,hand:false},1/120);
    let st=865,seenBehind=false,seenBlink=false;
    for(let i=0;i<1100&&q.phase!=='offer';i++){
      set(st,18);step();
      if(q.phase==='passing'&&q.s<st && !q.hit.off)seenBehind=true;
      if(q.flashing && q.s>st)seenBlink=true;
      st+=18/120/p.stretch(st);
    }
    if(!seenBehind||!seenBlink||q.phase!=='offer'||q.city!=='Ладожск')throw Error('pass failed '+JSON.stringify([q.phase,q.city,seenBehind,seenBlink,q.s,st]));
    window.finishTest=()=>{set(q.finish-.06,28);step();return q.result};
  });
  await page.waitForSelector('#raceStart',{state:'visible'});
  await tap('#bet');assert.equal(await page.evaluate(()=>window.__D95_DEBUG__.getHighway().nightRace.stake),50000);
  await snap('offer');
  await tap('#pause');await page.waitForSelector('#duel',{state:'hidden'});
  await page.setViewportSize({width:820,height:390});
  await tap('#go');await page.waitForSelector('#raceStart',{state:'visible'});
  await snap('wide');
  // One finger on the road, another accepting the invitation.
  const touch=await page.context().newCDPSession(page);
  const pos=await page.locator('#raceStart').boundingBox();
  const finger={id:1,x:345,y:289};
  const move=(type,touchPoints)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints});
  await move('touchStart',[finger]);
  finger.y-=72;
  await move('touchMove',[finger]);
  await move('touchStart',[finger,{id:2,x:pos.x+pos.width/2,y:pos.y+pos.height/2}]);
  await move('touchEnd',[]);
  assert.equal(await phase(),'race');
  await snap('race');
  assert.equal(await page.evaluate(()=>window.finishTest()),'Победа');
  await page.waitForFunction(()=>document.querySelector('#raceCity').textContent==='Победа');
  await snap('win');
  assert.ok(await page.evaluate(()=>JSON.parse(localStorage['d95-career28']).towns['Ладожск'].wins===1));
  assert.equal(await page.locator('#raceStart').isVisible(),false);
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
