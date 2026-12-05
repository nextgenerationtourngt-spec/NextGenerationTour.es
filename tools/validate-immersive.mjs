import {chromium} from 'playwright';
import {mkdir,copyFile,rm} from 'node:fs/promises';
import assert from 'node:assert/strict';
const base=process.env.BASE_URL||'http://127.0.0.1:8000';
await mkdir('preview-artifacts',{recursive:true});
// Test the optional reference-texture shader paths using existing site images.
// These are test fixtures, not the user's private supplied artwork.
const dir='assets/immersive/media/references';
await mkdir(dir,{recursive:true});
for(const [from,to] of [['portada.webp','island.webp'],['catalogo/experiencia-magica.webp','artifact.webp'],['inicia-la-experiencia.webp','museum.webp']])await copyFile('assets/'+from,dir+'/'+to);
const browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 for(const [label,viewport] of [['desktop',{width:1440,height:900}],['mobile',{width:390,height:844}]]){
  const page=await browser.newPage({viewport,deviceScaleFactor:1,isMobile:label==='mobile',hasTouch:label==='mobile'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.goto(base+'/?motion=1',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>['ready','error'].includes(document.querySelector('.xr-world').dataset.xrState),{},{timeout:90000});
   assert.equal(await page.locator('.xr-world').getAttribute('data-xr-state'),'ready',await page.locator('.xr-world').getAttribute('data-xr-error')||'WebGL startup failed');
   await page.waitForFunction(()=>document.querySelector('.xr-world').dataset.xrScene==='island');
   assert.equal(await page.locator('.xr-world').getAttribute('data-xr-references'),'3');
   assert.equal(await page.locator('.story-exhibit').count(),7);
   assert.equal(await page.locator('.xp-slide:not([data-clone])').count(),7);
   assert.equal(await page.locator('#ngt-form').count(),1);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+3),'Horizontal overflow');
   await page.screenshot({path:'preview-artifacts/'+label+'-island.png'});
   async function at(selector,scene){
    await page.evaluate(s=>{const e=document.querySelector(s);window.scrollTo({top:e.getBoundingClientRect().top+scrollY-72,behavior:'instant'})},selector);
    await page.waitForFunction(s=>document.querySelector('.xr-world').dataset.xrScene===s,scene,{timeout:90000});
   }
   await at('#story-wear','glasses');
   await page.screenshot({path:'preview-artifacts/'+label+'-glasses.png'});
   await at('#experiences','museum');
   await page.waitForFunction(()=>document.querySelector('.story-gallery').classList.contains('story-gallery-live'),{},{timeout:90000});
   await page.screenshot({path:'preview-artifacts/'+label+'-museum.png'});
   await page.locator('.story-exhibit').nth(1).click({timeout:30000});
   await page.waitForFunction(()=>document.querySelector('.xr-world').dataset.xrSelected==='1'&&document.querySelector('.xr-world').dataset.xrScene==='experience',{},{timeout:90000});
   assert.equal(await page.locator('.xr-world').getAttribute('data-xr-selection'),'manual');
   await page.screenshot({path:'preview-artifacts/'+label+'-selected.png'});
   await page.locator('.story-demo-nav button').first().evaluate(b=>b.click());
   await at('#experiences','museum');
   await page.waitForFunction(()=>Number(document.querySelector('.xr-world').dataset.xrProgress)<3.22,{},{timeout:90000});
   await at('#story-demo','experience');
   await page.waitForFunction(()=>document.querySelector('.xr-world').dataset.xrSelection==='random',{},{timeout:90000});
   const first=await page.locator('.xr-world').getAttribute('data-xr-selected');
   await at('#experiences','museum');
   await page.waitForFunction(()=>Number(document.querySelector('.xr-world').dataset.xrProgress)<3.22,{},{timeout:90000});
   await at('#story-demo','experience');
   await page.waitForFunction(a=>document.querySelector('.xr-world').dataset.xrSelection==='random'&&document.querySelector('.xr-world').dataset.xrSelected!==a,first,{timeout:90000});
   await at('#empresas','business');await page.screenshot({path:'preview-artifacts/'+label+'-business.png'});
   await at('#contact','contact');await page.screenshot({path:'preview-artifacts/'+label+'-contact.png'});
   assert.equal(errors.length,0,errors.join('\n'));
   console.log(label+': local references, 7 exhibits, manual selection, non-repeating random selection, studio and form present');
  }finally{await page.close()}
 }
 for(const lang of ['en','de','fr']){const p=await browser.newPage({reducedMotion:'reduce'});await p.goto(base+'/'+lang+'/',{waitUntil:'domcontentloaded'});assert.equal(await p.locator('html').getAttribute('lang'),lang);assert.equal(await p.locator('.xp-slide:not([data-clone])').count(),7);assert.equal(await p.locator('.xr-world canvas').count(),0);await p.close()}
}finally{await browser.close();await rm(dir,{recursive:true,force:true})}
