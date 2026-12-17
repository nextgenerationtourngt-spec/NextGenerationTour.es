/* V66 — NGT cinematic loading film. No particle renderer, frame loop or runtime rasterization. */
(()=>{
 const root=document.documentElement,overlay=document.getElementById('brand-intro'),skip=document.getElementById('intro-continue');
 if(!overlay||!skip)return;
 const base=document.currentScript.src,query=new URLSearchParams(location.search);
 const reduced=query.get('motion')==='0'||(query.get('motion')!=='1'&&matchMedia('(prefers-reduced-motion: reduce)').matches);
 const mobile=innerWidth<851||matchMedia('(pointer:coarse)').matches||query.get('lite')==='1';
 let phase='loading',ready=false,done=false,progress=0,painted=false,playing=false,startedAt=performance.now(),firstAt=0,readyTimer=0,exitTimer=0,watchdog=0,paintTimer=0,logoTimer=0,resolvePaint;
 const whenPainted=new Promise(r=>resolvePaint=r);
 const releasePaint=()=>{if(!painted){painted=true;resolvePaint();}};
 const canvas=document.getElementById('brand-intro-canvas');if(canvas)canvas.remove();
 root.classList.add('intro-running');overlay.dataset.introEngine='video-v66';
 const style=document.createElement('style');
 style.textContent=[
 '#brand-intro{background:radial-gradient(ellipse at center,#0d0b20,#050610 68%);}',
 '#brand-intro .v66-stage{position:absolute;inset:0;display:grid;place-items:center;overflow:hidden;pointer-events:none;}',
 '#brand-intro .v66-film{position:absolute;left:50%;top:50%;width:min(100vw,100svh,920px);aspect-ratio:1;transform:translate(-50%,-50%);overflow:visible;}',
 '#brand-intro .v66-video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;display:block;opacity:0;transition:opacity .35s ease;pointer-events:none;}',
 '#brand-intro .v66-film.has-frame .v66-video{opacity:1;}',
 '#brand-intro .v66-poster{position:absolute;inset:0;display:block;width:100%;height:100%;opacity:1;transition:opacity .35s ease;pointer-events:none;}',
 '#brand-intro .v66-film.has-frame .v66-poster{opacity:0;}',
 '#brand-intro .v66-logo{position:absolute;left:50%;top:50%;width:min(61vw,61svh,560px);max-height:44svh;object-fit:contain;transform:translate(-50%,-50%) scale(.98);opacity:0;transition:opacity 1.15s ease,transform 1.15s cubic-bezier(.2,.65,.2,1);pointer-events:none;}',
 '#brand-intro .v66-word{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font:500 clamp(42px,14vw,130px)/1 Georgia,serif;color:#93DDED;letter-spacing:.12em;opacity:0;transition:opacity .85s ease;}',
 '#brand-intro .v66-stage.is-forming .v66-film{transform:translate(-50%,-50%) scale(.82);opacity:0;transition:transform 1.6s cubic-bezier(.25,.65,.3,1),opacity 1.6s ease;}',
 '#brand-intro .v66-stage.is-forming .v66-logo{transform:translate(-50%,-50%) scale(1);opacity:1;}',
 '#brand-intro .v66-stage.is-forming .v66-word{opacity:1;}',
 '#brand-intro .v66-stage.is-exiting .v66-logo,#brand-intro .v66-stage.is-exiting .v66-word{opacity:0;transition:opacity .85s ease;}',
 '#brand-intro .v66-stage.reduced .v66-film,#brand-intro .v66-stage.reduced .v66-logo,#brand-intro .v66-stage.reduced .v66-word{transition:none;}',
 '#brand-intro #intro-continue{z-index:2;}'
 ].join('\n');document.head.append(style);
 const make=(tag,cls,parent)=>{const el=document.createElement(tag);el.className=cls;parent.append(el);return el;};
 const stage=document.createElement('div');stage.className='v66-stage'+(reduced?' reduced':'');stage.setAttribute('aria-hidden','true');overlay.insertBefore(stage,skip);
 const film=make('div','v66-film',stage);
 // Lightweight static poster is visible immediately, only until the first decoded frame.
 const poster=make('img','v66-poster',film);poster.alt='';
 const palette=['#1CB4EF','#93DDED','#A952AA','#89226E'];let dots='';
 for(let k=0;k<3;k++){const n=[30,40,50][k],r=[101,156,212][k];for(let i=0;i<n;i++){const a=Math.PI*2*i/n+k*.17,x=250+Math.cos(a)*r,y=250+Math.sin(a)*r,c=palette[k],s=i%10===0?2.5:1.0;dots+='<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="'+s+'" fill="'+c+'" opacity=".72"/>';}}
 poster.src='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500">'+dots+'</svg>');
 const video=make('video','v66-video',film);video.muted=true;video.defaultMuted=true;video.playsInline=true;video.loop=true;video.autoplay=!reduced;video.preload='auto';video.setAttribute('muted','');video.setAttribute('playsinline','');video.disablePictureInPicture=true;video.disableRemotePlayback=true;
 const logo=make('img','v66-logo',stage);logo.alt='';logo.decoding='async';logo.fetchPriority='high';let logoReady=false,logoFailed=false,usedBackup=false;
 const showFrame=()=>{if(done)return;film.classList.add('has-frame');overlay.dataset.videoFrame='ready';if(!firstAt)firstAt=performance.now();releasePaint();};
 const play=()=>{if(done||reduced||playing||document.hidden)return;const p=video.play();if(p&&p.catch)p.catch(()=>{overlay.dataset.videoPlayback='blocked';});};
 video.addEventListener('loadeddata',()=>{if(!video.requestVideoFrameCallback||video.paused)showFrame();});
 video.addEventListener('playing',()=>{playing=true;overlay.dataset.videoPlayback='playing';if(video.requestVideoFrameCallback)video.requestVideoFrameCallback(showFrame);else showFrame();});
 video.addEventListener('pause',()=>{playing=false;});
 video.addEventListener('waiting',()=>{overlay.dataset.videoPlayback='buffering';});
 video.addEventListener('error',()=>{overlay.dataset.videoPlayback='fallback';releasePaint();});
 function retry(){if(!done&&!ready)play();}
 document.addEventListener('pointerdown',retry,{passive:true});document.addEventListener('visibilitychange',retry);
 if(!reduced){video.src=new URL('./intro-v66-'+(mobile?480:720)+'.mp4?v=66',base).href;play();}
 else {film.style.display='none';releasePaint();}
 function setLogoFallback(){if(logoFailed)return;logoFailed=true;logo.hidden=true;const word=make('span','v66-word',stage);word.textContent='NGT';logoReady=true;if(ready)complete();}
 logo.onload=()=>{logoReady=true;if(ready)complete();};
 logo.onerror=()=>{if(!usedBackup){usedBackup=true;logo.src='/assets/LogoWeb.png';}else setLogoFallback();};
 logo.src=new URL('./intro-logo.webp?v=35',base).href;
 paintTimer=setTimeout(releasePaint,1400);
 function end(){
  if(done)return;done=true;phase='done';overlay.hidden=true;root.classList.remove('intro-running','intro-reveal');clearTimeout(readyTimer);clearTimeout(exitTimer);clearTimeout(watchdog);clearTimeout(paintTimer);clearTimeout(logoTimer);video.pause();video.removeAttribute('src');video.load();stage.remove();style.remove();document.removeEventListener('pointerdown',retry);document.removeEventListener('visibilitychange',retry);releasePaint();window.dispatchEvent(new Event('ngt-intro-ready'));
 }
 let completing=false;
 function complete(){
  if(done||!ready||!logoReady||completing)return;completing=true;clearTimeout(logoTimer);
  // The film may loop indefinitely. Only a real readiness signal starts formation.
  const wait=reduced?0:Math.max(0,(firstAt||startedAt)+1050-performance.now());
  readyTimer=setTimeout(()=>{
   if(done)return;stage.classList.add('is-forming');
   exitTimer=setTimeout(()=>{
    if(done)return;phase='revealing';root.classList.add('intro-reveal');overlay.classList.add('intro-dissolving');stage.classList.add('is-exiting');
    // Pause only after the film is invisible; never freeze during formation.
    video.pause();exitTimer=setTimeout(end,reduced?280:1250);
   },reduced?250:1750);
  },wait);
 }
 window.brandIntro={skipped:false,startedAt,whenPainted,get phase(){return phase;},setProgress(p){if(Number.isFinite(p))progress=Math.max(progress,Math.min(1,p));},progress(){return progress;},finish(ok){
  if(ready||done)return;ready=true;phase='forming';progress=1;clearTimeout(watchdog);skip.hidden=true;overlay.dataset.result=ok?'rendered':'fallback';
  if(!ok){root.classList.add('static');root.classList.remove('ready');root.style.setProperty('--hero','1');root.style.setProperty('--mission','1');}
  if(logoReady)complete();else logoTimer=setTimeout(setLogoFallback,1800);
 }};
 skip.addEventListener('click',()=>{window.brandIntro.skipped=true;window.brandIntro.finish(false);});
 watchdog=setTimeout(()=>{if(!ready)skip.hidden=false;},45000);
})();
