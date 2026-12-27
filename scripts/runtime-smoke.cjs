// Observe actual WebGL uploads while driving on the built Pages version.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist']});
  try {
    const page=await browser.newPage({viewport:{width:820,height:390},isMobile:true,hasTouch:true});
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))});
    await page.addInitScript(()=>{
      window.uploads=[];
      const proto=WebGL2RenderingContext.prototype, upload=proto.bufferSubData;
      proto.bufferSubData=function(target,offset,source,begin,count){
        if(source instanceof Float32Array && [2550*18,2550*6,440*3].includes(source.length)){
          window.uploads.push([source.length,offset,(count||source.length)*4]);
        }
        return upload.apply(this,arguments);
      };
    });
    await page.goto('http://127.0.0.1:8722/December-95/');
    await page.waitForFunction(()=>window.__D95_DEBUG__?.getHighway()&&window.__D95_E34_STATUS__?.glbActive);
    await page.evaluate(()=>{
      const d=window.__D95_DEBUG__, road=d.getHighway(), car=d.car;
      const s=42;
      car.reset(road.path.center(s),road.originS-s,0);
      car.vz=-14;
      car.ignitionOff=false;
      window.uploads.length=0;
    });
    await page.waitForFunction(()=>window.uploads.filter(([size,,bytes])=>size===2550*18&&bytes===288).length>=4);
    await page.waitForFunction(()=>window.uploads.some(([size,,bytes])=>size===440*3&&bytes<size*4));
    const uploads=await page.evaluate(()=>window.uploads);
    console.log('WebGL float capacity, byte offset, bytes uploaded',JSON.stringify(uploads.slice(0,18)));
    assert.ok(uploads.some(([size,,bytes])=>size===2550*6&&bytes===96));
    assert.deepEqual(errors,[]);
  } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
