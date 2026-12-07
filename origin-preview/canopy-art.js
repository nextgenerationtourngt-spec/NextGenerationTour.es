import * as T from '../assets/immersive/vendor/three.module.min.js';
export function makeCanopy({scene, barkC,barkN,barkR,leafPhoto,models,fit,fb,rand,X,mobile}){
 const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),mix=(a,b,t)=>a+(b-a)*t;
 const tree=new T.Group();scene.add(tree);
 const bark=new T.MeshStandardMaterial({map:barkC,normalMap:barkN,roughnessMap:barkR,normalScale:new T.Vector2(1.75,1.75),roughness:.95,color:0x9a826c,emissive:0x120b05,emissiveIntensity:.18});
 const veinMat=new T.MeshStandardMaterial({color:0xb18449,emissive:0xffc56a,emissiveIntensity:1.15,roughness:.42,metalness:.08});
 const leaves=[],dummy=new T.Object3D();
 function branch(pts,r0,r1,segments=52){
  const curve=new T.CatmullRomCurve3(pts.map(p=>Array.isArray(p)?v(...p):p)),N=segments,R=mobile()?16:24,frames=curve.computeFrenetFrames(N,false),pos=[],uv=[],idx=[];
  for(let i=0;i<=N;i++){let t=i/N,p=curve.getPointAt(t),r=mix(r0,r1,Math.pow(t,.80));
   for(let j=0;j<=R;j++){let a=j/R*Math.PI*2,rr=r*(1+.13*Math.sin(a*5+t*7)+.08*Math.sin(a*9-t*11)+.075*Math.sin(a*3+t*4)+.27*(fb(Math.cos(a)*4,Math.sin(a)*4,t*13)-.5)+.065*Math.sin(a*17+Math.sin(t*11)*2));const q=p.clone().addScaledVector(frames.normals[i],Math.cos(a)*rr).addScaledVector(frames.binormals[i],Math.sin(a)*rr);pos.push(q.x,q.y,q.z);uv.push(j/R*2.6,t*curve.getLength()*.68);if(i<N&&j<R){let k=i*(R+1)+j;idx.push(k,k+1,k+R+1,k+1,k+R+2,k+R+1)}}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();const m=new T.Mesh(g,bark);m.castShadow=true;m.receiveShadow=true;tree.add(m);return curve;
 }
 function cluster(p,spread,count,tint){for(let j=0;j<count;j++){let a=rand()*Math.PI*2,r=Math.sqrt(rand())*spread;leaves.push({p:v(p.x+Math.cos(a)*r,p.y+(rand()-.5)*spread*.65,p.z+Math.sin(a)*r),s:.16+rand()*.26,rot:rand()*6.28,tint})}}
 function fork(parent,t,dx,dy,dz,rad,tint){
  const o=parent.getPointAt(t),end=o.clone().add(v(dx,dy,dz)),mid=o.clone().lerp(end,.46).add(v(-dz*.12,.24,dx*.1));
  const c=branch([o,mid,end],rad,.014,28);
  cluster(c.getPointAt(.75),.58, mobile()?18:34,tint);cluster(end,.54,mobile()?16:30,tint);return c
 }
 // The trunk curves along the edge of the platform, away from the relic's silhouette.
 const trunk=branch([[X+5.3,-.9,-9.5],[X+6,2.7,-10.2],[X+5.4,6.6,-9.7],[X+3.4,9.4,-9.8],[X+1.4,13.5,-11.2]],1.48,.21,72);
 const left=branch([trunk.getPointAt(.64),v(X-.8,9.1,-7.3),v(-4.5,10.7,-4.2),v(-8.7,9.0,1.2),v(-11.5,10.1,5.5),v(-14,8.4,8.8)],1.13,.025,80);
 const right=branch([trunk.getPointAt(.68),v(11,10.3,-4),v(13.2,9.0,-1),v(15.1,10.1,3.1),v(18,7.9,8.2)],1.04,.018,76);
 // Near canopy: bulky curved branches enter the frame from outside the view,
 // with an open center above the portal and dark left-hand reading area.
 const closeL=branch([[-15,7.8,13],[-11,8.2,12.5],[-7.5,9.5,11],[-4.4,8.65,10.1],[-1.8,9.5,8.6],[1.2,10.6,7.2],[3.7,11.1,5.1]],1.27,.027,80);
 const closeR=branch([[18,8.1,13.3],[14.1,8.8,11.8],[11,10.1,10.4],[8,8.9,9.3],[5.2,10.8,6.7],[2.6,11.3,4.2]],1.12,.026,80);
 const parents=[left,right,closeL,closeR];
 for(let k=0;k<parents.length;k++){
  let c=parents[k];for(let i=0;i<7;i++){let t=.16+i*.115,sign=i%2?1:-1,rad=.15+.11*(1-t);let twig=fork(c,t,sign*(1.1+rand()*1.6),.4+rand()*1.15,-.6-rand()*1.8,rad,k>=2&&i%3===0?'violet':'olive');
   for(let j=0;j<3;j++){const s=j%2?1:-1;const q=fork(twig,.34+j*.21,s*(.55+rand()*.52),.35+rand()*.55,-.35-rand()*.6,rad*.31,'olive');if(!mobile()&&j===1)fork(q,.62,-s*.38,.25,-.28,rad*.11,'olive')}
  }
  // Hanging roots start ON their parent branch. No floating wooden sticks.
  for(let j=0;j<8;j++){let t=.11+j*.105,p=c.getPointAt(t),len=.35+rand()*1.15;
   const root=branch([p,p.clone().add(v(.13,-len*.28,.12)),p.clone().add(v(-.15,-len*.72,.24)),p.clone().add(v(.08,-len,.10))],.05+rand()*.035,.004,18);
   if(j%3===0)cluster(root.getPointAt(.45),.23,12,'olive');
  }
 }
 // Authentic scanned bark and roots provide textured detail at the trunk foot
 // and under the foreground edges. They do not replace the bespoke canopy.
 fit(tree,models[4],X+5.3,.78,-8.9,2.25,3.35,2.0,.7,.10);
 fit(tree,models[2],X+4.5,-.24,-8.1,3.5,1.28,2.4,-.4);
 fit(tree,models[3],X+6.4,-.58,-7.5,2.4,2.0,2.0,.55);
 // Low-cost foliage: shaped alpha-tested leaf cards, with visible veins and
 // clustered distribution. Instancing keeps the canopy to one draw call.
 const cv=document.createElement('canvas');cv.width=128;cv.height=256;const ctx=cv.getContext('2d');
 let grad=ctx.createLinearGradient(12,0,118,0);grad.addColorStop(0,'#576638');grad.addColorStop(.48,'#a3ad65');grad.addColorStop(.55,'#71844c');grad.addColorStop(1,'#344c2d');
 ctx.beginPath();ctx.moveTo(64,8);ctx.bezierCurveTo(112,45,128,134,87,208);ctx.quadraticCurveTo(72,238,64,250);ctx.quadraticCurveTo(42,219,28,194);ctx.bezierCurveTo(-8,119,23,43,64,8);ctx.fillStyle=grad;ctx.fill();
 ctx.strokeStyle='#c2c48b';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(64,15);ctx.lineTo(64,246);ctx.stroke();ctx.lineWidth=1;for(let y=45;y<210;y+=22){ctx.beginPath();ctx.moveTo(64,y+15);ctx.lineTo(26+(y>160?14:0),y-13);ctx.moveTo(64,y+15);ctx.lineTo(103-(y>160?13:0),y-15);ctx.stroke()}
 const tex=leafPhoto||new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const lm=new T.MeshStandardMaterial({map:tex,alphaTest:.50,side:T.DoubleSide,roughness:.86,color:0xffffff});
 const lg=new T.PlaneGeometry(1.7,1.7,3,3),pp=lg.attributes.position;for(let i=0;i<pp.count;i++)pp.setZ(i,.15*(1-Math.abs(pp.getX(i)*2))*Math.sin((pp.getY(i)/1.7+.5)*Math.PI));lg.computeVertexNormals();
 const inst=new T.InstancedMesh(lg,lm,leaves.length);for(let i=0;i<leaves.length;i++){const l=leaves[i];dummy.position.copy(l.p);dummy.rotation.set(l.rot*.75,l.rot,l.rot*.37);dummy.scale.setScalar(l.s);dummy.updateMatrix();inst.setMatrixAt(i,dummy.matrix);inst.setColorAt(i,l.tint==='violet'?new T.Color(0x9975b4):new T.Color().setHSL(.13+rand()*.10,.22+rand()*.26,.40+rand()*.25))}inst.receiveShadow=true;inst.castShadow=!mobile();tree.add(inst);
 function vein(pts,r=.03){const m=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>Array.isArray(p)?v(...p):p)),64,r,8,false),veinMat);m.castShadow=false;m.receiveShadow=false;tree.add(m);return m}
 vein([[X+5.0,-.2,-9.0],[X+5.4,2.1,-9.8],[X+4.7,6.1,-9.9],[X+2.8,9.5,-10.3]],.038);
 vein([[X+2.9,9.8,-10.5],[X-.1,10.7,-8.8],[-4.4,10.1,-5.9],[-9.4,9.6,-1.0]],.024);
 vein([[X+3.5,10.1,-10.9],[9.4,10.6,-6.8],[14.4,9.5,-2.4],[18.2,8.8,2.2]],.022);
 return tree;
}
