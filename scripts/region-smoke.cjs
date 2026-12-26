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
    const snap=async label=>{await page.screenshot({path:'screenshots/'+label+'.jpg'});assert.deepEqual(errors,[])};
    await tap('#pause');await snap('pause');await tap('#regionMap');await snap('map');
    await tap('#regionBack');await tap('#go');
    const go=async site=>{
      const before=await page.evaluate(site=>{
        const d=window.__D95_DEBUG__,road=d.getHighway(),p=road.path,c=d.car;
        for(let i=1;i<136;i++){
          const info=p.district(i);
          if(info.fork)p.commitFork(i,-1);
          if(info.route?.site!==site)continue;
          c.reset(info.anchorStart+info.stopSide*12.2,road.originS-(i*120+51),0);
          c.ignitionOff=false;c.rpm=1000;
          document.getElementById('notice').hidden=true;
          document.getElementById('visitPlace').hidden=true;
          if(site==='wash')c.liveState.salt=.32;
          return d.uniforms.clock.value
        }
        throw Error('missing '+site)
      },site);
      await page.waitForFunction(t=>window.__D95_DEBUG__.uniforms.clock.value>t+.18,before);
      await page.waitForSelector('#visitPlace',{state:'visible'});
      console.log('At',site,await page.locator('#visitPlace').textContent());
      await snap(site);
      await tap('#visitPlace');await snap(site+'-panel');
    };
    await page.evaluate(()=>Object.defineProperty(window.__D95_DEBUG__.uniforms.sunset,"value",{get(){return 0},set(){},configurable:true}));
    for(const site of ['market','wash','barn','yard','power','body','wheels']){
      await go(site);
      await page.locator('#regionContents button').nth(site==='market'?1:0).tap();
      if(site==='wash')assert.equal(await page.evaluate(()=>window.__D95_DEBUG__.car.liveState.salt),0);
      else if(site==='barn')assert.ok(await page.evaluate(()=>Object.keys(JSON.parse(localStorage['d95-region26'])).some(x=>x.startsWith('find'))));
      else {
        await page.waitForSelector('#shop',{state:'visible'});
        if(site==='market')assert.equal(await page.evaluate(()=>window.__D95_DEBUG__.car.tune.vehicle),1);
        if(site==='yard')assert.equal(await page.evaluate(()=>window.__D95_DEBUG__.car.tune.rims),7);
        await tap('#leave');
      }
    }
    await page.keyboard.press('b');
    assert.equal(await page.locator('#stalks').isVisible(),true);await page.keyboard.press('b');
    await page.keyboard.press('n');await snap('found');await page.keyboard.press('Escape');
    await page.setViewportSize({width:820,height:390});
    await tap('#pause');await snap('wide-menu');await tap('#regionMap');await snap('wide-map');await tap('#regionBack');await tap('#go');
    for(const side of [1,-1]){
      await page.evaluate(side=>{
        const d=window.__D95_DEBUG__,road=d.getHighway(),p=road.path,c=d.car,k=5,u=37;
        c.reset(p.forkBranchX(k,u,side),road.originS-(k*120+u),side*.27);c.vz=-10;c.vx=side*3;c.ignitionOff=false;
      },side);
      await page.waitForFunction(side=>window.__D95_DEBUG__.getHighway().path.district(5).fork.chosen===side,side);
      const city=await page.evaluate(()=>window.__D95_DEBUG__.getHighway().path.district(21).label);
      console.log('Steered to',city);
      assert.equal(city,side===1?'Рудный':'Ладожск');
    }
    await page.reload();await page.waitForFunction(()=>window.__D95_DEBUG__?.getHighway());
    await page.keyboard.press('n');
    assert.match(await page.locator('#regionContents').innerText(),/Находки · 1 из 5/);
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
