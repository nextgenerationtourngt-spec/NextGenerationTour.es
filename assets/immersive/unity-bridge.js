// Unity is opt-in until the build and art direction have been approved.
const root=document.documentElement,host=document.querySelector('.xr-world'),hud=document.querySelector('.xr-chapter');
const query=new URLSearchParams(location.search);
const allowed=query.get('motion')==='1'||!matchMedia('(prefers-reduced-motion: reduce)').matches;
const labels={es:['Cargando mundo 3D','Motor Unity disponible','Versión Unity no compilada','Activar mundo 3D'],en:['Loading 3D world','Unity engine ready','Unity build not available','Enable 3D world'],de:['3D-Welt wird geladen','Unity bereit','Unity-Build fehlt','3D-Welt aktivieren'],fr:['Chargement du monde 3D','Unity prêt','Version Unity indisponible','Activer le monde 3D']}[root.lang.slice(0,2)]||['Loading world','Unity ready','Unity build missing','Enable 3D world'];
const selectors=['.hero','.mision','.proceso-header','.proceso-quote','#experiences','#empresas','#contact','.ngt-explora'];
let instance,anchors=[],ready=false,frame=0,lastValue=-1,mouseDirty=false,pointer='0,0';
function measure(){anchors=selectors.map((s,i)=>{const e=document.querySelector(s);return e?e.getBoundingClientRect().top+scrollY-(i?innerHeight*.20:0):0});anchors[0]=0;for(let i=1;i<anchors.length;i++)anchors[i]=Math.max(anchors[i],anchors[i-1]+1)}
function progress(){let n=0;while(n<anchors.length-2&&scrollY>=anchors[n+1])n++;return n+Math.min(1,Math.max(0,(scrollY-anchors[n])/(anchors[n+1]-anchors[n])))}
function schedule(){if(!frame)frame=requestAnimationFrame(send)}
function send(){frame=0;if(!instance||!ready)return;const p=progress();if(Math.abs(p-lastValue)>.0001){instance.SendMessage('WorldDirector','SetScroll',p);lastValue=p}if(mouseDirty){instance.SendMessage('WorldDirector','SetPointer',pointer);mouseDirty=false}}
function resize(){measure();const c=host.querySelector('canvas');if(c){const ratio=Math.min(devicePixelRatio,innerWidth<900?1.15:1.5);c.width=Math.round(innerWidth*ratio);c.height=Math.round(innerHeight*ratio)}schedule()}
function status(text){if(hud)hud.textContent=text}
function script(url){return new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=url;s.onload=resolve;s.onerror=()=>reject(new Error('Missing Unity loader: '+url));document.head.append(s)})}
function button(){const a=document.createElement('a');a.className='xr-enable';a.textContent=labels[3];const u=new URL(location.href);u.searchParams.set('motion','1');a.href=u.href;document.querySelector('.hero').append(a)}
async function run(){
  if(!host)return;
  if(!allowed){status(labels[3]);button();return}
  root.classList.add('xr-motion-forced');
  status(labels[0]);host.dataset.xrState='loading-unity';
  const base='/assets/immersive/unity-build/Build/unity-build';
  const c=document.createElement('canvas');c.setAttribute('aria-hidden','true');host.append(c);resize();
  const onReady=()=>{ready=true;schedule()};
  window.addEventListener('immersive-unity-ready',onReady,{once:true});
  try {
    await script(base+'.loader.js');
    instance=await window.createUnityInstance(c,{dataUrl:base+'.data',frameworkUrl:base+'.framework.js',codeUrl:base+'.wasm',streamingAssetsUrl:'/assets/immersive/unity-build/StreamingAssets',companyName:'Next Generation Tour',productName:'Immersive World',productVersion:'0.1',matchWebGLToCanvasSize:true,devicePixelRatio:Math.min(devicePixelRatio,1.5)},p=>status(labels[0]+' '+Math.round(p*100)+'%'));
    if(!ready){await new Promise((resolve,reject)=>{let timeout=setTimeout(()=>reject(new Error('Unity WorldDirector did not signal readiness')),10000);window.addEventListener('immersive-unity-ready',()=>{clearTimeout(timeout);resolve()},{once:true})})}
    root.classList.add('xr-ready','unity-world-active');host.dataset.xrState='ready-unity';status(labels[1]);measure();schedule();
    addEventListener('scroll',schedule,{passive:true});addEventListener('resize',resize,{passive:true});
    if('ResizeObserver'in window)new ResizeObserver(()=>{measure();schedule()}).observe(document.body);
    addEventListener('pointermove',e=>{pointer=((e.clientX/innerWidth)*2-1).toFixed(3)+','+((e.clientY/innerHeight)*2-1).toFixed(3);mouseDirty=true;schedule()},{passive:true});
  } catch(error) {
    console.error('Unity initialization failed:',error);
    if(instance){try{await instance.Quit()}catch{}}
    host.replaceChildren();host.dataset.xrState='unity-unavailable';status(labels[2]);root.classList.remove('unity-world-active','xr-ready');
    // Remain on the original functional HTML, not an invisible failing canvas.
  }
}
run();
