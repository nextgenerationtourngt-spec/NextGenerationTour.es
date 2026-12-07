import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
await mkdir('origin-artifacts',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'){console.log(m.text());if(/THREE\.WebGLProgram|Shader Error|VALIDATE_STATUS|WebGL context lost/i.test(m.text()))errors.push(m.text())}});
await page.goto('http://127.0.0.1:8019/origin-preview/?motion=1');
await page.waitForFunction(()=>['ready','error'].includes(document.querySelector('#world').dataset.state),{},{timeout:90000});
assert.equal(await page.locator('#world').getAttribute('data-state'),'ready',await page.locator('#world').getAttribute('data-error'));
assert.equal(await page.locator('#world').getAttribute('data-tree'),'none','Tree must be absent');
assert.equal(await page.locator('#world').getAttribute('data-ibl'),'spruit-sunrise-hdr');
await page.screenshot({path:'origin-artifacts/01-origin.png'});
assert.equal(await page.locator('#world canvas').count(),1);
assert.equal(await page.locator('.hero .subtitle').count(),0);
assert.equal(await page.locator('#transicion .subtitle').count(),1);
async function progress(p){await page.evaluate(p=>scrollTo({top:document.querySelector('#mision').offsetTop*p,behavior:'instant'}),p);await page.waitForFunction(p=>Math.abs(Number(document.querySelector('#world').dataset.progress)-p)<.018,p,{timeout:90000})}
await progress(.47);assert.ok(await page.locator('.transition-copy').evaluate(e=>Number(getComputedStyle(e).opacity)>.9));assert.ok(Number(await page.locator('#world').getAttribute('data-fragment'))>.5);await page.screenshot({path:'origin-artifacts/02-fragment.png'});
await progress(1);assert.ok(Number(await page.locator('#world').getAttribute('data-camera-z'))<-10);await page.screenshot({path:'origin-artifacts/03-mission.png'});assert.equal(await page.locator('.hud,.scroll-cue').count(),0);
await progress(0);assert.ok(Number(await page.locator('#world').getAttribute('data-fragment'))<.01);
assert.equal(errors.length,0,errors.join('\n'));
await page.setViewportSize({width:390,height:844});await page.waitForTimeout(1200);await page.screenshot({path:'origin-artifacts/04-mobile.png'});
assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
console.log('Origin, reversible fracture, physical camera travel and mobile layout passed.');
}finally{await browser.close()}
