/* V58: compositor-only loading animation on all devices. No canvas frame loop.
   Logo samples are calculated once, then static SVG layers animate transform/opacity. */
(()=>{
 const overlay=document.getElementById('brand-intro'),skip=document.getElementById('intro-continue'),root=document.documentElement;
 const canvas=document.getElementById('brand-intro-canvas'),base=document.currentScript.src;
 if(!overlay||!skip)return;
 const reduced=new URLSearchParams(location.search).get('motion')==='0'||matchMedia('(prefers-reduced-motion: reduce)').matches;
 const startedAt=performance.now(),ns='http://www.w3.org/2000/svg';
 let phase='loading',progress=0,ready=false,done=false,watchdog,exitTimer,completeTimer,logoSettled=false,logoAt=0,paintResolve,painted=false;
 const whenPainted=new Promise(resolve=>{paintResolve=resolve;});
 const releasePaint=()=>{if(painted)return;painted=true;paintResolve();};
 root.classList.add('intro-running');
 overlay.dataset.introEngine='compositor-v58';
 if(canvas)canvas.style.display='none';
 let seed=88421;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const colors=['#93dded','#d389f6','#efd29b'];
 const node=(tag,cls,parent)=>{const el=document.createElement(tag);el.className=cls;parent.append(el);return el;};
 const svg=(parent,cls,view)=>{const el=document.createElementNS(ns,'svg');el.setAttribute('class',cls);el.setAttribute('viewBox',view);el.setAttribute('aria-hidden','true');parent.append(el);return el;};
 const dot=(parent,x,y,r,color,alpha)=>{const el=document.createElementNS(ns,'circle');el.setAttribute('cx',x.toFixed(2));el.setAttribute('cy',y.toFixed(2));el.setAttribute('r',r.toFixed(2));el.setAttribute('fill',color);el.setAttribute('opacity',alpha.toFixed(2));parent.append(el);};
 const stage=document.createElement('div');stage.className='intro58';stage.setAttribute('aria-hidden','true');overlay.insertBefore(stage,skip);
 const ambient=node('div','intro58-ambient',stage);
 if(!reduced)for(let k=0;k<3;k++){const layer=svg(ambient,'intro58-star intro58-star-'+k,'0 0 1000 650');layer.setAttribute('preserveAspectRatio','none');for(let i=0;i<45;i++)dot(layer,rand()*1000,rand()*650,.45+rand()*1.2,colors[i%3],.22+rand()*.65);}
 const mark=node('div','intro58-mark',stage);
 const image=node('img','intro58-logo',mark);image.alt='';image.decoding='async';image.fetchPriority='high';
 const parts=node('div','intro58-parts',mark);
 function settle(){
  if(logoSettled)return;logoSettled=true;logoAt=performance.now();
  overlay.classList.add('intro-particles-started');
  // Two frames allow the compositor to promote the static layers before Three.js starts.
  requestAnimationFrame(()=>requestAnimationFrame(releasePaint));
  if(ready)complete();
 }
 function sample(){
  let points=[],aspect=image.naturalHeight/image.naturalWidth;
  if(!Number.isFinite(aspect)||aspect<=0)aspect=332/838;
  mark.style.aspectRatio=String(1/aspect);
  if(!reduced)try{
   const c=document.createElement('canvas');c.width=144;c.height=Math.max(1,Math.round(144*aspect));
   const ctx=c.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('sample unavailable');
   ctx.drawImage(image,0,0,c.width,c.height);const d=ctx.getImageData(0,0,c.width,c.height).data;
   for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
    const j=(y*c.width+x)*4;if(d[j+3]<100||Math.max(d[j],d[j+1],d[j+2])<55)continue;
    points.push({x:(x+.5)/c.width*1000,y:(y+.5)/c.height*1000*aspect,color:'rgb('+d[j]+','+d[j+1]+','+d[j+2]+')'});
   }
  }catch(e){console.warn('NGT intro logo sample',e);}
  for(let i=points.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[points[i],points[j]]=[points[j],points[i]];}
  const count=Math.min(points.length,matchMedia('(pointer:coarse)').matches?520:900);
  if(count)for(let k=0;k<6;k++){
   const holder=node('div','intro58-gather',parts),layer=svg(holder,'intro58-drift','0 0 1000 '+(1000*aspect));
   const a=k*Math.PI/3+.22,r=45+rand()*34;
   holder.style.setProperty('--dx',(Math.cos(a)*r).toFixed(1)+'vw');holder.style.setProperty('--dy',(Math.sin(a)*r).toFixed(1)+'vh');holder.style.setProperty('--delay',(k*.19).toFixed(2)+'s');holder.style.setProperty('--duration',(3.6+k*.27).toFixed(2)+'s');
   layer.style.setProperty('--drift',(2.8+k*.37).toFixed(2)+'s');layer.style.setProperty('--phase',(-k*.4).toFixed(2)+'s');
   for(let i=k;i<count;i+=6){const p=points[i];dot(layer,p.x,p.y,.75+rand()*1.25,p.color,.46+rand()*.51);}
  }
  mark.classList.add('has-logo');settle();
 }
 let backup=false;
 image.onload=()=>{if(done)return;sample();};
 image.onerror=()=>{if(done)return;if(!backup){backup=true;image.src='/assets/LogoWeb.png';return;}image.hidden=true;const word=node('span','intro58-word',mark);word.textContent='NGT';mark.classList.add('has-logo');settle();};
 image.src=new URL('./intro-logo.webp?v=35',base).href;
 function end(){
  if(done)return;done=true;phase='done';overlay.hidden=true;root.classList.remove('intro-running','intro-reveal');clearTimeout(watchdog);clearTimeout(exitTimer);clearTimeout(completeTimer);releasePaint();window.dispatchEvent(new Event('ngt-intro-ready'));
 }
 function reveal(){
  if(done||phase==='revealing')return;phase='revealing';root.classList.add('intro-reveal');overlay.classList.add('intro-dissolving');stage.classList.add('intro58-exit');
  exitTimer=setTimeout(end,reduced?280:1250);
 }
 function complete(){
  if(!ready||!logoSettled||done||phase==='revealing'||completeTimer)return;
  // The logo remains incomplete until a real first frame has been submitted.
  const wait=reduced?0:Math.max(0,logoAt+1800-performance.now());
  completeTimer=setTimeout(()=>{if(done)return;mark.classList.add('intro58-complete');exitTimer=setTimeout(reveal,reduced?50:920);},wait);
 }
 window.brandIntro={skipped:false,startedAt,whenPainted,get phase(){return phase;},setProgress(p){if(Number.isFinite(p))progress=Math.max(progress,Math.min(1,p));},progress(){return progress;},finish(ok){
  if(ready)return;ready=true;phase='forming';progress=1;clearTimeout(watchdog);skip.hidden=true;overlay.dataset.result=ok?'rendered':'fallback';
  if(!ok){root.classList.add('static');root.classList.remove('ready');root.style.setProperty('--hero','1');root.style.setProperty('--mission','1');}
  if(logoSettled)complete();else{setTimeout(()=>{if(!logoSettled&&!done){image.hidden=true;const word=node('span','intro58-word',mark);word.textContent='NGT';mark.classList.add('has-logo');settle();}},1800);}
 }};
 skip.addEventListener('click',()=>{window.brandIntro.skipped=true;window.brandIntro.finish(false);});
 watchdog=setTimeout(()=>{if(!ready)skip.hidden=false;},45000);
 // A slow logo request must not block the site or prevent the ambient motion.
 setTimeout(releasePaint,1400);
})();
