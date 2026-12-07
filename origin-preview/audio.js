// Ambient music and independently loaded one-shot effects. Preference is on by default.
const button=document.getElementById('audio-toggle');
const labels=window.NGT_LOCALE?.audio||['Activar sonido','Silenciar sonido'];
let enabled=true;
let context,master,musicGain,fxGain,rockGain,music,fxBuffer,rockBuffer,fx,rock,loading=null,previous=null,previousBreak=null;
function audible(){return !!(enabled&&music&&context?.state==='running'&&!document.hidden)}
function updateButton(){const on=audible();button.setAttribute('aria-pressed',String(enabled));button.setAttribute('aria-label',labels[on?1:0]);button.title=labels[on?1:0];button.textContent=enabled?'♫':'♫ ×';button.dataset.audioState=on?'playing':enabled?'waiting':'muted';}
function setup(){if(context)return true;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;context=new AC();context.addEventListener('statechange',updateButton);master=context.createGain();master.gain.value=enabled?1:0;master.connect(context.destination);musicGain=context.createGain();musicGain.gain.value=.33;musicGain.connect(master);fxGain=context.createGain();fxGain.gain.value=.46;fxGain.connect(master);rockGain=context.createGain();rockGain.gain.value=.25;rockGain.connect(master);return true;}
function loadSounds(){if(loading)return loading;const load=async(name)=>{const r=await fetch(new URL('../assets/audio/'+name,import.meta.url));if(!r.ok)throw Error(name+' '+r.status);return context.decodeAudioData(await r.arrayBuffer());};
loading=Promise.allSettled([load('atmosfera-web.mp3').then(a=>{if(music)return;music=context.createBufferSource();music.buffer=a;music.loop=true;music.connect(musicGain);music.start();updateButton();}),load('transition.mp3').then(b=>fxBuffer=b),load('rock-break.mp3').then(b=>rockBuffer=b)]).then(results=>{results.forEach(r=>{if(r.status==='rejected')console.warn('NGT audio:',r.reason);});});return loading;}
function unlock(){if(!enabled||document.hidden)return;try{if(!setup())return;master.gain.setTargetAtTime(1,context.currentTime,.08);const resumed=context.state==='running'?Promise.resolve():context.resume();loadSounds();resumed.then(updateButton).catch(updateButton);updateButton();}catch(e){console.warn('NGT audio:',e);}}
function gesture(e){if(button.contains(e.target))return;if(e.type==='keydown'&&!['Enter',' ','ArrowDown','ArrowUp','PageDown','PageUp','Home','End','Tab'].includes(e.key))return;if(enabled&&(!context||context.state!=='running'||!loading))unlock();}
button.addEventListener('click',()=>{enabled=!audible();updateButton();if(enabled)unlock();else if(master)master.gain.setTargetAtTime(0,context.currentTime,.06);});
for(const event of ['pointerdown','pointerup','touchend','click','keydown'])window.addEventListener(event,gesture,{passive:true});
updateButton();
window.addEventListener('ngt-intro-ready',unlock,{once:true});unlock();
function oneShot(buffer,gain,old){if(!enabled||!buffer||context?.state!=='running')return old;if(old){try{old.stop()}catch{}}const source=context.createBufferSource();source.buffer=buffer;source.connect(gain);source.start();return source;}
export function updateAudio(y,l,fragmentation=0){if(!l?.H)return;const thresholds=[l.umbral-l.H*.65+(l.gafas-(l.umbral-l.H*.65))*.78,l.construccion-l.H*1.10+l.H*.10,l['que-hacemos']-l.H*.12];if(previous!==null&&y>previous){for(const t of thresholds){if(previous<t&&y>=t)fx=oneShot(fxBuffer,fxGain,fx);}if(previousBreak!==null&&previousBreak<.12&&fragmentation>=.12)rock=oneShot(rockBuffer,rockGain,rock);}previous=y;previousBreak=fragmentation;}
document.addEventListener('visibilitychange',()=>{if(document.hidden){context?.suspend().catch(()=>{});}else if(enabled)unlock();});
