/* V35 — continuous logo formation off the UI thread; native fallback. */
(()=>{
 const overlay=document.getElementById('brand-intro'),skip=document.getElementById('intro-continue'),root=document.documentElement;
 let canvas=document.getElementById('brand-intro-canvas'),worker=null,engine=null,ready=false,done=false,phase='loading',progress=0,watchdog;
 root.classList.add('intro-running');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches&&new URLSearchParams(location.search).get('motion')!=='1';
 const base=document.currentScript.src; const logo=new URL('./intro-logo.webp?v=35',base).href;
 const dims=()=>({w:innerWidth,h:innerHeight,dpr:devicePixelRatio||1});
 function signal(p){if(done)return;if(p==='started'){overlay.classList.add('intro-particles-started');}else if(p==='revealing'){phase='revealing';root.classList.add('intro-reveal');overlay.classList.add('intro-dissolving');}else if(p==='done'){done=true;phase='done';overlay.hidden=true;root.classList.remove('intro-running');removeEventListener('resize',resize);worker?.terminate();}}
 function resize(){const d=dims();if(worker)worker.postMessage({type:'resize',...d});else engine?.resize(d.w,d.h,d.dpr);}
 function fallback(){worker?.terminate();worker=null;const replacement=canvas.cloneNode(false);canvas.replaceWith(replacement);canvas=replacement;try{engine=createIntroParticles(canvas,signal,reduced);resize();signal('started');const img=new Image();img.onload=()=>engine.sample(img);img.onerror=()=>engine.fail();img.src=logo;engine.progress(progress);if(ready)engine.finish();}catch{signal('done');}}
 try{if(!window.Worker||!canvas.transferControlToOffscreen)throw Error('Worker canvas unsupported');worker=new Worker(new URL('./intro-worker.js?v=35',base));worker.onmessage=({data})=>data.phase==='error'?fallback():signal(data.phase);worker.onerror=()=>fallback();const off=canvas.transferControlToOffscreen();worker.postMessage({type:'init',canvas:off,logo,reduced,...dims()},[off]);}catch{fallback();}
 addEventListener('resize',resize,{passive:true});
 window.brandIntro={skipped:false,get phase(){return phase;},setProgress(p){progress=Math.max(progress,Math.min(1,p));if(worker)worker.postMessage({type:'progress',p:progress});else engine?.progress(progress);},progress(){return progress;},finish(ok){if(ready)return;ready=true;phase='forming';progress=1;if(!ok){root.classList.add('static');root.classList.remove('ready');root.style.setProperty('--hero','1');root.style.setProperty('--mission','1');}overlay.dataset.result=ok?'rendered':'fallback';clearTimeout(watchdog);skip.hidden=true;if(worker)worker.postMessage({type:'finish'});else engine?.finish();}};
 skip.addEventListener('click',()=>{window.brandIntro.skipped=true;window.brandIntro.finish(false);});watchdog=setTimeout(()=>{if(!ready)skip.hidden=false;},45000);
})();
