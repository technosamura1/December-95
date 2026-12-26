const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist']});
  try{
    const page=await browser.newPage({viewport:{width:395,height:748},isMobile:true,hasTouch:true});
    const errors=[];
    page.on('pageerror',e=>{console.log('Collision error',e.stack);errors.push(e.message)});
    page.on('console',m=>{if(m.type()==='error'){console.log('Game error',m.text().slice(0,300));errors.push(m.text())}});
    page.setDefaultTimeout(28000);
    const tap=sel=>page.locator(sel).tap();
    await page.goto('http://127.0.0.1:8722/December-95/');
    await page.waitForFunction(()=>window.__D95_E34_STATUS__?.glbActive&&window.__D95_DESTRUCT_STATS__?.stockTexturesReady,null,{timeout:45000});
    await tap('#pause');
    if(await page.locator('body.one-finger').count()){await tap('#graphics');await tap('#oneFinger');await tap('#back')}
    await page.evaluate(()=>{const d=window.__D95_DEBUG__;if(!d.getHighway())d.switchRoad();d.setPaused(false)});
    await page.waitForFunction(()=>window.__D95_DEBUG__.getHighway().drivers[0].models[0].glbState?.mounted);
    for(const type of ['works','town','rest','forest']){
      const stamp=await page.evaluate(type=>{
        const d=window.__D95_DEBUG__,road=d.getHighway(),p=road.path,c=d.car;
        if(type==="town")Object.defineProperty(d.uniforms.sunset,"value",{get(){return 0},set(){},configurable:true});
        for(let i=1;i<320;i++){
          const info=p.district(i);
          if(type==='rest'&&info.stopSide!==-1)continue; if(info.kind!==type||type==='rest'&&p.random(i*1039+570+61151)>=.58)continue;
          const s=i*120+({works:12,town:27,rest:67,forest:25})[type];
          c.reset(type==='rest'?info.anchorStart+info.stopSide*11.4:p.lane(s,1),road.originS-s,Math.atan(p.slope(s)));
          c.vz=-6;c.ignitionOff=false;c.rpm=1200;document.getElementById('notice').hidden=true;
          return d.uniforms.clock.value;
        }
        throw Error('missing '+type)
      },type);
      await page.waitForFunction(t=>window.__D95_DEBUG__.uniforms.clock.value>t+.23,stamp);
      console.log(type,await page.evaluate(()=>window.__D95_DEBUG__.car.rig.wheels.map(w=>[w.kind,w.travel])));
      await page.screenshot({path:'screenshots/'+type+'.jpg'});
      assert.deepEqual(errors,[]);
    }
    const before=await page.evaluate(()=>{
      const d=window.__D95_DEBUG__;d.car.impact(26,0,1,1.42,.8);
      return d.uniforms.clock.value
    });
    await page.waitForFunction(t=>window.__D95_DEBUG__.uniforms.clock.value>t+.31,before);
    assert.ok(await page.evaluate(()=>window.__D95_DEBUG__.car.damage.lost[2]));
    await page.screenshot({path:'screenshots/tire.jpg'});
    await tap('#pause');await tap('#quickRepair');
    await page.waitForFunction(()=>!window.__D95_DEBUG__.car.damage.lost.some(Boolean));
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
