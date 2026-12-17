/* V72: independent native media audio. No AudioContext decoding on entry. */
const button=document.getElementById('audio-toggle'),labels=window.NGT_LOCALE?.audio||['Activar sonido','Silenciar sonido'];
let enabled=true;try{enabled=localStorage.getItem('ngt-audio-enabled')!=='0'}catch{}
function audio(name,volume,loop=false){const el=document.createElement('audio');el.src=new URL('../assets/audio/'+name,import.meta.url).href;el.preload='metadata';el.volume=volume;el.loop=loop;el.hidden=true;document.body.append(el);return el;}
const music=audio('atmosfera-web.mp3',.33,true),fx=audio('transition.mp3',.46),rock=audio('rock-break.mp3',.25);
let pending=null,previous=null,previousBreak=null;
function playing(){return enabled&&!music.paused&&!music.ended&&music.readyState>=2;}
function update(){if(!button)return;const on=playing(),label=on?labels[1]:labels[0];button.setAttribute('aria-pressed',String(on));button.setAttribute('aria-label',label);button.title=label;button.textContent=enabled?'♫':'♫ ×';button.dataset.audioState=on?'playing':enabled?'waiting':'muted';}
function start(trusted=false){if(!enabled||document.hidden||(!music.paused&&music.readyState>=2))return;if(pending&&!trusted)return;try{const promise=music.play();pending=promise;Promise.resolve(promise).catch(e=>{button&&(button.dataset.audioError=e.name);}).finally(()=>{if(pending===promise)pending=null;update();});}catch(e){update();}}
function stop(el){el.pause();try{el.currentTime=0}catch{}}
function effect(el){if(!enabled||!playing())return;try{el.currentTime=0;el.play()?.catch(()=>{});}catch{}}
for(const e of ['playing','pause','ended','waiting','canplay','error'])music.addEventListener(e,update);
button?.addEventListener('click',()=>{enabled=!playing();try{localStorage.setItem('ngt-audio-enabled',enabled?'1':'0')}catch{}if(enabled)start(true);else{music.pause();stop(fx);stop(rock);}update();});
function gesture(e){if(!e.isTrusted||e.target===button||button?.contains(e.target))return;if(e.type==='keydown'&&e.repeat)return;if(enabled)start(true);}
for(const e of ['pointerdown','pointerup','click','touchend','keydown','wheel'])window.addEventListener(e,gesture,{passive:true,capture:true});
window.addEventListener('ngt-intro-ready',()=>start(),{once:true});window.addEventListener('pageshow',()=>start());document.addEventListener('visibilitychange',()=>{if(document.hidden){music.pause();stop(fx);stop(rock);}else start();});update();start();
export function updateAudio(y,l,fragmentation=0,fastReturn=false){if(!l?.H)return;if(fastReturn){stop(fx);stop(rock);previous=y;previousBreak=fragmentation;return;}const zones=[[l.umbral-l.H*.65,l.gafas],[l.construccion-l.H*.95,l.construccion],[l['que-hacemos']-l.H*.12,l.limit+l.H]];if(previous!==null){if(!fx.paused&&zones.some(([a,b])=>previous>=a&&previous<b&&(y>=b||y<a)))stop(fx);if(y>previous){if(zones.some(([a,b])=>previous<a&&y>=a&&y<b))effect(fx);if(previousBreak!==null&&previousBreak<.12&&fragmentation>=.12&&y<l['que-hacemos'])effect(rock);}}previous=y;previousBreak=fragmentation;}
