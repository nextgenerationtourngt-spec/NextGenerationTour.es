import * as T from '../assets/immersive/vendor/three.module.min.js';
import {GLTFLoader} from '../assets/immersive/vendor/loaders/GLTFLoader.js';

const originalCatalogue=[
 ['Magic Experience','experiencia-magica.webp','Domina hechizos y descubre enigmas ancestrales.','magic'],
 ['Batalla campal','batalla-campal.webp','Revive batallas históricas en tu entorno real.','battle'],
 ['Experiencia infantil','experiencia-infantil.webp','Descubre, juega y aprende mediante desafíos interactivos.','kids'],
 ['Experiencia museográfica','experiencia-museografica.webp','Convierte el museo en un relato museográfico inmersivo donde cada pieza revela su contexto.','museum'],
 ['Experiencia taína','experiencia-taina.webp','Explora símbolos y tradiciones ancestrales.','taino'],
 ['Experiencia de acción','experiencia-accion.webp','Pon a prueba tus reflejos y habilidades.','action']
];
const L=globalThis.NGT_LOCALE||{};
export const catalogue=originalCatalogue.map((c,i)=>L.cards?.[i]?[L.cards[i][0],c[1],L.cards[i][1],c[3]]:c);
const clamp=x=>Math.max(0,Math.min(1,x)), S=x=>{x=clamp(x);return x*x*(3-2*x)}, mix=T.MathUtils.lerp, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export function randomExperience(previous=-1,random=Math.random){const n=catalogue.length;if(previous<0||previous>=n)return Math.floor(random()*n);const i=Math.floor(random()*(n-1));return i>=previous?i+1:i;}

