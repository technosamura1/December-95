const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist']});
 try{
  const page=await browser.newPage({viewport:{width:395,height:748},isMobile:true,hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,200))}});
  page.setDefaultTimeout(25000);
  const snap=async label=>{await page.screenshot({path:'screenshots/'+label+'.jpg'});assert.deepEqual(errors,[])};
  const tap=async sel=>{console.log('Tap',sel);await page.locator(sel).tap({timeout:8000})};
  const ledger=()=>page.evaluate(()=>JSON.parse(localStorage['d95-career28']));
  const money=async()=> (await ledger()).cash;
  const ready=async()=>page.waitForFunction(()=>window.__D95_DEBUG__?.getHighway()&&window.__D95_E34_STATUS__?.glbActive);
  const swap=async()=>{
    await Promise.all([page.waitForEvent('load'),tap('#modeSwap')]);
    await ready();
  };
  await page.addInitScript(()=>{if(!localStorage['d95-tune'])localStorage.setItem('d95-tune',JSON.stringify({engine:2,paint:4}))});
  await page.goto('http://127.0.0.1:8722/December-95/');
  await ready();
  assert.equal(await money(),999999999);
  await tap('#pause');await snap('pause');await tap('#wallet');await snap('career');
  await tap('#testCash');assert.equal(await money(),1999999999);
  await tap('#back');await tap('#toShop');
  const paint=async()=>page.evaluate(()=>window.__D95_DEBUG__.car.tune.paint);
  assert.equal(await paint(),4);
  await tap('[data-tab="paint"]');await tap('#swatches button:nth-child(2)');
  assert.equal(await money(),1999999999);
  await snap('quote');await tap('#undoTune');
  assert.equal(await paint(),4);
  await tap('#swatches button:nth-child(2)');await tap('#leave');
  assert.equal(await money(),1999769999);
  await page.evaluate(()=>{window.__D95_DEBUG__.car.wear=.25});
  await tap('#pause');await snap('damage');await tap('#quickRepair');
  assert.equal(await money(),1999549999);
  await page.evaluate(()=>{
    const d=window.__D95_DEBUG__,road=d.getHighway(),c=d.car;
    const i=road.path.findNearestStop(1),info=road.path.district(i);
    c.reset(info.anchorStart+info.stopSide*9.8,road.originS-(120*i+34),0);
    Object.assign(c,{fuel:58,ignitionOff:true,rpm:0});
  });
  await page.waitForFunction(()=>window.__D95_DEBUG__.car.fuel===60);
  assert.equal(await money(),1999545999);
  await page.setViewportSize({width:820,height:390});
  await tap('#pause');await snap('wide');await tap('#wallet');await snap('wide-settings');
  await swap();assert.equal((await ledger()).mode,'free');
  await tap('#pause');await tap('#toShop');await tap('[data-tab="paint"]');
  await tap('#swatches button:nth-child(3)');await tap('#leave');assert.equal(await paint(),2);
  assert.equal(await money(),1999545999);
  await tap('#pause');await tap('#wallet');await swap();
  assert.equal((await ledger()).mode,'career');
  assert.equal(await paint(),1);assert.equal(await money(),1999545999);
  // A second car must not hide a pending purchase or make it impossible to cancel.
  await tap('#pause');await tap('#toShop');
  await tap('[data-tab="paint"]');await tap('#swatches button:nth-child(4)');
  await tap('[data-vehicle="1"]');
  assert.match(await page.textContent('#leave'),/BMW/);
  await snap('draft');
  await tap('#undoTune');await tap('[data-vehicle="0"]');
  assert.equal(await paint(),1);
  await tap('#leave');assert.equal(await money(),1999545999);
  // A newer save in the shared browser profile wins, including against a pagehide flush.
  await page.evaluate(()=>{
    const state=JSON.parse(localStorage['d95-career28']);
    state.cash+=200000;
    localStorage.setItem('d95-career28',JSON.stringify(state));
    window.dispatchEvent(new Event('pagehide'));
  });
  await page.waitForSelector('#careerConflict[open]');
  await snap('conflict');
  await Promise.all([page.waitForEvent('load'),tap('#loadLatest')]);
  await ready();
  assert.equal(await money(),1999745999);
  // Failed purchases must be reversible, and a full browser store must not trap the player.
  await tap('#pause');await tap('#toShop');
  await tap('[data-tab="paint"]');await tap('#swatches button:nth-child(4)');
  await page.evaluate(()=>{
    const write=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(key==='d95-career28')throw new DOMException('Full','QuotaExceededError');
      return write.call(this,key,value);
    };
  });
  await tap('#leave');
  assert.match(await page.textContent('#shopCash'),/Сбой записи/);
  assert.equal(await money(),1999745999);
  await tap('#undoTune');await tap('#leave');
  await page.waitForSelector('#shop[hidden]',{state:'attached'});
  assert.equal(await paint(),1);assert.equal(await money(),1999745999);
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
