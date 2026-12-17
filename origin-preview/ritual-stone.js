import * as T from '../assets/immersive/vendor/three.module.min.js';
const TAU=Math.PI*2;
function dist(x,y,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],t=T.MathUtils.clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t)}
function ring(r,n=56){return Array.from({length:n+1},(_,i)=>[r*Math.cos(i/n*TAU),r*Math.sin(i/n*TAU)])}
function glyph(i){if(i===0)return [[[0,.30],[-.27,-.22],[.27,-.22],[0,.30]],ring(.35),[[0,-.35],[0,-.46]],[[0,.35],[0,.46]]];if(i===1)return [[[0,.39],[.24,0],[0,-.39],[-.24,0],[0,.39]],[[0,-.25],[0,.25]],[[-.34,0],[.34,0]]];return [[[0,-.35],[0,.35]],[[-.25,.12],[0,.32],[.25,.12]],[[-.24,-.12],[0,.08],[.24,-.12]],[[-.22,-.28],[0,-.1],[.22,-.28]]];}
function gd(x,y,paths){let d=1;for(const p of paths)for(let j=1;j<p.length;j++)d=Math.min(d,dist(x,y,p[j-1],p[j]));return d;}
export async function pillarFactory({tex,wetStone,noise,mobile,yieldFrame=()=>Promise.resolve()}){
 const TA=T.MathUtils;
 const cylinderSeg=mobile()?96:160, heightSeg=mobile()?96:180, W=cylinderSeg+1;
 const baseColor=wetStone.map, baseNormal=wetStone.normalMap, baseRough=wetStone.roughnessMap;
 const pillarColor=await tex('pillar-reference-column.webp',true).catch(()=>null);
 if(pillarColor){pillarColor.wrapS=pillarColor.wrapT=T.RepeatWrapping;pillarColor.repeat.set(1.0,1.0);pillarColor.wrapT=T.ClampToEdgeWrapping;pillarColor.anisotropy=baseColor?.anisotropy||1;}
 const material=new T.MeshStandardMaterial({map:pillarColor||baseColor,normalMap:baseNormal,roughnessMap:baseRough,normalScale:new T.Vector2(.85,.85),roughness:.92,metalness:.06,color:0xb0a9aa,emissive:0x1a0d1d,emissiveIntensity:.0});
 material.onBeforeCompile=s=>{
  s.vertexShader='attribute float carving; varying float vCarving;\n'+s.vertexShader;
  s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCarving=carving;');
  s.fragmentShader='varying float vCarving;\n'+s.fragmentShader;
  s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nfloat glow=smoothstep(.14,.82,vCarving);\ntotalEmissiveRadiance += vec3(.22,.09,.25)*glow*.23;');
 };
 material.customProgramCacheKey=()=> 'pillar-minimal-dark-v4';
 const capMat=wetStone.clone();capMat.color.set(0x5a5256);capMat.roughness=.95;capMat.metalness=.04;
 const ringMat=new T.MeshStandardMaterial({color:0x8f7156,metalness:.72,roughness:.36});
 const faintLight=new T.MeshStandardMaterial({color:0x8a5ca8,emissive:0x8a5ca8,emissiveIntensity:.45,roughness:.45});
 const A=cylinderSeg,H=heightSeg;const positions=[],uv=[],ids=[],carv=[];
 const lineDist=(x,y,ax,ay,bx,by)=>{const dx=bx-ax,dy=by-ay,tt=TA.clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(x-ax-dx*tt,y-ay-dy*tt)};
 const ringDist=(x,y,r)=>Math.abs(Math.hypot(x,y)-r);
 function motifMask(x,y){
  let d=1;
  d=Math.min(d, lineDist(x,y,-.20,.11,0,.28));
  d=Math.min(d, lineDist(x,y,0,.28,.20,.11));
  d=Math.min(d, lineDist(x,y,.20,.11,-.20,.11));
  d=Math.min(d, ringDist(x,y,.29));
  d=Math.min(d, lineDist(x,y,0,-.42,0,.42));
  const star=Math.min(Math.hypot(x-.29,y-.11),Math.hypot(x+.29,y-.11),Math.hypot(x,y+.29),Math.hypot(x,y-.29));
  d=Math.min(d,star);
  return Math.max(0,1-d/.030);
 }
 let slice=performance.now();for(let i=0;i<=H;i++){if(performance.now()-slice>4){await yieldFrame();slice=performance.now();}for(let j=0;j<=A;j++){
  const vv=i/H,uu=j/A,ang=(uu-.5)*TAU,ca=Math.cos(ang),sa=Math.sin(ang);
  const px=(uu-.5),py=(vv-.5);
  const rock=(noise(sa*7+4,ca*7+1,vv*17)-.5)*.040+(noise(sa*19,ca*19,vv*47)-.5)*.012;
  const mainRadius=.40-.010*Math.sin(vv*Math.PI*2);
  const edge=Math.min(vv,1-vv);
  const spiralA=Math.max(0,1-Math.abs(px-(.20-vv*.24))/0.046)*TA.smoothstep(vv,.07,.20)*(1-TA.smoothstep(vv,.63,.92));
  const spiralB=Math.max(0,1-Math.abs(px-(-.18+(vv-.58)*.22))/0.042)*TA.smoothstep(vv,.46,.63)*(1-TA.smoothstep(vv,.88,.98));
  const vertical=Math.max(0,1-Math.abs(px)/0.014)*.42;
  const symbol=motifMask(px*1.05,py*1.08)*TA.smoothstep(vv,.28,.43)*(1-TA.smoothstep(vv,.60,.77));
  const carving=Math.max(symbol,spiralA*.72,spiralB*.64,vertical*.35);
  const topCut=.020*Math.max(0,1-edge/.055);
  const radius=mainRadius+rock-carving*.030-topCut;
  positions.push(sa*radius,vv,ca*radius);
  uv.push(uu,vv);
  carv.push(carving*carving);
  if(i<H&&j<A){const k=i*W+j;ids.push(k,k+1,k+W,k+1,k+W+1,k+W)}
 }}
 await yieldFrame();const shaftGeo=new T.BufferGeometry();shaftGeo.setAttribute('position',new T.Float32BufferAttribute(positions,3));shaftGeo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));shaftGeo.setAttribute('carving',new T.Float32BufferAttribute(carv,1));shaftGeo.setIndex(ids);shaftGeo.computeVertexNormals();
 const stoneCap=new T.CylinderGeometry(.59,.63,.26,14,3,false,-Math.PI,Math.PI*2);const cp=stoneCap.attributes.position;for(let i=0;i<cp.count;i++){const x=cp.getX(i),y=cp.getY(i),z=cp.getZ(i),d=(noise(x*14+2,y*14,z*13)-.5)*.055;cp.setXYZ(i,x*(1+d),y+d,z*(1+d));}stoneCap.computeVertexNormals();
 const baseGeo=new T.CylinderGeometry(.58,.65,.30,14,3,false,-Math.PI,Math.PI*2);const bp=baseGeo.attributes.position;for(let i=0;i<bp.count;i++){const x=bp.getX(i),y=bp.getY(i),z=bp.getZ(i),d=(noise(x*11+5,y*11,z*10)-.5)*.05;bp.setXYZ(i,x*(1+d),y+d*.8,z*(1+d));}baseGeo.computeVertexNormals();
 const bandGeo=new T.CylinderGeometry(.435,.435,.048,48);const lightBandGeo=new T.CylinderGeometry(.437,.437,.012,48);
 return function makeColumn(x,z,h){const root=new T.Group();root.position.set(x,0,z);root.rotation.y=Math.atan2(-x,18.5-z)*.45;root.name='Dark carved column';
  function mesh(geo,mat,y){const m=new T.Mesh(geo,mat);m.position.y=y;m.receiveShadow=true;m.castShadow=!mobile();root.add(m);return m}
  mesh(baseGeo,capMat,.18);
  const plinth=mesh(baseGeo,capMat,.34);plinth.scale.set(.90,.54,.90);
  const shaft=mesh(shaftGeo,material,.46);shaft.scale.y=h-.24;
  mesh(bandGeo,ringMat,.48);mesh(lightBandGeo,faintLight,.505);
  mesh(bandGeo,ringMat,h+.19);mesh(lightBandGeo,faintLight,h+.215);
  const crown=mesh(stoneCap,capMat,h+.38);crown.scale.set(1.02,.96,1.02);
  const top=mesh(stoneCap,capMat,h+.58);top.scale.set(1.06,.44,1.06);
  return root;
 };
}

