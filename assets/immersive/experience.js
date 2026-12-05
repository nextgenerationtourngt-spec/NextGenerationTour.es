/* A single persistent 3D world. No scroll hijacking; the original HTML remains usable. */
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const forced=new URLSearchParams(location.search).get('motion')==='1';
const motionAllowed=()=>forced||!reduced.matches;
const root=document.documentElement;
const host=document.querySelector('.xr-world');
const hud=document.querySelector('.xr-hud');
const lang=root.lang.slice(0,2);
if(forced)root.classList.add('xr-motion-forced');
const messages={es:['Activar experiencia 3D','Movimiento reducido','Error gráfico · reintentar','Cargando escena 3D'],en:['Enable 3D experience','Reduced motion','Graphics error · retry','Loading 3D scene'],de:['3D-Erlebnis aktivieren','Reduzierte Bewegung','Grafikfehler · erneut versuchen','3D-Szene wird geladen'],fr:['Activer l’expérience 3D','Mouvements réduits','Erreur graphique · réessayer','Chargement de la scène 3D']}[lang]||['Enable 3D experience','Reduced motion','Graphics error · retry','Loading 3D scene'];
function enableButton(label){const hero=document.querySelector('.hero');if(!hero||hero.querySelector('.xr-enable'))return;const link=document.createElement('a');link.className='xr-enable';link.textContent=label;const url=new URL(location.href);url.searchParams.set('motion','1');link.href=url.href;hero.append(link)}
function status(label){if(hud)hud.querySelector('.xr-chapter').textContent=label;}
console.info('NGT immersive v3 | reduced motion:',reduced.matches,'| forced:',forced);
const words={
 es:['Origen','La realidad se expande','Interacción','Umbral','Universos','Creación','Conexión','Descubre NGT'],
 en:['Origin','Reality expands','Interaction','Threshold','Universes','Creation','Connection','Discover NGT'],
 de:['Ursprung','Die Realität erweitert sich','Interaktion','Schwelle','Welten','Schöpfung','Verbindung','NGT entdecken'],
 fr:['Origine','La réalité s’étend','Interaction','Seuil','Univers','Création','Connexion','Découvrir NGT']
}[lang]||['Origin','Reality expands','Interaction','Threshold','Universes','Creation','Connection','Discover NGT'];
const sections=['.hero','.mision','.proceso-header','.proceso-quote','#experiences','#empresas','#contact','.ngt-explora'];
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=x=>x*x*(3-2*x);
const mix=(a,b,t)=>a+(b-a)*t;
let anchors=[],scroll=0,chapter=0,mouse={x:0,y:0},touch=matchMedia('(pointer:coarse)').matches;
function layout(){anchors=sections.map((s,i)=>{const e=document.querySelector(s);return e?e.getBoundingClientRect().top+window.scrollY-(i===0?72:innerHeight*.25):0});anchors[0]=0;for(let i=1;i<anchors.length;i++)anchors[i]=Math.max(anchors[i],anchors[i-1]+1)}
function readScroll(){scroll=window.scrollY;let i=0;while(i<anchors.length-2&&scroll>=anchors[i+1])i++;chapter=i;let q=clamp((scroll-anchors[i])/Math.max(1,anchors[i+1]-anchors[i]));return {i,t:smooth(q),raw:q}}
function updateHud(i,q){if(!hud)return;let n=q>.6?Math.min(i+1,words.length-1):i;if(hud.dataset.chapter!==String(n)){hud.dataset.chapter=String(n);hud.querySelector('.xr-chapter').textContent=String(n+1).padStart(2,'0')+' / '+words[n];}hud.style.setProperty('--xr-progress',((i+q)/(words.length-1)*100).toFixed(2)+'%')}
layout();addEventListener('resize',layout,{passive:true});addEventListener('load',layout,{once:true});if('ResizeObserver'in window)new ResizeObserver(layout).observe(document.body);
if(motionAllowed()&&'IntersectionObserver'in window){
 const targets=document.querySelectorAll('.mision-left,.mision-right,.proceso-left,.proceso-right,.step,.xp-header,.ngt-bespoke-inner,.contact-left,.contact-right,.ngt-explora-wrap');
 const observer=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){e.target.classList.add('xr-visible');observer.unobserve(e.target)}},{threshold:.08});
 targets.forEach(el=>{el.dataset.xrReveal='';observer.observe(el)});root.classList.add('xr-motion');
}
if(!touch)addEventListener('pointermove',e=>{mouse.x=clamp(e.clientX/innerWidth)*2-1;mouse.y=clamp(e.clientY/innerHeight)*2-1},{passive:true});
if(!touch&&motionAllowed())document.querySelectorAll('.xp-slide').forEach(card=>card.addEventListener('pointermove',e=>{const r=card.getBoundingClientRect();card.style.setProperty('--xr-x',((e.clientX-r.left)/r.width*100).toFixed(1)+'%');card.style.setProperty('--xr-y',((e.clientY-r.top)/r.height*100).toFixed(1)+'%')},{passive:true}));
if(host){host.dataset.xrState=motionAllowed()?'loading':'reduced-motion';if(!motionAllowed()){status(messages[1]);enableButton(messages[0]);}else{status(messages[3]);start().catch(e=>{console.error('NGT WebGL initialization failed:',e);host.dataset.xrState='error';host.dataset.xrError=String(e.message||e);host.replaceChildren();root.classList.remove('xr-ready');status(messages[2]);enableButton(messages[2]);})}}
async function start(){
 const THREE=await import('./vendor/three.module.min.js');
 const renderer=new THREE.WebGLRenderer({antialias:!touch,powerPreference:'high-performance',alpha:false});
 renderer.setPixelRatio(Math.min(devicePixelRatio,touch?1.15:1.65));renderer.setSize(innerWidth,innerHeight);
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;
 renderer.shadowMap.enabled=!touch;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 host.append(renderer.domElement);renderer.domElement.setAttribute('aria-hidden','true');
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x090d16);scene.fog=new THREE.FogExp2(0x101421,.048);
 const camera=new THREE.PerspectiveCamera(37,innerWidth/innerHeight,.1,100);
 const ambient=new THREE.HemisphereLight(0xb1c8db,0x1a1120,1.5);scene.add(ambient);
 const key=new THREE.DirectionalLight(0xe7eaf4,3.5);key.position.set(-3,7,6);key.castShadow=!touch;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-6;key.shadow.camera.right=6;key.shadow.camera.top=6;key.shadow.camera.bottom=-6;key.shadow.bias=-.0003;key.shadow.normalBias=.035;scene.add(key);
 const cyan=new THREE.PointLight(0x1cb4ef,28,12,2);cyan.position.set(-3,1.7,2.6);scene.add(cyan);
 const violet=new THREE.PointLight(0x89226e,45,12,2);violet.position.set(3,1.0,-.7);scene.add(violet);
 const rim=new THREE.DirectionalLight(0x93dded,2.2);rim.position.set(2,3,-5);scene.add(rim);
 // Deterministic rock microstructure: broad mineral veins plus fine pitting.
 let seed=42137;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const hash=(x,y)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295};
 function noise(x,y){const a=Math.floor(x),b=Math.floor(y),u=smooth(x-a),v=smooth(y-b);return mix(mix(hash(a,b),hash(a+1,b),u),mix(hash(a,b+1),hash(a+1,b+1),u),v)}
 function texture(kind){const c=document.createElement('canvas');c.width=c.height=512;const ctx=c.getContext('2d'),im=ctx.createImageData(512,512);for(let y=0;y<512;y++)for(let x=0;x<512;x++){let n=0,amp=.55,f=.012;for(let o=0;o<6;o++){n+=noise(x*f,y*f)*amp;f*=2.07;amp*=.5}const vein=Math.pow(1-Math.abs(Math.sin((x+y*.49)*.042+noise(x*.021,y*.021)*7.5)),20),grain=hash(x,y);let v=kind==='bump'?clamp(n*.79+grain*.16-vein*.17)*255:clamp(.085+n*.22+grain*.045+vein*.035)*255;const i=(y*512+x)*4;im.data[i]=v;im.data[i+1]=kind==='bump'?v:v*1.025;im.data[i+2]=kind==='bump'?v:v*1.10;im.data[i+3]=255}ctx.putImageData(im,0,0);const tex=new THREE.CanvasTexture(c);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());if(kind==='color')tex.colorSpace=THREE.SRGBColorSpace;return tex}
 const color=texture('color'),bump=texture('bump');
 const stone=new THREE.MeshStandardMaterial({map:color,bumpMap:bump,bumpScale:.085,roughness:.86,metalness:.08,color:0xd5d7df});
 const metal=new THREE.MeshStandardMaterial({color:0x343845,metalness:.78,roughness:.35});
 const glowA=new THREE.MeshBasicMaterial({color:0x1cb4ef,transparent:true,opacity:.85});
 const glowB=new THREE.MeshBasicMaterial({color:0x89226e,transparent:true,opacity:.94});
 const glowC=new THREE.MeshBasicMaterial({color:0x93dded,transparent:true,opacity:.85});
 function tube(points,r,material){return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),Math.max(8,points.length*3),r,5,false),material)}
 function arc(r,a,b,z,mat,width=.012){const p=[];for(let j=0;j<=30;j++){const t=mix(a,b,j/30);p.push(new THREE.Vector3(r*Math.cos(t),r*Math.sin(t),z))}return tube(p,width,mat)}
 function ring(r,width,mat){return new THREE.Mesh(new THREE.TorusGeometry(r,width,8,96),mat)}
 const assembly=new THREE.Group();scene.add(assembly);const shards=[];
 // Eight irregular, bevelled basalt voussoirs; seams become the light language.
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4+.045,b=(i+1)*Math.PI/4-.045,mid=(a+b)/2;
  const outer=2.04+(rand()-.5)*.12,inner=.94+(rand()-.5)*.06,depth=.48+rand()*.14;
  const shape=new THREE.Shape();const p=(r,t)=>[r*Math.cos(t),r*Math.sin(t)];
  let xy=p(inner,a);shape.moveTo(...xy);
  for(let k=0;k<=7;k++){const t=mix(a,b,k/7);xy=p(outer+(rand()-.5)*.10,t);shape.lineTo(...xy)}
  for(let k=7;k>=0;k--){const t=mix(a,b,k/7);xy=p(inner+(rand()-.5)*.045,t);shape.lineTo(...xy)}
  shape.closePath();
  const geometry=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:.075,bevelSize:.055,bevelSegments:2,steps:1,curveSegments:8});
  geometry.translate(0,0,-depth/2);
  const group=new THREE.Group(),mesh=new THREE.Mesh(geometry,stone);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
  const z=depth/2+.079;
  group.add(arc(outer-.14,a+.075,b-.075,z,metal,.023),arc(1.20,a+.075,b-.075,z,i%2?glowB:glowA,.014),arc(1.76,a+.095,b-.095,z,i%2?glowA:glowB,.012));
  // Inlaid technical glyph: asymmetric radial cuts and a nested diamond.
  const q=(r,t)=>new THREE.Vector3(r*Math.cos(t),r*Math.sin(t),z+.006);
  const d=.075;group.add(tube([q(1.48,mid-d),q(1.60,mid),q(1.48,mid+d),q(1.36,mid),q(1.48,mid-d)],.014,i%2?glowB:glowA));
  group.add(tube([q(1.60,mid),q(1.74,mid),q(1.74,mid+.10)],.012,glowC));
  assembly.add(group);shards.push({group,mid,phase:rand()*Math.PI*2});
 }
 const core=new THREE.Group();assembly.add(core);
 const coreMesh=new THREE.Mesh(new THREE.IcosahedronGeometry(.72,1),new THREE.MeshPhysicalMaterial({color:0x182c3f,metalness:.52,roughness:.26,clearcoat:.5,emissive:0x142039,emissiveIntensity:.45}));coreMesh.castShadow=true;core.add(coreMesh);
 const wire=new THREE.LineSegments(new THREE.EdgesGeometry(coreMesh.geometry,19),new THREE.LineBasicMaterial({color:0x1cb4ef,transparent:true,opacity:.7}));core.add(wire);
 const halo=ring(2.24,.012,glowC);assembly.add(halo);const halo2=ring(2.45,.006,glowB);assembly.add(halo2);
 // Animated dimensional membrane, revealed only when the stone opens.
 const portalMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{time:{value:0},strength:{value:0}},vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 vUv;uniform float time;uniform float strength;void main(){vec2 p=(vUv-.5)*2.;float r=length(p),a=atan(p.y,p.x);float edge=exp(-pow((r-.86)*15.,2.));float flow=.5+.5*sin(a*5.+r*14.-time*.9+sin(a*3.+time*.3));float fine=.5+.5*sin(r*35.-time*1.6+sin(a*8.));vec3 c=mix(vec3(.537,.133,.431),vec3(.11,.706,.937),flow);float fade=1.-smoothstep(.90,1.,r);float alpha=(edge*.75+fine*.09+flow*.08)*fade*strength;gl_FragColor=vec4(c*(.55+edge*1.2),alpha);}`});
 const membrane=new THREE.Mesh(new THREE.PlaneGeometry(2.8,2.8),portalMat);membrane.position.z=-.12;assembly.add(membrane);
 // Basalt floor and illuminated calibration rings.
 const floorColor=color.clone(),floorBump=bump.clone();floorColor.repeat.set(45,45);floorBump.repeat.set(45,45);floorColor.needsUpdate=floorBump.needsUpdate=true;
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(140,140),new THREE.MeshStandardMaterial({color:0x242a34,map:floorColor,bumpMap:floorBump,bumpScale:.06,roughness:.78,metalness:.12}));floor.rotation.x=-Math.PI/2;floor.position.y=-2.55;floor.receiveShadow=true;scene.add(floor);
 const platform=new THREE.Group();platform.position.y=-2.49;platform.rotation.x=-Math.PI/2;scene.add(platform);
 for(let i=0;i<3;i++){const r=ring(2.35+i*.48,i===0?.016:.008,i===1?glowB:glowA);platform.add(r)}
 const ticks=new THREE.Group();platform.add(ticks);for(let i=0;i<60;i++){const t=i*Math.PI*2/60,r=3.35,mesh=new THREE.Mesh(new THREE.BoxGeometry(i%5===0?.05:.022,.13,.012),i%5===0?glowC:metal);mesh.position.set(Math.cos(t)*r,Math.sin(t)*r,0);mesh.rotation.z=t-Math.PI/2;ticks.add(mesh)}
 // Low-poly distant basalt silhouettes with real material and lighting.
 const rocks=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),stone,24),dummy=new THREE.Object3D();
 for(let i=0;i<24;i++){const a=rand()*Math.PI*2,r=7+rand()*16;dummy.position.set(Math.cos(a)*r,-2.15+rand()*.65,Math.sin(a)*r-5);dummy.rotation.set(rand()*.8,rand()*6.28,rand()*.8);dummy.scale.set(.5+rand()*2,.45+rand()*2.4,.5+rand()*1.3);dummy.updateMatrix();rocks.setMatrixAt(i,dummy.matrix)}rocks.instanceMatrix.needsUpdate=true;scene.add(rocks);
 // Soft atmospheric sprites and luminous dust; no large overlaid images.
 function softTexture(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,.85)');g.addColorStop(.18,'rgba(255,255,255,.36)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)}
 const soft=softTexture(),count=touch?260:850,particlePos=new Float32Array(count*3),particleColor=new Float32Array(count*3),particleData=[];
 for(let i=0;i<count;i++){const a=rand()*6.283,r=2.5+rand()*9,h=rand()*6-2.4;particleData.push([a,r,h,rand()*.6+.1]);const c=new THREE.Color(i%4===0?0x89226e:i%3===0?0x93dded:0x1cb4ef);c.toArray(particleColor,i*3)}
 const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(particlePos,3));pg.setAttribute('color',new THREE.BufferAttribute(particleColor,3));
 const dust=new THREE.Points(pg,new THREE.PointsMaterial({size:.045,map:soft,vertexColors:true,transparent:true,opacity:.67,depthWrite:false,blending:THREE.AdditiveBlending}));dust.frustumCulled=false;scene.add(dust);
 const fogs=[];for(let i=0;i<8;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:soft,color:i%2?0x32445b:0x5b3160,transparent:true,opacity:.085,depthWrite:false}));s.position.set((rand()-.5)*16,-1.9+rand()*.7,-3-rand()*9);s.scale.set(9+rand()*8,1.2+rand()*1.5,1);scene.add(s);fogs.push({s,x:s.position.x,phase:rand()*6.28})}
 // Director keyframes: orbit, fracture, open the threshold, then reconstruct.
 // [orbit radians, camera distance, height, spread, group scale, core scale, portal, targetX, targetY]
 const shots=[
  [.28,10.8,1.25,.05,1,1,.0,-1.55,.25],
  [.82,10.1,1.6,.47,.95,.85,.24,.10,.10],
  [1.48,11.8,2.1,1.06,.78,.65,.16,.0,.0],
  [0.07,9.3,.25,.29,1.05,.10,1,.0,.05],
  [-.54,12.6,1.5,1.38,.70,.42,.28,.0,.25],
  [.45,10.2,1.0,.12,1.05,1,.12,-1.55,.25],
  [-.25,12.3,1.9,.55,.85,.8,.45,.5,.10],
  [0,13.5,2.1,.06,.70,.65,.0,.0,.0]
 ];
 let raf=0,last=0,elapsed=0,progress=0,aimX=0,aimY=0,active=true;
 const target=new THREE.Vector3(),desired=new THREE.Vector3();
 function render(now){
  if(!active)return;raf=requestAnimationFrame(render);
  const dt=Math.min(.05,(now-(last||now))/1000);last=now;elapsed+=dt;
  const state=readScroll(),desiredProgress=state.i+state.t;progress=mix(progress,desiredProgress,1-Math.exp(-dt*5.5));const i=Math.min(shots.length-2,Math.floor(progress)),f=clamp(progress-i),a=shots[i],b=shots[i+1],s=a.map((v,j)=>mix(v,b[j],f));
  aimX=mix(aimX,mouse.x,1-Math.exp(-dt*3));aimY=mix(aimY,mouse.y,1-Math.exp(-dt*3));const mobile=innerWidth<901;
  const angle=s[0]+aimX*.075,dist=s[1]*(mobile?Math.max(1.24,.74/camera.aspect):1);
  desired.set(Math.sin(angle)*dist,s[2]+aimY*.22,Math.cos(angle)*dist);
  camera.position.lerp(desired,1-Math.exp(-dt*5));target.set(mobile?0:s[7],mobile?-1.1:s[8],0);camera.lookAt(target);
  assembly.position.y=.18+Math.sin(elapsed*.55)*.12;assembly.rotation.y=Math.sin(elapsed*.24)*.075;assembly.scale.setScalar(s[4]);
  for(const item of shards){const {group,mid,phase}=item,dr=s[3]*(1+.10*Math.sin(phase+elapsed*.6));group.position.set(Math.cos(mid)*dr,Math.sin(mid)*dr,Math.sin(phase)*s[3]*.4);group.rotation.set(Math.sin(phase)*s[3]*.17,Math.cos(phase)*s[3]*.19,Math.sin(phase+elapsed*.3)*s[3]*.11)}
  core.scale.setScalar(Math.max(.01,s[5]));core.rotation.set(elapsed*.12,elapsed*.23,elapsed*.08);halo.rotation.z=elapsed*.055;halo2.rotation.y=elapsed*.06;membrane.scale.setScalar(1+s[3]*.38);portalMat.uniforms.time.value=elapsed;portalMat.uniforms.strength.value=s[6];
  glowA.opacity=.78+.14*Math.sin(elapsed*1.5);glowB.opacity=.79+.15*Math.sin(elapsed*1.1+1);cyan.intensity=24+s[6]*13;violet.intensity=37+s[6]*19;
  for(let j=0;j<count;j++){const [a,r,h,v]=particleData[j],t=a+elapsed*v*.055;particlePos[j*3]=Math.cos(t)*r;particlePos[j*3+1]=h+Math.sin(elapsed*.42+a)*.33;particlePos[j*3+2]=Math.sin(t)*r}
  pg.attributes.position.needsUpdate=true;fogs.forEach(({s,x,phase})=>s.position.x=x+Math.sin(elapsed*.12+phase)*1.2);
  updateHud(state.i,state.raw);host.dataset.xrProgress=progress.toFixed(3);renderer.render(scene,camera);
 }
 function resize(){renderer.setPixelRatio(Math.min(devicePixelRatio,touch?1.15:1.65));renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();layout()}
 function stop(){active=false;cancelAnimationFrame(raf)}
 function resume(){if(active)return;active=true;last=0;raf=requestAnimationFrame(render)}
 document.addEventListener('visibilitychange',()=>document.hidden?stop():motionAllowed()&&resume());
 reduced.addEventListener('change',e=>{if(!motionAllowed()){stop();root.classList.remove('xr-ready');host.dataset.xrState='reduced-motion';status(messages[1]);enableButton(messages[0])}else{root.classList.add('xr-ready');host.dataset.xrState='ready';document.querySelector('.xr-enable')?.remove();resume()}});
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();stop();root.classList.remove('xr-ready');host.style.visibility='hidden'});
 renderer.domElement.addEventListener('webglcontextrestored',()=>{host.style.visibility='';root.classList.add('xr-ready');if(motionAllowed())resume()});
 addEventListener('resize',resize,{passive:true});
 const initial=shots[0];camera.position.set(Math.sin(initial[0])*initial[1],initial[2],Math.cos(initial[0])*initial[1]);camera.lookAt(initial[7],initial[8],0);
 renderer.render(scene,camera);host.dataset.xrState='ready';root.classList.add('xr-ready');console.info('NGT immersive v3 | WebGL ready');raf=requestAnimationFrame(render);
}
