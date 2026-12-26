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
    for(const [model,speed] of [[1,40],[0,15],[2,50],[1,46]]){
      if(speed===46){
        await tap("#pause");await tap("#toShop");await tap('[data-vehicle="1"]');await tap("#leave");
        await page.waitForFunction(()=>window.__D95_DEBUG__.car.tune.vehicle===1);
        assert.equal(await page.evaluate(()=>window.__D95_W140_STATUS__?.stock),true);
      }
      const before=await page.evaluate(([model,speed])=>{
        const d=window.__D95_DEBUG__,road=d.getHighway(), car=d.car,other=road.drivers[0];
        for(let i=0;i<6;i++){other.swap();if(other.model===model)break}
        const pos=road.originS-car.z;
        const angle=Math.atan(road.path.slope(pos));
        other.s=pos+8;other.speed=17;other.stop=0;
        car.reset(road.path.lane(pos,-1),car.z,angle);
        car.ignitionOff=false;car.rpm=2400;car.vx=speed*Math.sin(angle);car.vz=-speed*Math.cos(angle);
        return [other.model,road.trip,d.uniforms.clock.value];
      },[model,speed]);
      console.log('Collision setup',before);
      await page.waitForFunction(()=>window.__D95_DEBUG__.car.disabled);
      await page.waitForFunction(clock=>window.__D95_DEBUG__.uniforms.clock.value>clock+.15,await page.evaluate(()=>window.__D95_DEBUG__.uniforms.clock.value));
      const state=await page.evaluate(()=>{
        const d=window.__D95_DEBUG__,road=d.getHighway(),c=d.car;
        return {speed:c.speed,disabled:c.disabled,wear:c.wear,split:c.damage.split,clock:d.uniforms.clock.value,trip:road.trip,traffic:road.drivers[0].damage?.wear};
      });
      console.log('Impact state',state);
      await page.screenshot({path:'screenshots/impact'+model+'.jpg'});
      assert.ok(state.traffic>0&&state.disabled);
      if(speed>=40)assert.ok(state.split);
      assert.deepEqual(errors,[]);
      await tap('#pause');
      await tap('#quickRepair');
      await page.waitForFunction(clock=>window.__D95_DEBUG__.uniforms.clock.value>clock+.11,state.clock);
      const after=await page.evaluate(()=>{
        const d=window.__D95_DEBUG__,c=d.car;
        return {disabled:c.disabled,wear:c.wear,clock:d.uniforms.clock.value,trip:d.getHighway().trip,fuel:c.fuel,off:c.ignitionOff};
      });
      console.log('Repair state',after);
      assert.deepEqual(errors,[]);
      assert.ok(!after.disabled&&after.wear===0&&after.trip>=state.trip-.01&&after.clock>state.clock);
      if(after.off){await tap('#startBtn');await page.waitForFunction(()=>!window.__D95_DEBUG__.car.ignitionOff)}
      const rect=await page.locator('#touch [data-code=KeyW]').boundingBox();
      const client=await page.context().newCDPSession(page);
      await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:rect.x+rect.width/2,y:rect.y+rect.height/2}]});
      await page.waitForFunction(()=>window.__D95_DEBUG__.car.speed>1);
      await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await client.detach();
      await page.waitForFunction(()=>document.getElementById('notice').hidden);
      assert.deepEqual(errors,[]);
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
