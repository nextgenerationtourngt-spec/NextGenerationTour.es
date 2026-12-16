/* V63 — harmonic star formation with independent continuous orbital motion.
   The original logo is sampled once. No Canvas animation, Worker or per-frame JS. */
(()=>{
 const overlay=document.getElementById('brand-intro'),skip=document.getElementById('intro-continue'),root=document.documentElement,canvas=document.getElementById('brand-intro-canvas');
 if(!overlay||!skip)return;
 const base=document.currentScript.src,startedAt=performance.now(),reduced=new URLSearchParams(location.search).get('motion')==='0';
 const gentle=matchMedia('(prefers-reduced-motion: reduce)').matches&&new URLSearchParams(location.search).get('motion')!=='1';
 let phase='loading',progress=0,ready=false,done=false,settled=false,sampledAt=0,watchdog,logoTimeout,painted=false,resolvePaint;
 const whenPainted=new Promise(r=>resolvePaint=r);
 const releasePaint=()=>{if(!painted){painted=true;resolvePaint();}};
 const nextPaint=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 root.classList.add('intro-running');overlay.dataset.introEngine='harmonic-v63';
 if(canvas)canvas.style.display='none';
 const style=document.createElement('style');
 style.textContent=[
 '#brand-intro .h61-stage{position:absolute;inset:0;overflow:hidden;pointer-events:none}',
 '#brand-intro .h61-orbits{position:absolute;left:50%;top:50%;width:min(91vw,88svh,740px);aspect-ratio:1;transform:translate(-50%,-50%)}',
 '#brand-intro .h61-ring{position:absolute;inset:0;width:100%;height:100%;will-change:transform;animation:h61-orbit var(--speed) linear infinite;animation-direction:var(--direction);transform-origin:center}',
 '@keyframes h61-orbit{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}',
 '#brand-intro .h61-mark{position:absolute;left:50%;top:50%;width:min(75vw,650px,158svh);aspect-ratio:838/332;transform:translate(-50%,-50%)}',
 '#brand-intro .h61-gather,#brand-intro .h61-live,#brand-intro .h61-shard{position:absolute;inset:0;width:100%;height:100%;overflow:visible;transform-origin:center}',
 '#brand-intro .h61-gather,#brand-intro .h61-live{will-change:transform,opacity}',
 '#brand-intro .h61-gather{animation:h61-gather var(--duration) linear both}',
 '@keyframes h61-gather{from{transform:rotate(var(--angle)) scale(var(--spread));opacity:.72}to{transform:rotate(var(--end-angle)) scale(1.08);opacity:1}}',
 '#brand-intro .h61-live{animation:h63-drift var(--breath) linear infinite;animation-delay:var(--delay)}',
 '#brand-intro .h61-shard{display:block;animation:none}',
 '@keyframes h63-drift{0%,100%{transform:translate3d(var(--dx),0,0) rotate(var(--tilt));opacity:.88}25%{transform:translate3d(0,var(--dy),0) rotate(0deg);opacity:1}50%{transform:translate3d(var(--nx),0,0) rotate(var(--ntilt));opacity:.88}75%{transform:translate3d(0,var(--ny),0) rotate(0deg);opacity:1}}',
 '#brand-intro .h61-logo{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;opacity:0;will-change:opacity}',
 '#brand-intro .h61-word{position:absolute;inset:0;display:grid;place-items:center;font:500 clamp(48px,16vw,150px)/1 Georgia,serif;letter-spacing:.1em;color:#e4cdff;opacity:0;will-change:opacity}',
 '#brand-intro .h61-stage.h61-still .h61-ring,#brand-intro .h61-stage.h61-still .h61-gather,#brand-intro .h61-stage.h61-still .h61-live,#brand-intro .h61-stage.h61-still .h61-shard{animation:none}',
 '#brand-intro .h61-stage.h61-still .h61-gather{opacity:.9}'
 ].join('\n');document.head.append(style);
 const make=(tag,cls,parent)=>{const n=document.createElement(tag);n.className=cls;parent.append(n);return n;};
 const stage=document.createElement('div');stage.className='h61-stage'+(reduced?' h61-still':'');stage.setAttribute('aria-hidden','true');overlay.insertBefore(stage,skip);
 const orbit=make('div','h61-orbits',stage),mark=make('div','h61-mark',stage),particles=[],rings=[];
 // Separate shrinking parent: rotation of the existing three rings remains uninterrupted.
 if(!reduced&&orbit.animate)orbit.animate([{transform:'translate(-50%,-50%) scale(1)'},{transform:'translate(-50%,-50%) scale(.66)'},{transform:'translate(-50%,-50%) scale(.52)'}],{duration:20000,easing:'ease-out',fill:'forwards'});
 const palette=['#b5e9ff','#d8b5ff','#ffe6b2'];
 const round=n=>Number(n.toFixed(2)),TAU=Math.PI*2;
 // Four-point star: small central core and a soft, baked halo. No filter/shadow.
 function star(x,y,r,color,alpha){
  x=round(x);y=round(y);r=round(r);const q=round(r*.24),d=round(r*.73);
  return '<circle cx="'+x+'" cy="'+y+'" r="'+round(r*1.32)+'" fill="'+color+'" opacity="'+round(alpha*.10)+'"/>'+
   '<path d="M'+x+' '+round(y-r)+'L'+round(x+q)+' '+round(y-q)+' '+round(x+d)+' '+y+' '+round(x+q)+' '+round(y+q)+' '+x+' '+round(y+r)+' '+round(x-q)+' '+round(y+q)+' '+round(x-d)+' '+y+' '+round(x-q)+' '+round(y-q)+'Z" fill="'+color+'" opacity="'+round(alpha)+'"/>';
 }
 function texture(parent,cls,view,body){
  const img=make('img',cls,parent);img.alt='';img.decoding='async';img.draggable=false;
  img.src='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+view+'">'+body+'</svg>');
  return img;
 }
 // Three concentric harmonic orbits. Each is exactly rotationally symmetric.
 for(let k=0;k<3;k++){
  let body='';const count=[24,32,40][k],radius=[155,258,347][k];
  for(let i=0;i<count;i++){
   const a=TAU*i/count+k*TAU/96;
   const r=radius+8*Math.cos(a*8-k*Math.PI/4),size=i%4===0?2.8:1.7;
   body+=star(400+Math.cos(a)*r,400+Math.sin(a)*r,size,palette[k],i%4===0?.94:.68);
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
  const max=matchMedia('(pointer:coarse)').matches?340:560,step=Math.max(1,points.length/max),selected=[];
  for(let i=0;i<points.length;i+=step)selected.push(points[Math.floor(i)]);
  if(selected.length)for(let k=0;k<4;k++){
   let body='';for(const p of selected)if(p.group===k)body+=star(p.x,p.y,1.55+(Math.round(p.x+p.y)%4===0?.55:0),p.color,.88);
   const holder=make('div','h61-gather',mark),live=make('div','h61-live',holder),img=texture(live,'h61-shard','0 0 800 '+round(800*aspect),body);
   const direction=k%2?1:-1,axis=k<2?1:-1;
   holder.style.setProperty('--angle',direction*(24+Math.floor(k/2)*8)+'deg');holder.style.setProperty('--end-angle',direction*.65+'deg');holder.style.setProperty('--spread',String(1.8+Math.floor(k/2)*.28));holder.style.setProperty('--duration',(20+Math.floor(k/2)*3.0)+'s');
   const amplitude=gentle?4:Math.max(10,Math.min(24,Math.min(innerWidth,innerHeight)*.038)),vertical=amplitude*.68,tilt=gentle?.45:2.8;
   live.style.setProperty('--breath',(gentle?8:4.8+Math.floor(k/2)*.8)+'s');live.style.setProperty('--delay',(-k*1.2)+'s');live.style.setProperty('--dx',direction*amplitude+'px');live.style.setProperty('--nx',-direction*amplitude+'px');live.style.setProperty('--dy',axis*vertical+'px');live.style.setProperty('--ny',-axis*vertical+'px');live.style.setProperty('--tilt',direction*tilt+'deg');live.style.setProperty('--ntilt',-direction*tilt+'deg');
   particles.push({holder,live,img});
  }
  overlay.dataset.logoStars=String(selected.length);
  await Promise.allSettled(particles.map(({img})=>img.decode?.()));settle();
 }
 function fallbackLogo(){if(settled||done)return;logo.hidden=true;visualLogo=make('span','h61-word',mark);visualLogo.textContent='NGT';settle();}
 logo.onload=()=>{sample().catch(fallbackLogo);};
 logo.onerror=()=>{if(!backup){backup=true;logo.src='/assets/LogoWeb.png';}else fallbackLogo();};
 logo.src=new URL('./intro-logo.webp?v=35',base).href;
 logoTimeout=setTimeout(fallbackLogo,6500);
 // Ambient stars are present before the logo asset is decoded or the 3D engine is built.
 Promise.allSettled(rings.map(img=>img.decode?.())).then(()=>nextPaint()).then(()=>{overlay.dataset.ambientPainted='true';});
 setTimeout(releasePaint,1600);
 let completing=false;
 function freezeTo(el,transform,duration){
  const computed=getComputedStyle(el),from={transform:computed.transform,opacity:computed.opacity};
  el.style.animation='none';el.style.transform=transform;el.style.opacity='1';
  if(el.animate&&!reduced)el.animate([from,{transform,opacity:1}],{duration,easing:'cubic-bezier(.2,.7,.25,1)'});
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
   for(const {holder,live} of particles){freezeTo(holder,'none',1800);freezeTo(live,'none',1800);}
   const current=getComputedStyle(orbit).transform;for(const a of orbit.getAnimations?.()||[])a.cancel();orbit.style.transform='translate(-50%,-50%) scale(.24)';orbit.style.opacity='0';if(orbit.animate&&!reduced)orbit.animate([{transform:current,opacity:1},{transform:'translate(-50%,-50%) scale(.24)',opacity:0}],{duration:1800,easing:'ease-in-out'});
   setTimeout(()=>{
    if(done)return;visualLogo.style.opacity='1';
    if(!reduced&&visualLogo.animate)visualLogo.animate([{opacity:0},{opacity:1}],{duration:760,easing:'ease-in-out'});
    for(const {holder} of particles){holder.style.opacity='.10';if(!reduced&&holder.animate)holder.animate([{opacity:1},{opacity:.10}],{duration:760,easing:'ease-in-out'});}
    setTimeout(exit,reduced?100:900);
   },reduced?0:1840);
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
