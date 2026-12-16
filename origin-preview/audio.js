// V57: default-on ambient streaming; retry on the earliest trusted activation.
const button=document.getElementById('audio-toggle');
const labels=window.NGT_LOCALE?.audio||['Activar sonido','Silenciar sonido'];
let enabled=true;try{enabled=localStorage.getItem('ngt-audio-enabled')!=='0'}catch{}
const url=name=>new URL('../assets/audio/'+name,import.meta.url).href;
const music=new Audio();music.loop=true;music.preload='metadata';music.volume=.33;music.src=url('atmosfera-web.mp3');
let context,master,fxGain,rockGain,fxBuffer,rockBuffer,fx,rock,loading=null,previous=null,previousBreak=null,playPending=null,isPlaying=false,introDone=!document.documentElement.classList.contains('intro-running');
function audible(){return enabled&&isPlaying&&!music.paused&&!music.ended&&!document.hidden;}
function updateButton(){if(!button)return;const on=audible(),label=on?labels[1]:labels[0];button.setAttribute('aria-pressed',String(on));button.setAttribute('aria-label',label);button.title=label;button.textContent=enabled?'♫':'♫ ×';button.dataset.audioState=on?'playing':enabled?'waiting':'muted';}
music.addEventListener('playing',()=>{isPlaying=true;updateButton();});
for(const event of ['pause','ended','error','waiting'])music.addEventListener(event,()=>{isPlaying=false;updateButton();});
function setup(){if(context&&context.state!=='closed')return true;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;context=new AC();master=context.createGain();master.gain.value=enabled?1:0;master.connect(context.destination);fxGain=context.createGain();fxGain.gain.value=.46;fxGain.connect(master);rockGain=context.createGain();rockGain.gain.value=.25;rockGain.connect(master);context.addEventListener('statechange',()=>{if(context.state==='running')loadEffects();updateButton();});return true;}
function loadEffects(){if(loading||context?.state!=='running'||!introDone||!enabled)return;const load=async name=>{const r=await fetch(url(name));if(!r.ok)throw Error(name+' '+r.status);return context.decodeAudioData(await r.arrayBuffer());};loading=Promise.allSettled([fxBuffer?Promise.resolve():load('transition.mp3').then(b=>fxBuffer=b),rockBuffer?Promise.resolve():load('rock-break.mp3').then(b=>rockBuffer=b)]).then(results=>{if(results.some(r=>r.status==='rejected')){loading=null;console.warn('NGT: audio effect unavailable',results);}});}
function unlock(userGesture=false){if(!enabled||document.hidden)return;try{if(setup()){master.gain.setTargetAtTime(1,context.currentTime,.06);if(context.state!=='running')context.resume().catch(()=>{});loadEffects();}}catch(e){console.warn('NGT audio:',e);}
 if((music.paused||userGesture&&!isPlaying)&&(!playPending||userGesture)){try{const p=music.play();playPending=p;Promise.resolve(p).catch(()=>{}).finally(()=>{if(playPending===p)playPending=null;updateButton();});}catch{}}
 updateButton();
}
function stopEffects(){for(const source of [fx,rock]){try{source?.stop()}catch{}}fx=rock=null;}
function gesture(e){if(!e.isTrusted||e.target===button||button?.contains(e.target))return;if(e.type==='keydown'&&e.repeat)return;if(e.type==='pointerdown'&&e.pointerType!=='mouse')return;if(enabled&&(!isPlaying||context?.state!=='running'))unlock(true);}
button?.addEventListener('click',()=>{enabled=!audible();try{localStorage.setItem('ngt-audio-enabled',enabled?'1':'0')}catch{}if(enabled)unlock(true);else{music.pause();stopEffects();if(master)master.gain.setTargetAtTime(0,context.currentTime,.06);}updateButton();});
for(const event of ['pointerdown','pointerup','touchend','click','keydown'])window.addEventListener(event,gesture,{passive:true,capture:true});
updateButton();window.addEventListener('ngt-intro-ready',()=>{introDone=true;unlock();},{once:true});unlock();window.addEventListener('pageshow',()=>{if(enabled)unlock();});
function oneShot(buffer,gain,old){if(!enabled||!buffer||context?.state!=='running')return old;try{old?.stop()}catch{}const source=context.createBufferSource();source.buffer=buffer;source.connect(gain);source.start();return source;}
export function updateAudio(y,l,fragmentation=0,fastReturn=false){if(!l?.H)return;if(fastReturn){stopEffects();previous=y;previousBreak=fragmentation;return;}const zones=[[l.umbral-l.H*.65,l.gafas],[l.construccion-l.H*.95,l.construccion],[l['que-hacemos']-l.H*.12,l.limit+l.H]];if(previous!==null){if(fx&&zones.some(([start,end])=>previous>=start&&previous<end&&(y>=end||y<start))){try{fx.stop()}catch{}fx=null;}if(y>previous){const hit=zones.find(([start,end])=>previous<start&&y>=start&&y<end);if(hit)fx=oneShot(fxBuffer,fxGain,fx);if(previousBreak!==null&&previousBreak<.12&&fragmentation>=.12&&y<l['que-hacemos'])rock=oneShot(rockBuffer,rockGain,rock);}}previous=y;previousBreak=fragmentation;}
document.addEventListener('visibilitychange',()=>{if(document.hidden){music.pause();stopEffects();context?.suspend().catch(()=>{});}else if(enabled)unlock();});