export async function createExtension({environment,mobile,world,glassesScene,renderer,portalParticleMaterials,yieldFrame=()=>Promise.resolve()}){
 const el=id=>document.getElementById(id),stage=el('journey-stage'),ui=el('museum-controls'),list=el('museum-options'),title=el('selected-title'),desc=el('selected-description'),veil=el('journey-flash'),photo=el('museum-photo'),theme=el('museum-theme'),singularity=el('museum-singularity'),mask=el('museum-scan');
 const wear=new T.Scene(),empty=new T.Scene();wear.background=new T.Color(0x080b17);empty.background=new T.Color(0x070a12);wear.environment=environment;wear.environmentIntensity=1.0;
 const wearCam=new T.PerspectiveCamera(43,1,.015,100),vortexCam=new T.OrthographicCamera(-1,1,1,-1,.01,10);vortexCam.position.z=2;
 const uniforms={time:{value:0},travel:{value:0},aspect:{value:1},alpha:{value:1}};
 if(!glassesScene)throw new Error('Missing multipart glasses asset');

 // Actual multipart glasses model.
 const root=new T.Group();wear.add(root);const pieces=[],lenses=[];
 const source=glassesScene;source.updateMatrixWorld(true);const sourceMeshes=[];source.traverse(o=>{if(o.isMesh)sourceMeshes.push(o)});
 const lensMeshes=sourceMeshes.filter(o=>/lente/i.test(o.name)); if(sourceMeshes.length!==6||lensMeshes.length!==2)throw new Error('Expected six real meshes including two lenses');
 const lensBounds=lensMeshes.map(o=>new T.Box3().setFromObject(o)); const opticalCenter=lensBounds[0].getCenter(V()).add(lensBounds[1].getCenter(V())).multiplyScalar(.5);
 const width=new T.Box3().setFromObject(source).getSize(V()).x, unit=3.86/width;
 const normalization=new T.Matrix4().makeRotationY(Math.PI).multiply(new T.Matrix4().makeScale(unit,unit,unit)).multiply(new T.Matrix4().makeTranslation(-opticalCenter.x,-opticalCenter.y,-opticalCenter.z));
 const spreads={frame:V(0,1.55,-.60),leftArm:V(-2.45,.1,.65),rightArm:V(2.45,.1,.65),leftLens:V(-1.55,-.70,.65),rightLens:V(1.55,-.70,.65),nose:V(0,-1.35,.8)};
 for(const o of sourceMeshes){
  await yieldFrame();
  const name=o.name,geo=o.geometry.clone();geo.applyMatrix4(new T.Matrix4().multiplyMatrices(normalization,o.matrixWorld));geo.computeBoundingBox();
  const home=geo.boundingBox.getCenter(V()),size=geo.boundingBox.getSize(V());geo.translate(-home.x,-home.y,-home.z);geo.computeBoundingBox();geo.computeBoundingSphere();
  const group=new T.Group();group.name=name;group.position.copy(home);root.add(group);
  const material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone(); const item=new T.Mesh(geo,material); group.add(item);
  const key=/tapa/i.test(name)?'frame':/patilla/i.test(name)?(/izq/i.test(name)?'leftArm':'rightArm'):/lente/i.test(name)?(/izq/i.test(name)?'leftLens':'rightLens'):'nose';
  const sign=home.x<0?-1:1,rot=key==='frame'?V(.16,0,0):key==='nose'?V(.16,0,0):V(.12,sign*.42,sign*.10);
  const part={g:group,home,spread:spreads[key],rot,name};pieces.push(part); if(/lente/i.test(name))lenses.push({g:group,center:V(0,0,size.z*.25),rx:size.x*.49,ry:size.y*.49});
 }
 lenses.sort((a,b)=>a.g.position.x-b.g.position.x);
 function opticalMask(camera,merge){root.updateMatrixWorld(true);camera.updateMatrixWorld(true);return lenses.map(l=>{const project=(x,y)=>l.g.localToWorld(l.center.clone().add(V(x,y,0))).project(camera);const c=project(0,0),a=project(l.rx,0),b=project(0,l.ry);const px=(c.x*.5+.5)*100,py=(.5-c.y*.5)*100;const rx=Math.max(.01,Math.abs(a.x-c.x)*50),ry=Math.max(.01,Math.abs(b.y-c.y)*50);const x=mix(px,50,merge),y=mix(py,50,merge);return `radial-gradient(ellipse ${mix(rx,145,merge)}% ${mix(ry,160,merge)}% at ${x}% ${y}%, #000 98%, transparent 100%)`;}).join(',');}
 wear.add(new T.HemisphereLight(0xdce8ff,0x242238,1.55));const key=new T.DirectionalLight(0xeaf2ff,3.3);key.position.set(-3,5,5);wear.add(key);const rim=new T.DirectionalLight(0x739fff,3.0);rim.position.set(4,2,-3);wear.add(rim);const fill=new T.DirectionalLight(0xd4a3ff,1.65);fill.position.set(-4,-1,4);wear.add(fill);const upper=new T.DirectionalLight(0xffe0ae,1.35);upper.position.set(0,7,-1);wear.add(upper);
 // The exact portal particle materials (same soft radial sprite, additive blend, sizes and colors).
 // Only the spatial origin is changed to fit the glasses camera.
 const wearParticleCount=mobile()?100:560,wearParticleGeo=new T.BufferGeometry(),wearParticlePos=new Float32Array(wearParticleCount*3),wearParticleSeeds=[];
 const wearDustCount=mobile()?150:760,wearDustGeo=new T.BufferGeometry(),wearDustPos=new Float32Array(wearDustCount*3),wearDustColors=new Float32Array(wearDustCount*3),wearDustSeeds=[];
 let particleSeed=93218;const rand=()=>{particleSeed=(Math.imul(particleSeed,1664525)+1013904223)>>>0;return particleSeed/4294967296;};
 for(let i=0;i<wearParticleCount;i++)wearParticleSeeds.push([(rand()-.5)*12,-2.75+rand()*6,-7+rand()*14,rand()*6.28,.15+rand()*.35]);
 for(let i=0;i<wearDustCount;i++){let a=rand()*6.28,r=rand()*5.8,y=(rand()-.5)*5;wearDustSeeds.push({a,r,y,s:.2+rand()*1.8});new T.Color(i%3===0?0x89226e:0x93dded).toArray(wearDustColors,i*3);}
 wearParticleGeo.setAttribute('position',new T.BufferAttribute(wearParticlePos,3).setUsage(T.DynamicDrawUsage));
 wearDustGeo.setAttribute('position',new T.BufferAttribute(wearDustPos,3).setUsage(T.DynamicDrawUsage));wearDustGeo.setAttribute('color',new T.BufferAttribute(wearDustColors,3));
 const wearParticles=new T.Points(wearParticleGeo,portalParticleMaterials?.passage.clone()||new T.PointsMaterial({color:0xb9dcff,size:.095,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
 const wearDust=new T.Points(wearDustGeo,portalParticleMaterials?.dust.clone()||new T.PointsMaterial({size:.068,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
 wearParticles.frustumCulled=wearDust.frustumCulled=false;wear.add(wearParticles,wearDust);

 const haloMaterial=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,.999,1.);}',fragmentShader:`varying vec2 u;uniform float aspect,time;
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return n(p)*.52+n(p*2.03)*.26+n(p*4.07)*.13+n(p*8.11)*.06+n(p*16.2)*.03;}float stars(vec2 p,float scale,float thresh){vec2 q=p*scale;vec2 cell=floor(q);vec2 d=fract(q)-.5-(vec2(h(cell+13.),h(cell+29.))-.5)*.55;float b=h(cell);return step(thresh,b)*exp(-dot(d,d)*100.)*(.3+.7*b);}void main(){vec2 p=(u-.5)*vec2(aspect,1.);float side=smoothstep(-.55,.55,p.x);vec3 c=mix(vec3(.007,.004,.023),vec3(.003,.012,.032),side);float center=exp(-dot(p*vec2(.85,1.3),p*vec2(.85,1.3))*6.);float curve=p.y+.19*sin(p.x*3.1)+.12;float band=exp(-curve*curve*9.);float cloud=fb(p*3.3+vec2(fb(p*2.1),fb(p*2.5+12.))*2.2);float fil=fb(p*8.5+cloud*2.);float density=smoothstep(.27,.82,cloud)*(.45+.55*fil);vec3 hue=mix(vec3(.19,.039,.40),vec3(.016,.15,.35),side);c+=hue*density*band*(.95-.68*center);c+=vec3(.27,.19,.37)*pow(max(0.,cloud-.32),2.)*band*.36;c+=vec3(.018,.023,.04)*center;float s=stars(p,210.,.966)+stars(p+3.,360.,.975)*.6;float big=stars(p-7.,49.,.984);c+=vec3(.58,.73,1.)*s*.85+vec3(1.,.86,.74)*big*1.55;float arc=length((p-vec2(0.,-1.63))*vec2(1.,.9));float horizon=exp(-pow((arc-1.02)*95.,2.));c+=mix(vec3(.33,.12,.39),vec3(.09,.27,.5),side)*horizon*.25;gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});const halo=new T.Mesh(new T.PlaneGeometry(2,2),haloMaterial);halo.frustumCulled=false;halo.renderOrder=-10000;wear.add(halo);

 const imgURL=name=>new URL('../assets/immersive/media/museum-scenes/optimized/'+name+'.webp?v=38',import.meta.url).href;
 const baseImage=new Image();baseImage.fetchPriority='high';baseImage.src=imgURL('base');const preload=[baseImage];
 const experienceImages=catalogue.map(c=>{const img=new Image();img.decoding='async';img.fetchPriority='low';img.src=imgURL(c[3]);return img;});
 photo.style.backgroundImage=`url("${imgURL('base')}")`; singularity.style.backgroundImage='none'; singularity.innerHTML='';

 // Procedural spiral accretion flow. One full-screen shader on the existing renderer.
 // Logarithmic spiral, domain-warped fractal noise, differential rotation and radial infall.
 const galaxyScene=new T.Scene();galaxyScene.background=new T.Color(0x000000);
 const galaxyCam=new T.OrthographicCamera(-1,1,1,-1,.01,10);galaxyCam.position.z=1;
 const galaxyUniforms={time:{value:0},travel:{value:0},aspect:{value:1.7778}};
 const galaxyMaterial=new T.ShaderMaterial({uniforms:galaxyUniforms,depthTest:false,depthWrite:false,toneMapped:false,
 vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`
 varying vec2 u;uniform float time,travel,aspect;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
 float fb(vec2 p){float v=0.,a=.5;mat2 m=mat2(.8,-.6,.6,.8);for(int i=0;i<${mobile()?3:5};i++){v+=a*noise(p);p=m*p*2.04+vec2(12.7,5.2);a*=.5;}return v;}
 float star(vec2 p,float scale,float threshold){vec2 q=p*scale,i=floor(q),f=fract(q)-.5;float h=hash(i);vec2 d=f-(vec2(hash(i+7.),hash(i+19.))-.5)*.65;return step(threshold,h)*exp(-dot(d,d)*100.)*(.3+.7*h);}
 void main(){
  float t=travel;float zoom=mix(3.05,1.55,smoothstep(0.,.35,t));zoom=mix(zoom,.30,pow(smoothstep(.35,.98,t),1.35));
  vec2 screen=(u-.5)*vec2(aspect,1.);vec2 p=screen*zoom;
  p=mat2(.985,-.173,.173,.985)*p; p.y*=1.14;
  float r=max(length(p),.0001), angle=atan(p.y,p.x);float lr=log(r+.055);
  // Spiral flow expressed in a continuous Cartesian domain (no angular seam).
  float rot=angle+3.10*lr-time*.12/(.45+pow(r,.78));
  vec2 flow=vec2(cos(rot),sin(rot));
  vec2 q=flow*(3.3+r*1.7)+vec2(lr*2.1,r*4.1);
  vec2 warp=vec2(fb(q*1.12+vec2(4.6,1.2)),fb(q*1.09+vec2(-3.3,7.5)))-.48;
  float cloud=fb(q*1.7+warp*2.5);
  float filament=fb(q*vec2(2.4,5.6)+warp*3.4);
  float fine=${mobile()?'filament':'fb(q*vec2(5.0,13.0)+warp*3.)'};
  float arm=.5+.5*cos(rot*2.+warp.x*2.4+cloud*1.8);
  float arms=pow(arm,2.0)*.80+.20;
  float edge=smoothstep(.115,.165,r);float inner=exp(-pow((r-.23)/.24,2.));
  float envelope=exp(-r*1.8)*(1.-smoothstep(1.22,2.4,r));
  float density=smoothstep(.22,.75,cloud*.63+filament*.37)*arms*envelope*edge;
  float streak=pow(clamp(filament*.62+fine*.38,0.,1.),2.3);
  float hot=1.-smoothstep(.13,.76,r);vec3 cyan=vec3(.11,.70,.93),aqua=vec3(.58,.87,.93),violet=vec3(.66,.32,.67),plum=vec3(.16,.07,.24);vec3 brand=vec3(.66,.32,.67);
  float side=smoothstep(-.42,.42,cos(angle+.45*lr));vec3 hue=mix(violet,cyan,side);vec3 gas=mix(mix(plum,brand,.42),hue,smoothstep(.12,.63,cloud+streak*.35));gas=mix(gas,mix(vec3(.92,.52,.86),aqua,side),smoothstep(.32,.88,cloud+streak*.45)*.72);gas=mix(gas,hue,hot*.28);
  vec3 c=vec3(.0012,.0021,.006)+gas*density*(.95+2.7*streak)+mix(violet,aqua,side)*inner*edge*arms*(.10+.42*streak);
  c+=mix(cyan,violet,.55)*exp(-pow((r-.151)/.047,2.))*edge*(.14+.62*cloud);
  float stars=star(p,115.,.972)+.7*star(p+3.,237.,.975);c+=vec3(.62,.78,1.)*stars*(.22+.58*density)*smoothstep(.15,.22,r);
  c*=smoothstep(.115,.151,r);c=c/(1.+c*.42);
  // V56: sparse, gently rising holographic dust visible even inside the dark core.
  vec2 dustUV=screen*vec2(1.,.92)+vec2(time*.009,-time*.065-t*.30);
  float dustA=star(dustUV+vec2(7.2,3.8),61.,.968);
  float dustB=star(dustUV*1.7+vec2(-time*.018,-time*.04),79.,.981);
  float core=1.-smoothstep(.095,.19,r);
  c+=mix(vec3(.37,.16,.52),vec3(.24,.62,.76),smoothstep(-.45,.45,screen.x))*(dustA*.58+dustB*.40)*mix(.40,1.,core);
  float fade=smoothstep(.80,1.,t)*.50;
  gl_FragColor=vec4(mix(c,vec3(.026,.032,.065),fade),1.);
  #include <colorspace_fragment>
 }`});
 const galaxyQuad=new T.Mesh(new T.PlaneGeometry(2,2),galaxyMaterial);galaxyQuad.frustumCulled=false;galaxyScene.add(galaxyQuad);
 singularity.style.display='none'; // The main WebGL canvas is revealed through the museum's radial aperture.
 let selected=-1,lastChoice=-1,wasExperience=false,focus=0,nav=null,mrProgress=0,lastTime=null,navigate=null; try{lastChoice=Number(sessionStorage.getItem('lastMuseumChoice')??-1)}catch{}
 function jumpTo(target,kind){nav={target,kind};if(navigate){navigate(target,kind);return;}window.scrollTo({top:target,behavior:kind==='select'?'smooth':'instant'});if(kind!=='select')scrollSmooth=target;}
 const cancelNavigation=()=>{if(nav?.kind==='select'){nav=null;if(!wasExperience)selected=-1;}};
 window.addEventListener?.('wheel',cancelNavigation,{passive:true});window.addEventListener?.('touchstart',cancelNavigation,{passive:true});window.addEventListener?.('keydown',e=>{if(['PageDown','PageUp','Home','End','ArrowUp','ArrowDown',' '].includes(e.key))cancelNavigation();});
 function select(i){selected=i;lastChoice=i;try{sessionStorage.setItem('lastMuseumChoice',String(i))}catch{};title.textContent=catalogue[i][0];desc.textContent=catalogue[i][2];theme.style.backgroundImage=`url("${experienceImages[i].src}")`;}
 const buttons=catalogue.map((c,i)=>{const b=document.createElement('button');b.type='button';b.className='museum-card';b.setAttribute('aria-label',(L.discover||'Descubre')+' '+c[0]);const picture=document.createElement('img');picture.decoding='async';picture.fetchPriority='high';picture.src=new URL('../assets/catalogo/'+c[1]+'?v=38',import.meta.url).href;picture.alt='';preload.push(picture);const label=document.createElement('span');label.className='card-title';label.textContent=c[0];const hint=document.createElement('small');hint.textContent=L.discover||'Descubre';b.append(picture,label,hint);list.append(b);b.addEventListener('click',()=>{select(i);wasExperience=false;jumpTo(el('experiencia').offsetTop+innerHeight*.36,'select');});return b;});
 el('museum-prev').addEventListener('click',()=>{focus=(focus+catalogue.length-1)%catalogue.length;});el('museum-next').addEventListener('click',()=>{focus=(focus+1)%catalogue.length;});el('museum-return').addEventListener('click',()=>{selected=-1;wasExperience=false;jumpTo(el('catalogo').offsetTop+innerHeight*.28,'return');});

 let scrollSmooth=null, cardLayoutKey='';
 const wearCopy=el('wear-copy'),museumCopy=el('museum-copy'),experienceCopy=el('experience-copy');
 const uiStyleCache=new WeakMap();
 function setUIStyle(node,key,value){let cache=uiStyleCache.get(node);if(!cache){cache=new Map();uiStyleCache.set(node,cache);}if(cache.get(key)!==value){node.style[key]=value;cache.set(key,value);}}
 function setUIProp(node,key,value){if(node[key]!==value)node[key]=value;}
 function setUIData(node,key,value){if(node.dataset[key]!==value)node.dataset[key]=value;}
 function update({y,time,portal,originCamera,X,guided=false,layout=null}){
  const off=id=>layout?.[id]??el(id).offsetTop,H=layout?.H??innerHeight,um=off('umbral'),ga=off('gafas'),ca=off('catalogo'),ex=off('experiencia'); const start=um-H*.65,end=off('construccion'); const dt=lastTime===null?0:Math.max(0,Math.min(.10,time-lastTime)); lastTime=time;
  if(mobile()||guided||scrollSmooth===null||Math.abs(y-scrollSmooth)>H*2)scrollSmooth=y; else scrollSmooth=mix(scrollSmooth,y,1-Math.exp(-dt*24));if(Math.abs(y-scrollSmooth)<.5)scrollSmooth=y;
  if(nav){if(Math.abs(y-nav.target)<4){scrollSmooth=y;nav=null;} else if(!guided&&nav.kind!=='select'&&!navigate){scrollSmooth=nav.target;}}
  const yy=scrollSmooth,p=(a,b)=>clamp((yy-a)/Math.max(1,b-a)),q=p(start,ga),w=p(ga,ca),m=p(ca,ex),show=yy>=start;
  let stageActive=show?'yes':'no',chapter='origen'; let scene=null,cam=null; let blackout=0,wearOpacity=0,museumOpacity=0,reveal=0,optical=0,lensMask='none';
  if(yy<ca){mrProgress=0;wasExperience=false;if(nav?.kind!=='select')selected=-1;}
  portal.rotation.z=-S(q/.47)*Math.PI*2.5;
  uniforms.time.value=time; uniforms.aspect.value=innerWidth/innerHeight;
  if(show&&yy<ga){const portalProgress=S(q);originCamera.position.lerp(V(X,3.32,-18.93),portalProgress);originCamera.lookAt(X,3.32,-19.1);blackout=.40*S((q-.88)/.12);chapter='portal';}
  else if(yy>=ga&&yy<ca){scene=wear;cam=wearCam;
   const a=S(w/.56),put=S((w-.64)/.36),turn=S((w-.38)/.22); root.rotation.set(-.065*(1-a),.16*(1-a),.025*(1-a));root.position.set(0,0,0);
   for(let i=0;i<pieces.length;i++){const {g,home,spread,rot}=pieces[i],f=S((w-.014*(i%4))/.51),d=1-f;g.position.copy(home).addScaledVector(spread,d);g.rotation.set(rot.x*d,rot.y*d,rot.z*d);} const aspect=innerWidth/innerHeight,fov=mobile()?58:43;if(wearCam.aspect!==aspect||wearCam.fov!==fov){wearCam.aspect=aspect;wearCam.fov=fov;wearCam.updateProjectionMatrix();}
   const fitDistance=mobile()?13.8:10.6,closeDistance=mobile()?8.6:7.8,distance=mix(mix(fitDistance,closeDistance,turn),.52,put),lift=.50*(1-put);
   wearCam.position.set(0,lift,distance); wearCam.lookAt(0,lift,0); wearOpacity=S(w/.10)*(1-S((w-.58)/.16)); blackout=.40*(1-S(w/.055)); optical=S((w-.71)/.27); museumOpacity=S((w-.71)/.075); if(optical>0&&optical<.999)lensMask=opticalMask(wearCam,S((w-.87)/.11));
   for(let i=0;i<wearParticleCount;i++){const [x,y,z,a,r]=wearParticleSeeds[i];wearParticlePos[i*3]=x+Math.sin(time*r+a)*.4;wearParticlePos[i*3+1]=y+Math.cos(time*r+a)*.25;wearParticlePos[i*3+2]=z+Math.sin(time*r*.7+a)*.45;}
   for(let i=0;i<wearDustCount;i++){const o=wearDustSeeds[i],a=o.a+time*.12*o.s+.8,rr=o.r*1.4;wearDustPos[i*3]=Math.cos(a)*rr;wearDustPos[i*3+1]=Math.sin(a)*rr*.68+o.y*.24;wearDustPos[i*3+2]=o.y-o.s*2;}
   wearParticleGeo.attributes.position.needsUpdate=true;wearDustGeo.attributes.position.needsUpdate=true;wearParticles.material.opacity=.68;wearDust.material.opacity=.82;
   setUIData(world,'assembly',a.toFixed(3)); chapter='gafas';
  }else if(yy>=ca){scene=empty;cam=vortexCam;museumOpacity=1;
   const triggered=yy>=ex-H*.18, post=y>=end; const exit=S((y-(end-H*.26))/(H*.28)); museumOpacity=1-S((exit-.78)/.22);
   if(triggered&&!wasExperience){if(selected<0)select(randomExperience(lastChoice));wasExperience=true;}
   if(!triggered&&wasExperience){wasExperience=false;selected=-1;}
   const desired=triggered?p(ex-H*.18,ex+H*.30):0;
   mrProgress += Math.sign(desired-mrProgress)*Math.min(Math.abs(desired-mrProgress),dt/(desired>mrProgress?.95:.65));
   reveal=S(mrProgress);
   if(!triggered&&mrProgress<.001&&nav?.kind!=='select')selected=-1;
   chapter=post?'empresas':triggered?'experiencia':'museo'; setUIData(world,'experience',triggered&&selected>=0?catalogue[selected][0]:''); setUIData(world,'mrReveal',reveal.toFixed(3)); if(post){museumOpacity=0;stageActive='no';}
  }
  // Reveal the very same procedural galaxy through a soft circular aperture IN the museum photo.
  // Its centre and zoom never reset when the aperture grows to full viewport.
  const exitTravel=clamp((y-(end-H*1.18))/(H*1.18));
  const singularityReveal=y>=ex?exitTravel*S((reveal-.85)/.15):0;
  const galaxyActive=y<end&&singularityReveal>0;
  let museumFade=1,aperture=lensMask;
  if(galaxyActive){
   scene=galaxyScene;cam=galaxyCam;galaxyUniforms.time.value=time;galaxyUniforms.travel.value=singularityReveal;galaxyUniforms.aspect.value=innerWidth/innerHeight;
   const rawRadius=Math.hypot(innerWidth,innerHeight)*.61*S(singularityReveal/.76),radius=mobile()?Math.round(rawRadius/8)*8:rawRadius;
   const inner=Math.max(0,radius-Math.min(radius*.35,innerHeight*.14));
   aperture=`radial-gradient(circle at 50% 50%, transparent ${inner}px, black ${Math.max(radius,inner+.5)}px)`;
   museumFade=1-S((singularityReveal-.70)/.15);
   museumOpacity=1;chapter='galaxia';setUIData(world,'portalRadius',radius.toFixed(1));
  }else{setUIData(world,'portalRadius','0');}
  setUIStyle(photo,'opacity',String(museumOpacity*museumFade));setUIStyle(photo,'maskImage',aperture);setUIStyle(photo,'webkitMaskImage',aperture);setUIStyle(photo,'transform','none');
  setUIStyle(theme,'opacity',String(museumOpacity*reveal*museumFade));setUIStyle(theme,'maskImage',galaxyActive?aperture:'none');setUIStyle(theme,'webkitMaskImage',galaxyActive?aperture:'none');
  setUIStyle(singularity,'opacity','0');
  setUIStyle(mask,'opacity',String(museumOpacity*Math.sin(Math.PI*mrProgress)*.94*(1-singularityReveal))); setUIStyle(mask,'transform',`translate3d(0,${120-240*mrProgress}%,0)`);
  const inGallery=chapter==='museo', startingExperience=chapter==='experiencia'&&reveal<.30, catalogueVisible=(inGallery||startingExperience)&&m>.025;
  setUIData(world,'glasses','multipart-real-v9'); setUIProp(ui,'hidden',!catalogueVisible); setUIProp(ui,'inert',!inGallery||!catalogueVisible||nav?.kind==='select'); setUIStyle(ui,'opacity',String(S(m/.075)*(1-S(reveal/.30)))); const isMobile=mobile(),key=`${isMobile}:${focus}`;if(cardLayoutKey!==key){cardLayoutKey=key;list.classList.toggle('mobile',isMobile);buttons.forEach((b,i)=>{const total=catalogue.length,offset=(i-focus+total+1)%total-1;b.hidden=isMobile&&Math.abs(offset)>1;b.style.order=String(isMobile?offset:i);});}
  const catalogueOpacity=catalogueVisible?S(m/.075)*(1-S(reveal/.30)):0,experienceOpacity=(chapter==='experiencia'||galaxyActive)?S((reveal-.36)/.45)*(1-S(singularityReveal/.32)):0;
  for(const [node,opacity] of [[wearCopy,wearOpacity],[museumCopy,catalogueOpacity],[experienceCopy,experienceOpacity]]){setUIStyle(node,'opacity',String(opacity));setUIData(node,'entered',String(opacity>.025));}
  setUIProp(experienceCopy,'inert',chapter!=='experiencia'||reveal<.75||y>=end-H*.70);
  setUIStyle(veil,'opacity',String(Math.max(blackout,y>=end?.12*(1-S((y-end)/(H*.24))):.12*S((singularityReveal-.86)/.14)))); veil.classList.toggle('dark',true);


  setUIData(stage,'active',stageActive);if(y<end)setUIData(world,'chapter',chapter);
  return {scene,cam,show,skipRender:yy>=ca&&!galaxyActive};
 }
 const decode=async img=>{if(typeof img.decode==='function'){await img.decode();return;}if(img.complete&&img.naturalWidth)return;await new Promise((resolve,reject)=>{img.addEventListener('load',resolve,{once:true});img.addEventListener('error',reject,{once:true});});};
 // Keep strong references to all decoded experience backgrounds before permitting entry.
 const mediaReady=Promise.all([decode(baseImage),...preload.slice(1).map(img=>decode(img).catch(e=>console.warn('Catalogue card unavailable',e))),...experienceImages.map(img=>decode(img).catch(e=>{console.warn('Experience background unavailable',e);img.src=baseImage.src;return decode(baseImage);}))]);
 return {update,pieces,catalogue,lenses,root,wearCam,mediaReady,get experienceReady(){return mrProgress>=.995;},prepareViews:[{scene:wear,cam:wearCam,prepare(){wearCam.aspect=innerWidth/innerHeight;wearCam.fov=mobile()?58:43;wearCam.position.set(0,.5,mobile()?13.8:10.6);wearCam.lookAt(0,.5,0);wearCam.updateProjectionMatrix();}},{scene:galaxyScene,cam:galaxyCam,prepare(){galaxyUniforms.aspect.value=innerWidth/innerHeight;galaxyUniforms.travel.value=.5;}}],setNavigation(fn){navigate=fn;}};
}
