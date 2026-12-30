import {updateAudio} from './audio-v72.js';
import {createPortalLightCorridor} from './portal-light-corridor.js?v=57.1';
import {installCinematicNavigation} from './cinematic-navigation-v74.js';
import {pillarFactory} from './ritual-stone.js?v=67';
import {makeReferenceRelic} from './relic-reference-v75.js';
import {RGBELoader} from '../assets/immersive/vendor/loaders/RGBELoader.js';
import {makeAtmosphere} from './cinematic-art-v72.js';
import {engravedSector} from './engraved-stone.js?v=67';
import {makeTerrain} from './terrain-art-v81.js';
import {RoomEnvironment} from '../assets/immersive/vendor/environments/RoomEnvironment.js';
import * as T from '../assets/immersive/vendor/three.module.min.js';
import {GLTFLoader} from '../assets/immersive/vendor/loaders/GLTFLoader.js';
import {MeshoptDecoder} from '../assets/immersive/vendor/libs/meshopt_decoder.module.js';
const root=document.documentElement,world=document.querySelector('#world'),status=document.querySelector('#status');
/* V83 city background parallax: subtle, transform-only, off for reduced motion. */
(()=>{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;let tx=0,ty=0,cx=0,cy=0,raf=0;const apply=()=>{raf=0;cx+=(tx-cx)*.06;cy+=(ty-cy)*.06;root.style.setProperty('--city-x',cx.toFixed(2)+'px');root.style.setProperty('--city-y',cy.toFixed(2)+'px');if(Math.abs(tx-cx)>.05||Math.abs(ty-cy)>.05)raf=requestAnimationFrame(apply);};const kick=()=>{if(!raf)raf=requestAnimationFrame(apply);};
addEventListener('scroll',()=>{ty=-Math.min(scrollY,innerHeight)*.035;kick();},{passive:true});
addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;tx=(e.clientX/innerWidth-.5)*-14;ty=-Math.min(scrollY,innerHeight)*.035+(e.clientY/innerHeight-.5)*-8;kick();},{passive:true});
addEventListener('deviceorientation',e=>{if(e.gamma==null)return;tx=Math.max(-12,Math.min(12,e.gamma*.35));kick();},{passive:true});})();
const reduce=matchMedia('(prefers-reduced-motion: reduce)'),force=new URLSearchParams(location.search).get('motion')!=='0',lite=new URLSearchParams(location.search).get('lite')==='1',mobile=()=>innerWidth<851||lite||(innerWidth<1100&&matchMedia('(pointer:coarse)').matches);
const introProgress=p=>window.brandIntro?.setProgress?.(p);
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=x=>{x=clamp(x);return x*x*(3-2*x)},v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
let seed=93218;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const hash=(x,y,z=0)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(z,1597334677);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967295};
function noise(x,y,z=0){let i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),u=smooth(x-i),w=smooth(y-j),t=smooth(z-k);let a=mix(mix(hash(i,j,k),hash(i+1,j,k),u),mix(hash(i,j+1,k),hash(i+1,j+1,k),u),w),b=mix(mix(hash(i,j,k+1),hash(i+1,j,k+1),u),mix(hash(i,j+1,k+1),hash(i+1,j+1,k+1),u),w);return mix(a,b,t)}
const fb=(x,y,z=0)=>.55*noise(x,y,z)+.28*noise(x*2.12,y*2.12,z*2.12)+.12*noise(x*4.3,y*4.3,z*4.3)+.05*noise(x*9.1,y*9.1,z*9.1);
function fallback(err){document.querySelectorAll('[data-chapter-lock]').forEach(a=>a.removeAttribute('aria-disabled'));window.brandIntro?.finish(false);console.error('Origin preview:',err);world.dataset.state='error';world.dataset.error=String(err?.message||err);root.classList.remove('ready');root.classList.add('static');root.style.setProperty('--hero','1');root.style.setProperty('--mission','1');status.textContent=window.NGT_LOCALE.error;const a=document.createElement('a');a.href='/basic/'+document.documentElement.lang.slice(0,2)+'/';a.textContent=' 2D';status.append(a);world.replaceChildren();}
// Static recovery must not depend on the cinematic navigation clock.
document.addEventListener('click',e=>{if(!root.classList.contains('static')||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;const link=e.target.closest('a[href^="#"]');if(!link)return;const id=link.hash.slice(1);if(!['origen','mision','catalogo','empresas','contact','que-hacemos'].includes(id))return;e.preventDefault();e.stopImmediatePropagation();if(id==='catalogo'){location.href='/basic/'+document.documentElement.lang.slice(0,2)+'/';return;}document.getElementById(id)?.scrollIntoView({behavior:'auto'});},true);
async function start(){
 // Give the compositor a painted loading state before expensive GL initialization.
 if(window.brandIntro?.whenPainted)await window.brandIntro.whenPainted;
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 if(window.brandIntro?.skipped)return;
 const loadingYield=()=>new Promise(resolve=>{if(!document.hidden)requestAnimationFrame(()=>setTimeout(resolve,0));else setTimeout(resolve,16);});
 let lastInput=-Infinity,allowUrgentChapter=()=>false;
 for(const event of ['wheel','touchmove','pointerdown','keydown'])window.addEventListener(event,()=>{lastInput=performance.now();},{passive:true});
 async function chapterYield(){
  if(window.brandIntro?.phase!=='done'){if(globalThis.scheduler?.yield)await scheduler.yield();else await new Promise(r=>setTimeout(r,0));return;}
  // Let the input/compositor run, but never starve a section the visitor is approaching.
  const waitUntil=performance.now()+180;
  while(!document.hidden&&performance.now()-lastInput<260&&!allowUrgentChapter()&&performance.now()<waitUntil)await new Promise(r=>setTimeout(r,24));
  if(globalThis.scheduler?.postTask)await scheduler.postTask(()=>{}, {priority:'background'});else await new Promise(r=>setTimeout(r,0));
 }
 // Serialize CPU-heavy startup work while allowing network transfers in parallel.
 let startupQueue=Promise.resolve();function startupWork(fn){const next=startupQueue.then(async()=>{await loadingYield();return fn();});startupQueue=next.catch(()=>{});return next;}
 const debugIntro=new URLSearchParams(location.search).get('introdebug')==='1';const diagnostics={tasks:[],stages:[],frameGaps:[]};let taskObserver=null,diagnosticFrame=0;
 if(debugIntro){window.ngtIntroDiagnostics=diagnostics;try{taskObserver=new PerformanceObserver(list=>{for(const e of list.getEntries())if(diagnostics.tasks.length<500)diagnostics.tasks.push({start:Math.round(e.startTime),duration:Math.round(e.duration)});});taskObserver.observe({type:'longtask',buffered:true});}catch{}let previous=performance.now();function sampleFrame(now){const gap=now-previous;previous=now;if(gap>40&&diagnostics.frameGaps.length<500)diagnostics.frameGaps.push({at:Math.round(now),gap:Math.round(gap)});diagnosticFrame=requestAnimationFrame(sampleFrame);}diagnosticFrame=requestAnimationFrame(sampleFrame);window.addEventListener('ngt-intro-ready',()=>{setTimeout(()=>{taskObserver?.disconnect();cancelAnimationFrame(diagnosticFrame);},20000);},{once:true});}
 introProgress(.08);await loadingYield();
 const introMark=(name)=>{performance.mark('ngt-intro:'+name);if(debugIntro)diagnostics.stages.push({name,at:Math.round(performance.now())});};
 introMark('hero-load-start');
 // Begin network transfer immediately; decoding is deferred until the hero assets are built.
 const assetRoot=new URL('../assets/immersive/media/',import.meta.url);const assetManifest=fetch(new URL('./asset-manifest-v75.json',import.meta.url)).then(r=>r.ok?r.json():{}).catch(()=>({}));const assetURL=async name=>{const map=await assetManifest;return new URL(map[name]||name,assetRoot).href;};const glassesURL=()=>assetURL('gafas-desmontables.glb');
 let galleryProgress=0,endProgress=0,heroReady=false;
 const loadGlassesBytes=()=>glassesURL().then(url=>fetch(url,{priority:'low'})).then(async r=>{if(!r.ok)throw Error('Glasses HTTP '+r.status);galleryProgress=Math.max(galleryProgress,.12);try{updateNavProgress();}catch{}const totalBytes=Number(r.headers.get('content-length'))||0;if(!r.body?.getReader||!totalBytes){const bytes=await r.arrayBuffer();galleryProgress=Math.max(galleryProgress,.65);return bytes;}const reader=r.body.getReader(),chunks=[];let loadedBytes=0;for(;;){const{done,value}=await reader.read();if(done)break;chunks.push(value);loadedBytes+=value.byteLength;galleryProgress=Math.max(galleryProgress,.12+.53*Math.min(1,loadedBytes/totalBytes));try{updateNavProgress();}catch{}}const bytes=new Uint8Array(loadedBytes);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}galleryProgress=Math.max(galleryProgress,.65);try{updateNavProgress();}catch{}return bytes.buffer;}).catch(()=>null);
 // V56: museum and glasses downloads wait until the hero is visible.
 const renderer=new T.WebGLRenderer({antialias:!mobile()||(!lite&&(navigator.hardwareConcurrency||0)>=6&&(devicePixelRatio||1)>=2),powerPreference:lite?'low-power':'high-performance',alpha:true});renderer.setClearAlpha(0);
 // Keep the startup GPU queue short without gl.finish() or blocking waits.
 const gl=renderer.getContext();async function startupGPU(maxWait=1800,strict=false){if(gl.isContextLost())return false;if(!gl.fenceSync){await loadingYield();return true;}let fence,complete=false;try{fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);if(!fence){await loadingYield();return !strict;}gl.flush();const started=performance.now();await loadingYield();while(!gl.isContextLost()&&performance.now()-started<maxWait){const state=gl.clientWaitSync(fence,0,0);if(state===gl.ALREADY_SIGNALED||state===gl.CONDITION_SATISFIED){complete=true;break;}if(state===gl.WAIT_FAILED)break;await new Promise(r=>setTimeout(r,16));}}catch(e){console.warn('Startup GPU fence',e);}finally{if(fence&&!gl.isContextLost())gl.deleteSync(fence);}await loadingYield();return !gl.isContextLost()&&(complete||!strict);}
 // Mobile high-DPI budget with gradual, hysteretic adaptation. Never resize during a guided journey.
 let qualityScale=1;const qualityCap=()=>Math.min(Math.max(1,devicePixelRatio||1),lite?.85:mobile()?1.55:1.5,Math.sqrt((lite?400000:mobile()?1400000:4200000)/Math.max(1,innerWidth*innerHeight)),renderer.capabilities.maxTextureSize/Math.max(innerWidth,innerHeight));
 const currentPixelRatio=()=>qualityCap()*qualityScale;
 introProgress(.14);renderer.setDrawingBufferSize(innerWidth,innerHeight,currentPixelRatio());renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.shadowMap.enabled=!mobile();renderer.shadowMap.type=T.PCFSoftShadowMap;world.append(renderer.domElement);
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();if(mobile()&&!lite){const u=new URL(location.href);u.searchParams.set('lite','1');location.replace(u.href);}else{fallback('WebGL context lost');}},{once:true});
 const scene=new T.Scene();scene.background=null;scene.fog=new T.FogExp2(0x15152a,.0109);
 const camera=new T.PerspectiveCamera(43,innerWidth/innerHeight,.07,180);
 const pmrem=new T.PMREMGenerator(renderer);const hdrPromise=new RGBELoader().loadAsync(new URL('../assets/immersive/media/spruit_sunrise_1k.hdr',import.meta.url).href).catch(e=>{console.warn('HDR download:',e);return null;});
 async function prepareEnvironment(){const hdr=await hdrPromise;await startupWork(async()=>{introMark('environment-start');pmrem.compileEquirectangularShader();await startupGPU();let env;try{if(!hdr)throw Error('HDR unavailable');await loadingYield();env=pmrem.fromEquirectangular(hdr);hdr.dispose();world.dataset.ibl='spruit-sunrise-hdr'}catch(e){console.warn('HDR unavailable',e);await loadingYield();const room=new RoomEnvironment();env=pmrem.fromScene(room,.07);room.dispose();world.dataset.ibl='fallback'}scene.environment=env.texture;scene.environmentIntensity=.98;scene.environmentRotation.y=1.6;pmrem.dispose();await startupGPU();introMark('environment-end');});}
 introProgress(.22);await loadingYield();
 // Keep the warmed direct rendering path: no delayed allocation/compilation of bloom passes.
 const composer=null;const renderPass={scene,camera};
 // No GPU fence polling in the animation loop. Leave breathing room between frames.
 let renderedFrames=0,renderCost=0,lastRenderMs=0,frameFence=null,frameFenceAt=0,gpuBackPressure=0;
 function renderFrame(now,first=false){
  if(frameFence){try{const result=gl.clientWaitSync(frameFence,0,0);if(result===gl.TIMEOUT_EXPIRED&&now-frameFenceAt<200){gpuBackPressure++;return false;}gl.deleteSync(frameFence);}catch{}frameFence=null;}
  const start=performance.now();renderer.render(renderPass.scene,renderPass.camera);lastRenderMs=performance.now()-start;renderCost=renderCost*.92+lastRenderMs*.08;renderedFrames++;
  // A zero-timeout probe is non-blocking. No gl.finish() and no waiting on input.
  if(!first&&typeof gl.fenceSync==='function'&&typeof gl.clientWaitSync==='function'){try{frameFence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);frameFenceAt=now;gl.flush();}catch{frameFence=null;}}
  if(renderedFrames%30===1){world.dataset.drawCalls=String(renderer.info.render.calls);world.dataset.triangles=String(renderer.info.render.triangles);}return true;
 }
 async function chapterGPU(fn){await chapterYield();await fn();await chapterYield();}
 const hemi=new T.HemisphereLight(0xe2dfff,0x8c7897,1.16);scene.add(hemi);const key=new T.DirectionalLight(0xffdcab,1.72);key.position.set(3.8,12,-8.2);key.target.position.set(3,1,-4);key.castShadow=!mobile();key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:.1,far:50});key.shadow.normalBias=.04;key.shadow.bias=-.0002;key.shadow.autoUpdate=false;key.shadow.needsUpdate=true;scene.add(key,key.target);
 const rim=new T.DirectionalLight(0x7fcaff,1.5);rim.position.set(12,5,-10);scene.add(rim);
 const fill=new T.DirectionalLight(0xcfa2ff,1.30);fill.position.set(-6,7,13);scene.add(fill); const frontFill=new T.DirectionalLight(0xffe9cf,1.12);frontFill.position.set(7,5,13);scene.add(frontFill);
 const loadingManager=new T.LoadingManager();loadingManager.onProgress=(_url,loaded,total)=>introProgress(.30+.25*loaded/Math.max(1,total));const loader=new T.TextureLoader(loadingManager),gltf=new GLTFLoader(loadingManager);gltf.setMeshoptDecoder(MeshoptDecoder);const media=new URL('../assets/immersive/media/',import.meta.url);
 const textureRequests=new Map();async function tex(name,color=false){const key=name+'|'+color;if(textureRequests.has(key))return textureRequests.get(key);const request=(async()=>{const t=await loader.loadAsync(new URL(name,media).href);if(mobile()){await startupWork(()=>limitTexture(t,lite?640:color?1536:1024));}if(color)t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(mobile()?8:16,renderer.capabilities.getMaxAnisotropy());return t})();textureRequests.set(key,request);return request;}
 function limitTexture(t,max){const im=t?.image;if(!im||!im.width||!im.height||Math.max(im.width,im.height)<=max)return;const c=document.createElement('canvas'),scale=max/Math.max(im.width,im.height);c.width=Math.max(1,Math.round(im.width*scale));c.height=Math.max(1,Math.round(im.height*scale));const g=c.getContext('2d');if(!g)return;try{g.drawImage(im,0,0,c.width,c.height);t.image=c;t.needsUpdate=true;}catch(e){console.warn('Texture resize skipped',e);}}
 function compactModel(g){if(!mobile()||!g)return;const seen=new Set();g.scene.traverse(o=>{if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])for(const t of Object.values(m))if(t?.isTexture&&!seen.has(t)){seen.add(t);limitTexture(t,lite?640:t===m.map||t===m.emissiveMap?1536:1024);}});}
 // Fetch geometry concurrently; parse one GLB at a time to avoid simultaneous main-thread decoding.
 async function loadHeroModel(url){const response=await fetch(url);if(!response.ok)throw Error('Hero GLB HTTP '+response.status);const bytes=await response.arrayBuffer();return startupWork(async()=>{introMark('decode-model:'+url.pathname.split('/').pop());return gltf.parseAsync(bytes,new URL('.',url).href);});}
 async function compactHeroModel(g){if(!mobile()||!g)return;const seen=new Set(),jobs=[];g.scene.traverse(o=>{if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])for(const t of Object.values(m))if(t?.isTexture&&!seen.has(t)){seen.add(t);jobs.push([t,lite?640:t===m.map||t===m.emissiveMap?1536:1024]);}});for(const [t,max] of jobs){await startupWork(()=>limitTexture(t,max));}}
 introProgress(.30);
 const heroAssets=Promise.all([tex('dark_stone_color.webp',true),tex('dark_stone_normal.webp'),tex('dark_stone_orm.webp'),tex('wet_rock_color.webp',true),tex('wet_rock_normal.webp'),tex('wet_rock_orm.webp'),loadHeroModel(new URL('standing_stone_broad.glb',media)),loadHeroModel(new URL('standing_stone_slender.glb',media)),...['flagstone','moss_rock'].flatMap(n=>[tex(n+'_color.webp',true),tex(n+'_normal.webp'),tex(n+'_orm.webp')]),Promise.resolve(null),loadHeroModel(new URL('rock_1.glb',media)),...['rock_face_a.glb','rock_face_b.glb'].map(n=>loadHeroModel(new URL(n,media)))]);
 const extraHeroMaps=Promise.allSettled([tex('pillar-reference-column.webp',true),tex('relic-ancient-color.webp',true),tex('relic-ancient-emission.webp',true),tex('relic-ancient-normal.webp')]);
 const [[col,norm,orm,wet,wetN,wetORM,scanA,scanB,paveC,paveN,paveR,mossC,mossN,mossR,glassesGLTF,heroRockGLTF,...models]]=await Promise.all([heroAssets,prepareEnvironment()]);
 for(const g of [scanA,scanB,heroRockGLTF,...models]){await compactHeroModel(g);await loadingYield();}introProgress(.55);await loadingYield();
 const stone=new T.MeshStandardMaterial({map:col,normalMap:norm,roughnessMap:orm,aoMap:orm,aoMapIntensity:.86,roughness:.92,metalness:.02,color:0xa29a9c,normalScale:new T.Vector2(1.0,1.0)});
 const wetStone=new T.MeshStandardMaterial({map:wet,normalMap:wetN,roughnessMap:wetORM,aoMap:wetORM,aoMapIntensity:.9,roughness:.64,metalness:.055,color:0x9a949c,normalScale:new T.Vector2(1.08,1.08)});
 const paving=new T.MeshPhysicalMaterial({map:col,normalMap:norm,roughnessMap:orm,aoMap:orm,aoMapIntensity:.65,roughness:.48,metalness:.08,clearcoat:.24,clearcoatRoughness:.35,normalScale:new T.Vector2(1.1,1.1),color:0x9f9299});
 const mossMat=new T.MeshStandardMaterial({map:mossC,normalMap:mossN,roughnessMap:mossR,aoMap:mossR,aoMapIntensity:.8,roughness:.96,normalScale:new T.Vector2(.7,.7),color:0x9ba57c});
 const bronze=new T.MeshStandardMaterial({color:0xa17d58,metalness:.74,roughness:.31});
 const masonry=new T.MeshStandardMaterial({map:paveC,normalMap:paveN,roughnessMap:paveR,aoMap:paveR,aoMapIntensity:.68,roughness:.78,color:0x8b8589,normalScale:new T.Vector2(1.15,1.15)});
 const emit=(color,e=1)=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:e,roughness:.38});
 const cyan=emit(0x1cb4ef,1.1),purple=emit(0x89226e,1.6),gold=emit(0xc89560,.8);
 function mesh(parent,geo,mat,x=0,y=0,z=0){let m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m}
 function point(color,intensity,x,y,z,range=16){let l=new T.PointLight(color,intensity,range,2);l.position.set(x,y,z);scene.add(l);return l}
 function tube(parent,pts,r,mat){return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>v(...p))),64,r,7,false),mat)}
 function torus(parent,x,y,z,r,t,mat,flat=false){let o=mesh(parent,new T.TorusGeometry(r,t,8,112),mat,x,y,z);if(flat)o.rotation.x=-Math.PI/2;return o}
 // Entire sky is a soft celestial backdrop: smoother nebulae, richer stars, less grain.
 const skyMat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{time:{value:0}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
 varying vec3 d;uniform float time;
 float h(vec3 p){p=fract(p*.3183099+vec3(.1,.21,.31));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
 float fb(vec3 p){return n(p)*.55+n(p*2.0)*.27+n(p*4.0)*.12+n(p*8.0)*.06;}
 vec3 planet(vec3 bg,vec3 q,vec3 center,float radius,vec3 tint,float seed){
  center=normalize(center);vec3 ex=normalize(cross(vec3(0.,1.,0.),center));vec3 ey=cross(center,ex);
  vec2 p=vec2(dot(q,ex),dot(q,ey))/radius;float r=length(p);float front=dot(q,center);if(front<0.||r>1.09)return bg;
  float halo=exp(-max(0.,r-1.)*64.)*smoothstep(.7,1.,r);bg+=tint*halo*.16;
  if(r>1.)return bg;
  vec3 nn=vec3(p,sqrt(max(0.,1.-r*r)));vec3 sampleP=nn*3.+vec3(seed,seed*.7,seed*1.3);
  float terrain=fb(sampleP*1.8+vec3(fb(sampleP*2.1)*1.4));float detail=fb(sampleP*9.2);float ridges=pow(1.-abs(2.*fb(sampleP*5.6)-1.),5.);
  float clouds=pow(smoothstep(.45,.82,fb(sampleP*4.+vec3(terrain*2.))),2.);
  vec3 rock=mix(vec3(.016,.012,.033),tint*.45,smoothstep(.32,.72,terrain));rock+=tint*(detail*.12+ridges*.09);rock=mix(rock,vec3(.59,.43,.48)*.85,clouds*.50);
  float light=dot(nn,normalize(vec3(-.78,.43,.20)));float day=smoothstep(-.22,.53,light);float rim=pow(1.-nn.z,5.);float edgeLight=.22+.78*smoothstep(-.4,.45,light);
  vec3 surface=rock*(.15+day*1.42)+tint*rim*edgeLight*1.3+vec3(.38,.56,.85)*pow(r,24.)*edgeLight*.40;
  return mix(bg,surface,1.-smoothstep(.995,1.,r));
 }
 void main(){
  vec3 q=normalize(d);float side=smoothstep(-.34,.33,q.x);
  vec3 hue=mix(vec3(.22,.06,.40),vec3(.045,.21,.47),side);
  vec3 c=mix(vec3(.004,.004,.016),vec3(.003,.010,.025),side);
  float broad=fb(q*2.0+vec3(2.,5.,1.));float fine=fb(q*7.+vec3(broad*2.));
  float path=q.y-.04-.20*sin(q.x*3.8+q.z*1.8);float band=exp(-pow(path*5.8,2.));
  c+=hue*(.12+.55*smoothstep(.28,.83,broad)*band)*(.64+.36*fine);
  float wisps=exp(-pow((path+(fine-.5)*.14)*17.,2.));c+=hue*wisps*.32*pow(fine,1.8);
  c+=vec3(.19,.16,.26)*band*pow(fine,3.)*.35;
  vec3 grid=q*560.;float star=h(floor(grid));float spot=1.-smoothstep(.04,.29,length(fract(grid)-.5));
  c+=mix(vec3(.55,.73,1.),vec3(1.,.87,.70),h(floor(grid)+7.))*step(.967,star)*spot*(.28+1.5*star);
  vec3 g2=q*158.;float big=h(floor(g2));vec3 p2=fract(g2)-.5;float r=length(p2);c+=vec3(.84,.90,1.)*step(.978,big)*(exp(-r*r*110.)*.4+exp(-r*r*730.)*2.);
  c=planet(c,q,vec3(.18,.34,-1.),.245,vec3(.30,.46,.85),7.1);
  c=planet(c,q,vec3(-.35,.27,-1.),.064,vec3(.57,.25,.75),12.6);
  c=planet(c,q,vec3(.45,.26,-1.),.044,vec3(.31,.51,.82),3.7);
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});const sky=mesh(scene,new T.SphereGeometry(115,40,24),skyMat);sky.frustumCulled=false;sky.visible=false;/* V83: city image is the sky now */
 // Offline projection of the original shader: preserve the art, remove procedural fragment work.
 const skyImage=Promise.resolve(null);/* V83: no sky texture download */
 async function bakeSky(){const tex=await skyImage;if(!tex){world.dataset.sky='procedural';return;}tex.colorSpace=T.SRGBColorSpace;tex.wrapS=T.RepeatWrapping;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true;sky.material=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,toneMapped:false,uniforms:{time:{value:0},skyMap:{value:tex}},vertexShader:skyMat.vertexShader,fragmentShader:'varying vec3 d;uniform sampler2D skyMap;void main(){vec3 q=normalize(d);vec2 u=vec2(atan(q.x,q.z)/6.28318530718+.5,asin(clamp(q.y,-1.,1.))/3.14159265359+.5);gl_FragColor=texture2D(skyMap,u);\n#include <colorspace_fragment>\n}'});world.dataset.sky='precomputed';introMark('sky-texture-ready');await loadingYield();}

 function extract(g){g.scene.updateMatrixWorld(true);let best=null;g.scene.traverse(o=>{if(o.isMesh&&(!best||o.geometry.attributes.position.count>best.geometry.attributes.position.count))best=o});if(!best)throw Error('Rock scan has no mesh');let geo=best.geometry.clone();for(const name of ['position','normal','uv']){const attr=geo.getAttribute(name);if(!attr)continue;const values=new Float32Array(attr.count*attr.itemSize);for(let i=0;i<attr.count;i++){values[i*attr.itemSize]=attr.getX(i);values[i*attr.itemSize+1]=attr.getY(i);if(attr.itemSize>2)values[i*attr.itemSize+2]=attr.getZ(i)}geo.setAttribute(name,new T.BufferAttribute(values,attr.itemSize))}geo.applyMatrix4(best.matrixWorld);geo.computeBoundingBox();let b=geo.boundingBox,size=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());geo.translate(-c.x,-b.min.y,-c.z);geo.scale(1/size.y,1/size.y,1/size.y);geo.computeBoundingBox();if(!geo.getAttribute('uv')){geo=geo.index?geo.toNonIndexed():geo;const p=geo.getAttribute('position'),uv=new Float32Array(p.count*2),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),n=new T.Vector3();for(let i=0;i<p.count;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2);n.crossVectors(b.sub(a),c.sub(a)).normalize();let ax=Math.abs(n.x),ay=Math.abs(n.y),az=Math.abs(n.z);for(let j=0;j<3;j++){const k=i+j,x=p.getX(k),y=p.getY(k),z=p.getZ(k);uv[k*2]=(ax>=ay&&ax>=az?z:x)*2.8;uv[k*2+1]=(ay>=ax&&ay>=az?z:y)*2.8}}geo.setAttribute('uv',new T.BufferAttribute(uv,2))}return geo}

 // Optional exact user-selected asset, exported to GLB and supplied locally.
 try{if(new URLSearchParams(location.search).get('cliff')==='1'){models.push(await gltf.loadAsync(new URL('rocky-coastal-cliff.glb',media).href));world.dataset.islandAsset='rocky-coastal-cliff';}else world.dataset.islandAsset='local-photogrammetry';}catch(e){console.warn('Optional coastal cliff unavailable',e);world.dataset.islandAsset='local-photogrammetry';}
 const scans=[extract(scanA),extract(scanB)],dummy=new T.Object3D(),X=3.15,Z=-3.5;
 const lodData=await fetch(new URL('./rock-detail-v73.json',import.meta.url)).then(r=>{if(!r.ok)throw Error('Rock LOD HTTP '+r.status);return r.json();}).catch(e=>{console.warn('Rock detail LOD:',e);return null;});
 const indexHash=values=>{let h=2166136261;for(const v of values)h=Math.imul(h^v,16777619);return h>>>0;};const smallScans=scans.map((g,i)=>{const data=lodData?.[i];if(!data||data.vertices!==g.attributes.position.count||!g.index||data.originalIndices!==g.index.count||data.hash!==indexHash(g.index.array)||data.indices.some(v=>v<0||v>=data.vertices))return g;const out=new T.BufferGeometry();for(const [name,attribute] of Object.entries(g.attributes))out.setAttribute(name,attribute);out.setIndex(data.indices);out.computeBoundingBox();out.computeBoundingSphere();return out;});world.dataset.rockDetailTriangles=smallScans.map(g=>(g.index?.count??g.attributes.position.count)/3).join(',');
 introMark('terrain-start');const terrain=await makeTerrain({scene,scans,smallScans,models,stone,wetStone,mossMat,paving,masonry,bronze,cyan,purple,gold,noise,fb,rand,X,Z,mobile});
 const islands=terrain.islands;for(const o of islands)o.g.visible=false;/* V83: floating islands replaced by city image */introMark('terrain-end');
 introProgress(.68);await loadingYield();
 // Exact Rock_1 asset. Normalize its original pivot and ground its base on each stair edge.
 introMark('stair-rocks-start');const rockSource=heroRockGLTF.scene;rockSource.updateMatrixWorld(true);const rockBox=new T.Box3().setFromObject(rockSource),rockSize=rockBox.getSize(v()),rockCenter=rockBox.getCenter(v());
 const stairRocks=new T.Group();stairRocks.name='Rock_1 stair edge formations';scene.add(stairRocks);
 if(rockSize.y>.001){for(const side of [-1,1])for(let i=0;i<7;i++){const z=15.8-i*2.55+(side===1?.34:0),grade=-1.38+Math.min(16.9-z,15)*.092;const h=1.15+.48*(.5+.5*Math.sin(i*2.7+side));const model=rockSource.clone(true),holder=new T.Group();model.position.sub(v(rockCenter.x,rockBox.min.y,rockCenter.z));holder.add(model);holder.scale.setScalar(h/rockSize.y);holder.rotation.y=i*1.87+side*.73;holder.position.set(terrain.centre(z)+side*(terrain.width(z)+.28),grade-.33,z);model.traverse(o=>{if(o.isMesh){o.castShadow=!mobile();o.receiveShadow=true;}});stairRocks.add(holder);if(i%2===1)await loadingYield();}}

 function box(p,x,y,z,w,h,d,mat){let o=mesh(p,new T.BoxGeometry(w,h,d),mat,x,y,z);o.castShadow=o.receiveShadow=true;return o}
 introMark('columns-start');const makeColumn=await pillarFactory({tex,wetStone,noise,mobile,yieldFrame:loadingYield});
 function column(x,z,h){const g=makeColumn(x,z,h);scene.add(g);return g;}
 // Side rune stones deliberately removed; the existing stairs remain.
 // Broken ceremonial colonnade; individual cut-stone voussoirs.
 function arch(x,y,z,r,broken=false){const N=16;for(let i=0;i<N;i++){if(broken&&i>5&&i<10)continue;const a=i*Math.PI/N+.018,b=(i+1)*Math.PI/N-.018,shape=new T.Shape(),r0=r-.20,r1=r+.35;shape.moveTo(r0*Math.cos(a),r0*Math.sin(a));shape.lineTo(r1*Math.cos(a),r1*Math.sin(a));shape.lineTo(r1*Math.cos(b),r1*Math.sin(b));shape.lineTo(r0*Math.cos(b),r0*Math.sin(b));shape.closePath();const g=new T.ExtrudeGeometry(shape,{depth:.53,bevelEnabled:true,bevelThickness:.035,bevelSize:.025,bevelSegments:2,steps:1});g.translate(0,0,-.27);const m=mesh(scene,g,wetStone,x,y,z);m.castShadow=m.receiveShadow=true}}
 for(const s of [-1,1]){column(X+s*4.5,-4.9,4.5);column(X+s*5.6,-8.0,3.9);column(X+s*4.4,-10.1,3.5);column(X+s*3.7,-13.5,3.7);await loadingYield();}
 world.dataset.tree='none';
 // Falling water consists of curved transparent sheets and a flowing turbulence shader.
 const waterMat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{time:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
 varying vec2 u;uniform float time;
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){vec2 q=vec2(u.x*13.,u.y*8.+time*2.7);float flow=n(q+vec2(n(q*.48)*2.,0.))*.55+n(q*2.3)*.27+n(q*5.1)*.18;
 float wisps=pow(flow,2.5);float edge=smoothstep(0.,.19,u.x)*(1.-smoothstep(.80,1.,u.x));float foam=pow(n(vec2(u.x*37.,u.y*42.+time*7.)),5.);float top=smoothstep(.05,.88,u.y);
 vec3 col=mix(vec3(.025,.12,.18),vec3(.48,.72,.77),wisps*.8+foam*.2);float alpha=edge*(.10+wisps*.66+foam*.25)*smoothstep(0.,.13,u.y);
 gl_FragColor=vec4(col,alpha*(.67+.33*top));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 for(const {x,z,y:lipY,angle} of terrain.waterSources)for(let k=0;k<2;k++){const w=1.18,len=10.7;
  const g=new T.PlaneGeometry(w*(k?1.13:1),len,16,36),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const y=p.getY(i),t=(len*.5-y)/len; p.setX(i,p.getX(i)*(1+.20*t)+.15*Math.sin(t*4));p.setZ(i,-.48*Math.pow(t,.65)+.08*Math.sin(p.getX(i)*7+t*4)*t)}
  const sheet=mesh(scene,g,waterMat,x,lipY-len*.5,z);sheet.rotation.y=angle;sheet.position.x+=Math.sin(angle)*k*.12;sheet.position.z+=Math.cos(angle)*k*.12;sheet.name="Water attached to rocky lip";
 }
 // Supplied front artwork mapped onto nine separate volumetric fragments.
 const [relicFront,relicEmission,relicNormal]=await Promise.all([tex('relic-ancient-color.webp',true),tex('relic-ancient-emission.webp',true),tex('relic-ancient-normal.webp')]); relicNormal.wrapS=relicNormal.wrapT=T.ClampToEdgeWrapping;
 relicFront.wrapS=relicFront.wrapT=relicEmission.wrapS=relicEmission.wrapT=T.ClampToEdgeWrapping;
 const artifact=new T.Group();artifact.position.set(X,4.32,Z);artifact.scale.setScalar(1.66);scene.add(artifact);
 const {carved,shards,core}=makeReferenceRelic({front:relicFront,emission:relicEmission,normal:relicNormal,side:wetStone,rand});
 for(const o of shards)artifact.add(o.mesh);artifact.add(core);
 const plinthMat=masonry;const pedestal=mesh(scene,new T.CylinderGeometry(2.1,2.42,.24,64),plinthMat,X,.12,Z);pedestal.receiveShadow=true;const neonGold=new T.MeshBasicMaterial({color:new T.Color(0xffbc49).multiplyScalar(3.2),toneMapped:false});const haloGold=new T.MeshBasicMaterial({color:0xffc36a,transparent:true,opacity:.18,depthWrite:false});for(const [radius,y,thick] of [[1.40,.255,.026],[1.77,.258,.021],[2.03,.26,.025]]){torus(scene,X,y,Z,radius,thick,neonGold,true);torus(scene,X,y-.005,Z,radius,thick*2.2,haloGold,true);}point(0xffbd55,18,X,.55,Z,7);
 const purpleLight=point(0x89226e,32,X-2.8,3.1,Z+2.2),blueLight=point(0x1cb4ef,34,X+2.8,3.0,Z+2.2),warm=point(0xffba78,8,X,1.1,Z-1.8);
 // The existing key/fill and relic lights illuminate the bridge; avoid three extra per-fragment light evaluations.
 const energy=new T.Group();scene.add(energy);energy.position.copy(artifact.position);const orbit=mesh(energy,new T.TorusGeometry(3.65,.004,6,112,Math.PI*1.35),cyan);orbit.rotation.set(.4,.45,.1);const orbit2=mesh(energy,new T.TorusGeometry(3.95,.003,6,112,Math.PI*1.48),purple);orbit2.rotation.set(-.45,.26,.1);orbit.visible=orbit2.visible=false;
 // Soft glow billboards add atmospheric scattering; stone and lighting remain real geometry.
 const c=document.createElement('canvas');c.width=c.height=128;let cx=c.getContext('2d'),grad=cx.createRadialGradient(64,64,0,64,64,64);grad.addColorStop(0,'rgba(255,255,255,.8)');grad.addColorStop(.20,'rgba(255,255,255,.24)');grad.addColorStop(1,'rgba(255,255,255,0)');cx.fillStyle=grad;cx.fillRect(0,0,128,128);const soft=new T.CanvasTexture(c);
 function glow(color,x,y,z,s,o){let sp=new T.Sprite(new T.SpriteMaterial({map:soft,color,transparent:true,opacity:o,depthWrite:false,blending:T.AdditiveBlending}));sp.position.set(x,y,z);sp.scale.set(s,s,1);scene.add(sp);return sp}
 const aura=glow(0x7653cb,X,3,Z-1,9,.20),flash=glow(0x93dded,X,3,Z-.5,6,0);
 // Soft turbulent cloud sprites are distributed in depth under and beyond the floating land.
 const cloudSize=mobile()?128:192,cc=document.createElement('canvas');cc.width=cc.height=cloudSize;const ccx=cc.getContext('2d'),cd=ccx.createImageData(cloudSize,cloudSize);
 for(let y=0;y<cloudSize;y++){if(y&&y%8===0)await loadingYield();for(let x=0;x<cloudSize;x++){const u=(x/(cloudSize-1)-.5)*2,w=(y/(cloudSize-1)-.5)*2,r=Math.hypot(u,w),n=fb(u*3.6+15,w*3.6+7,12),fade=Math.max(0,1-r*r),alpha=smooth(clamp((n-.24)*2.5))*fade*fade;let i=(y*cloudSize+x)*4;cd.data[i]=167+Math.round(n*67);cd.data[i+1]=178+Math.round(n*55);cd.data[i+2]=194+Math.round(n*47);cd.data[i+3]=Math.round(alpha*255)}}ccx.putImageData(cd,0,0);const cloudTexture=new T.CanvasTexture(cc);cloudTexture.colorSpace=T.SRGBColorSpace;
 const clouds=[];for(let i=0;i<24;i++){let s=new T.Sprite(new T.SpriteMaterial({map:cloudTexture,color:0x8795b4,transparent:true,opacity:.16+rand()*.10,depthWrite:false}));s.position.set((rand()-.5)*43,-6.3+rand()*3.9,-33+rand()*48);s.scale.set(8+rand()*17,4+rand()*4,1);scene.add(s);clouds.push({s,x:s.position.x,phase:rand()*6.28})}
 for(const x of [X-5.75,X+5.75]){let s=new T.Sprite(new T.SpriteMaterial({map:cloudTexture,color:0xc2d8ef,transparent:true,opacity:.30,depthWrite:false}));s.position.set(x,-8.35,Z+1.65);s.scale.set(6.4,3.7,1);scene.add(s);clouds.push({s,x,phase:rand()*6.28})}
 for(let i=0;i<8;i++){let s=new T.Sprite(new T.SpriteMaterial({map:cloudTexture,color:i%2?0xbfd5f2:0xd9d3ff,transparent:true,opacity:.28+rand()*.12,depthWrite:false}));const px=(rand()-.5)*22,pz=-2-rand()*26,py=-6.1+rand()*2.8;s.position.set(px,py,pz);s.scale.set(8+rand()*16,3.8+rand()*3.8,1);scene.add(s);clouds.push({s,x:px,phase:rand()*6.28});}
 const atmosphere=makeAtmosphere(scene,X,Z,mobile);
 // A second drifting dust field fills the passage behind the first relic.
 const passageCount=mobile()?100:560,passagePositions=new Float32Array(passageCount*3),passageSeeds=[];for(let i=0;i<passageCount;i++)passageSeeds.push([(rand()-.5)*12,.25+rand()*6,-7-rand()*14,rand()*6.28,.15+rand()*.35]);const passageGeo=new T.BufferGeometry();passageGeo.setAttribute('position',new T.BufferAttribute(passagePositions,3).setUsage(T.DynamicDrawUsage));const passageDust=new T.Points(passageGeo,new T.PointsMaterial({map:soft,color:0xb9dcff,size:.095,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));passageDust.frustumCulled=false;scene.add(passageDust);
 // Dust orbit and small shards move outward as the relic opens. No camera cut.
 const debris=[],debrisBatches=smallScans.map(g=>{const m=new T.InstancedMesh(g,stone,16);m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false;artifact.add(m);return m;});for(let i=0;i<32;i++){let a=rand()*6.28,r=2.4+rand()*.5,m=new T.Object3D();m.scale.setScalar(.09+rand()*.16);m.rotation.set(rand()*6,rand()*6,rand()*6);debris.push({m,batch:debrisBatches[i%2],index:Math.floor(i/2),a,r,z:(rand()-.5)*.6,rate:.5+rand()*2.5})}
 const count=mobile()?150:760,pos=new Float32Array(count*3),colors=new Float32Array(count*3),data=[];for(let i=0;i<count;i++){let a=rand()*6.28,r=rand()*5.8,y=(rand()-.5)*5;data.push({a,r,y,s:.2+rand()*1.8});new T.Color(i%3===0?0x89226e:0x93dded).toArray(colors,i*3)}
 const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));pg.setAttribute('color',new T.BufferAttribute(colors,3));let dust=new T.Points(pg,new T.PointsMaterial({map:soft,size:.068,vertexColors:true,transparent:true,opacity:.65,blending:T.AdditiveBlending,depthWrite:false}));dust.frustumCulled=false;scene.add(dust);
 // Mission space, on the far terrace, reached by physically traversing the aperture.
 // Monumental, physically segmented portal. The same camera rail approaches it.
 const portal=new T.Group();portal.position.set(X,3.32,-19.1);scene.add(portal);
 const darkCarved=new T.MeshStandardMaterial({map:wet,normalMap:wetN,roughnessMap:wetORM,aoMap:wetORM,aoMapIntensity:.85,roughness:.78,metalness:.14,color:0x61536f,normalScale:new T.Vector2(1.1,1.1)});
 const portalPurple=emit(0x89226e,.48),portalBlue=emit(0x1cb4ef,.42),portalWhite=emit(0x6453a1,.42);
 function portalArc(parent,r,a,b,z,mat,w){let pts=[];for(let k=0;k<=30;k++){let t=mix(a,b,k/30);pts.push([Math.cos(t)*r,Math.sin(t)*r,z])}return tube(parent,pts,w,mat)}
 introMark('runes-start');const N=9,inner=2.58,outer=3.43;
 for(let i=0;i<N;i++){
  const a=Math.PI/2-Math.PI/N+i*Math.PI*2/N+.025,b=Math.PI/2-Math.PI/N+(i+1)*Math.PI*2/N-.025,mid=(a+b)/2;
  const piece=await engravedSector({inner,outer,a,b,index:i,material:darkCarved,noise:fb,low:mobile(),yieldFrame:loadingYield});
  portal.add(piece);
  portalArc(portal,inner+.045,a+.035,b-.035,.29,bronze,.025);
  portalArc(portal,outer-.09,a+.035,b-.035,.27,bronze,.018);
  await loadingYield();
 }
 introMark('runes-end');torus(portal,0,0,.28,2.50,.023,bronze);torus(portal,0,0,.36,2.46,.008,portalWhite);
 // A moving deep-space membrane, with radial filaments and fine star fields. No background photograph.
 const membrane=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{time:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
 varying vec2 u;uniform float time;
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 float fb(vec2 p){return n(p)*.53+n(p*2.1)*.27+n(p*4.3)*.13+n(p*8.7)*.07;}
 void main(){vec2 p=(u-.5)*2.;float r=length(p);if(r>1.)discard;float a=atan(p.y,p.x);float t=time*.055;float f=fb(vec2(a*2.4+r*5.+t,r*12.-t));float g=fb(p*9.+vec2(f*3.,t));float rim=exp(-pow((r-.9)*8.,2.));float threads=pow(max(0.,sin(a*3.+r*25.+f*8.-t*3.)),8.)*rim;float edge=exp(-pow((r-.985)*48.,2.));vec3 color=mix(vec3(.40,.025,.64),vec3(.015,.38,.78),smoothstep(-.35,.35,p.x));vec3 c=vec3(.006,.010,.037)+color*(rim*(.07+f*f*.82)+threads*.31+edge*.22);c+=color*g*g*rim*.35;vec2 q=p*115.;float st=h(floor(q));float star=step(.972,st)*exp(-dot(fract(q)-.5,fract(q)-.5)*55.);vec2 q2=p*237.+3.;float st2=h(floor(q2));float fine=step(.975,st2)*exp(-dot(fract(q2)-.5,fract(q2)-.5)*75.);c+=mix(vec3(.60,.80,1.),vec3(1.,.83,.96),h(floor(q)+8.))*(star*1.35+fine*.65)*(.68+.55*rim);gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 mesh(portal,new T.PlaneGeometry(5.10,5.10),membrane,0,0,-.20);
 const missionFloor=new T.MeshPhysicalMaterial({map:paveC,normalMap:paveN,roughnessMap:paveR,aoMap:paveR,aoMapIntensity:.85,roughness:.29,metalness:.22,clearcoat:.48,clearcoatRoughness:.25,color:0x505163});
 // Continuous circular stone surface: exact radial samples carve four channels into the top.
 const floorRadius=5.1,floorY=.19,floorZ=-16.6;
 const platform=mesh(scene,new T.CylinderGeometry(floorRadius,5.3,.35,128,1,true),missionFloor,X,floorY-.175,floorZ);platform.receiveShadow=true;
 const ringSpec=[[1.8,0x9a58d6],[2.08,0x1cb4ef],[2.9,0x9a58d6],[3.8,0x1cb4ef]];
 const floorMat=missionFloor.clone();floorMat.vertexColors=true;
 floorMat.onBeforeCompile=sh=>{sh.vertexShader='attribute vec3 ringLight; varying vec3 vRingLight;\n'+sh.vertexShader;sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRingLight=ringLight;');sh.fragmentShader='varying vec3 vRingLight;\n'+sh.fragmentShader;sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance += vRingLight;');};floorMat.customProgramCacheKey=()=> 'recessed-floor-v3';
 const radial=[0,...Array.from({length:128},(_,i)=>(i+1)*floorRadius/128)];for(const [rr] of ringSpec)for(const off of [-.085,-.061,-.043,-.026,0,.026,.043,.061,.085])radial.push(rr+off);radial.sort((a,b)=>a-b);
 const radii=radial.filter((x,i)=>!i||x-radial[i-1]>.0001),A=mobile()?128:200,fp=[],fu=[],fc=[],fe=[],fi=[];
 for(let j=0;j<radii.length;j++){if(j&&j%4===0)await loadingYield();for(let k=0;k<=A;k++){const r=radii[j],a=k/A*Math.PI*2,x=r*Math.cos(a),z=r*Math.sin(a);let d=1e3,col=0;for(const [rr,c] of ringSpec){if(Math.abs(r-rr)<d){d=Math.abs(r-rr);col=c;}}const cut=1-smooth((d-.032)/.042),glow=1-smooth((d-.014)/.021),rough=(noise(x*9,z*9,27)-.5)*.018*(1-cut);fp.push(x,-cut*.072+rough,z);fu.push(x*.46,z*.46);const tone=1-cut*.46;fc.push(tone,tone,tone);const c=new T.Color(col).multiplyScalar(glow*.82);fe.push(c.r,c.g,c.b);if(j<radii.length-1&&k<A){const n=j*(A+1)+k;fi.push(n,n+1,n+A+1,n+1,n+A+2,n+A+1);}}}
 const fg=new T.BufferGeometry();fg.setAttribute('position',new T.Float32BufferAttribute(fp,3));fg.setAttribute('uv',new T.Float32BufferAttribute(fu,2));fg.setAttribute('color',new T.Float32BufferAttribute(fc,3));fg.setAttribute('ringLight',new T.Float32BufferAttribute(fe,3));fg.setIndex(fi);fg.computeVertexNormals();const floor=mesh(scene,fg,floorMat,X,floorY,floorZ);floor.receiveShadow=true;floor.name='Four physically recessed floor channels';
 const anchorsM=[];for(const s of [-1,1]){for(let i=0;i<4;i++){const m=mesh(scene,scans[i%2],darkCarved,X+s*(3.25+i*.40),.10,-18.8+i*.4);m.scale.set(1.0+i*.13,1.8-i*.16,.95);m.rotation.set(.11,s*.45,s*(.25+i*.08));m.receiveShadow=true}
 }
 // Three spaced floating stones per side, on a semicircular outline outside the portal.
 for(const side of [-1,1])for(let i=0;i<3;i++){const a=[-.68,0,.68][i],r=4.16;const m=mesh(scene,scans[i%2],darkCarved,X+side*Math.cos(a)*r,3.32+Math.sin(a)*r-.40,-19.1+.28+i*.08);m.scale.set(.48,.82,.46);m.rotation.set(.12,side*.42,-side*a*.55);anchorsM.push({m,y:m.position.y,i:i*1.7+side});}
 const pm1=point(0xa12bc8,68,X-2.7,3.4,-17.6,11),pm2=point(0x1cb4ef,78,X+2.7,3.4,-17.6,11);
 const missionGlows=[];for(const [x,y,col] of [[-2.57,0,0xaf38ff],[2.57,0,0x1cb4ef],[0,2.57,0xbd65ff],[0,-2.57,0xe4acff],[-1.82,1.82,0xaa33ff],[1.82,-1.82,0x1cb4ef]])missionGlows.push(glow(col,X+x,3.32+y,-18.54,1.28,.32));
 // Warm shaft behind the first relic, like sunlight through the canopy.
 const beamMat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{time:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 u;uniform float time;void main(){float x=abs(u.x-.5)*2.;float f=pow(max(0.,1.-x),3.);float v=sin(u.x*53.+sin(u.y*9.+time*.14))*0.12+.88;float a=f*v*smoothstep(0.,.18,u.y)*(1.-smoothstep(.72,1.,u.y));gl_FragColor=vec4(vec3(1.,.68,.35)*.85,a*.035);}`});
 for(let i=0;i<3;i++){const m=mesh(scene,new T.PlaneGeometry(2.8+i*.9,13),beamMat,X+.15,7.0,Z-1.1);m.rotation.y=i*Math.PI/3;}
 const flare=glow(0xffcc87,X,.35,Z+.1,2.0,.10);
 const shaft=glow(0xffcc87,X,7.5,Z-1.5,3,.035);
 introProgress(.78);await loadingYield();
 let glassesPrefetch=null;let extension=null,endWorld=null,introReleased=false,laterStarted=false,laterFailed=false,catalogueFailed=false,endStarted=false;world.dataset.version='82';introProgress(.88);
 let pointer=new T.Vector2(),ps=new T.Vector2();addEventListener('pointermove',e=>pointer.set(e.clientX/innerWidth*2-1,e.clientY/innerHeight*2-1),{passive:true});
 let last=0,time=0,progress=0,raf=0,frameNo=0,active=true,missionY=1,layout={},endY=null,lastShadowProgress=-1,lastShadowAt=0;
 const portalLight=createPortalLightCorridor({world,mobile});
 const sectionIds=['origen','mision','umbral','gafas','catalogo','experiencia','construccion','empresas','fragmentacion','contact','que-hacemos'];
 const sectionNodes=sectionIds.map(id=>document.getElementById(id));
 const missionCopy=document.querySelector('#mision .mission-copy'),enterpriseCopy=document.querySelector('#empresas .end-copy'),contactLeft=document.querySelector('#contact .contact-left');
 function entered(node,show){if(!node)return;const value=String(show);if(node.dataset.entered!==value)node.dataset.entered=value;}
 function measure(){const next={H:innerHeight,limit:Math.max(0,document.documentElement.scrollHeight-innerHeight)};for(let i=0;i<sectionIds.length;i++)next[sectionIds[i]]=sectionNodes[i].offsetTop;layout=next;missionY=next.mision;}
 function setWorldData(key,value){value=String(value);if(world.dataset[key]!==value)world.dataset[key]=value;}
 const styleCache=new Map();function css(name,value){const str=typeof value==='number'?(Math.round(value*500)/500).toFixed(3):String(value);if(styleCache.get(name)!==str){styleCache.set(name,str);root.style.setProperty(name,str);}}
 let sizeKey='';function resize(){const ratio=currentPixelRatio(),key=`${innerWidth}:${innerHeight}:${ratio}`;if(sizeKey!==key){sizeKey=key;renderer.setDrawingBufferSize(innerWidth,innerHeight,ratio);world.dataset.pixelRatio=ratio.toFixed(2);world.dataset.bufferWidth=String(renderer.domElement.width);world.dataset.bufferHeight=String(renderer.domElement.height);composer?.setPixelRatio(ratio);composer?.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}measure();}
 if(window.brandIntro?.skipped){composer?.dispose();renderer.dispose();world.replaceChildren();return;}root.classList.add('ready');resize();progress=clamp(scrollY/missionY);let resizeTimer;addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(resize,mobile()?180:0);},{passive:true});if('ResizeObserver'in window)new ResizeObserver(measure).observe(document.body);
 // Compile the first chapter while the critical glasses download is already in flight.
 camera.position.set(0,3.8,18.5);camera.lookAt(-1.75,2.9,-3.5);
 await bakeSky();introMark('hero-compile-start');await loadingYield();camera.updateMatrixWorld(true);try{if(renderer.compileAsync)await renderer.compileAsync(scene,camera);}catch(e){console.warn('Hero precompile',e);}await startupGPU();introMark('hero-compile-end');
 // Warm up actual scene textures and program metadata in separate tasks instead of the first visible frame.
 introMark('hero-upload-start');
 function collectTextures(scene){const textures=new Set();scene.traverse(o=>{if(!o.material)return;for(const m of Array.isArray(o.material)?o.material:[o.material]){if(!m)continue;for(const value of Object.values(m))if(value?.isTexture&&!value.isRenderTargetTexture)textures.add(value);for(const uniform of Object.values(m.uniforms||{}))if(uniform?.value?.isTexture&&!uniform.value.isRenderTargetTexture)textures.add(uniform.value);}});return textures;}
 const warmTextures=collectTextures(scene),uploadedTextures=new WeakSet();
 let warmStart=performance.now();const warmYield=async()=>{await loadingYield();warmStart=performance.now();};
 await warmYield();for(const texture of warmTextures){if(window.brandIntro?.skipped)break;try{renderer.initTexture(texture);uploadedTextures.add(texture);}catch(e){console.warn('Texture warmup skipped',e);}await startupGPU();warmStart=performance.now();}
 for(const program of renderer.info.programs||[]){if(window.brandIntro?.skipped)break;try{program.getUniforms?.();program.getAttributes?.();}catch(e){console.warn('Shader metadata warmup skipped',e);}if(performance.now()-warmStart>4)await warmYield();}
 await startupGPU();introMark('hero-upload-end');
 if(window.brandIntro?.skipped){composer?.dispose();renderer.dispose();world.replaceChildren();return;}
 glassesPrefetch=loadGlassesBytes();await loadingYield();
 heroReady=true;
 let pendingDestination=null,entryTime=Infinity,chapterRequest=0,chapterPipeline=null,chapterTimer=0,chapterStartedAt=0;const navigation=installCinematicNavigation({reduced:reduce,force,getLayout:()=>layout,nativeMobile:mobile,onState:active=>{world.dataset.navigation=active?'guided':'manual';},canNavigate:id=>id==='origen'||id==='mision'?heroReady:id==='catalogo'?!!extension:!!endWorld&&!!extension});
 allowUrgentChapter=()=>window.scrollY>=gate()-layout.H*.25;const navLinks=[...document.querySelectorAll('.hero-orbit-link, #discover-experiences, #business-contact')];
 let navFinalized=false;function updateNavProgress(){if(navFinalized)return;for(const a of navLinks){const id=(a.hash||'').slice(1);if(!['origen','mision','catalogo','empresas','contact','que-hacemos'].includes(id))continue;const early=id==='origen'||id==='mision',gallery=id==='catalogo',ready=early?heroReady:gallery?!!extension:!!endWorld&&!!extension;const p=ready?1:early?0:gallery?galleryProgress:extension? .5+.5*endProgress : .5*galleryProgress;const value=Math.floor(Math.min(1,p)*100);if(a.dataset.loadPercent!==String(value)){a.dataset.loadPercent=String(value);a.style.setProperty('--nav-load',value+'%');}a.dataset.chapterReady=String(ready);if(ready){a.removeAttribute('aria-disabled');a.removeAttribute('tabindex');a.classList.remove('chapter-loading-btn');}else{a.setAttribute('aria-disabled','true');a.tabIndex=-1;a.classList.add('chapter-loading-btn');}}navFinalized=heroReady&&!!extension&&!!endWorld;}
 updateNavProgress();
 let warmQueue=Promise.resolve(),releaseExtensionWarm;const extensionWarmDone=new Promise(resolve=>releaseExtensionWarm=resolve);
 function prewarmViews(views){const job=async()=>{const target=new T.WebGLRenderTarget(128,128,{depthBuffer:true});try{const textures=new Set();for(const scene of new Set(views.map(v=>v.scene)))for(const t of collectTextures(scene))textures.add(t);for(const t of textures){if(window.brandIntro?.skipped||renderer.getContext().isContextLost())throw Error('Warmup interrupted');await chapterGPU(()=>{try{if(!uploadedTextures.has(t)){renderer.initTexture(t);uploadedTextures.add(t);}}catch(e){console.warn('Chapter texture warmup',e);}});}for(const v of views){v.prepare?.();v.cam.updateMatrixWorld(true);await chapterGPU(async()=>{if(renderer.compileAsync)await renderer.compileAsync(v.scene,v.cam).catch(e=>console.warn('Chapter shader precompile:',e));await chapterYield();const previous=renderer.getRenderTarget();try{renderer.setRenderTarget(target);renderer.render(v.scene,v.cam);}finally{renderer.setRenderTarget(previous);}});}}finally{target.dispose();}};const result=warmQueue.then(job);warmQueue=result.catch(()=>{});return result;}
 const locales={es:'Preparando el siguiente entorno 3D…',en:'Preparing the next 3D scene…',de:'Nächste 3D-Szene wird geladen…',fr:'Préparation de la prochaine scène 3D…'};
 async function prepareEnd(){
  if(endStarted||renderer.getContext().isContextLost()||window.brandIntro?.skipped)return;endStarted=true;
  try{
   const {createEndWorld}=await import('./end-world-v75.js');
   const end=await createEndWorld({environment:scene.environment,renderer,mobile,limitTexture,compactModel:compactHeroModel,templeURL:await assetURL('Temple_Arena_Texturizada.glb'),yieldFrame:chapterYield,onProgress:p=>{endProgress=Math.max(endProgress,.85*p);updateNavProgress();}});endProgress=.90;
   const snapshots=mobile()?[layout.construccion,layout.fragmentacion+(layout.contact-layout.fragmentacion)*.35,layout.contact,layout['que-hacemos']+layout.H*1.1]:[layout.construccion,layout.construccion+(layout.empresas-layout.construccion)*.55,layout.empresas,layout.fragmentacion+(layout.contact-layout.fragmentacion)*.35,layout.contact,layout['que-hacemos']+layout.H*1.1];
   await extensionWarmDone;await prewarmViews(snapshots.map(y=>({scene:end.scene,cam:end.camera,prepare:()=>end.update({y,time:0,enter:layout.construccion,companies:layout.empresas,fragment:layout.fragmentacion,contact:layout.contact,what:layout['que-hacemos'],pointer:null,warmup:true})})));
   endWorld=end;endProgress=1;updateNavProgress();world.dataset.templeMaterials=end.scene.userData.templeNativeMaterials.join('|');world.dataset.templeNativeMaps=String(end.scene.userData.templeNativeMaps);world.dataset.endGeometry=String(end.blocks.length+end.wall.children.length);world.dataset.endReady='true';
  }catch(e){laterFailed=true;console.warn('End scene:',e);showChapterFailure();}
 }
 function showChapterFailure(){navigation.cancel();root.classList.add('static');root.classList.remove('ready');active=false;clearInterval(chapterTimer);cancelAnimationFrame(raf);root.style.setProperty('--hero','1');root.style.setProperty('--mission','1');status.textContent=window.NGT_LOCALE.error;const a=document.createElement('a');a.href='/basic/'+document.documentElement.lang.slice(0,2)+'/';a.textContent=' 2D';status.append(a);status.classList.add('chapter-loading');}
 async function prepareLater(){
  if(laterStarted||renderer.getContext().isContextLost()||window.brandIntro?.skipped)return;laterStarted=true;
  try{
   const museumBase=new Image();museumBase.fetchPriority='low';museumBase.src=new URL('../assets/immersive/media/museum-scenes/optimized/base.webp?v=38',import.meta.url).href;
   const bytes=await (glassesPrefetch||loadGlassesBytes());await chapterYield();const glasses=bytes?await startupWork(()=>gltf.parseAsync(bytes,media.href)):await gltf.loadAsync(await glassesURL());
   galleryProgress=.72;await compactHeroModel(glasses);await loadingYield();
   const {createExtension}=await import('./journey-extension-v82.js');
   const ext=await createExtension({renderer,environment:scene.environment,stoneTex:col,normalTex:norm,mobile,world,glassesScene:glasses.scene,portalParticleMaterials:{passage:passageDust.material,dust:dust.material},yieldFrame:chapterYield});
   galleryProgress=.83;ext.setNavigation((target,kind)=>navigation.goTo(target,kind));
   // Only critical gallery media and the glasses shader are required for entry.
   await Promise.all([ext.mediaReady,prewarmViews(ext.prepareViews)]);
   extension=ext;galleryProgress=1;updateNavProgress();world.dataset.extensionReady='true';introProgress(.96);
   // Both extension views are warmed before publishing the ready flag.
  }catch(e){catalogueFailed=true;laterFailed=true;console.warn('Catalogue scene:',e);showChapterFailure();}finally{releaseExtensionWarm();}
 }
 // Never gate inside the black-hole fade. Keep the preceding scene visible.
 function gate(){if(laterFailed)return Infinity;if(!extension)return Math.max(0,layout.umbral-layout.H*.65-2);return !endWorld?Math.max(0,layout.construccion-layout.H*.18):Infinity;}
 // Download bytes during startup, but do not decode models or compile other scenes while the logo forms.
 function afterIntro(){introMark('intro-finished');entryTime=performance.now();world.dataset.chapterLoadingPolicy='staged';world.dataset.chapterBuild='queued';chapterRequest=Math.max(chapterRequest,2);glassesPrefetch=glassesPrefetch||loadGlassesBytes();chapterTimer=setInterval(()=>{try{pumpChapters(performance.now(),window.scrollY);}catch(e){clearInterval(chapterTimer);laterFailed=true;console.error('Chapter scheduling:',e);showChapterFailure();}},200);}
 // Download and build future chapters only when the visitor approaches or requests them.
 function requestChapters(level){chapterRequest=Math.max(chapterRequest,level);}
 function pumpChapters(now,y){if((window.brandIntro&&window.brandIntro.phase!=='done')||document.hidden||!active)return;if(laterFailed||(extension&&endWorld)){clearInterval(chapterTimer);return;}if(y>=layout.H*.12)requestChapters(1);if(y>=layout.catalogo-layout.H*.8)requestChapters(2);if(chapterPipeline){if(now-chapterStartedAt>180000){laterFailed=true;showChapterFailure();}return;}if(now-entryTime<350&&!navigation.active)return;if(now-lastInput<450&&!allowUrgentChapter())return;if(chapterRequest>=1&&!laterStarted){introMark('catalogue-build-start');world.dataset.chapterBuild='catalogue';chapterStartedAt=now;chapterPipeline=prepareLater().finally(()=>{chapterPipeline=null;world.dataset.chapterBuild='idle';});}else if(chapterRequest>=2&&extension&&!endStarted){introMark('end-build-start');world.dataset.chapterBuild='end';chapterStartedAt=now;chapterPipeline=prepareEnd().finally(()=>{chapterPipeline=null;world.dataset.chapterBuild='idle';});}}
 // Preserve clicks on a chapter which is still preparing; keep the current scene visible.
 document.addEventListener('click',e=>{if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;const a=e.target.closest('a[href^="#"]');if(!a)return;const id=a.hash.slice(1);if(!['catalogo','empresas','contact','que-hacemos'].includes(id))return;const level=id==='catalogo'?1:2;requestChapters(level);if(level===1?!!extension:!!extension&&!!endWorld)return;e.preventDefault();e.stopImmediatePropagation();if(laterFailed){location.href='/basic/'+document.documentElement.lang.slice(0,2)+'/';return;}pendingDestination=null;updateNavProgress();},true);
 for(const event of ['wheel','touchstart','keydown'])window.addEventListener(event,()=>{pendingDestination=null;},{passive:true});
 if(!window.brandIntro||window.brandIntro.phase==='done')afterIntro();else window.addEventListener('ngt-intro-ready',afterIntro,{once:true});
 // Quality is stable throughout scrolling; use actual render timing, never a loading stall.
 // Adapt only to sustained low measured render throughput; keep full geometry and restore sharpness.
 let perfStart=0,perfRendered=0,lastChange=0,slowWindows=0,goodWindows=0;
 function tuneResolution(now,guided,y){
  if(!introReleased||window.brandIntro?.phase!=='done'||document.hidden){perfStart=0;return;}
  if(!perfStart){perfStart=now;perfRendered=renderedFrames;return;}
  if(now-perfStart<1100)return;
  const fps=(renderedFrames-perfRendered)*1000/(now-perfStart);perfStart=now;perfRendered=renderedFrames;
  world.dataset.measuredFps=fps.toFixed(1);world.dataset.renderMs=renderCost.toFixed(1);world.dataset.gpuBackPressure=String(gpuBackPressure);gpuBackPressure=0;
  slowWindows=fps<29?slowWindows+1:0;goodWindows=fps>53?goodWindows+1:0;
  if(now-lastChange<2600)return;
  const min=Math.min(1,Math.max(.80,.95/qualityCap()));
  let next=qualityScale;
  if(slowWindows>=2&&!guided)next=Math.max(min,qualityScale-.06);
  else if(goodWindows>=3&&now-lastInput>350&&!guided)next=Math.min(1,qualityScale+.10);
  if(Math.abs(next-qualityScale)>.001){qualityScale=next;lastChange=now;slowWindows=goodWindows=0;
   // The fence, when present, has already completed or is probed next frame.
   resize();
  }
 }
 function draw(now){if(!active)return;try{if(introReleased&&window.brandIntro&&window.brandIntro.phase!=='done'){last=now;raf=0;return;}let wall=Math.min(1,Math.max(.001,(now-(last||now))/1000));last=now;time+=Math.min(wall,.07);if(renderer.getContext().isContextLost()){portalLight.hide();active=false;clearInterval(chapterTimer);fallback('WebGL context lost');return;}updateNavProgress();const fastReturn=navigation.snapPending,guided=navigation.active||fastReturn,ceiling=gate();let y=navigation.step(now,ceiling);if(y>ceiling){y=ceiling;window.scrollTo({top:y,behavior:'instant'});}if(pendingDestination&&(pendingDestination.id==='catalogo'?!!extension:!!extension&&!!endWorld)){const dest=pendingDestination;pendingDestination=null;navigation.go(dest.id,dest.kind);}const waiting=!!pendingDestination||(Number.isFinite(ceiling)&&y>=ceiling-3&&(!extension||(!endWorld&&extension.experienceReady)));status.classList.toggle('chapter-loading',laterFailed);let target=clamp(y/Math.max(1,missionY));progress=target;let p=progress;ps.lerp(pointer,1-Math.exp(-wall*3));let approach=smooth(p/.55),open=smooth((p-.17)/.40),cross=smooth((p-.50)/.40);
 if(y<layout.gafas+layout.H*.08){
 const cx=mix(.0,X,approach)+ps.x*.19,cy=mix(3.8,3.05,approach)+ps.y*.10,cz=mix(18.5,1.8,approach)-cross*13.8;
 camera.position.set(cx,cy,cz);camera.lookAt(mix(-1.75,X,approach)+ps.x*.12,mix(2.9,3.05,approach),mix(-3.5,-8,approach)-cross*13);let fov=mobile()?65:43;if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
 artifact.position.y=4.32+.045*Math.sin(time*.7)*(1-open);artifact.rotation.y=.035*Math.sin(time*.36)*(1-open);
 for(const {mesh:m,a,phase} of shards){let r=open*(1.8+.22*Math.sin(phase));m.position.set(Math.cos(a)*r,Math.sin(a)*r,open*(.30*Math.sin(a*2)-.1));m.rotation.set(open*.18*Math.sin(a),open*.25*Math.cos(a),open*.13*Math.sin(a))}
 core.scale.setScalar(Math.max(.012,1-smooth((p-.33)/.20)*.988));core.rotation.z=open*.12;carved.emissiveIntensity=.95+open*1.65;purpleLight.intensity=42+open*38;blueLight.intensity=42+open*44;
 energy.position.copy(artifact.position);energy.scale.setScalar(1+open*.38);orbit.rotation.z=time*.06;orbit2.rotation.z=-time*.045;aura.material.opacity=.16+open*.16;flash.material.opacity=.62*Math.exp(-Math.pow((p-.54)/.075,2));flash.scale.setScalar(6+open*4);
 for(const {m,batch,index,a,r,z,rate} of debris){let rr=r+open*rate;m.position.set(Math.cos(a+time*.025)*rr,Math.sin(a+time*.025)*rr,z-open*rate*.55);m.rotation.y+=Math.min(wall,.07)*.1;m.updateMatrix();batch.setMatrixAt(index,m.matrix);}for(const b of debrisBatches)b.instanceMatrix.needsUpdate=true;
 for(let i=0;i<count;i++){let o=data[i],a=o.a+time*.12*o.s+open*.8,rr=o.r*(.55+open*.85);pos[i*3]=X+Math.cos(a)*rr;pos[i*3+1]=3+Math.sin(a)*rr*.68+o.y*.24;pos[i*3+2]=Z+o.y-open*o.s*2}pg.attributes.position.needsUpdate=true;dust.material.opacity=.30+open*.52;
 for(const o of islands)o.g.position.y=o.y+Math.sin(time*.23+o.phase)*.16;for(const o of clouds)o.s.position.x=o.x+Math.sin(time*.13+o.phase)*1.2;
 if(p>.22)for(let i=0;i<passageCount;i++){const [x,y,z,a,r]=passageSeeds[i];passagePositions[i*3]=X+x+Math.sin(time*r+a)*.4;passagePositions[i*3+1]=y+Math.cos(time*r+a)*.25;passagePositions[i*3+2]=z+Math.sin(time*r*.7+a)*.45;}passageGeo.attributes.position.needsUpdate=true;passageDust.material.opacity=.68*smooth((p-.32)/.25);atmosphere.update(time,p);waterMat.uniforms.time.value=time;membrane.uniforms.time.value=time;beamMat.uniforms.time.value=time;for(const {m,y,i} of anchorsM)m.position.y=y+.12*Math.sin(time*.6+i);const missionFade=smooth((p-.55)/.21);portal.visible=p>.55;pm1.intensity=13*missionFade;pm2.intensity=16*missionFade;for(const g of missionGlows){g.visible=p>.55;g.material.opacity=(.12+.025*Math.sin(time*1.6+g.position.x))*missionFade;}sky.position.copy(camera.position);sky.material.uniforms.time.value=time;
 }
 css('--hero',1-smooth(p/.15));css('--transition-copy',smooth((p-.26)/.13)*(1-smooth((p-.66)/.13)));
 if((frameNo=(frameNo+1)%12)===0){setWorldData('progress',p.toFixed(3));setWorldData('fragment',open.toFixed(3));setWorldData('cameraZ',camera.position.z.toFixed(2));setWorldData('state','ready');}
 const extra=extension?extension.update({y,time,portal,originCamera:camera,X,guided,layout}):{show:false,scene,cam:camera,skipRender:false};
 portalLight.update(y,layout,!!extension&&introReleased&&!window.brandIntro?.skipped);
 const missionOpacity=extra.show?1-smooth((y-(layout.umbral-layout.H*.65))/(layout.H*.42)):smooth((p-.83)/.15);
 css('--mission',missionOpacity);entered(missionCopy,missionOpacity>.025);if(missionCopy&&missionCopy.inert!==(missionOpacity<.15))missionCopy.inert=missionOpacity<.15;css('--shade',extra.show?0:1-smooth(p/.38)*.78);
 const companies=layout.empresas,enter=layout.construccion;let view=extra;
 const enterpriseOpacity=endWorld?smooth((y-(companies-layout.H*.26))/(layout.H*.26))*(1-smooth((y-(layout.fragmentacion-layout.H*.14))/(layout.H*.14))):0;
 const enterpriseTravel=clamp((y-companies)/Math.max(1,layout.fragmentacion-companies),-1,1);css('--enterprise-shift',Math.round((enterpriseTravel<0?-enterpriseTravel*layout.H: -enterpriseTravel*layout.H)*1)+'px');css('--enterprise-reveal',endWorld&&y>=companies-layout.H&&y<layout.fragmentacion?1:0);entered(enterpriseCopy,enterpriseOpacity>.025);if(enterpriseCopy&&enterpriseCopy.inert!==(enterpriseOpacity<.15))enterpriseCopy.inert=enterpriseOpacity<.15;
 entered(contactLeft,!!endWorld&&y>=layout.contact-layout.H*.65);
 if(y>=enter&&endWorld){endY=y;view=endWorld.update({y:endY,time,enter,companies,fragment:layout.fragmentacion,contact:layout.contact,what:layout['que-hacemos'],pointer:ps});setWorldData('chapter',y<companies?'construccion':y<layout.contact?'empresas':y<layout['que-hacemos']?'contacto':'que-hacemos');css('--shade',0);setWorldData('wallAssembly',endWorld.scene.userData.assembly.toFixed(3));setWorldData('wallFragment',endWorld.scene.userData.fragmentation.toFixed(3));}else endY=null;
 if(introReleased)updateAudio(y,layout,y>=enter&&endWorld?endWorld.scene.userData.fragmentation:0,fastReturn);
 renderPass.scene=view.scene||scene;renderPass.camera=view.cam||camera;
 // The sun and most shadow casters are static. Refresh shadows only when the portal changes visibly.
 if(!mobile()&&renderPass.scene===scene&&(lastShadowProgress<0||(!guided&&now-lastInput>200&&now-lastShadowAt>900&&Math.abs(p-lastShadowProgress)>.18))){key.shadow.needsUpdate=true;lastShadowProgress=p;lastShadowAt=now;}
 if(y>=enter||!extra.skipRender){if(!introReleased)introMark('hero-render-start');renderFrame(now,!introReleased);if(!introReleased)introMark('hero-render-end');tuneResolution(now,guided,y);}
 if(!introReleased){
  // The first hero frame is submitted; keep it visible behind the logo without rendering more frames until the intro exits.
  introMark('hero-first-frame');introReleased=true;introProgress(.90);startupGPU(2500,true).then(async ok=>{if(window.brandIntro?.skipped||gl.isContextLost())return;if(!ok){console.warn('Initial GPU fence timed out; keeping first submitted frame');}await loadingYield();await new Promise(r=>setTimeout(r,160));introMark('hero-first-frame-ready');introProgress(1);window.brandIntro?.finish(true);});
 }raf=requestAnimationFrame(draw);
 }catch(error){active=false;clearInterval(chapterTimer);fallback(error);}
 }
 window.addEventListener('ngt-intro-ready',()=>{if(active&&!raf){last=0;raf=requestAnimationFrame(draw);}},{once:true});raf=requestAnimationFrame(draw);document.addEventListener('visibilitychange',()=>{if(document.hidden){active=false;cancelAnimationFrame(raf)}else if(!active&&!root.classList.contains('static')&&!gl.isContextLost()){active=true;last=0;raf=requestAnimationFrame(draw)}});
}
if(!force){window.brandIntro?.finish(false);root.classList.add('static');status.textContent=window.NGT_LOCALE.reduced;const a=document.createElement('a');a.textContent=window.NGT_LOCALE.enable;a.href='?motion=1';status.append(a);world.dataset.state='reduced-motion'}else if(!window.brandIntro?.skipped)start().catch(e=>{if(mobile()&&!lite&&!window.brandIntro?.skipped){const u=new URL(location.href);u.searchParams.set('lite','1');location.replace(u.href);}else fallback(e);});
