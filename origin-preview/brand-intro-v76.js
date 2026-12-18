/* NGT V77 — mystical engraving, driven by actual scene readiness. */
(()=>{
const root=document.documentElement,overlay=document.getElementById('brand-intro'),skip=document.getElementById('intro-continue'),canvas=document.getElementById('brand-intro-canvas');if(!overlay||!skip||!canvas)return;
const base=document.currentScript.src,q=new URLSearchParams(location.search),reduced=q.get('motion')==='0'||(q.get('motion')!=='1'&&matchMedia('(prefers-reduced-motion: reduce)').matches);
let phase='loading',ready=false,done=false,progress=0,drawn=0,finishAt=0,raf=0,last=0,resolvePaint,watchdog;
const startedAt=performance.now(),whenPainted=new Promise(r=>resolvePaint=r);
root.classList.add('intro-running');overlay.dataset.introEngine='engraving-v78';
canvas.style.display='none';
const stage=document.createElement('div');stage.style.cssText='position:absolute;inset:0;overflow:hidden;pointer-events:none;background:radial-gradient(ellipse at center,#16112c 0%,#080b19 48%,#03050d 85%)';
const mark=document.createElement('div');mark.style.cssText='position:absolute;left:50%;top:48%;width:min(78vw,760px,150vh);aspect-ratio:838/332;transform:translate(-50%,-50%)';
const img=new Image();img.alt='Next Generation Tour';img.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:contain;clip-path:inset(0 100% 0 0);';img.src=new URL('./intro-logo.webp?v=35',base).href;
const tip=document.createElement('div');tip.style.cssText='position:absolute;left:0;top:50%;width:110px;height:4px;transform-origin:0 50%;background:linear-gradient(90deg,#fff,#93dded 15%,#a952aa 65%,transparent);box-shadow:0 0 12px #93dded,0 0 24px #a952aa;clip-path:polygon(0 50%,15% 0,85% 0,100% 50%,85% 100%,15% 100%);';
const glow=document.createElement('div');glow.style.cssText='position:absolute;left:0;top:50%;width:90px;height:90px;transform:translate(-50%,-50%);background:radial-gradient(circle,#fff 0%,#93dded 3%,#1cb4ef88 12%,#a952aa44 28%,transparent 68%);mix-blend-mode:screen';
mark.append(img,tip,glow);const style=document.createElement('style');style.textContent='@keyframes ngtEngravePulse{0%{transform:translate(-50%,-50%) scale(.65);opacity:.65}50%{transform:translate(-50%,-50%) scale(1.35);opacity:1}100%{transform:translate(-50%,-50%) scale(.65);opacity:.65}}';document.head.append(style);glow.style.animation='ngtEngravePulse .85s ease-in-out infinite';glow.style.willChange='transform,opacity';stage.append(mark);overlay.insertBefore(stage,skip);
function end(){if(done)return;done=true;phase='done';cancelAnimationFrame(raf);clearTimeout(watchdog);overlay.hidden=true;root.classList.remove('intro-running','intro-reveal');resolvePaint();window.dispatchEvent(new Event('ngt-intro-ready'));}
function frame(now){if(done)return;const dt=Math.min(.08,(now-(last||now))/1000);last=now;const elapsed=(now-startedAt)/1000;
const target=ready?1:Math.min(.94,Math.max(progress*.94,.88*(1-Math.exp(-elapsed/13))));
drawn=Math.min(target,drawn+dt*(ready?.85:.22));if(reduced)drawn=ready?1:0;
const x=drawn*100,y=50+Math.sin(drawn* Math.PI*12)*23;
img.style.clipPath='inset(0 '+(100-x).toFixed(3)+'% 0 0)';
tip.style.left=glow.style.left=x+'%';tip.style.top=glow.style.top=y+'%';tip.style.transform='rotate('+(-38+Math.sin(drawn*19)*12)+'deg)';tip.style.opacity=glow.style.opacity=reduced?'0':'1';
if(ready&&drawn>=.9999){if(!finishAt){finishAt=now;phase='formed';overlay.dataset.logoFormed='true';tip.style.display=glow.style.display='none';img.style.clipPath='none';}if(now-finishAt>350){phase='revealing';root.classList.add('intro-reveal');stage.style.opacity=String(Math.max(0,1-(now-finishAt-350)/650));overlay.style.opacity=stage.style.opacity;}if(now-finishAt>1000){end();return;}}
raf=requestAnimationFrame(frame);}
window.brandIntro={skipped:false,startedAt,whenPainted,get phase(){return phase;},setProgress(p){if(Number.isFinite(p))progress=Math.max(progress,Math.min(1,p));},progress(){return progress;},finish(ok){if(ready||done)return;ready=true;progress=1;phase='forming';skip.hidden=true;clearTimeout(watchdog);overlay.dataset.result=ok?'rendered':'fallback';if(!ok){root.classList.add('static');root.classList.remove('ready');root.style.setProperty('--hero','1');root.style.setProperty('--mission','1');}}};
skip.addEventListener('click',()=>{window.brandIntro.skipped=true;window.brandIntro.finish(false);});watchdog=setTimeout(()=>{if(!ready)skip.hidden=false;},45000);
img.onerror=()=>{img.onerror=null;img.src=new URL('../assets/LogoWeb.png',base).href;};
raf=requestAnimationFrame(frame);const firstPaint=()=>requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(resolvePaint,650)));if(img.complete&&img.naturalWidth)firstPaint();else img.addEventListener('load',firstPaint,{once:true});setTimeout(resolvePaint,1800);
})();