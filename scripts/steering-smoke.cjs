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
    // Start from the actual parking spot with the default one-finger input.
    await tap('#startBtn');
    await page.waitForFunction(()=>!window.__D95_DEBUG__.car.ignitionOff);
    const startPose=await page.evaluate(()=>{
      const d=window.__D95_DEBUG__;
      return {x:d.car.x,z:d.car.z,frame:d.renderer.info.render.frame};
    });
    const touch=await page.context().newCDPSession(page);
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:195,y:480,id:1}]});
    await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:195,y:340,id:1}]});
    await page.waitForFunction(start=>{
      const d=window.__D95_DEBUG__;
      return Math.hypot(d.car.x-start.x,d.car.z-start.z)>2 && d.renderer.info.render.frame>start.frame+12;
    },startPose,{timeout:60000});
    await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await touch.detach();
    assert.deepEqual(errors,[]);
    console.log('Start from rest and one-finger acceleration passed');
    await tap('#pause');
    await tap('#graphics');
    if(await page.locator('body.one-finger').count())await tap('#oneFinger');
    await tap('#settingsTabs [data-tab="snow"]');
    await page.selectOption('#weatherMode','blizzard');
    assert.ok(await page.evaluate(()=>window.__D95_DEBUG__.uniforms.storm.value>.5));
    assert.ok(await page.locator('#snowFreq').isHidden());
    assert.ok(await page.locator('#snowAmt').isVisible());
    await page.selectOption('#weatherMode','fog');
    assert.ok(await page.evaluate(()=>{
      const u=window.__D95_DEBUG__.uniforms;
      return u.storm.value===0 && u.flurry.value>.8;
    }));
    assert.ok(await page.locator('#snowAmt').isHidden());
    await page.selectOption('#weatherMode','auto');
    assert.ok(await page.locator('#snowFreq').isVisible());
    await tap('#back');
    await page.evaluate(()=>{const d=window.__D95_DEBUG__;if(!d.getHighway())d.switchRoad();d.setPaused(false)});
    await page.waitForFunction(()=>window.__D95_DEBUG__.getHighway().drivers.every(
      driver=>driver.models.every(model=>model.glbState?.mounted)
    ),null,{timeout:45000});
    const client=await page.context().newCDPSession(page);
    const point=async(code,id)=>{
      const r=await page.locator('#touch [data-code='+code+']').boundingBox();
      return {x:r.x+r.width/2,y:r.y+r.height/2,id};
    };
    for(const side of [1,-1]){
      const gas=await point('KeyW',1),turn=await point(side===1?'KeyD':'KeyA',2);
      await page.evaluate(()=>{
        const d=window.__D95_DEBUG__,road=d.getHighway(),c=d.car;
        c.reset(road.path.center(32),road.originS-32,0);
        c.vz=-110/3.6;
        c.ignitionOff=false;
        c.gas=1;
      });
      await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[gas,turn]});
      await page.waitForFunction(sign=>window.__D95_DEBUG__.car.rig.turn*sign>.27,side);
      await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await page.waitForFunction(()=>{
        const c=window.__D95_DEBUG__.car;
        return !c.rig.turn && !c.rig.alignTime && Math.abs(c.yaw)<.06;
      });
      const state=await page.evaluate(()=>{
        const c=window.__D95_DEBUG__.car;
        return {x:c.x,yaw:c.yaw,angle:c.angle,side:c.side,disabled:c.disabled};
      });
      console.log('Touch turn',side,state);
      assert.ok(state.x*side>0 && !state.disabled && Math.abs(state.side)<.5);
    }
    // Reproduce a full stop on the shoulder with 70% body health.
    const start=await page.evaluate(()=>{
      const d=window.__D95_DEBUG__,road=d.getHighway(),c=d.car,path=road.path;
      const side=-path.district(0).stopSide,s=38;
      c.reset(path.center(s)+side*(path.roadHalf(s)+1.28),road.originS-s,0);
      Object.assign(c,{wear:.30,temp:80,ignitionOff:false});
      const idle={gas:0,turn:0,brake:0,hand:false};
      for(let i=0;i<480;i++)road.step(c,idle,1/120);
      return {surface:c.surface,speed:c.speed,side};
    });
    console.log('Snow start',start);
    assert.ok(start.surface==='snow' && start.speed<.1);
    const gas=await point('KeyW',1),inward=await point(start.side===1?'KeyA':'KeyD',2);
    await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[gas,inward]});
    await page.waitForFunction(()=>{
      const d=window.__D95_DEBUG__,r=d.getHighway(),c=d.car,s=r.originS-c.z;
      return c.surface!=='snow' && Math.abs(c.x-r.path.center(s))<r.path.roadHalf(s)-.6;
    },null,{timeout:60000});
    const result=await page.evaluate(()=>{
      const c=window.__D95_DEBUG__.car;
      return {surface:c.surface,speed:c.speed*3.6,disabled:c.disabled,crash:!!c.crash};
    });
    await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    console.log('Snow exit',result);
    assert.ok(result.speed>4 && !result.disabled && !result.crash);
    // Pin the nose against the barrier, release the pedal, then recover with one tap.
    const jam=await page.evaluate(()=>{
      const d=window.__D95_DEBUG__,r=d.getHighway(),c=d.car,s=38;
      const side=-r.path.district(0).stopSide;
      // Isolate the recovery timer from passing traffic hitting the rear of the car.
      for(const driver of r.drivers)driver.s=s-driver.dir*100;
      c.reset(r.path.center(s)+side*(r.path.roadHalf(s)-.2),r.originS-s,side*Math.PI/2);
      c.wear=.30;
      const input={gas:1,brake:0,turn:0,hand:false};
      for(let i=0;i<200;i++)r.step(c,input,1/120);
      input.gas=0;
      for(let i=0;i<24;i++)r.step(c,input,1/120);
      return {wear:c.wear,trip:r.trip,stall:c.shoulderStall};
    });
    console.log('Blocked on shoulder',jam);
    assert.ok(jam.stall>=1.5);
    await tap('#rescue');
    const recovered=await page.evaluate(()=>{
      const d=window.__D95_DEBUG__,r=d.getHighway(),c=d.car,s=r.originS-c.z;
      return {wear:c.wear,trip:r.trip,stall:c.shoulderStall,
        onRoad:Math.abs(c.x-r.path.center(s))<r.path.roadHalf(s)-.6,
        hidden:document.getElementById('rescue').hidden};
    });
    console.log('Touch recovery',jam,recovered);
    assert.ok(recovered.onRoad && recovered.hidden && recovered.stall===0);
    assert.equal(recovered.wear,jam.wear);
    assert.ok(Math.abs(recovered.trip-jam.trip)<1);
    await client.detach();
    await page.screenshot({path:'screenshots/steering.jpg'});
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
