import * as T from '../assets/immersive/vendor/three.module.min.js';
import {mergeGeometries} from '../assets/immersive/vendor/utils/BufferGeometryUtils.js';

export async function makeTerrain({scene,scans,smallScans=scans,models,stone,wetStone,mossMat,paving,masonry,bronze,cyan,purple,gold,noise,fb,rand,X,Z,mobile}){
 // V55: cooperative startup slices; preserve the deterministic generation order.
 let sliceStart=performance.now();const shouldYield=()=>performance.now()-sliceStart>5;const yieldSlice=async()=>{if(window.brandIntro&&window.brandIntro.phase!=='done'&&!document.hidden)await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));else if(globalThis.scheduler?.yield)await scheduler.yield();else await new Promise(r=>setTimeout(r,0));sliceStart=performance.now();};
 const low=mobile(),mix=T.MathUtils.lerp,clamp=T.MathUtils.clamp,TAU=Math.PI*2;
 let seed=618731;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const centre=z=>{const u=clamp((17.4-z)/19.8,0,1);return mix(-.12,X,u*u*(3-2*u));};
 const width=z=>2.74+.50*clamp((z+2)/19,0,1);
 const mesh=(parent,geo,mat,x=0,y=0,z=0)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.receiveShadow=true;parent.add(m);return m;};
 const d=new T.Object3D();const cliff=wetStone.clone();cliff.color.set(0xa8a2ae);cliff.roughness=.83;cliff.vertexColors=true;
 const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
 // Silhouette of every landform. landform() builds from it and the platform clips its flagstones with it.
 function radial(a,t,s){
  const ca=Math.cos(a),sa=Math.sin(a);
  const profile=Math.max(.015,Math.pow(1-t,.77)*(1-.30*Math.sin(t*Math.PI)+.04*Math.sin(t*23)));
  const n=fb(ca*6+s,sa*6,t*8),n2=noise(ca*22+s,sa*22,t*25);
  const ribs=.12*Math.sin(a*13+1.1*Math.sin(t*9+s))+.065*Math.sin(a*24-t*6)+.06*Math.sin(a*7+s);
  return {r:profile*(1+.11*Math.sin(a*3+s)+ribs+(n-.5)*.43+(n2-.5)*.13),n,n2};
 }
 const soilY=(x,z,f,s,lift)=>-.025+lift*(1-Math.pow(f,2.4))+(fb(x*.55+s,z*.55,s*.3)-.5)*.075*(1-Math.pow(f,5))-.018*smooth(.7,1,f);
 // Normalised distance of a point to a landform's rim (1 = exactly on the lip). Used to clip the flagstones.
 const edgeQ=(cx,cz,rx,rz,s,px,pz)=>{const dx=(px-cx)/rx,dz=(pz-cz)/rz,{r,n}=radial(Math.atan2(dz,dx),0,s);return Math.hypot(dx,dz)/(r*(1-.055*(.7+.6*n)));};
 // Rounded, mossy lip + real soil relief on top (concentric rings instead of a flat fan),
 // arc-length UVs, welded seam normals and baked AO / moss in the vertex colours.
 async function landform(rx,rz,depth,s,opt={}){
  const lift=opt.lift||0,K=low?5:opt.distant?7:9,A=low?72:opt.distant?88:112,R=low?36:opt.distant?44:60,W=A+1,p=[],uv=[],idx=[],meta=[];
  const rep=Math.max(3,Math.round(TAU*Math.sqrt((rx*rx+rz*rz)/2)*.8*.55)); // ~1.8 world units per texture repeat
  for(let j=0;j<=R;j++){
   if(j%4===0&&shouldYield())await yieldSlice();
   const t=j/R;
   for(let i=0;i<=A;i++){
    const a=i/A*TAU,{r:r0,n,n2}=radial(a,t,s),sh=1-smooth(0,.05,t),r=r0*(1-.055*sh*sh*(.7+.6*n));
    const x=Math.cos(a)*rx*r,z=Math.sin(a)*rz*r,y=-t*depth+(n-.5)*.55*Math.sin(Math.PI*t);
    p.push(x,y,z);uv.push(i/A*rep,t*depth*.55);meta.push(t,n,n2,0);
    if(j<R&&i<A){const k=j*W+i;idx.push(k,k+1,k+W,k+1,k+W+1,k+W);}
   }
  }
  const base=p.length/3,ring=m=>m>=K?0:base+(m-1)*W;
  for(let m=1;m<K;m++){const f=m/K;
   for(let i=0;i<=A;i++){
    const x=p[i*3]*f,z=p[i*3+2]*f;
    const y=soilY(x,z,f,s,lift);
    p.push(x,y,z);uv.push(x*.42,z*.42);meta.push(0,fb(x*.9+s,z*.9,2.2),noise(x*6,z*6,s),f);
   }
  }
  for(let m=1;m<K;m++){const O=ring(m+1),I=ring(m);for(let i=0;i<A;i++){idx.push(O+i,I+i,I+i+1,O+i,I+i+1,O+i+1);}}
  const top=p.length/3;p.push(0,soilY(0,0,0,s,lift),0);uv.push(0,0);meta.push(0,.5,.5,0);
  const bottom=p.length/3;p.push(0,-depth-.01,0);uv.push(.5,.5);meta.push(1,.3,.5,0);
  for(let i=0;i<A;i++){idx.push(top,ring(1)+i+1,ring(1)+i);idx.push(bottom,R*W+i,R*W+i+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  // Rings are closed with duplicated vertices (i=0 / i=A): weld their normals so no crease runs down the island.
  const nm=g.attributes.normal,weld=o=>{const x=nm.getX(o)+nm.getX(o+A),y=nm.getY(o)+nm.getY(o+A),z=nm.getZ(o)+nm.getZ(o+A),l=Math.hypot(x,y,z)||1;nm.setXYZ(o,x/l,y/l,z/l);nm.setXYZ(o+A,x/l,y/l,z/l);};
  for(let j=0;j<=R;j++)weld(j*W);for(let m=1;m<K;m++)weld(ring(m));
  const col=new Float32Array((top+2)*3),vc=new T.Color();
  for(let v=0;v<top+2;v++){
   if(v%256===0&&shouldYield())await yieldSlice();
   const t=meta[v*4],n=meta[v*4+1],n2=meta[v*4+2],f=meta[v*4+3],ny=nm.getY(v),x=p[v*3],y=p[v*3+1],z=p[v*3+2];
   let c=(.66+.26*n+.08*Math.max(0,n2-.5))*((opt.island?.74:.50)+(opt.island?.26:.50)*Math.pow(1-t,.5));          // AO: darker towards the base
   const ledge=smooth(.30,.85,ny),mossN=smooth(.42,.78,fb(x*.8+s,y*.8,z*.8));
   let moss=ledge*mossN*(1-smooth(.12,.5,t))*.75+(1-smooth(0,.04,t))*.35*mossN;   // moss on upper ledges and along the lip
   if(f>0)moss=Math.max(moss,smooth(.45,1,f)*(.30+.70*mossN));                    // top: moss grows in from the rim
   const soil=f>0?1-smooth(.35,.95,f)*.7:0;                                       // top: dark soil in the middle
   vc.setRGB(c,c*.96,c*.97);
   if(moss>0)vc.lerp(new T.Color(c*.50,c*.68,c*.46),clamp(moss,0,.8));
   if(soil>0)vc.lerp(new T.Color(.30,.26,.26),soil*.55);
   col[v*3]=vc.r;col[v*3+1]=vc.g;col[v*3+2]=vc.b;
  }
  g.setAttribute('color',new T.BufferAttribute(col,3));return g;
 }
 // Independent generator for the extra realism pass: the original rng() sequence (and therefore the
 // original layout of every rock, moss patch and island) is left exactly as it was.
 let jseed=90210;const jr=()=>{jseed=(Math.imul(jseed,1664525)+1013904223)>>>0;return jseed/4294967296;};
 // Embed real boulder scans into the continuous cliff. All placements have their top below the walk.
 // Each instance gets a random tilt and a slight size variation so the two scans never read as a fence.
 function boulders(parent,entries,mat=wetStone,tilt=.22,cr=rng,detail=false){
  for(let k=0;k<2;k++){const subset=entries.filter((_,i)=>i%2===k);if(!subset.length)continue;const im=new T.InstancedMesh((detail?smallScans:scans)[k],mat,subset.length);im.name='Embedded scanned rock';
   subset.forEach((e,i)=>{const v=.88+.26*jr();d.position.set(e.x,e.y,e.z);d.scale.set(e.w*v,e.h*(.92+.16*jr()),e.d*(.9+.2*jr()));d.rotation.set((jr()-.5)*tilt*2,(e.a||0)+(jr()-.5)*.5,(jr()-.5)*tilt*2);d.updateMatrix();im.setMatrixAt(i,d.matrix);im.setColorAt(i,new T.Color().setScalar(.76+cr()*.24));});im.receiveShadow=true;im.castShadow=!low&&!detail;parent.add(im);}
 }
 function rim(parent,rx,rz,depth,n){const entries=[];for(let i=0;i<n;i++){
  const a=i/n*TAU+.10*(rng()-.5),ca=Math.cos(a),sa=Math.sin(a),h=.65+rng()*1.1;
  entries.push({x:ca*rx*.88,y:-h-.04,z:sa*rz*.87,w:1.1+rng()*.9,h,d:.9+rng()*.65,a:a+1.57});
  if(i%2===0)entries.push({x:ca*rx*.66,y:-depth*.39-1.4,z:sa*rz*.66,w:1.1+rng()*.85,h:1.8+rng()*1.5,d:1.1+rng()*.55,a:a});
 }boulders(parent,entries);}
 const main=new T.Group();main.name='Sanctuary island';main.position.set(X,-.30,Z-1.5);scene.add(main);
 const MAIN={rx:6.75,rz:6.25,s:3.1,lift:.16,depth:10.9}; // widened to keep the colonnade visually anchored to the main landmass
 // Procedural shell: arc-length UVs, welded normals, baked AO / moss, rounded lip and a real soil bed on top.
 mesh(main,await landform(MAIN.rx,MAIN.rz,MAIN.depth,MAIN.s,{lift:MAIN.lift}),cliff).castShadow=!low;
 // The upper rock models used to keep their own (beige / pink) materials, which clashed with the dark cliff.
 // With UNIFY_ROCK_MATERIAL they share the cliff rock material, get world-scale box-projected UVs (no stretching
 // from the non-uniform fit) and baked vertex AO. Set it to false to keep the textures shipped inside the models.
 const UNIFY_ROCK_MATERIAL=true;
 const rockMat=wetStone.clone();rockMat.color.set(0xa59fad);rockMat.roughness=.8;rockMat.vertexColors=true;
 async function unifyRock(o,sx,sy,sz,bounds,height){
  const g=o.geometry.clone(),pos=g.attributes.position;if(!pos)return;if(!g.attributes.normal)g.computeVertexNormals();
  const nrm=g.attributes.normal,uv=new Float32Array(pos.count*2),col=new Float32Array(pos.count*3),v=new T.Vector3(),nv=new T.Vector3(),tint=new T.Color();
  for(let i=0;i<pos.count;i++){
   if(i%256===0&&shouldYield())await yieldSlice();
   v.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);nv.fromBufferAttribute(nrm,i).transformDirection(o.matrixWorld);
   const x=v.x*sx,y=v.y*sy,z=v.z*sz,ax=Math.abs(nv.x)/sx,ay=Math.abs(nv.y)/sy,az=Math.abs(nv.z)/sz;
   if(ay>=ax&&ay>=az){uv[i*2]=x*.55;uv[i*2+1]=z*.55;}else if(ax>=az){uv[i*2]=z*.55;uv[i*2+1]=y*.55;}else{uv[i*2]=x*.55;uv[i*2+1]=y*.55;}
   const t=clamp((v.y-bounds.min.y)/(height||1),0,1),n=fb(x*1.3+3,y*1.3,z*1.3);
   const c=(.55+.45*Math.pow(t,.6))*(.80+.32*n),moss=smooth(.55,.9,nv.y)*smooth(.45,.75,fb(x*.9,y*.9+5,z*.9));
   tint.setRGB(c,c*.96,c*.97).lerp(new T.Color(c*.5,c*.68,c*.45),moss*.6);col[i*3]=tint.r;col[i*3+1]=tint.g;col[i*3+2]=tint.b;
  }
  g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('color',new T.BufferAttribute(col,3));o.geometry=g;o.material=rockMat;
 }
 async function fitUpper(asset,x,z,w,h,dep,angle,top){
  const model=asset.scene.clone(true);model.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
  if(Math.min(size.x,size.y,size.z)<.001)return;
  const sx=w/size.x,sy=h/size.y,sz=dep/size.z;
  const meshes=[];model.traverse(o=>{if(o.isMesh)meshes.push(o);});for(const o of meshes){o.receiveShadow=true;o.castShadow=!low;if(UNIFY_ROCK_MATERIAL)await unifyRock(o,sx,sy,sz,bounds,size.y);}
  const wrapper=new T.Group();model.position.sub(center);wrapper.add(model);wrapper.scale.set(sx,sy,sz);wrapper.rotation.y=angle;wrapper.position.set(x,top-h*.5,z);
  main.add(wrapper);return wrapper;
 }
 // Upper ledge is covered by full photogrammetric rock forms, not a flat procedural shelf.
 // A locally supplied Rocky Coastal Cliff GLB takes precedence; the bundled CC0 scans are a provisional fallback.
 if(models?.[2]){await fitUpper(models[2],0,0,14.0,3.7,12.0,0,.27);}
 else if(models?.length>=2){
  const placements=[[-5.9,2.85,3.1,2.75,2.7],[-6.0,-.1,3.5,3.05,2.6],[-5.7,-3.1,3.6,2.65,2.5],[5.9,2.85,3.25,2.9,2.7],[6.0,-.1,3.5,2.65,2.65],[5.7,-3.1,3.4,2.8,2.65],[-4.0,4.7,3.25,2.45,2.5],[4.0,4.7,3.25,2.65,2.5],[-3.9,-5.0,3.5,2.6,2.5],[3.9,-5.0,3.45,2.85,2.5],[0,-5.15,4.1,2.45,2.65]];
  for(const [i,[x,z,w,h,dep]] of placements.entries())await fitUpper(models[i%2],x,z,w,h,dep,Math.atan2(x,z)+.12*Math.sin(i*2.1),.21+.08*Math.sin(i*1.7));
 }
 // V29: large irregular scanned boulders embedded below the front and side lip.
 // Independent layout: keep the stair opening, runes, water and columns unchanged.
 if(models?.length>=2){
  const ledges=[[-4.9,3.9,3.2,3.15,3.0],[-3.25,4.85,3.05,2.8,2.6],[3.3,4.65,3.15,2.9,2.85],[4.95,3.55,3.25,3.15,3.0],[-5.45,1.65,3.15,3.4,3.25],[5.5,1.4,3.25,3.3,3.0],[-4.65,3.15,3.1,3.6,2.9],[4.7,3.05,3.1,3.65,2.9]];
  for(const [i,[x,z,w,h,dep]] of ledges.entries()){const g=await fitUpper(models[i%2],x,z,w,h,dep,Math.atan2(x,z)+.21*Math.sin(i*1.7),i<6?-.13:-1.65);if(g)g.name='Hero embedded coastal rock '+(i+1);}
 }
 // Embedded vertical boulders fill the lower cliff, away from the upper deck.
 const lower=[];for(let i=0;i<(low?12:22);i++){const a=i/(low?12:22)*TAU,h=2.2+rng()*2.0;lower.push({x:Math.cos(a)*4.4,y:-h-1.9,z:Math.sin(a)*3.9,w:2.1+rng(),h,d:1.8+rng(),a});}boulders(main,lower);
 // Actual contiguous causeway: irregular rock foundation and distinct load-bearing stair blocks.
 const bridge=new T.Group();bridge.name='Rock causeway';scene.add(bridge);
 const bridgeCliff=wetStone.clone();bridgeCliff.vertexColors=true;bridgeCliff.color.set(0x7e7680);bridgeCliff.roughness=.74;bridgeCliff.metalness=.04;
 for(let j=0;j<9;j++){const z=16.1-j*2.18,y=-1.38+Math.min(j*2.18,15)*.092;mesh(bridge,await landform(width(z)*.76,1.48,1.8+.3*Math.sin(j*1.8),8+j),bridgeCliff,centre(z),y-.39,z);}
 // The gold and violet motifs are physically recessed in the tessellated top of each flagstone.
 // Their glow is a vertex attribute on the same stone mesh, never a decal or floating line.
 const stairMat=paving.clone();stairMat.vertexColors=true;stairMat.onBeforeCompile=s=>{
  s.vertexShader='attribute vec3 grooveLight; varying vec3 vGrooveLight;\n'+s.vertexShader;
  s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGrooveLight=grooveLight;');
  s.fragmentShader='varying vec3 vGrooveLight;\n'+s.fragmentShader;
  s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance += vGrooveLight;');
 };stairMat.customProgramCacheKey=()=> 'ancient-stairs-v1';
 function distance(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1];const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz);}
 function lineDistance(x,z,paths){let d=1e5;for(const p of paths)for(let i=1;i<p.length;i++)d=Math.min(d,distance(x,z,p[i-1],p[i]));return d;}
 function glyph(row){const r=.34,top=.59;switch(row%4){
  case 0:return [[[0,-top],[0,-r]],[[0,-r],[r,0],[0,r],[-r,0],[0,-r]],[[0,r],[0,top]],[[0,-.14],[.14,0],[0,.14],[-.14,0],[0,-.14]]];
  case 1:return [[[0,-top],[0,top]],[[-r,-.10],[0,-.37],[r,-.10]],[[-r,.17],[0,-.10],[r,.17]]];
  case 2:return [[[0,-top],[0,-.36]],[[0,-.36],[-r,.23],[r,.23],[0,-.36]],[[0,.23],[0,top]],[[0,-.13],[-.13,.1],[.13,.1],[0,-.13]]];
  default:return [[[0,-top],[0,top]],[[-r,-.24],[0,0],[r,-.24]],[[-r,.24],[0,0],[r,.24]]];}}
 const blocks=[];
 // pf (platform flagstones only): per-stone settling, tilt, yaw, dished wear, broken corner, real cracks,
 // clipping against the island rim and moss / grime in the joints. The staircase calls await slab() without pf and is unchanged.
 async function slab(cx,y,cz,w,dep,thick,row,k,carve,pf){
  const detail=carve||(row<14&&(k===-1||(k===1&&row%3===0))),mid=!!pf&&!detail;const segments=carve?(low?52:82):detail?(low?29:48):mid?(low?12:26):(low?8:15),depthSeg=carve?(low?40:62):detail?(low?22:35):mid?(low?9:22):(low?6:10);
  const g=new T.BoxGeometry(w,thick,dep,segments,3,depthSeg),p=g.attributes.position,uv=g.attributes.uv,n=g.attributes.normal,col=[],em=[];
  const s=row*7.17+k*2.37,paths=carve?glyph(row):[],cracks=[];
  if(carve&&k===0){cracks.push([[-w*.48,.18],[-w*.30,.13],[-w*.18,.26],[-w*.03,.14]], [[-w*.3,.13],[-w*.24,-.10],[-w*.31,-.31]]);}
  if(!carve&&row<14&&k===-1){cracks.push([[-w*.47,-.15],[-w*.25,.01],[-w*.18,.23],[w*.13,.33],[w*.27,.49]]);}
  if(!carve&&row<14&&k===1&&row%3===0){cracks.push([[w*.45,-.30],[w*.20,-.23],[w*.03,.07],[-w*.27,.19]]);}
  if(pf&&pf.crack)cracks.push(pf.crack);
  const yc=pf?Math.cos(pf.yaw):1,ys=pf?Math.sin(pf.yaw):0,rg=pf?1.35:1;
  for(let i=0;i<p.count;i++){
   if(i%128===0&&shouldYield())await yieldSlice();
   const x=p.getX(i),z=p.getZ(i),yy=p.getY(i),top=n.getY(i)>.9;
   const rough=((fb(x*4+s,z*4+s,yy*4)-.5)*.085+(noise(x*14+s,z*14,yy*14)-.5)*.022)*rg;
   const edge=Math.max(Math.abs(x)/(w*.5),Math.abs(z)/(dep*.5));
   const chip=Math.pow(Math.max(0,edge-.78)/.22,2)*(.045+.075*fb(x*6+s,z*6,3))*(pf?1.5:1);
   let u=x+(fb(x*3+s,z*3,1)-.5)*.105*edge,z2=z+(fb(x*3,z*3+s,2)-.5)*.115*edge;
   let rune=top&&carve?lineDistance(x,z,paths):1,crack=top?lineDistance(x,z,cracks):1;
   const rcut=Math.max(0,1-rune/.066),ccut=Math.max(0,1-crack/.049),cut=Math.max(rcut*rcut*.078,ccut*ccut*.054);
   const topEdge=yy>0?chip*(yy/(thick*.5))*.9:0;
   let px=cx+u,py=y-thick*.5+yy+rough-topEdge-(top?cut:0),pz=cz+z2,rimE=0;
   if(pf){
    px=cx+u*yc-z2*ys;pz=cz+u*ys+z2*yc;
    py+=pf.dy+pf.tx*x+pf.tz*z;
    if(yy>0)py-=.024*(1-Math.min(1,edge*edge))*(yy/(thick*.5))*(.6+.8*fb(x*1.6+s,z*1.6,4)); // footfall dish
    if(pf.brk){const bd=x*pf.brk[0]/(w*.5)+z*pf.brk[1]/(dep*.5)-(1.5-.42*fb(x*5+s,z*5,7));if(bd>0&&yy>-thick*.25)py-=Math.min(thick*.8,bd*thick*3.4);}
    if(pf.clip){const c=pf.clip(px,pz);px=c[0];pz=c[1];rimE=c[2];py-=.07*rimE*(yy>0?1:.4);}
   }
   p.setXYZ(i,px,py,pz);
   // Project each face separately to preserve rock scale on the risers.
   uv.setXY(i,n.getX(i)!==0?(cz+z)*.54:(cx+x)*.54,n.getY(i)!==0?(cz+z)*.54:(yy+y)*.54);
   let tone=(.80+.24*fb(x*2+s,z*2,s))*(1-.50*Math.max(rcut,ccut));
   let cr=tone,cg=tone*.95,cb=tone*.96;
   if(pf){
    const grime=smooth(.5,1,fb(x*3.2+s,z*3.2,9)),joint=smooth(.84,1,edge),mossAmt=clamp((joint*(.18+.82*grime)+rimE*.8)*(.55+.45*fb(x*6+s,z*6,11)),0,.85);
    tone*=1-.22*grime;if(!top&&yy<thick*.15)tone*=.60;if(top&&edge>.97)tone*=.8;
    cr=tone;cg=tone*.95;cb=tone*.96;cr+=(tone*.50-cr)*mossAmt*.75;cg+=(tone*.74-cg)*mossAmt*.75;cb+=(tone*.40-cb)*mossAmt*.75;
   }
   col.push(cr,cg,cb);
   const ri=top?Math.pow(Math.max(0,1-rune/.037),.8):0,ci=(top?Math.pow(Math.max(0,1-crack/.029),1.1):0)*(pf?pf.glow:1);
   const warm=[1.5,.60,.12],violet=[.82,.035,1.15],blue=[.035,.46,1.05],rgb=k===1?blue:violet;
   em.push(warm[0]*ri+rgb[0]*ci,warm[1]*ri+rgb[1]*ci,warm[2]*ri+rgb[2]*ci);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('grooveLight',new T.Float32BufferAttribute(em,3));g.computeVertexNormals();g.clearGroups();blocks.push(g);
 }
 for(let j=0;j<14;j++){
  const z=16.9-j*1.40,y=-1.38+Math.min(j*1.4,15)*.092,ctr=centre(z),ww=width(z);
  // Wider, thicker natural steps with a single engraved central stone.
  await slab(ctr,y,z,1.45,1.29,.35,j,0,true);
  for(const k of [-1,1]){const sideW=ww-.75,xx=ctr+k*(.76+sideW*.5);await slab(xx,y+(rng()-.5)*.035,z+(rng()-.5)*.05,sideW-.065,1.27+rng()*.07,.38+rng()*.07,j,k,false);}
 }
 // ---- Platform after the stairs -------------------------------------------------------------------
 // Deterministic hash (does not touch rng(), so nothing else in the scene moves).
 const h01=(a,b,c)=>{let h=Math.imul(a|0,374761393)^Math.imul(b|0,668265263)^Math.imul(c|0,1274126177);h=Math.imul(h^(h>>>13),1103515245);return((h^(h>>>16))>>>0)/4294967296;};
 const FAR={cx:X,cz:-16.6,rx:6.25,rz:6.5,s:47,lift:.12,depth:7.3};
 const qMain=(px,pz)=>edgeQ(X,Z-1.5,MAIN.rx,MAIN.rz,MAIN.s,px,pz),qFar=(px,pz)=>edgeQ(FAR.cx,FAR.cz,FAR.rx,FAR.rz,FAR.s,px,pz);
 // Pull any flagstone vertex that sticks out beyond the rim of both islands back onto a ragged, crumbling edge.
 const clipOut=[0,0,0];
 function clipPt(px,pz){
  const a=qMain(px,pz),b=qFar(px,pz),useMain=a<=b,q=useMain?a:b,cx=useMain?X:FAR.cx,cz=useMain?Z-1.5:FAR.cz;
  const lim=.945-.045*fb(px*1.7+3,pz*1.7,5);let f=1,e=smooth(.80,lim,q);
  if(q>lim){f=lim/q;e=1;}
  clipOut[0]=cx+(px-cx)*f;clipOut[1]=cz+(pz-cz)*f;clipOut[2]=e;return clipOut;
 }
 async function platformSlab(xx,z,pw,pd,pitchX,pitchZ,row,k,j,salt){
  if(Math.min(qMain(xx,z),qFar(xx,z))>1.02)return;
  const r=n=>h01(j+salt,k,n),w=pitchX-(.06+.10*r(1)),dep=pitchZ-(.06+.11*r(2)),thick=.25+.10*r(3);
  const crack=r(10)>.56?[[-w*.46,(r(11)-.5)*dep*.8],[-w*.16,(r(12)-.5)*dep*.55],[w*.13,(r(13)-.5)*dep*.7],[w*.46,(r(14)-.5)*dep*.8]]:null;
  await slab(xx+(r(4)-.5)*.07,.02,z+(r(5)-.5)*.06,Math.min(w,pw),Math.min(dep,pd),thick,row,k,false,{
   dy:(r(6)-.62)*.07,tx:(r(7)-.5)*.034,tz:(r(8)-.5)*.034,yaw:(r(15)-.5)*.045,
   brk:r(9)>.74?[r(16)>.5?1:-1,r(17)>.5?1:-1]:null,crack,glow:.16,clip:clipPt});
 }
 for(let j=0;j<7;j++)for(let k=0;k<7;k++)await platformSlab(X+(k-3)*1.72,-2.85-j*1.43,1.63,1.34,1.72,1.43,20+j,k,j,0);
 for(let j=0;j<7;j++)for(let k=0;k<5;k++)await platformSlab(X+(k-2)*1.35,-12.8-j*1.1,1.29,1.03,1.35,1.1,40+j,k,j,100);
 if(shouldYield())await yieldSlice();const combined=mergeGeometries(blocks,false);if(!combined)throw Error('Stair geometry merge failed');blocks.forEach(g=>g.dispose());const flags=mesh(scene,combined,stairMat);flags.name='Recessed ancient stairway';flags.castShadow=!low;
 // Moss and lichen are embedded as low-relief scanned patches. No side rune blocks.
 // Platform patches now sit on the real soil height instead of floating at a fixed y.
 const patches=[];for(let i=0;i<132;i++){const side=i%2?1:-1,j=Math.floor(i/8)%14,z=16.9-j*1.4+(rng()-.5)*1.12;patches.push({x:centre(z)+side*(width(z)-.18-rng()*.34),y:-1.38+Math.min(j*1.4,15)*.092-.025,z,w:.30+rng()*.48,h:.025+rng()*.035,d:.27+rng()*.50,a:rng()*TAU});}
 for(let i=0;i<56;i++){const a=rng()*TAU,r=4.8+rng()*1.1,px=X+Math.cos(a)*r,pz=Z-1.5+Math.sin(a)*r*.83;patches.push({x:px,y:-.30+soilY(px-X,pz-(Z-1.5),Math.min(1,qMain(px,pz)),MAIN.s,MAIN.lift)+.02,z:pz,w:.43+rng()*.55,h:.06+rng()*.06,d:.4+rng()*.56,a:rng()*TAU});}
 boulders(scene,patches,mossMat,.22,rng,true);
 // Gravel, pebbles and rubble: in the joints, on the stones and around the broken corners (instanced, shares the scans).
 {const peb=[],want=low?48:130;
  for(let tries=0;tries<want*6&&peb.length<want;tries++){
   const onMain=jr()<.7,px=onMain?X+(jr()-.5)*11.8:X+(jr()-.5)*7.4,pz=onMain?-2.3-jr()*10:-12.4-jr()*7.4,qm=qMain(px,pz),qf=qFar(px,pz),q=Math.min(qm,qf);
   if(q>.97)continue;
   const sc=.028+Math.pow(jr(),2.6)*.105,onStone=jr()<.45,soil=qm<=qf?-.30+soilY(px-X,pz-(Z-1.5),Math.min(1,qm),MAIN.s,MAIN.lift):-.28+soilY(px-FAR.cx,pz-FAR.cz,Math.min(1,qf),FAR.s,FAR.lift);
   peb.push({x:px,y:onStone?.13+sc*.12:soil+sc*.18,z:pz,w:sc*(1+jr()*.9),h:sc*(.55+jr()*.5),d:sc*(1+jr()*.9),a:jr()*TAU});}
  boulders(scene,peb,wetStone,.55,jr,true);}
 // Stones that break the otherwise perfect outline of the lip (skipping the stair mouth and the overlap between the islands).
 function lipStones(g,rx,rz,s,lift,n,skipA){
  const e=[],ang=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
  for(let i=0;i<n;i++){const a=i/n*TAU+(jr()-.5)*.2;if(skipA.some(([c,wd])=>ang(a,c)<wd))continue;
   const q=.92+.05*jr(),{r,n:nn}=radial(a,0,s),re=r*(1-.055*(.7+.6*nn)),lx=Math.cos(a)*rx*re*q,lz=Math.sin(a)*rz*re*q,sc=.14+Math.pow(jr(),2)*.34;
   e.push({x:lx,y:soilY(lx,lz,q,s,lift)+sc*.14,z:lz,w:sc*(1.1+jr()*.7),h:sc*(.55+jr()*.45),d:sc*(.9+jr()*.7),a:jr()*TAU});}
  boulders(g,e,wetStone,.38,jr,true);
 }
 lipStones(main,MAIN.rx,MAIN.rz,MAIN.s,MAIN.lift,low?30:62,[[Math.PI/2,.5],[-Math.PI/2,1.0]]);
 // Roots and mineral tendrils hanging from the underside: breaks the clean silhouette against the sky.
 const rootMat=new T.MeshStandardMaterial({color:0x2a2127,roughness:.95,metalness:0});
 function roots(g,rx,rz,s,depth,n,len,skip=null){
  const geos=[];
  for(let i=0,tries=0;i<n&&tries<n*4;tries++){
   const a=jr()*TAU;if(skip&&Math.abs(Math.atan2(Math.sin(a-skip[0]),Math.cos(a-skip[0])))<skip[1])continue;i++;
   const t0=.02+.05*jr(),{r}=radial(a,t0,s),ca=Math.cos(a),sa=Math.sin(a),out=.35+.55*jr();
   const x0=ca*(rx*r+out),z0=sa*(rz*r+out),y0=-.15-1.6*jr()-(fb(ca*6+s,sa*6,t0*8)-.5)*.55*Math.sin(Math.PI*t0);
   const L=len*(.45+.8*jr()),sway=(jr()-.5)*1.4,pts=[];
   for(let m=0;m<=6;m++){const u=m/6;pts.push(new T.Vector3(x0+ca*.5*Math.sin(u*Math.PI*.7)+(jr()-.5)*.22+sway*u*u*.5,y0-u*L,z0+sa*.5*Math.sin(u*Math.PI*.7)+(jr()-.5)*.22+sway*u*u*.3));}
   const curve=new T.CatmullRomCurve3(pts),TS=16,RS=5,rad=.08+.12*jr(),geo=new T.TubeGeometry(curve,TS,rad,RS,false),pos=geo.attributes.position,c=new T.Vector3();
   for(let u=0;u<=TS;u++){curve.getPointAt(u/TS,c);const k=1-.9*Math.pow(u/TS,.75);for(let m=0;m<=RS;m++){const vi=u*(RS+1)+m;pos.setXYZ(vi,c.x+(pos.getX(vi)-c.x)*k,c.y+(pos.getY(vi)-c.y)*k,c.z+(pos.getZ(vi)-c.z)*k);}}
   geo.computeVertexNormals();geos.push(geo);
  }
  const merged=mergeGeometries(geos,false);if(merged){const m=mesh(g,merged,rootMat);m.castShadow=!low;m.name='Hanging roots';}geos.forEach(x=>x.dispose());
 }
 // Removed the thin hanging tendrils on the main island so no stray lines protrude from the hero rock.
 // Ancient temples made from individual chipped masonry blocks, pilasters, arches and broken lintels.
 const ruinMat=wetStone.clone();ruinMat.color.set(0xa39ba4);ruinMat.roughness=.82;
 function temple(parent,h,variant){
  const list=[];function add(geo,x,y,z,ry=0,rz=0){geo.rotateY(ry);geo.rotateZ(rz);geo.translate(x,y,z);geo.clearGroups();if(geo.index){const unindexed=geo.toNonIndexed();geo.dispose();geo=unindexed;}list.push(geo);}
  function block(w,hh,dd,x,y,z,angle=0){const g=new T.BoxGeometry(w,hh,dd,4,3,3);const p=g.attributes.position;for(let i=0;i<p.count;i++){const a=p.getX(i),b=p.getY(i),c=p.getZ(i),r=(noise(a*17+x,b*17+y,c*17+z)-.5)*.075;p.setXYZ(i,a+r,b+r*.8,c+r*.9);}g.computeVertexNormals();add(g,x,y,z,0,angle);}
  const scale=h*.62,bay=scale*.83,base=.06,top=scale*1.37;
  for(let j=0;j<3;j++)block(bay*2.5-j*.10,.13,scale*1.20-j*.07,0,base+j*.11,0);
  for(let k=0;k<3;k++){
   const xx=(k-1)*bay;block(scale*.28,.15,scale*.30,xx,.43,0);
   const H=variant===2&&k===2?top*.63:top;
   const drums=5;for(let j=0;j<drums;j++){
    const hh=H/drums-.009;const g=new T.CylinderGeometry(scale*.105,scale*.12,hh,low?10:16,2);const p=g.attributes.position;
    for(let a=0;a<p.count;a++){const x=p.getX(a),y=p.getY(a),z=p.getZ(a),ang=Math.atan2(z,x),flute=1-.09*Math.pow(Math.max(0,Math.sin(ang*8)),2);p.setXYZ(a,x*flute,y+(noise(x*28,y*17+j,z*28)-.5)*.035,z*flute);}g.computeVertexNormals();add(g,xx,.53+H*(j+.5)/drums,0);
   }
   block(scale*.34,.17,scale*.36,xx,.58+H,0);
  }
  // Voussoir arches, incomplete on one side to read as a genuine ruin.
  for(let bayIndex=0;bayIndex<2;bayIndex++){
   if(variant===2&&bayIndex===1)continue;const cx=(bayIndex-.5)*bay,rr=bay*.50,outer=rr+scale*.15;
   for(let j=0;j<10;j++){if(variant===1&&bayIndex===1&&j>=4&&j<=6)continue;const a=j*Math.PI/10+.014,b=(j+1)*Math.PI/10-.014,sh=new T.Shape();sh.moveTo(rr*Math.cos(a),rr*Math.sin(a));sh.lineTo(outer*Math.cos(a),outer*Math.sin(a));sh.lineTo(outer*Math.cos(b),outer*Math.sin(b));sh.lineTo(rr*Math.cos(b),rr*Math.sin(b));sh.closePath();const g=new T.ExtrudeGeometry(sh,{depth:scale*.24,bevelEnabled:true,bevelThickness:.014,bevelSize:.012,bevelSegments:1,steps:1});g.translate(0,0,-scale*.12);add(g,cx,.65+top,0);}
  }
  if(variant===0){for(let k=0;k<4;k++)block(bay*.56,.19,scale*.39,(k-1.5)*bay*.51,.78+top+bay*.53,0);}
  // Low broken rear walls and collapsed stones on the terrace.
  for(let k=0;k<4;k++)block(scale*.31,scale*.19,scale*.26,(k-1.5)*scale*.28,.42+(k%2)*.15,-scale*.36,(k%2-.5)*.08);
  const geo=mergeGeometries(list,false);if(geo){const m=mesh(parent,geo,ruinMat,0,0,0);m.castShadow=false;}list.forEach(g=>g.dispose());
 }
 const islandCliff=cliff.clone();islandCliff.color.set(0xd3c8d8);islandCliff.aoMapIntensity=.28;islandCliff.emissive.set(0x4c405e);islandCliff.emissiveIntensity=.40;islandCliff.envMapIntensity=1.25;const islandRock=wetStone.clone();islandRock.color.set(0xc9bfd0);islandRock.aoMapIntensity=.30;islandRock.emissive.set(0x3f364d);islandRock.emissiveIntensity=.34;ruinMat.color.set(0xd5c9c2);ruinMat.aoMapIntensity=.25;ruinMat.emissive.set(0x49404a);ruinMat.emissiveIntensity=.36;
 const islands=[];
 // Left island raised and offset from the copy. All ruins are anchored to their parent island.
 const layout=[[-13.5,8.8,-9.4,3.45],[14.6,6.2,-12.0,3.95],[21.5,1.4,-25.5,3.72],[-11.9,3.6,-25.8,2.95],[12.8,-6.4,8.6,2.15],[-15.8,-7.3,6.4,2.1],[19.8,10.8,-36.5,2.9],[-22.8,9.6,-38.8,2.65],[8.8,11.2,-31.6,1.75]];
 for(let i=0;i<layout.length;i++){
  if(shouldYield())await yieldSlice();const [x,y,z,h]=layout[i],g=new T.Group();g.position.set(x,y,z);scene.add(g);
  const floatingCliff=mesh(g,await landform(h*1.11,h*.82,h*1.62,22+i,{island:true,distant:i>=2}),islandCliff);floatingCliff.receiveShadow=false;
  // Scans are held below the terrace, never extruding through the top.
  if(i<4){const e=[];for(let k=0;k<7;k++){const a=k/7*TAU,hh=.55+rng()*.5;e.push({x:Math.cos(a)*h*.83,y:-hh-.10,z:Math.sin(a)*h*.66,w:.7+rng()*.4,h:hh,d:.7+rng()*.35,a});}boulders(g,e,islandRock,.22,rng,true);}
  const cap=mesh(g,i<2?scans[i%2]:smallScans[i%2],mossMat,0,-.14,0);cap.scale.set(h*.88,.17,h*.64);
  if([0,1,2,3,6,7,8].includes(i))temple(g,h,i%3);
  islands.push({g,y,phase:rand()*TAU});
 }
 const far=mesh(scene,await landform(FAR.rx,FAR.rz,FAR.depth,FAR.s,{lift:FAR.lift}),cliff,FAR.cx,-.28,FAR.cz);far.receiveShadow=true;
 lipStones(far,FAR.rx,FAR.rz,FAR.s,FAR.lift,low?18:40,[[Math.PI/2,1.05]]);
 // Solid connecting rocky terrace and individual foundation spurs, beneath all column bases.
 const foundations=new T.Group();foundations.name='Continuous colonnade foundations';scene.add(foundations);
 for(const side of [-1,1])for(const [dx,z] of [[4.5,-4.9],[5.6,-8.0],[4.4,-10.1],[3.7,-13.5]]){const x=X+side*dx;const g=await landform(1.65,2.15,3.1,19+dx+side,{lift:.10});mesh(foundations,g,cliff,x,-.10,z);}
 mesh(foundations,await landform(5.0,4.6,4.8,21,{lift:.14}),cliff,X,-.28,-12.0);
 // Locate the waterfalls on the actual irregular surface, not at hardcoded floating coordinates.
 const waterSources=[.43,Math.PI-.43].map(a=>{const {r,n}=radial(a,0,MAIN.s),k=r*(1-.055*(.7+.6*n))*.94;const x=X+Math.cos(a)*MAIN.rx*k,z=Z-1.5+Math.sin(a)*MAIN.rz*k;return {x,z,y:-.30+soilY(x-X,z-(Z-1.5),.94,MAIN.s,MAIN.lift)+.12,angle:Math.atan2(Math.cos(a)/MAIN.rx,Math.sin(a)/MAIN.rz)};});
 return {main,bridge,flags,islands,centre,width,waterSources};
}