export function addRuneStones({scene,terrain,wetStone,noise,mobile,rand}){
 const mats=new T.MeshStandardMaterial({map:wetStone.map,normalMap:wetStone.normalMap,normalScale:new T.Vector2(.63,.63),roughness:.88,metalness:.06,color:0xb2a8bf,vertexColors:true});
 mats.onBeforeCompile=s=>{s.vertexShader='attribute float carving; varying float vCarving;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCarving=carving;');s.fragmentShader='varying float vCarving;\n'+s.fragmentShader;s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(.31,.07,.48) * vCarving * .55;');};mats.customProgramCacheKey=()=> 'rune-edge-v2';
 const geos=[];for(let k=0;k<3;k++){
  const g=new T.BoxGeometry(.83,.66,.47,mobile()?24:46,mobile()?24:42,4),p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,cs=[],carving=[],paths=glyph(k),base=new T.Color(0xbcb1be),dark=new T.Color(0x6d456b),c=new T.Color();
  for(let i=0;i<p.count;i++){
   let x=p.getX(i),y=p.getY(i),z=p.getZ(i),f=Math.abs(z-.235)<.0001,d=f?gd(x/.83,y/.66,paths):1,cut=Math.max(0,1-d/.042),inner=Math.max(0,1-d/.024);const rough=(noise(x*12+k*3,y*12,z*14)-.5)*.04;
   const bevel=.09*Math.max(0,Math.abs(x)/.415+Math.abs(y)/.33-1.35);p.setXYZ(i,x*(1-.12*Math.abs(y)/.33)+rough,y+rough*.6,z+rough*.55-(f?cut*cut*.060+bevel:0));u.setXY(i,x*.85+z*.4,y*.85+z*.2);c.copy(base).lerp(dark,cut*.8);cs.push(c.r,c.g,c.b);carving.push(inner*inner);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(cs,3));g.setAttribute('carving',new T.Float32BufferAttribute(carving,1));g.computeVertexNormals();geos.push(g);
 }
 for(let j=0;j<7;j++)for(const s of [-1,1]){
  const z=15.4-j*2.55,y=-1.38+Math.min(17.4-z,15)*.092,x=terrain.centre(z)+s*(terrain.width(z)-.12);const m=new T.Mesh(geos[j%3],mats);m.position.set(x,y+.27,z);m.rotation.set(-.09,s*-.25+(rand()-.5)*.12,s*.08);m.scale.set(.85+rand()*.22,.75+rand()*.26,.82+rand()*.25);m.castShadow=!mobile();m.receiveShadow=true;scene.add(m);
 }
}
