/* V65 — V64 harmonic paths unchanged; corporate neon baked into static textures.
   Seven small canvases are painted ONCE. No canvas animation, worker, or per-frame JS. */
(()=>{
 const overlay=document.getElementById('brand-intro'),skip=document.getElementById('intro-continue'),root=document.documentElement,canvas=document.getElementById('brand-intro-canvas');
 if(!overlay||!skip)return;
 const base=document.currentScript.src,startedAt=performance.now(),reduced=new URLSearchParams(location.search).get('motion')==='0';
 const gentle=matchMedia('(prefers-reduced-motion: reduce)').matches&&new URLSearchParams(location.search).get('motion')!=='1';
 const mobile=matchMedia('(pointer:coarse)').matches||innerWidth<851;
 let phase='loading',progress=0,ready=false,done=false,settled=false,sampledAt=0,watchdog,logoTimeout,painted=false,resolvePaint;
 const whenPainted=new Promise(r=>resolvePaint=r);
 const releasePaint=()=>{if(!painted){painted=true;resolvePaint();}};
 const nextPaint=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 root.classList.add('intro-running');overlay.dataset.introEngine='harmonic-v65';
 if(canvas)canvas.style.display='none';
 const style=document.createElement('style');
 style.textContent=[
 '#brand-intro .h61-stage{position:absolute;inset:0;overflow:hidden;pointer-events:none}',
 '#brand-intro .h61-orbits{position:absolute;left:50%;top:50%;width:min(91vw,88svh,740px);aspect-ratio:1;transform:translate(-50%,-50%)}',
 '#brand-intro .h61-ring{position:absolute;inset:0;width:100%;height:100%;will-change:transform;animation:h61-orbit var(--speed) linear infinite;animation-direction:var(--direction);transform-origin:center}',
 '@keyframes h61-orbit{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}',
 '#brand-intro .h61-mark{position:absolute;left:50%;top:50%;width:min(75vw,650px,158svh);aspect-ratio:838/332;transform:translate(-50%,-50%)}',
 '#brand-intro .h64-field,#brand-intro .h61-shard{position:absolute;inset:0;width:100%;height:100%;overflow:visible;transform-origin:center}',
 '#brand-intro .h61-shard{display:block;will-change:transform}',
 '#brand-intro .h64-field{will-change:transform}',
 '#brand-intro .h61-logo{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;opacity:0;will-change:opacity}',
 '#brand-intro .h61-word{position:absolute;inset:0;display:grid;place-items:center;font:500 clamp(48px,16vw,150px)/1 Georgia,serif;letter-spacing:.1em;color:#e4cdff;opacity:0;will-change:opacity}',
 '#brand-intro .h61-stage.h61-still .h61-ring{animation:none}'
 ].join('\n');document.head.append(style);
 const make=(tag,cls,parent)=>{const n=document.createElement(tag);n.className=cls;parent.append(n);return n;};
 const stage=document.createElement('div');stage.className='h61-stage'+(reduced?' h61-still':'');stage.setAttribute('aria-hidden','true');overlay.insertBefore(stage,skip);
 const orbit=make('div','h61-orbits',stage),mark=make('div','h61-mark',stage),field=make('div','h64-field',mark),particles=[],rings=[];
 // Separate shrinking parent: rotation of the existing three rings remains uninterrupted.
 let orbitShrink=null,fieldShrink=null;
 if(!reduced&&orbit.animate)orbitShrink=orbit.animate([{transform:'translate(-50%,-50%) scale(1)'},{transform:'translate(-50%,-50%) scale(.61)'}],{duration:26000,easing:'cubic-bezier(.32,0,.22,1)',fill:'forwards'});
 const palette=['#1CB4EF','#A952AA','#93DDED'];
 const neon={ '#1CB4EF':{halo:'#1CB4EF',core:'#B5F0FF'},'#A952AA':{halo:'#89226E',core:'#F6B9FF'},'#93DDED':{halo:'#93DDED',core:'#E8FCFF'} };
 const round=n=>Number(n.toFixed(2)),TAU=Math.PI*2;
 // Bake small four-point stars and halos into fixed-resolution bitmaps once.
 const star=(x,y,r,color,alpha)=>({x,y,r,color,alpha});
 function texture(parent,cls,view,body){
  const c=make('canvas',cls,parent),v=view.split(' ').map(Number),w=cls==='h61-ring'?(mobile?480:768):(mobile?480:720);
  c.width=w;c.height=Math.max(1,Math.round(w*v[3]/v[2]));c.setAttribute('aria-hidden','true');
  const g=c.getContext('2d',{alpha:true});
  if(!g)return c;
  g.scale(c.width/v[2],c.height/v[3]);
  for(const {x,y,r,color,alpha} of body){
   const q=r*.23,d=r*.75;
   const tint=neon[color]||neon['#93DDED'];
   // Prebaked halo, saturated corona and near-white core. No live blur/filter.
   const glow=g.createRadialGradient(x,y,0,x,y,r*3.0);glow.addColorStop(0,color);glow.addColorStop(.22,color);glow.addColorStop(.52,tint.halo+'65');glow.addColorStop(1,tint.halo+'00');
   g.globalAlpha=Math.min(1,alpha*.95);g.fillStyle=glow;g.beginPath();g.arc(x,y,r*3.0,0,TAU);g.fill();
   g.globalAlpha=1;g.fillStyle=color;g.beginPath();g.moveTo(x,y-r);g.lineTo(x+q,y-q);g.lineTo(x+d,y);g.lineTo(x+q,y+q);g.lineTo(x,y+r);g.lineTo(x-q,y+q);g.lineTo(x-d,y);g.lineTo(x-q,y-q);g.closePath();g.fill();
   g.fillStyle=tint.core;g.beginPath();g.arc(x,y,Math.max(.42,r*.36),0,TAU);g.fill();
  }
  g.globalAlpha=1;return c;
 }
 // A smooth Lissajous orbit sampled once into compositor keyframes.
 // The start and end have equal position and velocity; no 90-degree corners.
 const smooth5=u=>u*u*u*(10+u*(-15+6*u));
 const frames=(count,fn)=>Array.from({length:count+1},(_,i)=>({...fn(i/count),offset:i/count}));
 function pose(p,phase,weight=1){
  const a=TAU*phase+p.phase,x=p.amplitude*Math.cos(a)*weight,y=p.amplitude*.70*Math.sin(a)*weight;
  const angle=p.tilt*Math.sin(a)*weight;
  return {transform:'translate3d('+x.toFixed(4)+'px,'+y.toFixed(4)+'px,0) rotate('+angle.toFixed(4)+'deg)'};
 }
 // Three concentric harmonic orbits. Each is exactly rotationally symmetric.
 for(let k=0;k<3;k++){
  let body=[];const count=[24,32,40][k],radius=[155,258,347][k];
  for(let i=0;i<count;i++){
   const a=TAU*i/count+k*TAU/96;
   const r=radius+8*Math.cos(a*8-k*Math.PI/4),size=i%4===0?2.8:1.7;
   body.push(star(400+Math.cos(a)*r,400+Math.sin(a)*r,size,palette[k],i%4===0?1:.88));
  }
  const ring=texture(orbit,'h61-ring','0 0 800 800',body);ring.style.setProperty('--speed',[30,42,56][k]+'s');ring.style.setProperty('--direction',k%2?'reverse':'normal');rings.push(ring);
 }
 const logo=make('img','h61-logo',mark);logo.alt='';logo.decoding='async';logo.fetchPriority='high';
 let visualLogo=logo,backup=false;
 function settle(){
  if(settled||done)return;settled=true;sampledAt=performance.now();
  overlay.dataset.particles='visible';overlay.dataset.particleLayers=String(particles.length+rings.length);
  nextPaint().then(releasePaint);if(ready)complete();
 }
 async function sample(){
  if(settled||done)return;
  const aspect=logo.naturalHeight/logo.naturalWidth;
  if(!Number.isFinite(aspect)||aspect<=0){settle();return;}
  mark.style.aspectRatio=String(1/aspect);
  const points=[];
  try{
   const c=document.createElement('canvas');c.width=132;c.height=Math.max(1,Math.round(132*aspect));
   const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(logo,0,0,c.width,c.height);
   const d=g.getImageData(0,0,c.width,c.height).data;
   for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
    const j=(y*c.width+x)*4;if(d[j+3]<105||Math.max(d[j],d[j+1],d[j+2])<60)continue;
    points.push({x:(x+.5)/c.width*800,y:(y+.5)/c.height*800*aspect,group:(x+2*y)%4,color:d[j+2]>d[j]*1.15?palette[0]:d[j]>d[j+2]*1.2?palette[2]:palette[1]});
   }
  }catch(e){console.warn('NGT logo sample',e);}
  const max=mobile?340:560,step=Math.max(1,points.length/max),selected=[];
  for(let i=0;i<points.length;i+=step)selected.push(points[Math.floor(i)]);
  if(selected.length)for(let k=0;k<4;k++){
   let body=[];for(const p of selected)if(p.group===k)body.push(star(p.x,p.y,1.55+(Math.round(p.x+p.y)%4===0?.55:0),p.color,1));
   if(!body.length)continue;
   const img=texture(field,'h61-shard','0 0 800 '+round(800*aspect),body);
   const p={img,amplitude:gentle?3:mobile?13:22,tilt:gentle?.3:1.4,phase:k*TAU/4,period:gentle?15000:9200,animation:null};
   if(!reduced&&img.animate)p.animation=img.animate(frames(64,u=>pose(p,u)),{duration:p.period,iterations:Infinity,easing:'linear'});
   particles.push(p);
  }
  if(!reduced&&field.animate)fieldShrink=field.animate([{transform:'scale(1.78)',opacity:1},{transform:'scale(1.10)',opacity:1}],{duration:26000,easing:'cubic-bezier(.25,0,.25,1)',fill:'forwards'});
  overlay.dataset.logoStars=String(selected.length);
  settle();
 }
 function fallbackLogo(){if(settled||done)return;logo.hidden=true;visualLogo=make('span','h61-word',mark);visualLogo.textContent='NGT';settle();}
 logo.onload=()=>{sample().catch(fallbackLogo);};
 logo.onerror=()=>{if(!backup){backup=true;logo.src='/assets/LogoWeb.png';}else fallbackLogo();};
 logo.src=new URL('./intro-logo.webp?v=35',base).href;
 logoTimeout=setTimeout(fallbackLogo,6500);
 // Ambient stars are present before the logo asset is decoded or the 3D engine is built.
 nextPaint().then(()=>{overlay.dataset.ambientPainted='true';});
 setTimeout(releasePaint,1600);
 let completing=false;
 function settleTransform(el,animation,from,to,duration,opacity){
  animation?.cancel();el.style.transform=to;
  if(opacity!==undefined)el.style.opacity=String(opacity);
  if(el.animate&&!reduced)el.animate([from,{transform:to,...(opacity===undefined?{}:{opacity})}],{duration,easing:'cubic-bezier(.35,0,.25,1)'});
 }
 function end(){
  if(done)return;done=true;phase='done';overlay.hidden=true;root.classList.remove('intro-running','intro-reveal');clearTimeout(watchdog);clearTimeout(logoTimeout);stage.remove();style.remove();releasePaint();window.dispatchEvent(new Event('ngt-intro-ready'));
 }
 function exit(){
  if(done)return;phase='revealing';root.classList.add('intro-reveal');overlay.classList.add('intro-dissolving');
  if(!reduced&&mark.animate)mark.animate([{transform:'translate(-50%,-50%) scale(1)',opacity:1},{transform:'translate(-50%,-50%) scale(1.1)',opacity:0}],{duration:1200,easing:'ease-in',fill:'forwards'});
  setTimeout(end,reduced?300:1250);
 }
 function complete(){
  if(!ready||!settled||completing||done)return;completing=true;clearTimeout(logoTimeout);
  setTimeout(()=>{
   if(done)return;
   const duration=2100;
   // Read all current states before changing styles; no read/write layout churn.
   const fieldStyle=getComputedStyle(field),fieldFrom={transform:fieldStyle.transform,opacity:fieldStyle.opacity};
   const orbitStyle=getComputedStyle(orbit),orbitFrom={transform:orbitStyle.transform,opacity:orbitStyle.opacity};
   const states=particles.map(p=>({p,progress:p.animation?.effect?.getComputedTiming()?.progress??0,transform:getComputedStyle(p.img).transform}));
   // Preserve orbital phase while smoothly reducing displacement to zero.
   for(const {p,progress,transform} of states){
    const path=frames(64,u=>pose(p,progress+u*duration/p.period,1-smooth5(u)));
    path[0]={transform,offset:0};p.animation?.cancel();p.img.style.transform='none';
    if(!reduced&&p.img.animate)p.img.animate(path,{duration,easing:'linear'});
   }
   settleTransform(field,fieldShrink,fieldFrom,'scale(1)',duration,1);
   settleTransform(orbit,orbitShrink,orbitFrom,'translate(-50%,-50%) scale(.30)',duration,0);
   setTimeout(()=>{
    if(done)return;visualLogo.style.opacity='1';
    if(!reduced&&visualLogo.animate)visualLogo.animate([{opacity:0},{opacity:1}],{duration:760,easing:'ease-in-out'});
    field.style.opacity='.06';if(!reduced&&field.animate)field.animate([{opacity:1},{opacity:.06}],{duration:760,easing:'ease-in-out'});
    setTimeout(exit,reduced?100:900);
   },reduced?0:2140);
  },reduced?0:Math.max(0,sampledAt+1500-performance.now()));
 }
 window.brandIntro={skipped:false,startedAt,whenPainted,get phase(){return phase;},setProgress(p){if(Number.isFinite(p))progress=Math.max(progress,Math.min(1,p));},progress(){return progress;},finish(ok){
  if(ready)return;ready=true;phase='forming';progress=1;clearTimeout(watchdog);skip.hidden=true;overlay.dataset.result=ok?'rendered':'fallback';
  if(!ok){root.classList.add('static');root.classList.remove('ready');root.style.setProperty('--hero','1');root.style.setProperty('--mission','1');}
  if(settled)complete();else setTimeout(()=>{if(!settled)fallbackLogo();},1800);
 }};
 skip.addEventListener('click',()=>{window.brandIntro.skipped=true;window.brandIntro.finish(false);});
 watchdog=setTimeout(()=>{if(!ready)skip.hidden=false;},45000);
})();
