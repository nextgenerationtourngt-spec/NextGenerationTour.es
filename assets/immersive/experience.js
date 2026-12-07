/* Materia Primordial / continuous spatial web experience. Three.js r170, local assets only. */
import * as T from './vendor/three.module.min.js';
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';
import {MeshoptDecoder} from './vendor/libs/meshopt_decoder.module.js';
const doc=document.documentElement,host=document.querySelector('.xr-world'),hero=document.querySelector('.hero'),hud=document.querySelector('.xr-hud');
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),force=new URLSearchParams(location.search).get('motion')==='1',allow=()=>force||!reduced.matches;
const mobile=()=>innerWidth<=900,lang=doc.lang.slice(0,2),clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t);
const copy={
es:['Origen','Expansión','Interacción','Umbral','Universos','Creación','Conexión','Horizonte','Activar experiencia 3D','Cargando mundo','Modo estático'],
en:['Origin','Expansion','Interaction','Threshold','Universes','Creation','Connection','Horizon','Enable 3D experience','Loading world','Static mode'],
de:['Ursprung','Expansion','Interaktion','Schwelle','Welten','Schöpfung','Verbindung','Horizont','3D-Erlebnis aktivieren','Welt wird geladen','Statischer Modus'],
fr:['Origine','Expansion','Interaction','Seuil','Univers','Création','Connexion','Horizon','Activer l’expérience 3D','Chargement du monde','Mode statique']
}[lang]||['Origin','Expansion','Interaction','Threshold','Universes','Creation','Connection','Horizon','Enable 3D experience','Loading world','Static mode'];
const selectors=['.hero','.mision','.proceso-header','.proceso-quote','#experiences','#empresas','#contact','.ngt-explora'];
const media=new URL('./media/',import.meta.url);
function status(s){if(hud)hud.querySelector('.xr-chapter').textContent=s;}
function optin(){if(!hero||hero.querySelector('.xr-enable'))return;let a=document.createElement('a'),u=new URL(location.href);u.searchParams.set('motion','1');a.href=u.href;a.className='xr-enable';a.textContent=copy[8];hero.append(a)}
if(force)doc.classList.add('xr-motion-forced');
const pointer=new T.Vector2(),pointerSmooth=new T.Vector2();
let anchors=[];
function measure(){anchors=selectors.map((s,i)=>{const e=document.querySelector(s);return e?e.getBoundingClientRect().top+scrollY-(i?innerHeight*.18:0):0});anchors[0]=0;for(let i=1;i<anchors.length;i++)anchors[i]=Math.max(anchors[i],anchors[i-1]+1)}
function getProgress(){let i=0;while(i<6&&scrollY>=anchors[i+1])i++;return i+clamp((scrollY-anchors[i])/(anchors[i+1]-anchors[i]))}
function updateHud(p){const i=Math.min(7,Math.round(p));if(hud&&hud.dataset.chapter!==String(i)){hud.dataset.chapter=i;status(String(i+1).padStart(2,'0')+' / '+copy[i])}if(hud)hud.style.setProperty('--xr-progress',(p/7*100).toFixed(2)+'%');host.dataset.xrProgress=p.toFixed(3);}
function fallback(error){console.warn('Materia Primordial:',error);host.replaceChildren();host.dataset.xrState='error';host.dataset.xrError=String(error?.message||error);doc.classList.remove('xr-ready','xr-spatial');status(copy[10]);optin()}
if(host){host.dataset.xrState=allow()?'loading':'reduced-motion';if(!allow()){status(copy[10]);optin()}else{status(copy[9]);start().catch(fallback)}}
async function start(){
 const renderer=new T.WebGLRenderer({antialias:!mobile(),alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,mobile()?1.15:1.6));renderer.setSize(innerWidth,innerHeight);
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.45;
 renderer.shadowMap.enabled=!mobile();renderer.shadowMap.type=T.PCFSoftShadowMap;
 host.append(renderer.domElement);renderer.domElement.setAttribute('aria-hidden','true');
 const scene=new T.Scene();const sky=document.createElement('canvas');sky.width=4;sky.height=512;const skyCtx=sky.getContext('2d'),sg=skyCtx.createLinearGradient(0,0,0,512);sg.addColorStop(0,'#090e1b');sg.addColorStop(.43,'#213342');sg.addColorStop(.58,'#485d6b');sg.addColorStop(.72,'#253541');sg.addColorStop(1,'#101923');skyCtx.fillStyle=sg;skyCtx.fillRect(0,0,4,512);const skyTex=new T.CanvasTexture(sky);skyTex.mapping=T.EquirectangularReflectionMapping;skyTex.colorSpace=T.SRGBColorSpace;scene.background=skyTex;scene.fog=new T.FogExp2(0x344452,.034);
 const camera=new T.PerspectiveCamera(43,innerWidth/innerHeight,.08,160);
 const hemi=new T.HemisphereLight(0xaec9dc,0x352839,2.0);scene.add(hemi);
 const key=new T.DirectionalLight(0xdce8f5,3.3);key.position.set(-5,8,7);key.castShadow=!mobile();key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.1,far:28});key.shadow.bias=-.00025;key.shadow.normalBias=.035;scene.add(key,key.target);
 const rim=new T.DirectionalLight(0x7bb6d9,1.6);rim.position.set(5,6,-12);scene.add(rim);
 const violet=new T.PointLight(0x89226e,28,13,2);violet.position.set(-2,3,2.4);const blue=new T.PointLight(0x1cb4ef,26,13,2);blue.position.set(3,2.5,1.2);scene.add(violet,blue);
 let seed=93281;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const hash=(x,y,z=0)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(z,1597334677);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295};
 function noise(x,y,z=0){let i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),u=smooth(x-i),v=smooth(y-j),w=smooth(z-k);const a=mix(mix(hash(i,j,k),hash(i+1,j,k),u),mix(hash(i,j+1,k),hash(i+1,j+1,k),u),v),b=mix(mix(hash(i,j,k+1),hash(i+1,j,k+1),u),mix(hash(i,j+1,k+1),hash(i+1,j+1,k+1),u),v);return mix(a,b,w)}
 const fb=(x,y,z=0)=>.55*noise(x,y,z)+.28*noise(x*2.12,y*2.12,z*2.12)+.12*noise(x*4.3,y*4.3,z*4.3)+.05*noise(x*9.1,y*9.1,z*9.1);
 const loader=new T.TextureLoader(),gltf=new GLTFLoader();gltf.setMeshoptDecoder(MeshoptDecoder);
 function tex(name,colour=false){return loader.loadAsync(new URL(name,media).href).then(t=>{t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());if(colour)t.colorSpace=T.SRGBColorSpace;return t})}
 const [col,norm,orm,wet,wetN,wetORM,scanA,scanB]=await Promise.all([tex('dark_stone_color.webp',true),tex('dark_stone_normal.webp'),tex('dark_stone_orm.webp'),tex('wet_rock_color.webp',true),tex('wet_rock_normal.webp'),tex('wet_rock_orm.webp'),gltf.loadAsync(new URL('standing_stone_broad.glb',media).href),gltf.loadAsync(new URL('standing_stone_slender.glb',media).href)]);
 host.dataset.xrAssets='photogrammetry-pbr';
 const stone=new T.MeshStandardMaterial({map:col,normalMap:norm,normalScale:new T.Vector2(1.05,1.05),roughnessMap:orm,roughness:1,metalness:0,color:0xffffff});
 const wetStone=new T.MeshStandardMaterial({map:wet,normalMap:wetN,normalScale:new T.Vector2(1.25,1.25),roughnessMap:wetORM,roughness:1,metalness:.025,color:0xd4dce7});
 // Original geometric grammar from Materia Primordial: bilateral symmetry, nested rhombi,
 // branching curved/angled conduits. Draw a continuous atlas, never unrelated historical glyphs.
 const atlas=document.createElement('canvas');atlas.width=atlas.height=1024;const ctx=atlas.getContext('2d');ctx.fillStyle='#000';ctx.fillRect(0,0,1024,1024);ctx.lineCap='round';ctx.lineJoin='round';
 const paths=[];
 function P(x,y){return [512+x*192,512-y*192]}
 function stroke(fn,width){ctx.beginPath();fn(ctx);ctx.lineWidth=width;ctx.strokeStyle='#fff';ctx.stroke()}
 function M(c,x,y){c.moveTo(...P(x,y))}function L(c,x,y){c.lineTo(...P(x,y))}function C(c,a,b,d,e,f,g){c.bezierCurveTo(...P(a,b),...P(d,e),...P(f,g))}
 for(const sign of [-1,1])for(const sy of [-1,1]){
  stroke(c=>{M(c,sign*.28,sy*.04);C(c,sign*.57,sy*.12,sign*.62,sy*.45,sign*.95,sy*.58);C(c,sign*1.22,sy*.73,sign*1.23,sy*1.26,sign*1.54,sy*1.34);L(c,sign*2.4,sy*1.34)},11);
  stroke(c=>{M(c,sign*.51,sy*.47);L(c,sign*.83,sy*.80);C(c,sign*1.04,sy*1.02,sign*1.12,sy*1.59,sign*1.45,sy*1.7);L(c,sign*2.5,sy*1.7)},5);
  stroke(c=>{M(c,sign*1.04,sy*.57);L(c,sign*1.61,sy*.57);C(c,sign*1.91,sy*.57,sign*2.04,sy*.88,sign*2.5,sy*.88)},6);
 }
 for(const r of [.28,.47,.70])stroke(c=>{M(c,0,r);L(c,r,0);L(c,0,-r);L(c,-r,0);c.closePath()},r===.47?9:5);
 stroke(c=>{M(c,0,.72);L(c,0,2.65);M(c,0,-.72);L(c,0,-2.65)},6);
 for(const y of [-1.64,1.64])stroke(c=>{M(c,0,y+.17);L(c,.12,y);L(c,0,y-.17);L(c,-.12,y);c.closePath()},5);
 const raw=ctx.getImageData(0,0,1024,1024).data;
 const emission=document.createElement('canvas');emission.width=emission.height=1024;const ec=emission.getContext('2d'),pix=ec.createImageData(1024,1024);
 for(let y=0;y<1024;y++)for(let x=0;x<1024;x++){let i=(y*1024+x)*4,k=raw[i]/255,j=smooth(clamp((x-360)/304));let v=[137,34,110],b=[28,180,239];for(let n=0;n<3;n++)pix.data[i+n]=mix(v[n],b[n],j)*k;pix.data[i+3]=255}ec.putImageData(pix,0,0);
 const em=new T.CanvasTexture(emission);em.colorSpace=T.SRGBColorSpace;em.anisotropy=8;
 const carved=new T.MeshStandardMaterial({map:wet,normalMap:wetN,normalScale:new T.Vector2(1.4,1.4),roughnessMap:wetORM,roughness:.93,metalness:0,color:0xc3c4cd,emissive:0xffffff,emissiveMap:em,emissiveIntensity:1.1});
 const mask=(x,y)=>{const u=clamp((x/5.333+.5)*1023,0,1023)|0,v=clamp((.5-y/5.333)*1023,0,1023)|0;return raw[(v*1024+u)*4]/255};
 const artifact=new T.Group();artifact.position.set(.9,2.8,0);scene.add(artifact);const shards=[];
 // High-density, chipped, closed mineral fragments with a physical recessed motif.
 function sector(index,total,core=false){
  const A=core?96:64,R=core?32:24,start=core?0:index*Math.PI*2/total+.025,end=core?Math.PI*2:(index+1)*Math.PI*2/total-.025;
  const vs=[],uv=[],ids=[],W=R+1,S=(A+1)*W;
  for(let side=0;side<2;side++)for(let j=0;j<=A;j++)for(let k=0;k<=R;k++){
   const a=mix(start,end,j/A),u=k/R,inner=core?.001:1.28+.06*Math.sin(9*a+.3)+.05*(fb(Math.cos(a)*6,Math.sin(a)*6,2)-.5),outer=core?.87+.055*Math.sin(a*7):2.34+.12*Math.sin(a*8.3)+.15*(fb(Math.cos(a)*8,Math.sin(a)*8,5)-.5);
   const r=mix(inner,outer,u),x=r*Math.cos(a),y=r*Math.sin(a),edge=Math.pow(Math.abs(u*2-1),5),chip=(fb(x*5.5,y*5.5,side*4)-.5)*.25+(noise(x*31,y*31,side)-.5)*.028;
   const carve=mask(x,y)*.065,z=(side===0?1:-1)*(.40-edge*.12-carve)+chip;vs.push(x,y,z);uv.push(x/5.333+.5,y/5.333+.5);
  }
  const quad=(a,b,c,d,rev=false)=>rev?ids.push(a,c,b,a,d,c):ids.push(a,b,c,a,c,d);
  for(let s=0;s<2;s++)for(let j=0;j<A;j++)for(let k=0;k<R;k++){let a=s*S+j*W+k;quad(a,a+1,a+W+1,a+W,s===1)}
  for(let j=0;j<A;j++){let a=j*W;quad(a,a+W,a+W+S,a+S);let b=a+R;quad(b,b+S,b+W+S,b+W)}
  if(!core)for(let k=0;k<R;k++){let a=k;quad(a,a+S,a+1+S,a+1);let b=A*W+k;quad(b,b+1,b+1+S,b+S)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vs,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ids);g.computeVertexNormals();return g;
 }
 for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4,mesh=new T.Mesh(sector(i,8),carved);mesh.castShadow=true;mesh.receiveShadow=true;artifact.add(mesh);shards.push({mesh,a,phase:rand()*6.28})}
 const core=new T.Mesh(sector(0,1,true),carved);core.castShadow=true;core.receiveShadow=true;artifact.add(core);
 // Geometry from actual CC0 rock scans; normalize and instance with photographic PBR.
 function extract(g){g.scene.updateMatrixWorld(true);let best=null;g.scene.traverse(o=>{if(o.isMesh&&(!best||o.geometry.attributes.position.count>best.geometry.attributes.position.count))best=o});if(!best)throw Error('Rock scan has no mesh');let geo=best.geometry.clone();for(const name of ['position','normal','uv']){const attr=geo.getAttribute(name);if(!attr)continue;const values=new Float32Array(attr.count*attr.itemSize);for(let i=0;i<attr.count;i++){values[i*attr.itemSize]=attr.getX(i);values[i*attr.itemSize+1]=attr.getY(i);if(attr.itemSize>2)values[i*attr.itemSize+2]=attr.getZ(i)}geo.setAttribute(name,new T.BufferAttribute(values,attr.itemSize))}geo.applyMatrix4(best.matrixWorld);geo.computeBoundingBox();let b=geo.boundingBox,size=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());geo.translate(-c.x,-b.min.y,-c.z);geo.scale(1/size.y,1/size.y,1/size.y);geo.computeBoundingBox();if(!geo.getAttribute('uv')){geo=geo.index?geo.toNonIndexed():geo;const p=geo.getAttribute('position'),uv=new Float32Array(p.count*2),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),n=new T.Vector3();for(let i=0;i<p.count;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2);n.crossVectors(b.sub(a),c.sub(a)).normalize();let ax=Math.abs(n.x),ay=Math.abs(n.y),az=Math.abs(n.z);for(let j=0;j<3;j++){const k=i+j,x=p.getX(k),y=p.getY(k),z=p.getZ(k);uv[k*2]=(ax>=ay&&ax>=az?z:x)*2.8;uv[k*2+1]=(ay>=ax&&ay>=az?z:y)*2.8}}geo.setAttribute('uv',new T.BufferAttribute(uv,2))}return geo}
 const scans=[extract(scanA),extract(scanB)],dummy=new T.Object3D(),placements=[[],[]];
 function rock(x,z,h,rot=0,sx=1,sz=1,kind=0,y=0){placements[kind%2].push({x,y,z,h,rot,sx,sz})}
 // A natural corridor runs from the opening all the way to the last horizon.
 for(let i=0;i<35;i++){let z=5-i*2.65;for(const sign of [-1,1]){let x=sign*(6.3+rand()*4.7);rock(x,z,3.5+rand()*5.5,rand()*6.28,1.05+rand()*.55,1.1, i%2);if(i%3===0)rock(sign*(13+rand()*8),z-2,8+rand()*10,rand()*6.28,1.2,1.25,(i+1)%2)}}
 // Framing rocks at the origin, and monumental threshold farther along the same terrain.
 rock(-4.6,-1.5,4.3,.4,1.2,1.0,1);rock(5.2,-.8,5.2,-.6,1.1,1.0,0);
 function gate(z,width,height){rock(-width,z,height,.2,.85,1,1);rock(width,z,height,-.3,.85,1,1);rock(-width-.7,z-1,height*.64,1.4,1,1,0);rock(width+.7,z-1,height*.7,-1.4,1,1,0)}
 gate(-27,4.2,7.2);gate(-36,5.1,6.6);gate(-66,5.4,5.1);gate(-82,5.6,7.1);
 const scanMeshes=[];for(let k=0;k<2;k++){const a=placements[k],m=new T.InstancedMesh(scans[k],k?stone:wetStone,a.length);a.forEach((o,i)=>{dummy.position.set(o.x,o.y,o.z);dummy.rotation.set(0,o.rot,0);dummy.scale.set(o.h*o.sx,o.h,o.h*o.sz);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)});m.receiveShadow=true;m.instanceMatrix.needsUpdate=true;scene.add(m);scanMeshes.push(m)}
 const groundCol=wet.clone(),groundN=wetN.clone(),groundR=wetORM.clone();for(const t of [groundCol,groundN,groundR]){t.repeat.set(22,56);t.needsUpdate=true}
 const ground=new T.Mesh(new T.PlaneGeometry(48,124,70,120),new T.MeshStandardMaterial({map:groundCol,normalMap:groundN,roughnessMap:groundR,roughness:1,metalness:0,normalScale:new T.Vector2(1.1,1.1),color:0x9ba3b0}));let pos=ground.geometry.attributes.position;
 for(let i=0;i<pos.count;i++){let x=pos.getX(i),y=pos.getY(i);pos.setZ(i,(fb(x*.28,y*.28,7)-.5)*(.28+clamp(Math.abs(x)/6)*.7))}ground.geometry.computeVertexNormals();ground.rotation.x=-Math.PI/2;ground.position.set(0,-.1,-40);ground.receiveShadow=true;scene.add(ground);
 function stoneObject(x,z,h,kind=0,y=0,rotation=0,scaleX=1,scaleZ=1){let m=new T.Mesh(scans[kind],kind?stone:wetStone);m.position.set(x,y,z);m.rotation.y=rotation;m.scale.set(h*scaleX,h,h*scaleZ);m.receiveShadow=true;scene.add(m);return m}
 const cold=new T.MeshBasicMaterial({color:0x1cb4ef,transparent:true,opacity:.52}),deep=new T.MeshBasicMaterial({color:0x89226e,transparent:true,opacity:.60});
 function line(points,mat,r=.018){let curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));let m=new T.Mesh(new T.TubeGeometry(curve,Math.max(12,points.length*8),r,5,false),mat);scene.add(m);return m}
 function ring(x,y,z,r,mat,flat=false,th=.015){let m=new T.Mesh(new T.TorusGeometry(r,th,6,96),mat);m.position.set(x,y,z);if(flat)m.rotation.x=-Math.PI/2;scene.add(m);return m}
 ring(.9,.12,0,2.9,deep,true);ring(.9,.13,0,3.03,cold,true,.009);
 // Architecture of interaction: original images as physical exhibits, not page backgrounds.
 const originalSteps=[...document.querySelectorAll('.steps .step img')].slice(0,3).map(e=>e.getAttribute('src'));
 const originalCatalog=[...document.querySelectorAll('.xp-slide:not([data-clone]) .xp-slide-media img')].slice(0,7).map(e=>e.getAttribute('src'));
 function panel(x,y,z,w,h,url,angle=0,kind=0){const group=new T.Group();group.position.set(x,y,z);group.rotation.y=angle;scene.add(group);let back=new T.Mesh(new T.BoxGeometry(w+.13,h+.13,.12),wetStone);group.add(back);let texture=loader.load(url,()=>{},undefined,()=>console.warn('Exhibit image unavailable',url));texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;let front=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,color:0xd4dbe4}));front.position.z=.067;group.add(front);let bar=new T.Mesh(new T.BoxGeometry(w,.016,.016),kind?deep:cold);bar.position.set(0,-h*.5-.025,.075);group.add(bar);return group}
 for(let i=0;i<3;i++){let x=(i-1)*3.5,z=-19-Math.abs(i-1)*.8;stoneObject(x,z,1.3,0,0,i*.9,1.2,1.1);if(originalSteps[i])panel(x,2.25,z,2.55,1.6,originalSteps[i],-x*.085,i%2)}
 const gallery=[];for(let i=0;i<7;i++){let x=i%2===0?3.65:-3.65,z=-42-Math.floor(i/2)*2.6;stoneObject(x,z,1.15,i%2,0,i*.7,1.2,1);if(originalCatalog[i])gallery.push(panel(x,2.3,z,2.8,1.65,originalCatalog[i],x>0?-.33:.33,i%2))}
 // A second, smaller sculptural installation is built in the creation chamber.
 const creation=new T.Group();creation.position.set(2.6,2.9,-60);scene.add(creation);let creationPieces=[];
 for(let i=0;i<5;i++){let a=i*6.28/5,m=new T.Mesh(scans[i%2],wetStone);m.scale.set(1.6,2.1,1.4);m.position.set(Math.cos(a)*2,-1,Math.sin(a)*1.2);m.rotation.set(.2,a,.22);creation.add(m);creationPieces.push({m,a})}
 ring(2.6,.15,-60,3.3,deep,true);ring(2.6,.16,-60,3.45,cold,true,.009);
 // Threshold and discovery energy are inlaid in the floor, an orientation cue.
 for(const z of [-10,-26,-36,-54,-68,-82]){line([[-3,.14,z+1],[-1.4,.14,z],[0,.14,z-.45],[1.4,.14,z],[3,.14,z+1]],z===-68?deep:cold,.013)}
 const soft=document.createElement('canvas');soft.width=soft.height=64;let sctx=soft.getContext('2d'),grad=sctx.createRadialGradient(32,32,0,32,32,32);grad.addColorStop(0,'rgba(255,255,255,.65)');grad.addColorStop(.25,'rgba(255,255,255,.25)');grad.addColorStop(1,'rgba(255,255,255,0)');sctx.fillStyle=grad;sctx.fillRect(0,0,64,64);const softTex=new T.CanvasTexture(soft);
 const glow=new T.Sprite(new T.SpriteMaterial({map:softTex,color:0x89226e,transparent:true,opacity:.22,depthWrite:false,blending:T.AdditiveBlending}));glow.position.set(.9,2.8,-.8);glow.scale.set(6,6,1);scene.add(glow);
 const dustCount=mobile()?210:620,dustGeo=new T.BufferGeometry(),dustPos=new Float32Array(dustCount*3),dustBase=[];
 for(let i=0;i<dustCount;i++)dustBase.push([(rand()-.5)*18,rand()*6,rand()*100,rand()*6.28]);dustGeo.setAttribute('position',new T.BufferAttribute(dustPos,3));let dust=new T.Points(dustGeo,new T.PointsMaterial({size:.055,map:softTex,color:0x93dded,transparent:true,opacity:.4,depthWrite:false}));dust.frustumCulled=false;scene.add(dust);
 const clouds=[];for(let i=0;i<16;i++){let sp=new T.Sprite(new T.SpriteMaterial({map:softTex,color:0x8a9cb3,transparent:true,opacity:.065,depthWrite:false}));sp.scale.set(12+rand()*15,2+rand()*1.7,1);sp.position.set((rand()-.5)*13,.7+rand()*.7,5-i*6);scene.add(sp);clouds.push({sp,x:sp.position.x,phase:rand()*6.28})}
 // Eight camera positions in WORLD coordinates; the viewer actually travels through the rock.
 const shots=[
  [[-.35,2.85,10.8],[-2.0,2.55,0],43,0,.15],
  [[.72,2.80,3.4],[.9,2.8,-8],49,.70,.75],
  [[.9,2.72,-12.8],[.1,2.15,-20],47,1,1],
  [[0,2.7,-25],[0,3.1,-32],44,1,1],
  [[0,2.55,-38],[.7,2.5,-49],48,1,.75],
  [[-.4,2.9,-53],[.0,2.6,-62],43,1,.80],
  [[0,2.45,-68],[.9,2.35,-77],47,1,.25],
  [[0,3.0,-80],[0,3.2,-98],45,1,.45]
 ];
 const vec=a=>new T.Vector3(...a),rail=new T.CatmullRomCurve3(shots.map(s=>vec(s[0])),false,'catmullrom',.30),lookRail=new T.CatmullRomCurve3(shots.map(s=>vec(s[1])),false,'catmullrom',.30);
 let elapsed=0,last=0,progress=0,raf=0,active=true,rendered=false;
 measure();progress=getProgress();
 doc.classList.add('xr-spatial');measure();progress=getProgress();
 addEventListener('pointermove',e=>pointer.set(clamp(e.clientX/innerWidth)*2-1,clamp(e.clientY/innerHeight)*2-1),{passive:true});
 function size(){renderer.setPixelRatio(Math.min(devicePixelRatio,mobile()?1.15:1.6));renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();measure()}
 addEventListener('resize',size,{passive:true});addEventListener('load',measure,{once:true});if('ResizeObserver'in window)new ResizeObserver(measure).observe(document.body);
 function draw(now){
  if(!active)return;const wallDt=Math.min(1,Math.max(.001,(now-(last||now))/1000)),dt=Math.min(.075,wallDt);last=now;elapsed+=dt;
  progress=mix(progress,getProgress(),1-Math.exp(-wallDt*5.8));const t=clamp(progress/7),i=Math.min(6,Math.floor(progress)),f=smooth(clamp(progress-i)),a=shots[i],b=shots[i+1],open=mix(a[3],b[3],f),energy=mix(a[4],b[4],f);
  pointerSmooth.lerp(pointer,1-Math.exp(-dt*3));let p=rail.getPoint(t),q=lookRail.getPoint(t);
  if(mobile()){q.x=mix(q.x,.9,1-smooth(clamp(progress/1.5)));if(progress<1){p.z+=3*(1-progress);q.y+=.55*(1-progress)}}
  p.x+=pointerSmooth.x*.17;p.y-=pointerSmooth.y*.11;camera.position.copy(p);camera.lookAt(q);
  let nextFov=mix(a[2],b[2],f)+(mobile()?13:0);if(Math.abs(camera.fov-nextFov)>.05){camera.fov=nextFov;camera.updateProjectionMatrix()}
  // Opening is complete before the camera crosses the central plane.
  artifact.position.y=2.8+.075*Math.sin(elapsed*.8)*(1-open);
  artifact.rotation.y=.055*Math.sin(elapsed*.35)*(1-open);
  for(const {mesh,a,phase} of shards){let r=open*(1.20+.09*Math.sin(phase+elapsed*.55));mesh.position.set(Math.cos(a)*r,Math.sin(a)*r,open*.22*Math.sin(a*2));mesh.rotation.set(open*.10*Math.sin(a),open*.15*Math.cos(a),open*.08*Math.sin(a))}
  core.scale.setScalar(Math.max(.025,1-open*.975));core.rotation.z=open*.28;
  carved.emissiveIntensity=.32+energy*1.1;blue.intensity=20+energy*22;violet.intensity=21+(1-energy)*25;glow.material.opacity=.14+.13*energy;
  key.position.set(p.x-5,8,p.z+5);key.target.position.set(p.x,1,p.z-5);key.target.updateMatrixWorld();
  // Lights accompany the camera only as bounced fill; color accents remain in actual installations.
  creation.rotation.y=.12*Math.sin(elapsed*.32);for(const {m,a} of creationPieces){let r=2+.24*Math.sin(elapsed*.65+a);m.position.x=Math.cos(a)*r;m.position.z=Math.sin(a)*r*.6;m.rotation.y=a+elapsed*.045}
  for(let k=0;k<dustCount;k++){let [x,y,z,a]=dustBase[k];dustPos[3*k]=x+.28*Math.sin(elapsed*.32+a);dustPos[3*k+1]=y+.13*Math.cos(elapsed*.27+a);dustPos[3*k+2]=8-((z+elapsed*.12)%100)}dustGeo.attributes.position.needsUpdate=true;
  for(const {sp,x,phase} of clouds)sp.position.x=x+Math.sin(elapsed*.1+phase)*1.2;
  updateHud(progress);host.dataset.xrCameraZ=p.z.toFixed(2);renderer.render(scene,camera);
  if(!rendered){rendered=true;doc.classList.add('xr-ready','xr-spatial');host.dataset.xrState='ready';console.info('Materia Primordial / WebGL ready, local scanned assets loaded');measure()}
  raf=requestAnimationFrame(draw)
 }
 function stop(){active=false;cancelAnimationFrame(raf)}function resume(){if(active||!allow())return;active=true;last=0;raf=requestAnimationFrame(draw)}
 document.addEventListener('visibilitychange',()=>document.hidden?stop():resume());reduced.addEventListener('change',()=>{if(allow()){doc.classList.add('xr-ready','xr-spatial');host.dataset.xrState='ready';document.querySelector('.xr-enable')?.remove();measure();resume()}else{stop();doc.classList.remove('xr-ready','xr-spatial');host.dataset.xrState='reduced-motion';status(copy[10]);optin()}});
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();stop();doc.classList.remove('xr-ready','xr-spatial');host.dataset.xrState='error';status(copy[10]);optin()});
 renderer.domElement.addEventListener('webglcontextrestored',()=>{doc.classList.add('xr-spatial','xr-ready');host.dataset.xrState='ready';measure();resume()});
 raf=requestAnimationFrame(draw);
}
