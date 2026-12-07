import * as T from '../assets/immersive/vendor/three.module.min.js';
import {mergeGeometries} from '../assets/immersive/vendor/utils/BufferGeometryUtils.js';

// Creation tree: a single coherent sculptural skeleton, bark from the existing scan,
// tapered forks, crooked roots, longitudinal ridges, and small luminous fissures.
export function mountBranchNetwork({scene,barkC,barkN,barkR,mobile,fb}){
 const low=mobile(),group=new T.Group();group.name='Tree of Creation';scene.add(group);
 const V=(...a)=>new T.Vector3(...a),lerp=T.MathUtils.lerp;
 let seed=392709;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const woodMaterial=new T.MeshStandardMaterial({map:barkC,normalMap:barkN,roughnessMap:barkR,normalScale:new T.Vector2(1.35,1.35),roughness:.92,color:0x9c8c83,vertexColors:true,envMapIntensity:.85});
 const veinMaterial=new T.MeshStandardMaterial({color:0x9e642e,emissive:0xffbd62,emissiveIntensity:1.65,roughness:.68,side:T.DoubleSide});
 const wood=[],veinPos=[],veinIds=[];
 function limb(points,r0,r1,phase,steps=56,light=false){
  const curve=new T.CatmullRomCurve3(points.map(p=>p.isVector3?p:V(...p)),false,'centripetal');
  const N=low?Math.max(10,Math.round(steps*.68)):steps,R=low?14:24,frames=curve.computeFrenetFrames(N,false),len=curve.getLength(),pos=[],uv=[],colors=[],ids=[];
  const centers=Array.from({length:N+1},(_,i)=>curve.getPointAt(i/N));
  function surface(i,a,lift=0){const t=i/N,ca=Math.cos(a),sa=Math.sin(a),q=fb(ca*5.4+phase,sa*5.4+t*2.1,t*13+phase);
   const radius=lerp(r0,r1,Math.pow(t,.79))*(1+.11*Math.sin(t*18+phase)+.055*Math.sin(t*39+phase*1.7));
   const twist=t*2.5+.44*Math.sin(t*9+phase),ridge=.15*Math.sin(a*6+twist+phase)+.082*Math.sin(a*11-twist*1.8)+.042*Math.sin(a*17+twist*3.2);
   const rr=Math.max(.002,radius*(1+ridge+(q-.5)*.55))+lift;
   return centers[i].clone().addScaledVector(frames.normals[i],ca*rr*(1+.09*Math.sin(t*8+phase))).addScaledVector(frames.binormals[i],sa*rr);
  }
  for(let i=0;i<=N;i++)for(let j=0;j<=R;j++){
   const a=j/R*Math.PI*2,p=surface(i,a),t=i/N,q=fb(Math.cos(a)*5+phase,Math.sin(a)*5,t*12+phase),tone=.63+q*.41+.065*Math.sin(a*6+t*3+phase);
   pos.push(p.x,p.y,p.z);uv.push(j/R*Math.max(1,r0*3.8)+.065*Math.sin(t*5+phase),t*len*.92);colors.push(tone,tone*.96,tone*.91);
   if(i<N&&j<R){const k=i*(R+1)+j;ids.push(k,k+1,k+R+1,k+1,k+R+2,k+R+1)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(ids);g.computeVertexNormals();wood.push(g);
  // Narrow, broken seams follow the exact triangulated surface of the bark.
  function ribbonPoint(i,a){const k=((a/(Math.PI*2)%1)+1)%1*R,j=Math.floor(k),f=k-j;const p=V().fromArray(pos,(i*(R+1)+j)*3).lerp(V().fromArray(pos,(i*(R+1)+j+1)*3),f);return p.addScaledVector(p.clone().sub(centers[i]).normalize(),.009);}
  if(light){for(let stripe=0;stripe<(r0>.65?3:2);stripe++){
   const a0=phase*.84+stripe*2.05,from=Math.max(1,Math.floor(N*(.025+rnd()*.15))),to=Math.min(N-2,Math.floor(N*(.63+rnd()*.26)));let prev=-1;
   for(let i=from;i<=to;i++){
    const t=i/N,u=(i-from)/Math.max(1,to-from),a=a0+.24*Math.sin(t*8+phase)+.07*Math.sin(t*31+stripe)+t*.62;
    const width=(.012+Math.min(.022,r0*.014))*Math.pow(Math.sin(Math.PI*u),.6)*(.65+.35*Math.sin(t*18+phase)**2);
    const angular=width/Math.max(.08,lerp(r0,r1,t));const k=veinPos.length/3;
    for(const side of [-1,1]){const p=ribbonPoint(i,a+side*angular);veinPos.push(p.x,p.y,p.z);}
    if(prev>=0)veinIds.push(prev,prev+1,k,k,prev+1,k+1);prev=k;
   }
  }}
  return curve;
 }
 // All large limbs meet a trunk or root; the text area has no foreground trunk.
 const main=limb([[13.8,-5.8,-13.5],[12.2,-1,-14],[12.9,2.6,-15],[11.4,5.9,-15.8],[9.5,8.3,-16.4],[7.3,10.8,-17.5],[5,13.6,-19]],1.52,.035,1.4,100,true);
 const braid=limb([[13.1,-5.6,-13.2],[14.2,-1.3,-14.0],[13.1,2.5,-14.4],[12.2,5.5,-15],[10.2,8.1,-16.1]],.72,.12,3.1,66,true);
 const forks=[];
 function fork(parent,t,points,r,phase,steps=64,light=true){const c=limb([parent.getPointAt(t),...points],r,.009,phase,steps,light);forks.push({c,r,phase});return c;}
 const crown=fork(main,.66,[[6.9,9.9,-16.2],[2.3,10.3,-16],[-2.8,10.1,-15.7],[-7.8,11.3,-16.3],[-13.8,12.7,-18]],.86,4.2,92);
 const top=fork(main,.76,[[12.2,10.6,-17],[15.7,11.2,-16.4],[20.5,10.6,-13],[25.7,11.8,-9]],.74,6.2,78);
 fork(crown,.39,[[-.4,12.4,-17.2],[-3.5,14.4,-19],[-7.0,16,-20]],.39,8.2,60);
 fork(crown,.65,[[-8.5,9.9,-19],[-13.3,10.6,-23],[-17.6,13,-25]],.32,9.2,58);
 fork(top,.47,[[17.4,13.4,-19],[20.6,15.2,-24],[25.4,15.7,-28]],.39,10.2,60);
 fork(main,.48,[[13.5,6.8,-19],[15,7.4,-23],[19.4,8.4,-28],[23.4,10.7,-31]],.55,12.1,72);
 const rootA=fork(main,.12,[[14.0,-3.4,-9],[13.7,-4.1,-4],[12.2,-4.0,1],[14.9,-4.6,6],[22,-5.6,10]],.88,14.2,90);
 const rootB=fork(main,.10,[[9.2,-4.2,-14],[5.9,-4.8,-19],[.5,-5.0,-21],[-6.4,-4.3,-22],[-13.1,-5.7,-25]],.77,15.3,86);
 fork(rootA,.56,[[10.4,-4.5,4],[9.5,-5.0,8],[11.7,-6.5,13]],.30,16.1,54);
 fork(rootB,.57,[[-5.4,-3.3,-22],[-9.6,-1.8,-24],[-15.8,1.1,-26]],.36,17.1,58);
 // A distant root frames the lower-left sky; no obstruction of the hero text.
 const left=limb([[-23,-8.3,-10],[-18,-7,-12],[-13.8,-5.7,-16],[-8.1,-5.1,-19],[-3.2,-5.5,-23]],.68,.012,18.2,76,true);forks.push({c:left,r:.68,phase:18.2});
 // Organic asymmetrical secondary and tertiary branching, without artificial leaf clusters.
 forks.push({c:main,r:1.14,phase:1.4});
 for(const {c,r,phase} of forks){const n=low?3:5;
  for(let i=0;i<n;i++){
   const t=.24+i*.64/n+(rnd()-.5)*.04,p=c.getPointAt(t),tangent=c.getTangentAt(t),side=V(-tangent.z,0,tangent.x).normalize().multiplyScalar(i%2?1:-1),length=(.85+rnd()*1.65)*(1-t*.43)*(r>.7?1.3:1);
   const isRoot=p.y<0,dir=tangent.clone().multiplyScalar(.52).addScaledVector(side,.68).add(V(0,isRoot?-.27:.57,-.11)).normalize();
   const mid=p.clone().addScaledVector(dir,length*.46).addScaledVector(side,.12),end=p.clone().addScaledVector(dir,length).add(V(.08,isRoot?-.18:.32,0));
   const sub=limb([p,mid,end],r*(.23-.12*t),.005,phase+i*2.21,30,false);
   for(let j=0;j<(low?1:2);j++){const a=.54+j*.22,q=sub.getPointAt(a),tan=sub.getTangentAt(a),tip=q.clone().addScaledVector(tan,.42+rnd()*.47).addScaledVector(side,(j?-.22:.32)).add(V(0,isRoot?-.22:.22,0));limb([q,q.clone().lerp(tip,.48).add(V(0,.09,0)),tip],r*.043,.002,phase+i*3+j,15,false);}
  }
 }
 const merged=mergeGeometries(wood,false);if(!merged)throw Error('Tree geometry could not be merged');wood.forEach(g=>g.dispose());const tree=new T.Mesh(merged,woodMaterial);tree.receiveShadow=true;tree.castShadow=false;group.add(tree);
 if(veinPos.length){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(veinPos,3));g.setIndex(veinIds);g.computeVertexNormals();const m=new T.Mesh(g,veinMaterial);m.name='Golden fissures';group.add(m);}
 return group;
}
