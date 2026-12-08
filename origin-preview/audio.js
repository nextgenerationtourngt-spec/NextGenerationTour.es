// V56: streaming ambient audio, gesture-safe unlock, no startup MP3 decode of the music.
const button=document.getElementById('audio-toggle');
const labels=window.NGT_LOCALE?.audio||['Activar sonido','Silenciar sonido'];
let enabled=true;try{enabled=localStorage.getItem('ngt-audio-enabled')!=='0'}catch{}
const url=name=>new URL('../assets/audio/'+name,import.meta.url).href;
const music=new Audio();music.loop=true;music.preload='none';music.volume=.33;music.src=url('atmosfera-web.mp3');
let context,master,fxGain,rockGain,fxBuffer,rockBuffer,fx,rock,loading=null,previous=null,previousBreak=null,playPending=null,introDone=!document.documentElement.classList.contains('intro-running');
function audible(){return enabled&&!music.paused&&!music.ended&&!document.hidden;}
function updateButton(){if(!button)return;const on=audible();button.setAttribute('aria-pressed',String(on));button.setAttribute('aria-label',labels[on?1:0]);button.title=labels[on?1:0];button.textContent=enabled?'♫':'♫ ×';button.dataset.audioState=on?'playing':enabled?'waiting':'muted';}
for(const event of ['playing','pause','ended','error','waiting'])music.addEventListener(event,updateButton);
function setup(){if(context&&context.state!=='closed')return true;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;context=new AC();master=context.createGain();master.gain.value=enabled?1:0;master.connect(context.destination);fxGain=context.createGain();fxGain.gain.value=.46;fxGain.connect(master);rockGain=context.createGain();rockGain.gain.value=.25;rockGain.connect(master);context.addEventListener('statechange',updateButton);return true;}
function loadEffects(){if(loading||!context||!introDone||!enabled)return;const load=async name=>{const r=await fetch(url(name));if(!r.ok)throw Error(name+' '+r.status);return context.decodeAudioData(await r.arrayBuffer());};loading=Promise.allSettled([fxBuffer?Promise.resolve():load('transition.mp3').then(b=>fxBuffer=b),rockBuffer?Promise.resolve():load('rock-break.mp3').then(b=>rockBuffer=b)]).then(results=>{if(results.some(r=>r.status==='rejected')){loading=null;console.warn('NGT: audio effect unavailable',results);}});}
function unlock(userGesture=false){if(!enabled||document.hidden)return;try{if(setup()){master.gain.setTargetAtTime(1,context.currentTime,.06);if(context.state!=='running')context.resume().catch(()=>{});loadEffects();}}catch(e){console.warn('NGT audio:',e);}
 if((introDone||userGesture)&&music.paused&&!playPending){try{const p=music.play();playPending=p;Promise.resolve(p).catch(()=>{}).finally(()=>{playPending=null;updateButton();});}catch{}}
 updateButton();
}
function stopEffects(){for(const source of [fx,rock]){try{source?.stop()}catch{}}fx=rock=null;}
function gesture(e){if(e.target===button||button?.contains(e.target))return;if(e.type==='keydown'&&e.repeat)return;if(enabled)unlock(true);}
button?.addEventListener('click',()=>{enabled=!(audible()||enabled&&playPending);try{localStorage.setItem('ngt-audio-enabled',enabled?'1':'0')}catch{}if(enabled)unlock(true);else{music.pause();stopEffects();if(master)master.gain.setTargetAtTime(0,context.currentTime,.06);}updateButton();});
for(const event of ['pointerup','touchend','click','keydown'])window.addEventListener(event,gesture,{passive:true});
updateButton();window.addEventListener('ngt-intro-ready',()=>{introDone=true;unlock();},{once:true});if(introDone)unlock();
function oneShot(buffer,gain,old){if(!enabled||!buffer||context?.state!=='running')return old;try{old?.stop()}catch{}const source=context.createBufferSource();source.buffer=buffer;source.connect(gain);source.start();return source;}
export function updateAudio(y,l,fragmentation=0,fastReturn=false){if(!l?.H)return;if(fastReturn){stopEffects();previous=y;previousBreak=fragmentation;return;}const zones=[[l.umbral-l.H*.65,l.gafas],[l.construccion-l.H*1.45,l.construccion],[l['que-hacemos']-l.H*.12,l.limit+l.H]];if(previous!==null){if(fx&&zones.some(([start,end])=>previous>=start&&previous<end&&(y>=end||y<start))){try{fx.stop()}catch{}fx=null;}if(y>previous){const hit=zones.find(([start,end])=>previous<start&&y>=start&&y<end);if(hit)fx=oneShot(fxBuffer,fxGain,fx);if(previousBreak!==null&&previousBreak<.12&&fragmentation>=.12&&y<l['que-hacemos'])rock=oneShot(rockBuffer,rockGain,rock);}}previous=y;previousBreak=fragmentation;}
document.addEventListener('visibilitychange',()=>{if(document.hidden){music.pause();stopEffects();context?.suspend().catch(()=>{});}else if(enabled)unlock();});
