import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const base=process.env.BASE_URL||'http://127.0.0.1:8000';
await mkdir('preview-artifacts',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const checks=[];
try{
 for(const [label,viewport] of [['desktop',{width:1440,height:900}],['mobile',{width:390,height:844}]]){
  const page=await browser.newPage({viewport,deviceScaleFactor:1,isMobile:label==='mobile',hasTouch:label==='mobile'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.goto(base+'/',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>['ready','error'].includes(document.querySelector('.xr-world').dataset.xrState),{},{timeout:45000});
   assert.equal(await page.locator('.xr-world').getAttribute('data-xr-state'),'ready',await page.locator('.xr-world').getAttribute('data-xr-error')||'WebGL startup failed');
   await page.waitForTimeout(900);
   assert.equal(await page.locator('.xr-world canvas').count(),1);
   assert.equal(await page.locator('.xp-slide:not([data-clone])').count(),7);
   assert.equal(await page.locator('#ngt-form').count(),1);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+3),'Unexpected horizontal overflow');
   await page.screenshot({path:'preview-artifacts/'+label+'-hero.png'});
   assert.equal(await page.locator('.xr-world').getAttribute('data-xr-assets'),'photogrammetry-pbr');
   const startZ=Number(await page.locator('.xr-world').getAttribute('data-xr-camera-z'));
   const before=Number(await page.locator('.xr-world').getAttribute('data-xr-progress'));
   await page.evaluate(()=>window.scrollTo({top:document.querySelector('.proceso-quote').getBoundingClientRect().top+scrollY,behavior:'instant'}));
   await page.waitForFunction(v=>Number(document.querySelector('.xr-world').dataset.xrProgress)>v+1,before,{timeout:45000});
   const after=Number(await page.locator('.xr-world').getAttribute('data-xr-progress'));
   assert.ok(after>before+1,'Scroll must advance 3D timeline');
   const afterZ=Number(await page.locator('.xr-world').getAttribute('data-xr-camera-z'));
   assert.ok(startZ-afterZ>15,'Camera must travel to a distinct location');
   await page.screenshot({path:'preview-artifacts/'+label+'-threshold.png'});
   await page.locator('#experiences').scrollIntoViewIfNeeded();
   await page.waitForTimeout(850);
   await page.screenshot({path:'preview-artifacts/'+label+'-catalog.png'});
   for (const [name,selector] of [['mission','.mision'],['creation','#empresas'],['connection','#contact'],['horizon','.ngt-explora']]){await page.locator(selector).scrollIntoViewIfNeeded();await page.waitForTimeout(1000);await page.screenshot({path:'preview-artifacts/'+label+'-'+name+'.png'});}
   await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await page.waitForFunction(()=>Number(document.querySelector('.xr-world').dataset.xrCameraZ)>0,{},{timeout:45000});
   assert.ok(Number(await page.locator('.xr-world').getAttribute('data-xr-camera-z'))>0,'Camera must return to origin');
   assert.equal(errors.length,0,errors.join('\n'));
   checks.push(label+': WebGL, scroll progression, catalogue and form present');
  } finally {await page.close()}
 }
 for(const lang of ['en','de','fr']){
  const p=await browser.newPage({reducedMotion:'reduce'});
  await p.goto(base+'/'+lang+'/',{waitUntil:'domcontentloaded'});
  assert.equal(await p.locator('html').getAttribute('lang'),lang);
  assert.equal(await p.locator('.xp-slide:not([data-clone])').count(),7);
  assert.equal(await p.locator('.xr-world canvas').count(),0);
  checks.push(lang+': localized page and reduced-motion fallback');
  await p.close();
 }
 console.log(checks.join('\n'));
} finally {await browser.close()}
