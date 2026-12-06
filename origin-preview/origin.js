import {makeTerrain} from './terrain-art.js';
import {makeCanopy} from './canopy-art.js';
import {EffectComposer} from '../assets/immersive/vendor/postprocessing/EffectComposer.js';
import {RenderPass} from '../assets/immersive/vendor/postprocessing/RenderPass.js';
import {UnrealBloomPass} from '../assets/immersive/vendor/postprocessing/UnrealBloomPass.js';
import {OutputPass} from '../assets/immersive/vendor/postprocessing/OutputPass.js';
import {RoomEnvironment} from '../assets/immersive/vendor/environments/RoomEnvironment.js';
import * as T from '../assets/immersive/vendor/three.module.min.js';
import {GLTFLoader} from '../assets/immersive/vendor/loaders/GLTFLoader.js';
import {MeshoptDecoder} from '../assets/immersive/vendor/libs/meshopt_decoder.module.js';
const root=document.documentElement,world=document.querySelector('#world'),status=document.querySelector('#status');
const reduce=matchMedia('(prefers-reduced-motion: reduce)'),force=new URLSearchParams(location.search).get('motion')==='1',mobile=()=>innerWidth<851;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=x=>{x=clamp(x);return x*x*(3-2*x)},v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
let seed=93218;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const hash=(x,y,z=0)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(z,1597334677);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967295};
function noise(x,y,z=0){let i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),u=smooth(x-i),w=smooth(y-j),t=smooth(z-k);let a=mix(mix(hash(i,j,k),hash(i+1,j,k),u),mix(hash(i,j+1,k),hash(i+1,j+1,k),u),w),b=mix(mix(hash(i,j,k+1),hash(i+1,j,k+1),u),mix(hash(i,j+1,k+1),hash(i+1,j+1,k+1),u),w);return mix(a,b,t)}
const fb=(x,y,z=0)=>.55*noise(x,y,z)+.28*noise(x*2.12,y*2.12,z*2.12)+.12*noise(x*4.3,y*4.3,z*4.3)+.05*noise(x*9.1,y*9.1,z*9.1);
function fallback(err){console.error('Origin preview:',err);world.dataset.state='error';world.dataset.error=String(err?.message||err);root.classList.remove('ready');root.classList.add('static');root.style.setProperty('--hero','1');root.style.setProperty('--mission','1');status.textContent='No se pudo iniciar WebGL. Revisa la consola.'}
async function start(){
 const renderer=new T.WebGLRenderer({antialias:!mobile(),powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,mobile()?1.15:1.55));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.10;renderer.shadowMap.enabled=!mobile();renderer.shadowMap.type=T.PCFSoftShadowMap;world.append(renderer.domElement);
 const scene=new T.Scene();scene.background=new T.Color(0x101626);scene.fog=new T.FogExp2(0x151b2b,.013);
 const camera=new T.PerspectiveCamera(43,innerWidth/innerHeight,.07,180);
 const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment(),env=pmrem.fromScene(room,.07);scene.environment=env.texture;scene.environmentIntensity=.70;room.dispose();pmrem.dispose();
 const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));const bloom=new UnrealBloomPass(new T.Vector2(innerWidth,innerHeight),.70,.47,1.15);composer.addPass(bloom);composer.addPass(new OutputPass());
 const hemi=new T.HemisphereLight(0xbbd4ef,0x3e3045,1.65);scene.add(hemi);const key=new T.DirectionalLight(0xffe2b9,3.5);key.position.set(7,16,-9);key.target.position.set(3,1,-4);key.castShadow=!mobile();key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:.1,far:50});key.shadow.normalBias=.04;key.shadow.bias=-.0002;scene.add(key,key.target);
 const rim=new T.DirectionalLight(0x93dded,2.1);rim.position.set(12,5,-10);scene.add(rim);
 const fill=new T.DirectionalLight(0x8786c7,.6);fill.position.set(-10,4,5);scene.add(fill);
 const loader=new T.TextureLoader(),gltf=new GLTFLoader();gltf.setMeshoptDecoder(MeshoptDecoder);const media=new URL('../assets/immersive/media/',import.meta.url);
 async function tex(name,color=false){const t=await loader.loadAsync(new URL(name,media).href);if(color)t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t}
 const [col,norm,orm,wet,wetN,wetORM,scanA,scanB,barkC,barkN,barkR,paveC,paveN,paveR,mossC,mossN,mossR,...models]=await Promise.all([tex('dark_stone_color.webp',true),tex('dark_stone_normal.webp'),tex('dark_stone_orm.webp'),tex('wet_rock_color.webp',true),tex('wet_rock_normal.webp'),tex('wet_rock_orm.webp'),gltf.loadAsync(new URL('standing_stone_broad.glb',media).href),gltf.loadAsync(new URL('standing_stone_slender.glb',media).href),...['bark','flagstone','moss_rock'].flatMap(n=>[tex(n+'_color.webp',true),tex(n+'_normal.webp'),tex(n+'_orm.webp')]),...['rock_face_a.glb','rock_face_b.glb','earth_roots_a.glb','earth_roots_b.glb','dead_tree_a.glb'].map(n=>gltf.loadAsync(new URL(n,media).href))]);
 const stone=new T.MeshStandardMaterial({map:col,normalMap:norm,roughnessMap:orm,roughness:1,metalness:0,color:0xbbb7b6,normalScale:new T.Vector2(.9,.9)});
 const wetStone=new T.MeshStandardMaterial({map:wet,normalMap:wetN,roughnessMap:wetORM,roughness:.86,metalness:.035,color:0xc8cbd4,normalScale:new T.Vector2(1.05,1.05)});
 const paving=new T.MeshStandardMaterial({map:paveC,normalMap:paveN,roughnessMap:paveR,roughness:.68,metalness:.035,normalScale:new T.Vector2(.75,.75),color:0xada6b2});
 const mossMat=new T.MeshStandardMaterial({map:mossC,normalMap:mossN,roughnessMap:mossR,roughness:.96,normalScale:new T.Vector2(.7,.7),color:0xa8ae80});
 const bronze=new T.MeshStandardMaterial({color:0xa17d58,metalness:.74,roughness:.31});
 const masonry=new T.MeshStandardMaterial({map:col,normalMap:norm,roughnessMap:orm,roughness:.82,color:0xb2a99e,normalScale:new T.Vector2(.65,.65)});
 const emit=(color,e=1)=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:e,roughness:.38});
 const cyan=emit(0x1cb4ef,1.1),purple=emit(0x89226e,1.6),gold=emit(0xc89560,.8);
 function mesh(parent,geo,mat,x=0,y=0,z=0){let m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m}
 function point(color,intensity,x,y,z,range=16){let l=new T.PointLight(color,intensity,range,2);l.position.set(x,y,z);scene.add(l);return l}
 function tube(parent,pts,r,mat){return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>v(...p))),64,r,7,false),mat)}
 function torus(parent,x,y,z,r,t,mat,flat=false){let o=mesh(parent,new T.TorusGeometry(r,t,8,112),mat,x,y,z);if(flat)o.rotation.x=-Math.PI/2;return o}
 // Entire sky is a spherical shader with star fields and sparse purple/cyan nebulae.
 const skyMat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{time:{value:0}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
 varying vec3 d;uniform float time;
 float h(vec3 p){p=fract(p*.3183099+vec3(.1,.21,.31));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
 float fb(vec3 p){return n(p)*.55+n(p*2.07)*.27+n(p*4.19)*.12+n(p*8.34)*.06;}
 void main(){vec3 q=normalize(d);float b=fb(q*4.+vec3(7.,2.,3.));float f=fb(q*9.+b*3.);float neb=smoothstep(.38,.75,b)*smoothstep(.28,.68,f);vec3 c=mix(vec3(.009,.015,.034),vec3(.032,.049,.087),clamp(q.y*.7+.42,0.,1.));vec3 tint=mix(vec3(.14,.034,.21),vec3(.025,.19,.28),smoothstep(-.5,.7,q.x));c+=tint*neb*.8;vec3 grid=q*230.;float star=h(floor(grid));float spot=1.-smoothstep(.04,.23,length(fract(grid)-.5));c+=vec3(.54,.73,1.)*step(.997,star)*spot*.85;c+=vec3(.10,.13,.17)*pow(max(0.,dot(q,normalize(vec3(.35,.48,-1.)))),18.);gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});const sky=mesh(scene,new T.SphereGeometry(115,40,24),skyMat);sky.frustumCulled=false;
 function extract(g){g.scene.updateMatrixWorld(true);let best=null;g.scene.traverse(o=>{if(o.isMesh&&(!best||o.geometry.attributes.position.count>best.geometry.attributes.position.count))best=o});if(!best)throw Error('Rock scan has no mesh');let geo=best.geometry.clone();for(const name of ['position','normal','uv']){const attr=geo.getAttribute(name);if(!attr)continue;const values=new Float32Array(attr.count*attr.itemSize);for(let i=0;i<attr.count;i++){values[i*attr.itemSize]=attr.getX(i);values[i*attr.itemSize+1]=attr.getY(i);if(attr.itemSize>2)values[i*attr.itemSize+2]=attr.getZ(i)}geo.setAttribute(name,new T.BufferAttribute(values,attr.itemSize))}geo.applyMatrix4(best.matrixWorld);geo.computeBoundingBox();let b=geo.boundingBox,size=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());geo.translate(-c.x,-b.min.y,-c.z);geo.scale(1/size.y,1/size.y,1/size.y);geo.computeBoundingBox();if(!geo.getAttribute('uv')){geo=geo.index?geo.toNonIndexed():geo;const p=geo.getAttribute('position'),uv=new Float32Array(p.count*2),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),n=new T.Vector3();for(let i=0;i<p.count;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2);n.crossVectors(b.sub(a),c.sub(a)).normalize();let ax=Math.abs(n.x),ay=Math.abs(n.y),az=Math.abs(n.z);for(let j=0;j<3;j++){const k=i+j,x=p.getX(k),y=p.getY(k),z=p.getZ(k);uv[k*2]=(ax>=ay&&ax>=az?z:x)*2.8;uv[k*2+1]=(ay>=ax&&ay>=az?z:y)*2.8}}geo.setAttribute('uv',new T.BufferAttribute(uv,2))}return geo}

 const scans=[extract(scanA),extract(scanB)],dummy=new T.Object3D(),X=3.15,Z=-3.5;
 const terrain=makeTerrain({scene,scans,models,stone,wetStone,mossMat,paving,masonry,bronze,cyan,purple,gold,noise,fb,rand,X,Z,mobile});
 const islands=terrain.islands;
 function box(p,x,y,z,w,h,d,mat){let o=mesh(p,new T.BoxGeometry(w,h,d),mat,x,y,z);o.castShadow=o.receiveShadow=true;return o}
 function column(x,z,h){
 const g=new T.Group();g.position.set(x,0,z);scene.add(g);
 const base=new T.MeshStandardMaterial({map:col,normalMap:norm,roughnessMap:orm,roughness:.8,color:0x87848d,normalScale:new T.Vector2(.78,.78)});
 const baseSteps=[[1.42,.20],[1.26,.16],[1.08,.15],[.94,.13]];
 let yy=0;for(const [w,d] of baseSteps){box(g,0,yy+d*.5,0,w,d,w,base);yy+=d}
 const profile=[new T.Vector2(.49,0),new T.Vector2(.51,.07),new T.Vector2(.45,.15),new T.Vector2(.41,.24),new T.Vector2(.36,h-.18),new T.Vector2(.40,h-.08),new T.Vector2(.50,h)];
 const geo=new T.LatheGeometry(profile,64),p=geo.attributes.position;
 for(let i=0;i<p.count;i++){let px=p.getX(i),z=p.getZ(i),y=p.getY(i),a=Math.atan2(z,px),r=Math.hypot(px,z),flute=(y>.28&&y<h-.22)?.027*(.5+.5*Math.cos(a*16)):0;r-=flute;p.setXYZ(i,Math.cos(a)*r,y+(noise(px*11,z*11,y*4)-.5)*.017,Math.sin(a)*r)}
 geo.computeVertexNormals();const m=mesh(g,geo,masonry,0,yy,0);m.castShadow=m.receiveShadow=true;
 for(let i=0;i<4;i++){let y=yy+(i+.7)*h/4;const band=mesh(g,new T.CylinderGeometry(.397-i*.012,.405-i*.012,.025,48),base,0,y,0);band.receiveShadow=true}
 for(let j=0;j<3;j++){const r=.48+j*.08;mesh(g,new T.CylinderGeometry(r,r-.06,.12,48),base,0,yy+h+.06+j*.10,0)}
 box(g,0,yy+h+.39,0,1.34,.22,1.22,base);
 box(g,0,yy+h+.54,0,1.15,.10,1.10,masonry);
 const ornament=bronze;for(const s of [-1,1])tube(g,[[s*.13,yy+h*.38,.389],[s*.18,yy+h*.43,.395],[s*.06,yy+h*.49,.39],[0,yy+h*.54,.39]],.012,ornament);
 tube(g,[[0,yy+h*.31,.40],[.10,yy+h*.35,.40],[0,yy+h*.40,.40],[-.10,yy+h*.35,.40],[0,yy+h*.31,.40]],.011,gold);
 return g
 }
 // Broken ceremonial colonnade; individual cut-stone voussoirs.
 function arch(x,y,z,r,broken=false){const N=16;for(let i=0;i<N;i++){if(broken&&i>5&&i<10)continue;const a=i*Math.PI/N+.018,b=(i+1)*Math.PI/N-.018,shape=new T.Shape(),r0=r-.20,r1=r+.35;shape.moveTo(r0*Math.cos(a),r0*Math.sin(a));shape.lineTo(r1*Math.cos(a),r1*Math.sin(a));shape.lineTo(r1*Math.cos(b),r1*Math.sin(b));shape.lineTo(r0*Math.cos(b),r0*Math.sin(b));shape.closePath();const g=new T.ExtrudeGeometry(shape,{depth:.53,bevelEnabled:true,bevelThickness:.035,bevelSize:.025,bevelSegments:2,steps:1});g.translate(0,0,-.27);const m=mesh(scene,g,masonry,x,y,z);m.castShadow=m.receiveShadow=true}}
 for(const s of [-1,1]){column(X+s*4.5,-4.9,4.5);column(X+s*5.6,-8.0,3.9);column(X+s*4.4,-10.1,3.5);column(X+s*3.7,-13.5,3.7);arch(X+s*4.5,4.8,-6.3,1.48,true)}
 const canopy=makeCanopy({scene,barkC,barkN,barkR,models,fit:terrain.fit,fb,rand,X,mobile});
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
 for(const [x,z,w,len] of [[X-5.35,Z+1.8,1.18,10.5],[X+5.4,Z+1.8,1.06,9.8]])for(let k=0;k<2;k++){
  const g=new T.PlaneGeometry(w*(k?1.13:1),len,16,36),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const y=p.getY(i),t=(len*.5-y)/len; p.setX(i,p.getX(i)*(1+.20*t)+.15*Math.sin(t*4));p.setZ(i,.3*Math.sin(t*2.8)+.12*Math.sin(p.getX(i)*7+t*4))}
  mesh(scene,g,waterMat,x,-len*.5+.02,z+k*.18);
 }
 // Engraved, independently modeled stone fragments with PBR microstructure.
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
 const carved=new T.MeshStandardMaterial({map:wet,normalMap:wetN,normalScale:new T.Vector2(1.4,1.4),roughnessMap:wetORM,roughness:.93,metalness:0,color:0x9d9aa9,emissive:0xffffff,emissiveMap:em,emissiveIntensity:.8});
 const mask=(x,y)=>{const u=clamp((x/5.333+.5)*1023,0,1023)|0,v=clamp((.5-y/5.333)*1023,0,1023)|0;return raw[(v*1024+u)*4]/255};

 const artifact=new T.Group();artifact.position.set(X,3.35,Z);artifact.scale.setScalar(1.66);scene.add(artifact);const shards=[];
  function sector(index,total,core=false){
  const A=core?128:104,R=core?48:42,start=core?0:index*Math.PI*2/total+.025,end=core?Math.PI*2:(index+1)*Math.PI*2/total-.025;
  const vs=[],uv=[],ids=[],W=R+1,S=(A+1)*W;
  for(let side=0;side<2;side++)for(let j=0;j<=A;j++)for(let k=0;k<=R;k++){
   const a=mix(start,end,j/A),u=k/R,inner=core?.001:1.28+.06*Math.sin(9*a+.3)+.05*(fb(Math.cos(a)*6,Math.sin(a)*6,2)-.5),outer=core?1.17/(Math.abs(Math.cos(a))+Math.abs(Math.sin(a)))+.065*Math.sin(a*13):2.34+.14*Math.sin(a*8.3)+.12*Math.sin(a*17.5)+.23*(fb(Math.cos(a)*8,Math.sin(a)*8,5)-.5);
   const r=mix(inner,outer,u),x=r*Math.cos(a),y=r*Math.sin(a),edge=Math.pow(Math.abs(u*2-1),5),chip=(fb(x*5.5,y*5.5,side*4)-.5)*.25+(noise(x*31,y*31,side)-.5)*.028;
   const carve=mask(x,y)*.095,z=(side===0?1:-1)*(.48-edge*.15-carve)+chip;vs.push(x,y,z);uv.push(x/5.333+.5,y/5.333+.5);
  }
  const quad=(a,b,c,d,rev=false)=>rev?ids.push(a,c,b,a,d,c):ids.push(a,b,c,a,c,d);
  for(let s=0;s<2;s++)for(let j=0;j<A;j++)for(let k=0;k<R;k++){let a=s*S+j*W+k;quad(a,a+1,a+W+1,a+W,s===1)}
  for(let j=0;j<A;j++){let a=j*W;quad(a,a+W,a+W+S,a+S);let b=a+R;quad(b,b+S,b+W+S,b+W)}
  if(!core)for(let k=0;k<R;k++){let a=k;quad(a,a+S,a+1+S,a+1);let b=A*W+k;quad(b,b+1,b+1+S,b+S)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vs,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ids);g.computeVertexNormals();const out=g.toNonIndexed(),faceCount=2*A*R*6,pp=out.attributes.position,uu=out.attributes.uv;out.clearGroups();out.addGroup(0,faceCount,0);out.addGroup(faceCount,pp.count-faceCount,1);for(let i=faceCount;i<pp.count;i+=3){let a=v().fromBufferAttribute(pp,i),b=v().fromBufferAttribute(pp,i+1),c=v().fromBufferAttribute(pp,i+2),n=b.sub(a).cross(c.sub(a));for(let j=0;j<3;j++){let k=i+j,x=pp.getX(k),y=pp.getY(k),z=pp.getZ(k);uu.setXY(k,(Math.abs(n.x)>Math.abs(n.y)?y:x)*.55,z*.55)}}g.dispose();return out;
 }
 for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4,mesh=new T.Mesh(sector(i,8),[carved,wetStone]);mesh.castShadow=true;mesh.receiveShadow=true;artifact.add(mesh);shards.push({mesh,a,phase:rand()*6.28})}
 const core=new T.Mesh(sector(0,1,true),[carved,wetStone]);core.castShadow=true;core.receiveShadow=true;artifact.add(core);

 // Embossed typography is its own surface, not a photographic artifact.
 const logoCanvas=document.createElement('canvas');logoCanvas.width=1024;logoCanvas.height=512;let lc=logoCanvas.getContext('2d');lc.font='500 245px Georgia';lc.textAlign='center';lc.textBaseline='middle';let lg=lc.createLinearGradient(150,0,870,0);lg.addColorStop(0,'#c59adc');lg.addColorStop(.5,'#ece7ff');lg.addColorStop(1,'#93dded');lc.shadowColor='#1cb4ef';lc.shadowBlur=13;lc.fillStyle=lg;lc.fillText('NGT',512,258);let logo=new T.CanvasTexture(logoCanvas);logo.colorSpace=T.SRGBColorSpace;mesh(core,new T.PlaneGeometry(1.86,.93),new T.MeshBasicMaterial({map:logo,transparent:true,depthWrite:false}),0,0,.61);
 // The logo and carved channels remain on the physical fragments; no floating metal wires.
 for(const {mesh:m,a} of shards){const material=Math.cos(a)<0?purple:cyan;
  const pts=[];for(let k=0;k<=22;k++){let t=a-Math.PI/8+.075+k*(Math.PI/4-.15)/22;pts.push([1.37*Math.cos(t),1.37*Math.sin(t),.38])}
  tube(m,pts,.022,bronze);tube(m,pts.map(q=>[q[0],q[1],q[2]+.012]),.008,material);
 }
 const plinthMat=masonry;const pedestal=mesh(scene,new T.CylinderGeometry(2.1,2.42,.21,64),plinthMat,X,.1,Z);pedestal.receiveShadow=true;torus(scene,X,.23,Z,1.78,.016,gold,true);
 const purpleLight=point(0x89226e,32,X-2.8,3.1,Z+2.2),blueLight=point(0x1cb4ef,34,X+2.8,3.0,Z+2.2),warm=point(0xffba78,12,X,1.1,Z-1.8);
 const energy=new T.Group();scene.add(energy);energy.position.copy(artifact.position);const orbit=mesh(energy,new T.TorusGeometry(3.65,.009,6,112,Math.PI*1.35),cyan);orbit.rotation.set(.4,.45,.1);const orbit2=mesh(energy,new T.TorusGeometry(3.95,.006,6,112,Math.PI*1.48),purple);orbit2.rotation.set(-.45,.26,.1);
 // Soft glow billboards add atmospheric scattering; stone and lighting remain real geometry.
 const c=document.createElement('canvas');c.width=c.height=128;let cx=c.getContext('2d'),grad=cx.createRadialGradient(64,64,0,64,64,64);grad.addColorStop(0,'rgba(255,255,255,.8)');grad.addColorStop(.20,'rgba(255,255,255,.24)');grad.addColorStop(1,'rgba(255,255,255,0)');cx.fillStyle=grad;cx.fillRect(0,0,128,128);const soft=new T.CanvasTexture(c);
 function glow(color,x,y,z,s,o){let sp=new T.Sprite(new T.SpriteMaterial({map:soft,color,transparent:true,opacity:o,depthWrite:false,blending:T.AdditiveBlending}));sp.position.set(x,y,z);sp.scale.set(s,s,1);scene.add(sp);return sp}
 // Narrow luminous veins only in selected physical joints, not across the paving faces.
 for(let j=2;j<13;j+=3){let z=17.4-j*1.4,y=-1.38+Math.min(j*1.4,15)*.092+.035;for(const side of [-1,1]){let x=X+side*2.1;tube(scene,[[x,y,z],[x-side*.41,y,z-.035],[x-side*.85,y,z+.055]],.009,j%2?purple:cyan)}}
 const aura=glow(0x7653cb,X,3,Z-1,9,.20),flash=glow(0x93dded,X,3,Z-.5,6,0);
 // Soft turbulent cloud sprites are distributed in depth under and beyond the floating land.
 const cc=document.createElement('canvas');cc.width=cc.height=256;const ccx=cc.getContext('2d'),cd=ccx.createImageData(256,256);
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){const u=(x/255-.5)*2,w=(y/255-.5)*2,r=Math.hypot(u,w),n=fb(u*3.6+15,w*3.6+7,12),fade=Math.max(0,1-r*r),alpha=smooth(clamp((n-.24)*2.5))*fade*fade;let i=(y*256+x)*4;cd.data[i]=167+Math.round(n*67);cd.data[i+1]=178+Math.round(n*55);cd.data[i+2]=194+Math.round(n*47);cd.data[i+3]=Math.round(alpha*255)}ccx.putImageData(cd,0,0);const cloudTexture=new T.CanvasTexture(cc);cloudTexture.colorSpace=T.SRGBColorSpace;
 const clouds=[];for(let i=0;i<42;i++){let s=new T.Sprite(new T.SpriteMaterial({map:cloudTexture,color:0x8795b4,transparent:true,opacity:.25+rand()*.16,depthWrite:false}));s.position.set((rand()-.5)*43,-6.3+rand()*3.9,-33+rand()*48);s.scale.set(8+rand()*17,4+rand()*4,1);scene.add(s);clouds.push({s,x:s.position.x,phase:rand()*6.28})}
 for(const x of [X-5.35,X+5.4]){let s=new T.Sprite(new T.SpriteMaterial({map:cloudTexture,color:0xc2d8ef,transparent:true,opacity:.40,depthWrite:false}));s.position.set(x,-8.5,Z+2.1);s.scale.set(5.6,3.2,1);scene.add(s);clouds.push({s,x,phase:rand()*6.28})}
 // Dust orbit and small shards move outward as the relic opens. No camera cut.
 const debris=[];for(let i=0;i<32;i++){let a=rand()*6.28,r=2.4+rand()*.5,m=mesh(artifact,scans[i%2],stone);m.scale.setScalar(.09+rand()*.16);m.rotation.set(rand()*6,rand()*6,rand()*6);debris.push({m,a,r,z:(rand()-.5)*.6,rate:.5+rand()*2.5})}
 const count=mobile()?450:1150,pos=new Float32Array(count*3),colors=new Float32Array(count*3),data=[];for(let i=0;i<count;i++){let a=rand()*6.28,r=rand()*5.8,y=(rand()-.5)*5;data.push({a,r,y,s:.2+rand()*1.8});new T.Color(i%3===0?0x89226e:0x93dded).toArray(colors,i*3)}
 const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pos,3));pg.setAttribute('color',new T.BufferAttribute(colors,3));let dust=new T.Points(pg,new T.PointsMaterial({map:soft,size:.068,vertexColors:true,transparent:true,opacity:.65,blending:T.AdditiveBlending,depthWrite:false}));dust.frustumCulled=false;scene.add(dust);
 // Mission space, on the far terrace, reached by physically traversing the aperture.
 // Monumental, physically segmented portal. The same camera rail approaches it.
 const portal=new T.Group();portal.position.set(X,3.32,-19.1);scene.add(portal);
 const darkCarved=new T.MeshStandardMaterial({map:wet,normalMap:wetN,roughnessMap:wetORM,roughness:.78,metalness:.14,color:0x61536f,normalScale:new T.Vector2(1.1,1.1)});
 const portalPurple=emit(0x89226e,1.9),portalBlue=emit(0x1cb4ef,1.8),portalWhite=emit(0x6453a1,.42);
 function portalArc(parent,r,a,b,z,mat,w){let pts=[];for(let k=0;k<=30;k++){let t=mix(a,b,k/30);pts.push([Math.cos(t)*r,Math.sin(t)*r,z])}return tube(parent,pts,w,mat)}
 const N=12,inner=2.58,outer=3.43;
 for(let i=0;i<N;i++){
  const a=i*Math.PI*2/N+.025,b=(i+1)*Math.PI*2/N-.025,mid=(a+b)/2,sh=new T.Shape();let p=(r,t)=>[r*Math.cos(t),r*Math.sin(t)];
  sh.moveTo(...p(inner,a));for(let k=0;k<=18;k++){let t=mix(a,b,k/18);sh.lineTo(...p(outer+.035*Math.sin(k*2.2+i),t))}for(let k=18;k>=0;k--)sh.lineTo(...p(inner,mix(a,b,k/18)));sh.closePath();
  const geo=new T.ExtrudeGeometry(sh,{depth:.52,bevelEnabled:true,bevelThickness:.075,bevelSize:.055,bevelSegments:3,steps:1});geo.translate(0,0,-.26);const pos=geo.attributes.position,uv=geo.attributes.uv;for(let k=0;k<pos.count;k++){uv.setXY(k,pos.getX(k)*.45+pos.getZ(k)*.22,pos.getY(k)*.45+pos.getZ(k)*.22)}geo.computeVertexNormals();
  const m=mesh(portal,geo,darkCarved);m.castShadow=m.receiveShadow=true;const color=Math.cos(mid)<0?portalPurple:portalBlue;
  portalArc(portal,inner+.045,a+.035,b-.035,.37,bronze,.055);
  portalArc(portal,outer-.09,a+.035,b-.035,.36,bronze,.038);
  portalArc(portal,inner+.15,a+.045,b-.045,.39,color,.017);
  const g=new T.Group();g.position.set(Math.cos(mid)*3.02,Math.sin(mid)*3.02,.41);g.rotation.z=mid-Math.PI/2;portal.add(g);
  // Original NGT grammar: nested diamonds, twin currents and branching paths.
  if(i%3===0){for(const s of [-1,1]){tube(g,[[0,-.30,0],[s*.17,-.18,0],[s*.15,.04,0],[0,.27,0]],.024,bronze);tube(g,[[0,-.30,.022],[s*.17,-.18,.022],[s*.15,.04,.022],[0,.27,.022]],.012,color)}}
  else if(i%3===1){tube(g,[[0,-.29,0],[.17,0,0],[0,.29,0],[-.17,0,0],[0,-.29,0]],.018,color);tube(g,[[0,-.16,0],[.085,0,0],[0,.16,0],[-.085,0,0],[0,-.16,0]],.011,bronze)}
  else{tube(g,[[0,-.28,0],[0,.01,0],[0,.28,0]],.019,color);for(const s of [-1,1]){tube(g,[[0,-.12,0],[s*.08,-.02,0],[s*.18,.1,0]],.014,color);tube(g,[[0,.04,0],[s*.09,.13,0],[s*.13,.25,0]],.011,bronze)}}
 }
 torus(portal,0,0,.28,2.50,.045,bronze);torus(portal,0,0,.36,2.46,.012,portalWhite);
 // A moving deep-space membrane, with radial filaments and fine star fields. No background photograph.
 const membrane=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{time:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
 varying vec2 u;uniform float time;
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 float fb(vec2 p){return n(p)*.53+n(p*2.1)*.27+n(p*4.3)*.13+n(p*8.7)*.07;}
 void main(){vec2 p=(u-.5)*2.;float r=length(p);if(r>1.)discard;float a=atan(p.y,p.x);float t=time*.055;float f=fb(vec2(a*2.4+r*5.+t,r*12.-t));float g=fb(p*9.+vec2(f*3.,t));float rim=exp(-pow((r-.9)*8.,2.));float threads=pow(max(0.,sin(a*3.+r*25.+f*8.-t*3.)),8.)*rim;float edge=exp(-pow((r-.985)*48.,2.));vec3 color=mix(vec3(.40,.025,.64),vec3(.015,.38,.78),smoothstep(-.35,.35,p.x));vec3 c=vec3(.006,.010,.037)+color*(rim*(.13+f*f*1.6)+threads*.43+edge*.46);c+=color*g*g*rim*.35;vec2 q=p*190.;float star=step(.994,h(floor(q)))*(1.-smoothstep(.025,.26,length(fract(q)-.5)));c+=vec3(.45,.65,1.)*star*(.15+.85*rim);gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 mesh(portal,new T.PlaneGeometry(5.10,5.10),membrane,0,0,-.20);
 const missionFloor=new T.MeshPhysicalMaterial({map:paveC,normalMap:paveN,roughnessMap:paveR,roughness:.25,metalness:.29,clearcoat:.65,clearcoatRoughness:.19,color:0x555568});
 const platform=mesh(scene,new T.CylinderGeometry(5.1,5.3,.28,96),missionFloor,X,-.04,-17.6);platform.receiveShadow=true;
 for(const rr of [1.8,2.08,2.9,3.8])torus(scene,X,.12,-16.6,rr,.019,rr<2.5?portalPurple:portalBlue,true);
 const anchorsM=[];for(const s of [-1,1]){for(let i=0;i<4;i++){const m=mesh(scene,scans[i%2],darkCarved,X+s*(3.25+i*.40),.10,-18.8+i*.4);m.scale.set(1.0+i*.13,1.8-i*.16,.95);m.rotation.set(.11,s*.45,s*(.25+i*.08));m.receiveShadow=true}
 for(let i=0;i<3;i++){const m=mesh(scene,scans[i%2],darkCarved,X+s*(4.2+i*.58),3.8+i*.20,-19.8-i*.7);m.scale.set(.45,1.15-i*.12,.45);m.rotation.z=s*.17;anchorsM.push({m,y:m.position.y,i:i+s});}}
 const pm1=point(0xa12bc8,68,X-2.7,3.4,-17.6,11),pm2=point(0x1cb4ef,78,X+2.7,3.4,-17.6,11);
 const missionGlows=[];for(const [x,y,col] of [[-2.57,0,0xaf38ff],[2.57,0,0x1cb4ef],[0,2.57,0xbd65ff],[0,-2.57,0xe4acff],[-1.82,1.82,0xaa33ff],[1.82,-1.82,0x1cb4ef]])missionGlows.push(glow(col,X+x,3.32+y,-18.54,1.28,.32));
 // Warm shaft behind the first relic, like sunlight through the canopy.
 const beamMat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{time:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 u;uniform float time;void main(){float x=abs(u.x-.5)*2.;float f=pow(max(0.,1.-x),3.);float v=sin(u.x*53.+sin(u.y*9.+time*.14))*0.12+.88;float a=f*v*smoothstep(0.,.18,u.y)*(1.-smoothstep(.72,1.,u.y));gl_FragColor=vec4(vec3(1.,.68,.35)*.85,a*.12);}`});
 for(let i=0;i<3;i++){const m=mesh(scene,new T.PlaneGeometry(2.8+i*.9,13),beamMat,X+.15,7.0,Z-1.1);m.rotation.y=i*Math.PI/3;}
 const flare=glow(0xffcc87,X,.35,Z+.1,3.0,.16);
 const shaft=glow(0xffcc87,X,7.5,Z-1.5,4,.12);
 let pointer=new T.Vector2(),ps=new T.Vector2();addEventListener('pointermove',e=>pointer.set(e.clientX/innerWidth*2-1,e.clientY/innerHeight*2-1),{passive:true});
 let last=0,time=0,progress=0,raf=0,active=true,missionY=1;
 function measure(){missionY=document.querySelector('#mision').offsetTop}
 function resize(){renderer.setPixelRatio(Math.min(devicePixelRatio,mobile()?1.15:1.55));renderer.setSize(innerWidth,innerHeight);composer.setPixelRatio(renderer.getPixelRatio());composer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();measure()}
 root.classList.add('ready');resize();progress=clamp(scrollY/missionY);addEventListener('resize',resize,{passive:true});if('ResizeObserver'in window)new ResizeObserver(measure).observe(document.body);
 function draw(now){if(!active)return;let wall=Math.min(1,Math.max(.001,(now-(last||now))/1000));last=now;time+=Math.min(wall,.07);let target=clamp(scrollY/Math.max(1,missionY));progress=mix(progress,target,1-Math.exp(-wall*6));if(Math.abs(progress-target)<.0008)progress=target;let p=progress;ps.lerp(pointer,1-Math.exp(-wall*3));let approach=smooth(p/.55),open=smooth((p-.17)/.40),cross=smooth((p-.50)/.40);
 const cx=mix(.0,X,approach)+ps.x*.19,cy=mix(3.8,3.05,approach)+ps.y*.10,cz=mix(18.5,1.8,approach)-cross*13.8;
 camera.position.set(cx,cy,cz);camera.lookAt(mix(-1.75,X,approach)+ps.x*.12,mix(2.9,3.05,approach),mix(-3.5,-8,approach)-cross*13);let fov=mobile()?65:43;if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
 artifact.position.y=3.35+.045*Math.sin(time*.7)*(1-open);artifact.rotation.y=.035*Math.sin(time*.36)*(1-open);
 for(const {mesh:m,a,phase} of shards){let r=open*(1.8+.22*Math.sin(phase));m.position.set(Math.cos(a)*r,Math.sin(a)*r,open*(.30*Math.sin(a*2)-.1));m.rotation.set(open*.18*Math.sin(a),open*.25*Math.cos(a),open*.13*Math.sin(a))}
 core.scale.setScalar(Math.max(.012,1-smooth((p-.33)/.20)*.988));core.rotation.z=open*.12;carved.emissiveIntensity=1.05+open*1.55;purpleLight.intensity=42+open*38;blueLight.intensity=42+open*44;
 energy.scale.setScalar(1+open*.38);orbit.rotation.z=time*.06;orbit2.rotation.z=-time*.045;aura.material.opacity=.16+open*.16;flash.material.opacity=.62*Math.exp(-Math.pow((p-.54)/.075,2));flash.scale.setScalar(6+open*4);
 for(const {m,a,r,z,rate} of debris){let rr=r+open*rate;m.position.set(Math.cos(a+time*.025)*rr,Math.sin(a+time*.025)*rr,z-open*rate*.55);m.rotation.y+=Math.min(wall,.07)*.1}
 for(let i=0;i<count;i++){let o=data[i],a=o.a+time*.12*o.s+open*.8,rr=o.r*(.55+open*.85);pos[i*3]=X+Math.cos(a)*rr;pos[i*3+1]=3+Math.sin(a)*rr*.68+o.y*.24;pos[i*3+2]=Z+o.y-open*o.s*2}pg.attributes.position.needsUpdate=true;dust.material.opacity=.30+open*.52;
 for(const o of islands)o.g.position.y=o.y+Math.sin(time*.23+o.phase)*.16;for(const o of clouds)o.s.position.x=o.x+Math.sin(time*.13+o.phase)*1.2;
 waterMat.uniforms.time.value=time;membrane.uniforms.time.value=time;beamMat.uniforms.time.value=time;for(const {m,y,i} of anchorsM)m.position.y=y+.12*Math.sin(time*.6+i);const missionFade=smooth((p-.55)/.21);portal.visible=p>.55;pm1.intensity=34*missionFade;pm2.intensity=40*missionFade;for(const g of missionGlows){g.visible=p>.55;g.material.opacity=(.12+.025*Math.sin(time*1.6+g.position.x))*missionFade;}sky.position.copy(camera.position);skyMat.uniforms.time.value=time;
 root.style.setProperty('--hero',String(1-smooth(p/.15)));root.style.setProperty('--mission',String(smooth((p-.83)/.15)));root.style.setProperty('--shade',String(1-smooth(p/.38)*.78));world.dataset.progress=p.toFixed(3);world.dataset.fragment=open.toFixed(3);world.dataset.cameraZ=cz.toFixed(2);world.dataset.state='ready';composer.render();raf=requestAnimationFrame(draw)
 }
 raf=requestAnimationFrame(draw);document.addEventListener('visibilitychange',()=>{if(document.hidden){active=false;cancelAnimationFrame(raf)}else if(!active){active=true;last=0;raf=requestAnimationFrame(draw)}});renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();active=false;cancelAnimationFrame(raf);fallback('WebGL context lost')});
}
if(reduce.matches&&!force){root.classList.add('static');status.textContent='Movimiento reducido · vista de texto';const a=document.createElement('a');a.textContent=' Activar 3D';a.href='?motion=1';status.append(a);world.dataset.state='reduced-motion'}else start().catch(fallback);
