const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist']});
  try{
    const page=await browser.newPage({viewport:{width:395,height:748},isMobile:true,hasTouch:true});
    const errors=[];
    page.on('pageerror',e=>{console.log('Screen error',e.stack);errors.push(e.message)});
    page.on('console',m=>{if(m.type()==='error'){console.log('Game error',m.text().slice(0,300));errors.push(m.text())}});
    page.setDefaultTimeout(28000);
    const tap=sel=>page.locator(sel).tap();
    await page.addInitScript(()=>{if(!localStorage['d95-graphics'])localStorage.setItem('d95-graphics',JSON.stringify({uiFont:'departure',volMaster:43}))});
    const ready=async()=>{
      await page.waitForFunction(()=>window.__D95_DEBUG__?.getHighway());
      const font=await page.evaluate(async()=>{
        const faces=await document.fonts.load('16px Tiny5','Декабрь 95');
        const saved=JSON.parse(localStorage['d95-graphics']);
        return [faces.length,saved.uiFont,saved.volMaster,window.__D95_DEBUG__.getUiFont(),getComputedStyle(document.getElementById('go')).fontFamily]
      });
      console.log('Tiny5',font);
      assert.ok(font[0]>=2&&font[1]==='tiny5'&&font[2]===43&&font[3]==='tiny5'&&font[4].includes('Tiny5'));
      assert.equal(await page.locator('#fontPicker').count(),0);
    };
    const screen=async on=>{
      await page.waitForFunction(on=>!!document.fullscreenElement===on&&['full','toggleFullMenu'].every(id=>document.getElementById(id).getAttribute('aria-pressed')===String(on)),on,{timeout:8000});
      console.log('fullscreen',on);
    };
    const snap=async label=>{await page.screenshot({path:'screenshots/'+label+'.jpg'});assert.deepEqual(errors,[])};
    await page.goto('http://127.0.0.1:8722/December-95/');
    await ready();
    for(const [w,h] of [[395,748],[820,390],[320,640]]){
      await page.setViewportSize({width:w,height:h});
      await snap('hud'+w);
      await tap('#pause');await snap('pause'+w);
      const rect=await page.locator('#toggleFullMenu').boundingBox();
      assert.ok(rect&&rect.x>=0&&rect.y>=0&&rect.x+rect.width<=w+1&&rect.y+rect.height<=h+1);
      await tap('#toggleFullMenu');await screen(true);
      await tap('#go');await tap('#full');await screen(false);
    }
    await page.keyboard.press('f');await screen(true);
    await page.keyboard.press('f');await screen(false);
    await page.reload();await ready();
    await tap('#pause');await tap('#graphics');await tap('#settingsTabs [data-tab="gfx"]');await snap('gfx');
    assert.ok(await page.locator('#settingsTabs button').evaluateAll(tabs=>tabs.every(tab=>tab.scrollWidth<=tab.clientWidth)));
    await tap('#back');await tap('#regionMap');await snap('map');
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
