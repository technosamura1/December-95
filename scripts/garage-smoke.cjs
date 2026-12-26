// Run against a disposable browser profile and the locally served Pages build.
const {chromium} = require('playwright-core');
const assert = require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:[
    '--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist'
  ]});
  try{
    const errors=[];
    const page=await browser.newPage({viewport:{width:891,height:412},isMobile:true,hasTouch:true});
    page.setDefaultTimeout(45000);
    page.on('pageerror',e=>{console.log('Game error',e.message);errors.push(e.message)});
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    page.on('console',m=>{if(m.type()==='error'||/fallback:/.test(m.text())){console.log('Game error',m.text().slice(0,180));errors.push(m.text().slice(0,180))}});
    await page.goto('http://127.0.0.1:8722/December-95/');
    await page.waitForFunction(()=>window.__D95_E34_STATUS__?.glbActive&&window.__D95_DESTRUCT_STATS__?.stockTexturesReady);
    const tap=selector=>page.locator(selector).tap();
    await tap('#pause');
    await tap('#toShop');
    await page.waitForSelector('#shop:not([hidden])');
    const layout=async (width,height,view)=>{
      await page.setViewportSize({width,height});
      await page.waitForFunction(()=>innerWidth===document.documentElement.clientWidth);
      const rect=await page.evaluate(()=>{
        const box=sel=>document.querySelector(sel).getBoundingClientRect();
        const panel=box('#custom'), bar=box('#camBar'), list=box('.tuneScroll'), exit=box('#leave');
        return {list:list.height,exit:exit.bottom,overflow:document.querySelector('#custom').scrollWidth-panel.width,
          title:box('#shopTitle').bottom,bar:bar.top,visible:bar.bottom<=panel.top+1||bar.right<=panel.left+1};
      });
      console.log(view,width,height,JSON.stringify(rect));
      // Let the garage camera settle and the first frame render after a resize.
      await page.waitForTimeout(1050);
      const shot=await page.screenshot({path:'screenshots/'+view+'.jpg',quality:89});
      const contrast=await page.evaluate(async b64=>{
        const bitmap=await createImageBitmap(await (await fetch('data:image/jpeg;base64,'+b64)).blob());
        const canvas=document.createElement('canvas');
        canvas.width=80;canvas.height=48;
        const ctx=canvas.getContext('2d');
        const area=document.querySelector('#turntable').getBoundingClientRect();
        ctx.drawImage(bitmap,area.left,area.top+area.height*.28,area.width,area.height*.44,0,0,80,48);
        const pixels=ctx.getImageData(0,0,80,48).data;
        let lo=255,hi=0;
        for(let i=0;i<pixels.length;i+=4){
          const peak=Math.max(pixels[i],pixels[i+1],pixels[i+2]);
          lo=Math.min(lo,peak);hi=Math.max(hi,peak);
        }
        return hi-lo;
      },shot.toString('base64'));
      assert.ok(contrast>40,view+' garage scene missing');
      assert.ok(rect.list>60&&rect.exit<=height+1&&rect.overflow<3&&rect.visible&&rect.title<rect.bar);
    };
    assert.equal(await page.locator('#tuneTabs button').count(),7);
    assert.equal(await page.locator('#shop [data-preset]').count(),0);
    await tap('[data-vehicle="1"]');
    await page.waitForFunction(()=>window.__D95_W140_STATUS__?.ready);
    assert.equal(await page.evaluate(()=>window.__D95_W140_STATUS__.stock),true);
    assert.equal(await page.textContent('#hpBadge'),'394 л.с.');
    assert.equal(await page.textContent('#spdBadge'),'250 км/ч');
    await layout(1366,768,'s600');
    await tap('[data-tab=paint]');
    await tap('[aria-label="Кожа салона назад"]');
    await tap('[aria-label="Байкальский лёд"]');
    await tap('[data-cam=side]');
    await layout(1366,768,'stock-side');
    await tap('[data-cam=photo]');
    await layout(1366,768,'ice');
    await tap('#undoTune');
    await tap('[data-tab=paint]');
    await tap('[aria-label="Кожа салона назад"]');
    await tap('[data-tab=body]');
    await tap('[data-cam=front]');
    await layout(891,412,'grille');
    await tap('[data-cam=rear]');
    await layout(891,412,'v12rear');
    await tap('#btnToggleTrunk');
    await layout(891,412,'stock-boot');
    await tap('#btnToggleTrunk');
    await tap('[data-tab=wheels]');
    await layout(891,412,'mono');
    await tap('[aria-label="Модель дисков назад"]');
    await tap('[data-tab=perf]');
    await tap('[aria-label="Двигатель назад"]');
    assert.equal(await page.textContent('#hpBadge'),'610 л.с.');
    await tap('[data-tab=body]');
    await tap('#btnToggleHood');
    await layout(891,412,'v12hood');
    await tap('#btnToggleHood');
    await page.evaluate(()=>{
      for(const row of document.querySelectorAll('#parts .partRow')) {
        row.querySelector('button').click();
        if(row.querySelector('span').dataset.count!=='10 / 10')throw Error(row.textContent);
      }
    });
    await tap('[data-cam=photo]');
    await layout(412,891,'v12kit');
    await tap('[data-vehicle="0"]');
    await layout(891,412,'body');
    await tap('[data-tab=perf]');
    await tap('[aria-label="Двигатель вперёд"]');
    assert.equal(await page.textContent('#hpBadge'),'380 л.с.');
    await tap('#undoTune');
    assert.equal(await page.textContent('#hpBadge'),'315 л.с.');
    await tap('[data-tab=paint]');
    assert.equal(await page.locator('#swatches button').count(),36);
    await tap('[aria-label="Байкальский лёд"]');
    await layout(412,891,'paint');
    await tap('[aria-label="Покрытие лака назад"]');
    await tap('[aria-label="Покрытие лака вперёд"]');
    await tap('[data-tab=body]');
    await page.evaluate(()=>{
      for(const row of document.querySelectorAll('#parts .partRow')){
        row.querySelector('button').click();
        if(row.querySelector('span').dataset.count!=='10 / 10')throw Error(row.textContent);
      }
    });
    await tap('[data-cam=photo]');
    await layout(740,360,'skis');
    await tap('[aria-label="Передний бампер назад"]');
    await tap('[aria-label="Передний бампер назад"]');
    await tap('[data-cam=front]');
    await layout(891,412,'rally');
    await tap('[data-tab=vinyl]');
    await tap('[aria-label="Раскраска кузова назад"]');
    await tap('[aria-label="Цвет винила назад"]');
    await layout(1366,768,'ridge');
    await tap('[data-tab=wheels]');
    await tap('[aria-label="Модель дисков назад"]');
    await layout(891,412,'wheel');
    await tap('[data-tab=neon]');
    await tap('[aria-label="Задние фонари назад"]');
    await layout(891,412,'rear');
    await tap('[data-tab=body]');
    await tap('#btnToggleTrunk');
    await layout(740,360,'trunk');
    await tap('#leave');
    await page.waitForSelector('#shop[hidden]',{state:'attached'});
    await tap('#pause');
    assert.equal(await page.textContent('#mStatModel'),'BMW M5 E34');
    await tap('#toShop');
    assert.equal(await page.textContent('#part-frontBumper'),'Ралли · 4 фары');
    assert.equal(await page.textContent('#part-exhaust'),'Трио Титан');
    await tap('[data-tab=paint]');
    assert.equal(await page.getAttribute('[aria-label="Байкальский лёд"]','aria-pressed'),'true');
    await tap('[data-vehicle="1"]');
    assert.equal(await page.textContent('#hpBadge'),'630 л.с.');
    await tap('#leave');
    await page.reload();
    await page.waitForFunction(()=>window.__D95_W140_STATUS__?.ready&&window.__D95_DEBUG__?.car);
    assert.equal(await page.evaluate(()=>window.__D95_W140_STATUS__.stock),true);
    assert.deepEqual(await page.evaluate(()=>{const t=window.__D95_DEBUG__.car.tune;return [t.vehicle,t.engine,t.rims,t.grille,t.paint,t.leather]}),[1,5,9,9,0,9]);
    await tap('#pause');
    await tap('#toShop');
    await tap('[data-vehicle="0"]');
    await tap('[data-tab=paint]');
    assert.equal(await page.getAttribute('[aria-label="Байкальский лёд"]','aria-pressed'),'true');
    console.log('Garage round trip',JSON.stringify(errors));
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
