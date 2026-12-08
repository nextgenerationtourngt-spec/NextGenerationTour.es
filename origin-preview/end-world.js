import * as T from '../assets/immersive/vendor/three.module.min.js';
import {GLTFLoader} from '../assets/immersive/vendor/loaders/GLTFLoader.js';

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), clamp=x=>Math.max(0,Math.min(1,x)), S=x=>{x=clamp(x);return x*x*(3-2*x)};

export async function createEndWorld({environment,renderer,mobile,limitTexture=()=>{},compactModel=()=>{},onProgress=()=>{}}){
 const scene=new T.Scene();
 scene.background=new T.Color(0x080a1b);
 scene.fog=new T.FogExp2(0x19132e,.009);
 scene.environment=environment;
 scene.environmentIntensity=.65;
 const camera=new T.PerspectiveCamera(49,innerWidth/innerHeight,.1,190);
 const manager=new T.LoadingManager();manager.onProgress=(_url,loaded,total)=>onProgress(loaded/Math.max(1,total));const loader=new T.TextureLoader(manager), gltf=new GLTFLoader(manager), media=new URL('../assets/immersive/media/',import.meta.url);
 async function tex(name,color=false){
  const t=await loader.loadAsync(new URL(name,media).href);
  if(color)t.colorSpace=T.SRGBColorSpace;if(mobile())limitTexture(t,new URLSearchParams(location.search).get('lite')==='1'?1024:color?2048:1536);
  t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  return t;
 }
 const [map,normal,rough,emission,enterpriseArt,wallArt,floorArt,wallColor,wallEmission,wallHeight,templeAsset,wallAsset,pillarColor,pillarNormal,pillarEmission,darkStoneColor,darkStoneNormal,darkStoneOrm]=await Promise.all([
  tex('monolith-color.webp',true),
  tex('monolith-normal.webp'),
  tex('monolith-roughness.webp'),
  tex('monolith-emission.webp',true),
  tex('enterprise-cosmos.webp',true),
  tex('creation-sanctuary.webp',true),
  tex('enterprise-cinematic-floor.webp',true),
  tex('creation-wall-color.webp',true),
  tex('creation-wall-emission.webp',true),
  tex('creation-wall-height.webp'),
  gltf.loadAsync(new URL('Temple_Arena_Texturizada.glb?v=26',media).href),
  gltf.loadAsync(new URL('wall.glb?v=20',media).href),
  tex('pillar-reference-color.webp',true),
  tex('pillar-reference-normal.webp'),
  tex('pillar-reference-emission.webp',true),
  tex('dark_stone_color.webp',true),
  tex('dark_stone_normal.webp'),
  tex('dark_stone_orm.webp')
 ]);
 const material=new T.MeshStandardMaterial({map,normalMap:normal,normalScale:new T.Vector2(.65,.65),roughnessMap:rough,roughness:.86,metalness:.16,emissive:0xffffff,emissiveMap:emission,emissiveIntensity:1.8,color:0x9295b0});
 function beveled(){
  const sh=new T.Shape();sh.moveTo(-.46,-.46);sh.lineTo(.46,-.46);sh.lineTo(.46,.46);sh.lineTo(-.46,.46);sh.closePath();
  const g=new T.ExtrudeGeometry(sh,{depth:.92,bevelEnabled:true,bevelSize:.04,bevelThickness:.04,bevelSegments:2,steps:1,curveSegments:1});
  g.translate(0,0,-.46);
  const a=g.attributes.position,u=g.attributes.uv,n=g.attributes.normal;
  for(let i=0;i<a.count;i++){
   const x=a.getX(i),y=a.getY(i),z=a.getZ(i),nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i));
   if(nz>=nx&&nz>=ny)u.setXY(i,x+.5,y+.5); else if(nx>=ny)u.setXY(i,z+.5,y+.5); else u.setXY(i,x+.5,z+.5);
  }
  u.needsUpdate=true;
  return g;
 }
 const geo=beveled(),blocks=[];
 let seed=12831;function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
 function block(x,y,z,sx,sy,sz,rotation,animate=true){const o=new T.Mesh(geo,material);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(...rotation);scene.add(o);if(animate)blocks.push({o,home:o.position.clone(),rot:o.rotation.clone(),phase:rnd()*6.28,rate:.11+rnd()*.18,baseScale:o.scale.clone()});return o;}
 const composition=[[1.05,.57,10,1.55,2.6,1.25],[.78,.93,13,1.4,1.65,1.3],[1.04,.18,11,1.05,1.7,.95],[.70,.72,16,.64,.77,.6],[.84,.31,19,.72,1.2,.65],[.95,.91,14,.9,.8,.75],[.62,.87,19,.48,.52,.5],[.76,.15,21,.5,.8,.5],[.97,.73,20,.57,.65,.5],[.87,.96,11,.85,.7,.8],[.61,.95,25,.42,.48,.4],[.73,.40,24,.35,.43,.35]];
 for(const [u,v,depth,sx,sy,sz] of composition){const o=block(0,0,0,sx,sy,sz,[(rnd()-.5)*.27,(rnd()-.5)*.7,(rnd()-.5)*.18]);Object.assign(blocks.at(-1),{u,v,depth,baseScale:o.scale.clone()});}

 const artU={enterprise:{value:enterpriseArt},wall:{value:wallArt},groundTex:{value:floorArt},blend:{value:0},aspect:{value:1.7778},travel:{value:0},pointer:{value:new T.Vector2()},clock:{value:0}};
 const art=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:artU,depthTest:false,depthWrite:false,toneMapped:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.9999,1.);}',fragmentShader:`
 varying vec2 u;uniform sampler2D enterprise,wall,groundTex;uniform float blend,aspect,travel,clock;uniform vec2 pointer;
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return n(p)*.52+n(p*2.03)*.25+n(p*4.11)*.13+n(p*8.2)*.07+n(p*16.4)*.03;}
 vec3 plate(sampler2D t,float start,float cropAspect){float span=max(.37,min(.63,cropAspect/aspect));vec2 p=vec2((u.x-start)/span,u.y);p=(p-.5)*(.96-travel*.025)+.5+pointer*.008;return texture2D(t,clamp(p,.001,.999)).rgb;}
 void main(){vec2 p=u*vec2(aspect,1.);float f=fb(p*3.7+vec2(1.7,3.2)+vec2(clock*.004,0));float ridge=pow(max(0.,1.-abs(u.y-(.86-.28*u.x+.12*(f-.5)))*5.8),4.);float lower=exp(-pow((u.y-.12)*6.,2.));vec3 neb=mix(vec3(.22,.019,.32),vec3(.012,.12,.24),smoothstep(.1,.85,u.x));vec3 c=vec3(.005,.004,.014)+neb*(.45+f*1.05)+vec3(.18,.018,.32)*ridge*(.45+f*1.5)+vec3(.065,.008,.09)*lower*f;
 vec3 a=plate(enterprise,.40,1.14),b=plate(wall,.43,1.0);vec3 picture=mix(a*.42,b*.20,blend);float w=smoothstep(.48,.95,u.x)*.37*(1.-blend*.85);c=mix(c,picture,w);
 vec3 ground=texture2D(groundTex,vec2(clamp(u.x+pointer.x*.006,.001,.999),clamp(u.y/.215,.001,.999))).rgb;float groundWeight=(1.-smoothstep(.08,.215,u.y))*(1.-smoothstep(.44,.66,u.x));c=mix(c,ground,groundWeight*.24);
 c*=mix(.80,1.12,smoothstep(.1,.8,u.x));float vign=1.-.15*pow(length((u-.5)*vec2(1.,.8)),1.4);c*=vign;gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`}));
 art.frustumCulled=false;art.renderOrder=-10000;scene.add(art);

 const starGeo=new T.BufferGeometry(),starPos=[],starColors=[];
 for(let i=0;i<(mobile()?100:220);i++){starPos.push((rnd()-.5)*46,(rnd()-.5)*25,-8-rnd()*48);const c=new T.Color(i%3?0x9ecaff:0xdab5ff).multiplyScalar(.55+rnd()*.45);starColors.push(c.r,c.g,c.b)}
 starGeo.setAttribute('position',new T.Float32BufferAttribute(starPos,3));
 starGeo.setAttribute('color',new T.Float32BufferAttribute(starColors,3));
 scene.add(new T.Points(starGeo,new T.PointsMaterial({size:.037,vertexColors:true,transparent:true,opacity:.55,depthWrite:false,sizeAttenuation:true})));
 scene.add(new T.HemisphereLight(0xc6d7ff,0x2c163e,1.3));
 const key=new T.DirectionalLight(0xb7d5ff,1.6);key.position.set(5,10,9);scene.add(key);
 const purple=new T.DirectionalLight(0xc047ff,3.4);purple.position.set(-10,3,-5);scene.add(purple);
 const blue=new T.DirectionalLight(0x45baff,3.7);blue.position.set(10,2,-8);scene.add(blue);

 const metal=new T.MeshStandardMaterial({color:0x7d728b,metalness:.72,roughness:.28});
 const magenta=new T.MeshPhysicalMaterial({color:0xb96dff,emissive:0x8f2fff,emissiveIntensity:2.8,metalness:.18,roughness:.19,clearcoat:.72,clearcoatRoughness:.18});
 const cyan=new T.MeshPhysicalMaterial({color:0x8fe2ff,emissive:0x1cb4ef,emissiveIntensity:2.8,metalness:.18,roughness:.19,clearcoat:.72,clearcoatRoughness:.18});

 // Procedural epic brick wall with carved symbols, replacing the old cube wall and removing the side columns.
 const wall=new T.Group();wall.name='Carved creation wall';scene.add(wall);wall.position.set(6.0,-.21,-9);
 const wallParts=[];
 const wallTargetW=13.2, wallTargetH=7.25, wallCurve=0;
 function buildWallMaterial(){
  const m=new T.MeshPhysicalMaterial({map:wallColor,normalMap:darkStoneNormal,normalScale:new T.Vector2(.58,.58),bumpMap:wallHeight,bumpScale:.18,aoMap:darkStoneOrm,roughnessMap:darkStoneOrm,metalnessMap:darkStoneOrm,roughness:.64,metalness:.08,clearcoat:.06,clearcoatRoughness:.48,emissive:0xffffff,emissiveMap:wallEmission,emissiveIntensity:1.45,color:0xd8d4e5});
  m.onBeforeCompile=sh=>{
   sh.vertexShader='varying vec3 vN; varying vec3 vP;\n'+sh.vertexShader;
   sh.vertexShader=sh.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nvN=normalize(normalMatrix*objectNormal);');
   sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');
   sh.fragmentShader='varying vec3 vN; varying vec3 vP;\n'+sh.fragmentShader;
   sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    float front=smoothstep(.22,.92,abs(vN.z));
    float carve=1.-smoothstep(.02,.28,abs(vP.z));
    totalEmissiveRadiance*=mix(.24,1.,front)*mix(.88,1.18,carve);
   `);
  };
  m.customProgramCacheKey=()=> 'wall-bricks-v20';
  return m;
 }
 function brickGeometry(w,h,d,offsetX,offsetY){
  const g=new T.BoxGeometry(w,h,d,1,1,1),p=g.attributes.position,n=g.attributes.normal,uv=new Float32Array(p.count*2);
  for(let i=0;i<p.count;i++){
   const x=p.getX(i)+offsetX,y=p.getY(i)+offsetY,z=p.getZ(i),nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i));
   if(nz>=nx&&nz>=ny){uv[i*2]=(x+wallTargetW*.5)/wallTargetW;uv[i*2+1]=(y+wallTargetH*.5)/wallTargetH;}
   else if(nx>=ny){uv[i*2]=z/d+.5;uv[i*2+1]=(y+wallTargetH*.5)/wallTargetH;}
   else{uv[i*2]=(x+wallTargetW*.5)/wallTargetW;uv[i*2+1]=z/d+.5;}
  }
  g.setAttribute('uv',new T.BufferAttribute(uv,2));
  return g;
 }
 function addBrick(x,y,w,h,d){
  const g=brickGeometry(w,h,d,x,y); g.computeBoundingBox();
  const home=V(x,y,0);
  const centered=g; centered.computeVertexNormals();
  const xNorm=x/(wallTargetW*.5), zCurve=Math.pow(Math.abs(xNorm),1.55)*wallCurve;
  const curvedHome=V(home.x*.99,home.y,home.z-zCurve);
  const radius=Math.hypot(home.x,home.y);
  const spread=V(home.x*.74+(rnd()-.5)*1.2,home.y*.88+(rnd()-.5)*1.6,.9+rnd()*5.8);
  const blast=V((home.x||.2)*(1.5+rnd()*.7),(home.y||.2)*(1.4+rnd()*.75)+1.15,-2.15-rnd()*3.2);
  const rot=V((rnd()-.5)*1.8,(rnd()-.5)*2.3,(rnd()-.5)*1.55);
  const part=new T.Mesh(centered,buildWallMaterial());
  part.castShadow=part.receiveShadow=true; part.position.copy(curvedHome); wall.add(part);
  wallParts.push({o:part,home:curvedHome,spread,blast,rot,delay:(radius/Math.max(1,Math.hypot(wallTargetW,wallTargetH)))*.24,breakDelay:.1+Math.min(.46,radius*.07)});
 }
 const brickW=.92, brickH=.44, brickD=.82;
 for(let row=0;row<13;row++){
  const y=-2.45+row*.45;
  const offset=(row%2)*brickW*.52;
  for(let col=-7;col<=7;col++){
   const x=col*brickW+offset*.5;
   const arch=Math.max(0,1.-Math.pow(Math.abs(x)/5.35,2.2)); const limit=3.5*arch+.15*Math.cos(x*1.4);
   if(y>limit)continue;
   if(row>7&&Math.abs(x)>2.85)continue;
   const ww=brickW*(.92+rnd()*.12),hh=brickH*(.94+rnd()*.12),dd=brickD*(.92+rnd()*.12);
   addBrick(x,y,ww,hh,dd);
  }
 }
 for(const top of [[0,3.15,2.7,.52,.92],[-1.55,2.98,1.72,.44,.82],[1.55,2.98,1.72,.44,.82],[0,3.62,1.35,.42,.78],[-3.15,2.3,1.1,.4,.86],[3.15,2.3,1.1,.4,.86]])addBrick(top[0],top[1],top[2],top[3],top[4]);
 const wallSigil=new T.Group(); wall.add(wallSigil); wallSigil.position.set(0,.42,-.02);
 const plaqueMat=new T.MeshPhysicalMaterial({map:darkStoneColor,normalMap:darkStoneNormal,normalScale:new T.Vector2(.55,.55),roughnessMap:darkStoneOrm,metalnessMap:darkStoneOrm,aoMap:darkStoneOrm,roughness:.72,metalness:.06,color:0xe2deef});
 const grooveMat=new T.MeshPhysicalMaterial({map:darkStoneColor,normalMap:darkStoneNormal,normalScale:new T.Vector2(.5,.5),roughness:.78,metalness:.03,color:0x5a5865,emissive:0x28163b,emissiveIntensity:.18});
 const plaque=new T.Mesh(new T.CylinderGeometry(1.82,1.90,.18,96),plaqueMat); plaque.rotation.x=Math.PI/2; plaque.position.z=.01; wallSigil.add(plaque);
 const ringOuter=new T.Mesh(new T.TorusGeometry(1.34,.052,16,180),grooveMat); ringOuter.position.z=.088; wallSigil.add(ringOuter);
 const ringInner=new T.Mesh(new T.TorusGeometry(.97,.032,14,160),grooveMat); ringInner.position.z=.086; wallSigil.add(ringInner);
 const grooveBar=(w,h,x,y,r=0)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,.045),grooveMat); m.position.set(x,y,.084); m.rotation.z=r; wallSigil.add(m); return m;};
 // N
 grooveBar(.12,.86,-.60,.02); grooveBar(.12,.86,-.18,.02); grooveBar(.11,1.03,-.39,.02,-.43);
 // G
 const gArc=new T.Mesh(new T.TorusGeometry(.34,.06,12,90,Math.PI*1.62),grooveMat); gArc.position.set(.18,.02,.084); gArc.rotation.z=.36; wallSigil.add(gArc);
 grooveBar(.28,.10,.36,-.16,0); grooveBar(.10,.28,.43,.00,0); grooveBar(.10,.18,.01,.26,0);
 // T
 grooveBar(.60,.12,.86,.30); grooveBar(.12,.72,.86,-.03);
 for(let i=0;i<8;i++){const notch=new T.Mesh(new T.BoxGeometry(.10,.26,.032),grooveMat); const a=i/8*Math.PI*2; notch.position.set(Math.cos(a)*1.58,Math.sin(a)*1.58,.084); notch.rotation.z=a; wallSigil.add(notch);} 
 const platforms=new T.Group();scene.add(platforms);platforms.position.set(6,-3.1,-9);
 const floorMaterial=material.clone();floorMaterial.roughness=.38;floorMaterial.metalness=.42;floorMaterial.emissiveIntensity=.64;floorMaterial.clearcoat=.18;
 for(let i=0;i<3;i++){
  const rad=7.2+i*.76;
  const disk=new T.Mesh(new T.CylinderGeometry(rad,rad+.16,.42,96,1),floorMaterial);disk.position.y=-i*.44;disk.receiveShadow=true;platforms.add(disk);
  const ringColor=i===0?magenta:(i===1?cyan:magenta), ring=new T.Mesh(new T.TorusGeometry(rad-.16,.022,10,120),ringColor.clone());
  ring.rotation.x=-Math.PI/2;ring.position.y=-i*.44+.214;platforms.add(ring);
 }
 // Align the actual assembled brick footprint, not its arbitrary group pivot, to disk center.
 wall.updateMatrixWorld(true);const assembledBounds=new T.Box3();for(const part of wallParts)assembledBounds.union(new T.Box3().setFromObject(part.o));
 const wallCenter=assembledBounds.getCenter(V());wall.position.x+=platforms.position.x-wallCenter.x;wall.position.z+=platforms.position.z-wallCenter.z;wall.position.y+=platforms.position.y+.21-assembledBounds.min.y;
 const ground=floorMaterial.clone(); ground.map=map.clone();ground.map.wrapS=ground.map.wrapT=T.RepeatWrapping;ground.map.repeat.set(6,10);ground.map.needsUpdate=true;ground.emissiveIntensity=.2;
 const groundMesh=new T.Mesh(new T.PlaneGeometry(30,58),ground);groundMesh.rotation.x=-Math.PI/2;groundMesh.position.set(3,-4.25,-4);scene.add(groundMesh);

 // V56: shared low-poly holograms, no transmission pass or per-shard material.
 const debris=new T.Group();wall.add(debris);const shards=[];
 const holoGeo=new T.OctahedronGeometry(1,0);
 const holoMat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{time:{value:0}},vertexShader:`varying vec3 vN;varying vec3 vP;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vP=p.xyz;vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*p;}`,fragmentShader:`varying vec3 vN;varying vec3 vP;uniform float time;void main(){float f=pow(1.-abs(dot(normalize(vN),normalize(-vP))),2.2);float phase=.5+.5*sin(5.*vN.y+3.*vN.x+time*.7);vec3 c=mix(vec3(.10,.52,.78),vec3(.65,.23,.78),phase);float scan=.75+.25*sin(vP.y*70.+time*3.);gl_FragColor=vec4(c*(.45+.55*f),(.18+.40*f)*scan);#include <colorspace_fragment>
 }`.replace(';#include',';\n#include')});
 for(let i=0;i<(mobile()?42:76);i++){
  const radius=.025+rnd()*.045;const o=new T.Mesh(holoGeo,holoMat);o.position.copy(V((rnd()-.5)*8.5,(rnd()-.5)*5.7,.35));debris.add(o);
  const h=o.position.clone(),dir=V(h.x*.85+(rnd()-.5)*4.6,h.y*.75+(rnd()-.5)*4.6,1.2+rnd()*12.2);
  shards.push({o,h,dir,spin:V(rnd()*8,rnd()*8,rnd()*8),radius});
 }
 const shock=new T.Mesh(new T.TorusGeometry(1,.015,10,160),magenta.clone());shock.material.transparent=true;shock.material.depthWrite=false;shock.position.z=.72;wall.add(shock);
 const sparkleGeo=new T.BufferGeometry(), sparkleCount=mobile()?64:140, sparklePos=new Float32Array(sparkleCount*3), sparkleCol=new Float32Array(sparkleCount*3);
 for(let i=0;i<sparkleCount;i++){sparklePos[i*3]=(rnd()-.5)*7.8;sparklePos[i*3+1]=(rnd()-.5)*5.6;sparklePos[i*3+2]=.5+rnd()*1.2;const c=(i%2)?new T.Color(0xc56aff):new T.Color(0x7ddcff);c.multiplyScalar(.8+rnd()*.4);sparkleCol[i*3]=c.r;sparkleCol[i*3+1]=c.g;sparkleCol[i*3+2]=c.b;}
 sparkleGeo.setAttribute('position',new T.BufferAttribute(sparklePos,3));sparkleGeo.setAttribute('color',new T.BufferAttribute(sparkleCol,3));
 const dotCanvas=document.createElement('canvas');dotCanvas.width=dotCanvas.height=32;const dotCtx=dotCanvas.getContext('2d');const grad=dotCtx.createRadialGradient(16,16,0,16,16,15);grad.addColorStop(0,'rgba(255,255,255,1)');grad.addColorStop(.3,'rgba(255,255,255,.8)');grad.addColorStop(1,'rgba(255,255,255,0)');dotCtx.fillStyle=grad;dotCtx.fillRect(0,0,32,32);const dotMap=new T.CanvasTexture(dotCanvas);
 const sparkles=new T.Points(sparkleGeo,new T.PointsMaterial({size:.035,map:dotMap,vertexColors:true,transparent:true,opacity:.58,depthWrite:false,blending:T.AdditiveBlending,sizeAttenuation:true}));
 debris.add(sparkles);

 const fogU={time:{value:0},opacity:{value:1}};
 const haze=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:fogU,transparent:true,depthWrite:false,depthTest:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`varying vec2 u;uniform float time,opacity;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.)),f.x),f.y);}float fb(vec2 p){return .52*n(p)+.26*n(p*2.1)+.13*n(p*4.2)+.065*n(p*8.4)+.03*n(p*16.8);}void main(){vec2 p=u*vec2(5.,3.);float f=fb(p+vec2(time*.035,-time*.016)+2.*fb(p*.7));float edge=1.-smoothstep(.07,.32,u.y+.085*(f-.5));float d=edge*smoothstep(.21,.83,f);vec3 c=mix(vec3(.44,.055,.63),vec3(.045,.39,.60),smoothstep(.15,.85,u.x));gl_FragColor=vec4(c*(.7+f*.5),d*.9*opacity);
 #include <colorspace_fragment>
 }`}));
 haze.frustumCulled=false;haze.renderOrder=10000;scene.add(haze);

 const contactStage=new T.Group();scene.add(contactStage);contactStage.position.set(6,-3.9,-24.8);
 for(let i=0;i<2;i++){const radius=7.8+i*.65;const d=new T.Mesh(new T.CylinderGeometry(radius,radius+.18,.38,80),floorMaterial);d.position.y=-i*.42;contactStage.add(d);const ring=new T.Mesh(new T.TorusGeometry(radius-.14,.022,10,120),i?magenta.clone():cyan.clone());ring.rotation.x=-Math.PI/2;ring.position.y=-i*.42+.21;contactStage.add(ring);}

 const sanctuary=new T.Group();scene.add(sanctuary);
 compactModel(templeAsset);compactModel(wallAsset);const temple=templeAsset.scene;temple.updateMatrixWorld(true);
 const bounds=new T.Box3().setFromObject(temple),size=bounds.getSize(V()),center=bounds.getCenter(V()),k=24/Math.max(size.x,size.z);
 temple.scale.multiplyScalar(k);
 temple.position.set(-center.x*k,-bounds.min.y*k,-center.z*k);
 sanctuary.add(temple);
 sanctuary.position.set(6,-4.9,-48.5);
 sanctuary.rotation.y=-Math.PI/8;
 // Keep the supplied GLB's original PBR materials, embedded images and UV sets (TEXCOORD_1).
 sanctuary.updateMatrixWorld(true);
 const nativeMaterials=new Set();temple.traverse(o=>{if(!o.isMesh)return;for(const m of (Array.isArray(o.material)?o.material:[o.material]))nativeMaterials.add(m);});
 // Preserve original UVs and emissive art. Add high-frequency relief from the existing 1K stone normal map.
 // Repeating the detail tile eight times provides 8K-equivalent sampling across an original UV tile.
 for(const m of nativeMaterials){
  if(!m.isMeshStandardMaterial||!m.map)continue;
  m.map.anisotropy=Math.min(mobile()?8:16,renderer.capabilities.getMaxAnisotropy());
  if(!/Arena/i.test(m.name))continue;
  const detail=darkStoneNormal.clone();detail.channel=m.map.channel??0;detail.wrapS=detail.wrapT=T.RepeatWrapping;detail.repeat.copy(m.map.repeat).multiplyScalar(mobile()?4:8);detail.offset.copy(m.map.offset);detail.rotation=m.map.rotation;detail.anisotropy=m.map.anisotropy;detail.needsUpdate=true;
  if(!m.normalMap){m.normalMap=detail;m.normalScale.set(/Bronce/i.test(m.name)?.14:.30,/Bronce/i.test(m.name)?.14:.30);}
  else {detail.dispose();} // Existing GLB normal map: avoid unstable derivative-based secondary normals.

  m.needsUpdate=true;
 }
 scene.userData.templeNativeMaterials=[...nativeMaterials].map(m=>m.name);
 scene.userData.templeNativeMaps=[...nativeMaterials].filter(m=>m.map).length;
 // Locate the actual low central pedestal surface in the supplied arena. The central roof and columns are excluded.
 const altarTop=bounds.min.y+size.y*.26;
 const altarAnchor=new T.Object3D();altarAnchor.name='Final copy anchor above central altar';
 altarAnchor.position.set(0,(altarTop-bounds.min.y)*k+.25,0);sanctuary.add(altarAnchor);
 // The HTML panel remains accessible and is projected from this world-space anchor every frame.
 const anchorWorld=V(),projected=V(),rightEdge=V(),leftEdge=V();
 // Rising light streams: only moving, tapered luminous pulses, no static visible tubes.
 const filaments=[];
 const streamVert='varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
 const streamFrag=`varying vec2 vUv;uniform float time,phase,speed,visibility;uniform vec3 tint;
 void main(){float path=vUv.x;float across=abs(vUv.y-.5)*2.;float core=pow(max(0.,1.-across),2.8);float pulse=fract(path-time*speed+phase);float head=exp(-pow((pulse-.78)/.036,2.));float tail=exp(-max(0.,.78-pulse)*8.5)*smoothstep(.08,.78,pulse);float base=.055*core;float a=(base+(head*.78+tail*.16)*core)*visibility;vec3 col=tint*(.45+head*1.55);gl_FragColor=vec4(col,a);}`;
 for(let i=0;i<(mobile()?6:9);i++){
  const pts=[],angle=i*2.399963,rad=11.6+(i%3)*1.45;
  for(let j=0;j<=56;j++){const t=j/56,a=angle+.16*Math.sin(t*2.3+i*.7)+t*.26;const r=rad+Math.sin(t*3.2+i*.6)*.42;pts.push(V(Math.sin(a)*r,.55+t*13.8,Math.cos(a)*r));}
  const curve=new T.CatmullRomCurve3(pts);
  const m=new T.ShaderMaterial({vertexShader:streamVert,fragmentShader:streamFrag,uniforms:{time:{value:0},phase:{value:rnd()},speed:{value:.14+rnd()*.10},visibility:{value:1},tint:{value:new T.Color(i%2===0?0x93dded:0xa952aa)}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
  const o=new T.Mesh(new T.TubeGeometry(curve,96,.018+(i%2)*.006,6,false),m);sanctuary.add(o);filaments.push(o);
 }
 const templeLight=new T.PointLight(0x70caff,82,68,1.2);templeLight.position.set(6,8,-47.5);scene.add(templeLight);
 const templeWarm=new T.PointLight(0xf4d39a,48,60,1.3);templeWarm.position.set(0,4,-41.5);scene.add(templeWarm);
 const templeMagenta=new T.PointLight(0xa952aa,44,54,1.5);templeMagenta.position.set(10,5,-45.5);scene.add(templeMagenta);

 let previousTime=null;
 const finalStyleCache=new Map();function setFinalStyle(node,key,value){if(finalStyleCache.get(key)!==value){node.style.setProperty(key,value);finalStyleCache.set(key,value);}}
 function update({y,time,enter,companies,fragment,contact,what,pointer}){
  const H=innerHeight;
  const assembly=S((y-enter)/(companies-enter)), broken=S((y-fragment)/((contact-fragment)*.67));
  const templeStart=what, templeTravel=S((y-what)/Math.max(1,H*1.38));
  const whatMix=S((y-what+H*.12)/(H*.55)), contactMix=S((y-(contact-H*.24))/(H*.24))*(1-whatMix);
  const finalCopy=typeof document!=='undefined'?document.getElementById('final-copy'):null;
  const textFade=S((templeTravel-.60)/.35);
  // Fade mouse parallax out before Contact; both final chapters are scroll-only.
  const parallax=1-S((y-(contact-H*.35))/(H*.35));const px=(pointer?.x||0)*parallax, py=(pointer?.y||0)*parallax;
  let pos,look;
  if(y<fragment){pos=V(0,.35,T.MathUtils.lerp(17,9.4,assembly));look=V(.3,.65,-9);}
  else if(y<contact){const q=S((y-fragment)/(contact-fragment));pos=V(T.MathUtils.lerp(0,6,q),T.MathUtils.lerp(.35,4.0,q),T.MathUtils.lerp(9.4,-15.4,q));look=V(T.MathUtils.lerp(.3,6,q),T.MathUtils.lerp(.65,1.5,q),T.MathUtils.lerp(-9,-44.5,q));}
  else if(y<what){pos=V(6,4.0,-15.4);look=V(6,1.5,-44.5);}
  else{
   // Video reference: travel into the arena through the open bay, then approach its altar at eye level.
   const approach=S(templeTravel/.55),inside=S((templeTravel-.35)/.65);
   pos=V(6,T.MathUtils.lerp(4.0,-1.60,approach),T.MathUtils.lerp(T.MathUtils.lerp(-15.4,-39.1,approach),-45.4,inside));
   look=V(6,T.MathUtils.lerp(1.5,-1.70,approach),-48.5);
  }
  const dt=previousTime===null?.016:Math.max(.001,Math.min(.08,time-previousTime)); previousTime=time;
  camera.position.copy(pos).add(V(px*.09,py*.06,0));camera.lookAt(look);const aspect=innerWidth/innerHeight,fov=mobile()?T.MathUtils.lerp(70,66,templeTravel):T.MathUtils.lerp(49,65,templeTravel);if(camera.aspect!==aspect||camera.fov!==fov){camera.aspect=aspect;camera.fov=fov;camera.updateProjectionMatrix();}camera.updateMatrixWorld(true);
  if(finalCopy){
   sanctuary.updateMatrixWorld(true);altarAnchor.getWorldPosition(anchorWorld);
   projected.copy(anchorWorld).project(camera);
   const right=V(1,0,0).applyQuaternion(camera.quaternion).multiplyScalar(mobile()?1.35:1.7);
   rightEdge.copy(anchorWorld).add(right).project(camera);leftEdge.copy(anchorWorld).sub(right).project(camera);
   const width=Math.max(1,Math.min(innerWidth*.88,Math.abs(rightEdge.x-leftEdge.x)*innerWidth*.5));
   const inView=projected.z>=-1&&projected.z<=1&&Math.abs(projected.x)<1.2&&Math.abs(projected.y)<1.2;
   const visible=y>=what&&inView?textFade:0;
   setFinalStyle(finalCopy,'--final-reveal',visible.toFixed(4));
   setFinalStyle(finalCopy,'--anchor-x',`${Math.round((projected.x*.5+.5)*innerWidth*4)/4}px`);
   setFinalStyle(finalCopy,'--anchor-y',`${Math.round((.5-projected.y*.5)*innerHeight*4)/4}px`);
   setFinalStyle(finalCopy,'--anchor-width',`${Math.round(width*4)/4}px`);
   if(finalCopy.inert!==(visible<.85))finalCopy.inert=visible<.85;
   scene.userData.finalAnchor=anchorWorld.toArray();scene.userData.finalProjection=projected.toArray();
  }

  if(broken<.999)for(const {o,home,spread,blast,rot,delay,breakDelay} of wallParts){const a=S((assembly-delay)/(1-delay));const b=S((broken-breakDelay)/(1-breakDelay));o.position.copy(home).addScaledVector(spread,1-a).addScaledVector(blast,b);o.rotation.set(rot.x*(1-a+b),rot.y*(1-a+b),rot.z*(1-a+b));}
  wall.visible=y<contact&&broken<.999; platforms.visible=y<contact&&broken<.995; groundMesh.visible=y<contact+H*.28;
  debris.visible=broken>.025&&broken<.995;
  sparkles.visible=debris.visible;
  holoMat.uniforms.time.value=time;if(debris.visible)for(const {o,h,dir,spin,radius} of shards){o.position.copy(h).addScaledVector(dir,broken);o.rotation.set(spin.x*broken+time*.12,spin.y*broken+time*.18,spin.z*broken);o.scale.setScalar(radius*(Math.sin(Math.PI*Math.min(.995,broken))*.9+.12));}
  shock.visible=broken>.03&&broken<.88; shock.scale.setScalar(.45+broken*8.6); shock.material.opacity=Math.sin(Math.PI*broken)*.92;
  sparkles.material.opacity=.10+Math.sin(Math.PI*Math.min(.999,broken))*.52; sparkles.rotation.z=time*.6;
  contactStage.visible=y>=fragment&&y<contact;
  sanctuary.visible=y>=contact-H*.56;
  sanctuary.position.y=-4.9;
  for(const beam of filaments){beam.material.uniforms.time.value=time;beam.material.uniforms.visibility.value=1-S((templeTravel-.3)/.45);}
  scene.userData.assembly=assembly;scene.userData.fragmentation=broken;scene.userData.templeTravel=templeTravel;
  haze.visible=y<what;fogU.time.value=time;fogU.opacity.value=1-whatMix*.72;artU.blend.value=whatMix;artU.aspect.value=camera.aspect;artU.travel.value=assembly+broken;artU.pointer.value.set(px,py);artU.clock.value=time;
  const half=Math.tan(T.MathUtils.degToRad(camera.fov*.5));
  for(const {o,baseScale,u,v,depth,rot,phase,rate} of blocks){
   const x=T.MathUtils.lerp(u,.85,whatMix*.32), yy=v+Math.sin(time*rate+phase)*.012, d=depth+Math.sin((assembly+broken)*4+phase)*.55;
   const local=V((x*2-1)*half*d*camera.aspect,(yy*2-1)*half*d,-d);o.position.copy(camera.localToWorld(local));
   const sc=(1-contactMix*.48)*(1-whatMix*.28)*(mobile()?.62:1);o.scale.copy(baseScale).multiplyScalar(sc);
   o.quaternion.copy(camera.quaternion).multiply(new T.Quaternion().setFromEuler(new T.Euler(rot.x+Math.sin(time*rate+phase)*.06,rot.y+Math.sin(time*rate*.7+phase)*.11,rot.z+Math.cos(time*rate+phase)*.04)));
   o.visible=y<contact&&whatMix<.38&&(u>.82||v>.90||v<.18)&&!(contactMix>.6&&u<.98);
  }
  material.emissiveIntensity=1.65+Math.sin(time*.6)*.19;
  return {scene,cam:camera};
 }
 return {update,scene,camera,blocks,wall,wallParts,art,artU,sanctuary,temple,platforms};
}
