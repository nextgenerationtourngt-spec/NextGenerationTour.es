/* V60: original V41 particle animation with a frame-verified Worker and always-visible ambient particles. */
(()=>{
 const overlay=document.getElementById('brand-intro'),skip=document.getElementById('intro-continue'),root=document.documentElement;
 const canvas=document.getElementById('brand-intro-canvas');
 const base=document.currentScript.src,logo=new URL('./intro-logo.webp?v=35',base).href;
 const reduced=new URLSearchParams(location.search).get('motion')==='0';if(!reduced)overlay.classList.add('intro-motion-on');
 const isMobile=matchMedia('(pointer:coarse)').matches&&!matchMedia('(any-pointer:fine)').matches;
 let worker=null,dom=null,ready=false,done=false,phase='loading',progress=0,watchdog,healthTimer,exitTimer,domExitTimer,domStarted=0,logoLoaded=0,logoUnavailable=false,sampled=false,domPoints=[],lastHeartbeat=0,paintedLogo=false;
 const startedAt=performance.now();let paintResolve,painted=false;const whenPainted=new Promise(r=>paintResolve=r);const releasePaint=()=>{if(!painted){painted=true;paintResolve();}};const paintedSoon=()=>requestAnimationFrame(()=>requestAnimationFrame(releasePaint));setTimeout(releasePaint,1800);
 const dims=()=>({w:innerWidth,h:innerHeight,dpr:devicePixelRatio||1});
 root.classList.add('intro-running');
 function signal(p){
  if(done)return;
  if(p==='started'){overlay.classList.add('intro-particles-started');}
  else if(p==='revealing'){if(phase==='revealing')return;phase='revealing';root.classList.add('intro-reveal');overlay.classList.add('intro-dissolving');}
  else if(p==='done'){releasePaint();done=true;phase='done';overlay.hidden=true;root.classList.remove('intro-running');clearTimeout(watchdog);clearInterval(healthTimer);clearTimeout(exitTimer);clearTimeout(domExitTimer);removeEventListener('resize',resize);worker?.terminate();worker=null;window.dispatchEvent(new Event('ngt-intro-ready'));}
 }
 function resize(){
  if(worker)worker.postMessage({type:'resize',...dims()});
  if(dom)positionPoints();
 }
 function positionPoints(){
  const img=dom.querySelector('img'),w=Math.min(innerWidth*.78,720,innerHeight*1.65),h=w*((img.naturalHeight||332)/(img.naturalWidth||838));
  for(const p of domPoints){p.el.style.left=((innerWidth-w)/2+p.x*w)+'px';p.el.style.top=((innerHeight-h)/2+p.y*h)+'px';}
 }
 function finishDom(){
  if(!dom||done||!ready||phase==='revealing')return;
  clearTimeout(domExitTimer);
  // Allow a complete visible formation even on a cached/fast connection.
  const minimum=reduced?200:Math.max(domStarted+2450,(logoLoaded||domStarted)+2000,!logoLoaded&&!logoUnavailable?domStarted+6500:0)-performance.now();
  domExitTimer=setTimeout(()=>{
   if(done)return;
   dom.classList.add('is-complete');setTimeout(()=>{if(done)return;dom.classList.add('is-exiting');signal('revealing');exitTimer=setTimeout(()=>signal('done'),reduced?350:1250);},reduced?0:850);
  },Math.max(0,minimum));
 }
 function domFallback(){
  if(done||dom)return;
  clearInterval(healthTimer);clearTimeout(exitTimer);
  worker?.terminate();worker=null;canvas.style.display='none';
  if(phase==='revealing'){signal('done');return;}
  domStarted=performance.now();
  dom=document.createElement('div');dom.className='intro-dom';dom.setAttribute('aria-hidden','true');overlay.insertBefore(dom,skip);
  const layer=document.createElement('div');layer.className='intro-dom-particles';dom.append(layer);
  let seed=88421;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const colors=['#93dded','#d389f6','#efd29b'];
  function star(){const el=document.createElement('i');el.className='intro-dom-star';el.style.left=(rand()*100)+'%';el.style.top=(rand()*100)+'%';el.style.setProperty('--tint',colors[Math.floor(rand()*3)]);el.style.setProperty('--duration',(1.8+rand()*2.9)+'s');el.style.setProperty('--delay',(-rand()*3)+'s');layer.append(el);}
  if(!reduced)for(let i=0;i<80;i++)star();
  const img=document.createElement('img');img.className='intro-dom-logo';img.alt='';img.decoding='async';dom.append(img);
  let usedBackup=false;
  function createPoints(){
   if(done||sampled||reduced)return;sampled=true;
   let points=[];
   try{
    const c=document.createElement('canvas');c.width=96;c.height=Math.max(1,Math.round(96*img.naturalHeight/img.naturalWidth));const g=c.getContext('2d',{willReadFrequently:true});
    if(!g)throw Error('Canvas sample unavailable');
    g.drawImage(img,0,0,c.width,c.height);const d=g.getImageData(0,0,c.width,c.height).data;
    for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){let i=(y*c.width+x)*4;if(d[i+3]>100&&Math.max(d[i],d[i+1],d[i+2])>55)points.push({x:(x+.5)/c.width,y:(y+.5)/c.height});}
   }catch{}
   if(!points.length)for(let i=0;i<96;i++){const a=rand()*Math.PI*2;points.push({x:.5+.42*Math.cos(a),y:.5+.43*Math.sin(a)});}
   for(let i=points.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[points[i],points[j]]=[points[j],points[i]];}
   const spread=Math.min(innerWidth,innerHeight);
   for(const p of points.slice(0,isMobile?150:240)){
    const el=document.createElement('i');el.className='intro-dom-particle';
    const a=rand()*Math.PI*2,r=spread*(.24+rand()*.64);
    el.style.setProperty('--dx',Math.round(Math.cos(a)*r)+'px');el.style.setProperty('--dy',Math.round(Math.sin(a)*r)+'px');el.style.setProperty('--tint',colors[Math.floor(rand()*3)]);const duration=1.45+rand()*.55,delay=rand()*.28;el.style.setProperty('--duration',duration+'s');el.style.setProperty('--delay',delay+'s');el.style.setProperty('--gather-end',(duration+delay)+'s');el.style.setProperty('--float-x',Math.round(Math.cos(a)*5)+'px');el.style.setProperty('--float-y',Math.round(Math.sin(a)*5)+'px');el.style.setProperty('--float-duration',(2.1+p.x*1.3)+'s');
    layer.append(el);domPoints.push({el,x:p.x,y:p.y});
   }
   positionPoints();
  }
  img.onload=()=>{if(done)return;logoLoaded=performance.now();img.classList.add('is-logo-ready');createPoints();if(ready)finishDom();};
  img.onerror=()=>{if(!usedBackup){usedBackup=true;img.src='/assets/LogoWeb.png';}else{logoUnavailable=true;img.style.display='none';const word=document.createElement('span');word.className='intro-dom-wordmark';word.textContent='NGT';dom.append(word);createPoints();if(ready)finishDom();}};
  img.src=logo;signal('started');paintedSoon();overlay.dataset.introEngine='dom';
  if(ready)finishDom();
 }
 function startWorker(){
  try{
   if(!window.Worker||!canvas.transferControlToOffscreen)throw Error('Worker canvas unavailable');
   worker=new Worker(new URL('./intro-worker.js?v=60',base));worker.onmessage=({data})=>{if(!worker||done)return;if(data.phase==='error'){domFallback();return;}if(data.phase==='heartbeat'){lastHeartbeat=performance.now();paintedSoon();return;}if(data.phase==='painted-logo'){paintedLogo=true;lastHeartbeat=performance.now();overlay.dataset.particles='visible';paintedSoon();return;}if(data.phase==='sampled')return;signal(data.phase);};
   worker.onerror=domFallback;
   const off=canvas.transferControlToOffscreen();worker.postMessage({type:'init',canvas:off,logo,reduced,...dims()},[off]);
   overlay.dataset.introEngine='worker';lastHeartbeat=performance.now();const workerStart=lastHeartbeat;healthTimer=setInterval(()=>{if(document.hidden){lastHeartbeat=performance.now();return;}const now=performance.now();if(now-lastHeartbeat>2200||(!paintedLogo&&now-workerStart>6500))domFallback();},500);
  }catch{domFallback();}
 }
 window.brandIntro={skipped:false,startedAt,whenPainted,get phase(){return phase;},setProgress(p){if(!Number.isFinite(p))return;const next=Math.max(progress,Math.min(1,p));if(next-progress<.005&&next!==1)return;progress=next;worker?.postMessage({type:'progress',p:progress});},progress(){return progress;},finish(ok){
  if(ready)return;ready=true;phase='forming';progress=1;
  if(!ok){root.classList.add('static');root.classList.remove('ready');root.style.setProperty('--hero','1');root.style.setProperty('--mission','1');}
  overlay.dataset.result=ok?'rendered':'fallback';clearTimeout(watchdog);skip.hidden=true;
  if(dom)finishDom();else if(worker){worker.postMessage({type:'finish'});exitTimer=setTimeout(()=>{if(!done){if(phase==='revealing')signal('done');else domFallback();}},6500);}else domFallback();
 }};
 addEventListener('resize',resize,{passive:true});
 skip.addEventListener('click',()=>{window.brandIntro.skipped=true;window.brandIntro.finish(false);});
 watchdog=setTimeout(()=>{if(!ready)skip.hidden=false;},45000);
 // Independent compositor layers keep ambient motion alive even when a loading task stalls the canvas.
 if(!reduced){
  const ambient=document.createElement('div');ambient.className='intro-ambient-v54';ambient.setAttribute('aria-hidden','true');
  let seed=1947;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let k=0;k<2;k++){
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
   svg.setAttribute('viewBox','0 0 1000 650');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('class','intro-v54-stars intro-v54-stars-'+k);
   for(let i=0;i<68;i++){const dot=document.createElementNS(svg.namespaceURI,'circle');dot.setAttribute('cx',(random()*1000).toFixed(1));dot.setAttribute('cy',(random()*650).toFixed(1));dot.setAttribute('r',(1.0+random()*1.2).toFixed(2));dot.setAttribute('fill',['#93dded','#bd8de2','#efd29b'][i%3]);dot.setAttribute('opacity',(.58+random()*.40).toFixed(2));svg.append(dot);}
   ambient.append(svg);
  }
  overlay.insertBefore(ambient,canvas);
 }
 if(reduced)domFallback();else startWorker();
})();
