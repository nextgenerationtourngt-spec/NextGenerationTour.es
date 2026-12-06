import * as T from '../assets/immersive/vendor/three.module.min.js';

// Art-only assets. No cameras, scroll handling or page state are changed here.
export function makeTerrain({scene, scans, models, stone, wetStone, mossMat, paving, masonry, bronze, cyan, purple, gold, noise, fb, rand, X, Z, mobile}){
 const mix=(a,b,t)=>a+(b-a)*t, v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
 const dummy=new T.Object3D(); const centre=z=>{const u=Math.max(0,Math.min(1,(17.4-z)/19.8));return mix(-.12,X,u*u*(3-2*u))}; const width=z=>2.55+.48*Math.max(0,Math.min(1,(z+2)/19));
 function mesh(parent,geo,mat,x=0,y=0,z=0){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);m.receiveShadow=true;return m}
 // A watertight, tapered stratified cliff. Individual scans are embedded in it.
 // The top is level with the ruined sanctuary; the silhouette has no disconnected stones.
 function islandGeometry(rx,rz,depth,seed,quality=1){
  const A=quality===1?112:64,R=quality===1?58:34,W=A+1;
  const p=[],uv=[],ids=[];
  for(let j=0;j<=R;j++){
   const t=j/R;
   const profile=mix(1,.018,Math.pow(t,.73))*(1+.15*Math.sin(t*16+seed)*Math.sin(Math.PI*t));
   for(let i=0;i<=A;i++){
    const a=i/A*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a);
    const outline=1+.12*Math.sin(a*3+seed)+.085*Math.sin(a*7+seed*2)+.06*Math.sin(a*13);
    const irregular=(fb(ca*5+seed,sa*5,t*9)-.5)*.46+(noise(ca*22,sa*22,t*19)-.5)*.12+.045*Math.sin(a*26+t*15);
    const ridge=.095*Math.sin(t*37+3*Math.sin(a*6+seed));
    const r=Math.max(.009,profile*(outline+irregular+ridge));
    const x=ca*rx*r,z=sa*rz*r,y=-depth*t+(fb(ca*6,sa*6,t*8)-.5)*.44*Math.sin(Math.PI*t);
    p.push(x,y,z);uv.push(i/A*8,t*depth*.62);
    if(j<R&&i<A){const k=j*W+i;ids.push(k,k+1,k+W,k+1,k+W+1,k+W)}
   }
  }
  let top=p.length/3;p.push(0,-.01,0);uv.push(.5,.5);
  let bottom=p.length/3;p.push(0,-depth-.02,0);uv.push(.5,.5);
  for(let i=0;i<A;i++){ids.push(top,i+1,i);ids.push(bottom,R*W+i,R*W+i+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ids);g.computeVertexNormals();g.computeBoundingSphere();return g;
 }
 // Preserve original photographic UVs and materials on each scan.
 function fit(parent,asset,x,y,z,w,h,d,angle=0,tilt=0){
  const o=asset.scene.clone(true);o.updateMatrixWorld(true);
  const b=new T.Box3().setFromObject(o),s=b.getSize(v()),c=b.getCenter(v());
  const wrapper=new T.Group();wrapper.position.set(x,y,z);wrapper.rotation.set(tilt,angle,0);wrapper.scale.set(w/Math.max(s.x,.001),h/Math.max(s.y,.001),d/Math.max(s.z,.001));
  o.position.sub(c);wrapper.add(o);parent.add(wrapper);
  o.traverse(n=>{if(n.isMesh){n.receiveShadow=true;n.castShadow=false;const materials=Array.isArray(n.material)?n.material:[n.material];const ms=materials.map(m=>{const q=m.clone();if(q.color)q.color.multiplyScalar(.70);return q});n.material=Array.isArray(n.material)?ms:ms[0]}});return wrapper
 }
 const main=new T.Group();main.position.set(X,-.22,Z-1.4);scene.add(main);
 const land=mesh(main,islandGeometry(6.75,5.85,10.4,3.1),stone);land.castShadow=true;
 // Natural cliff scans, overlapping the main landform rather than hanging beside it.
 for(let i=0;i<12;i++){const a=i*2.39996,r=.72+.16*Math.sin(i*2);fit(main,models[i%2],Math.cos(a)*4.85*r,-2.5-(i%3)*1.1,Math.sin(a)*4.2*r,3.8,5.4,3.4,a+.2,.17*Math.sin(i))}
 // A solid causeway supports every slab and preserves the original camera corridor.
 const bridge=new T.Group();scene.add(bridge);
 for(let j=0;j<10;j++){let z=15.6-j*2.02,y=-1.38+Math.min(j*2,15)*.092;const h=1.6+.32*Math.sin(j*1.7);const m=mesh(bridge,islandGeometry(width(z)+.10,1.65,h,8+j,.5),wetStone,centre(z),y-.22,z);m.castShadow=true}
 // Unique shared edge coordinates create broken large flags without gaps in the walk.
 function slab(points,y,thick,seed,parent){
  const shape=new T.Shape();points.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();
  const g=new T.ExtrudeGeometry(shape,{depth:thick,bevelEnabled:true,bevelSize:.026,bevelThickness:.035,bevelSegments:2,steps:1});
  g.rotateX(-Math.PI/2);g.translate(0,y-thick,0);
  const p=g.attributes.position,uv=g.attributes.uv;
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,p.getY(i)+(fb(x*3,z*3,seed)-.5)*.065);uv.setXY(i,x*.47,z*.47+p.getY(i)*.12)}
  g.computeVertexNormals();const o=mesh(parent,g,paving);o.castShadow=true;return o
 }
 const flags=new T.Group();scene.add(flags);
 const rowCount=14,frontZ=17.4,step=1.4,edges=[];
 for(let j=0;j<=rowCount;j++){
  const z=frontZ-j*step,w=width(z)+.14*Math.sin(j*.55),center=centre(z);
  edges.push([[center-w,z+.13*Math.sin(j*1.9)],[center-w*.32+.45*Math.sin(j*2.2),z+.27*Math.sin(j*1.6)],[center+w*.32+.45*Math.sin(j*1.7+2),z+.23*Math.cos(j*2.1)],[center+w,z+.13*Math.cos(j*1.8)]]);
 }
 for(let j=0;j<rowCount;j++){
  const y=-1.38+Math.min(j*1.4,15)*.092;
  for(let k=0;k<3;k++){
   const ps=[edges[j][k],edges[j][k+1],edges[j+1][k+1],edges[j+1][k]];
   const cx=ps.reduce((s,p)=>s+p[0],0)/4,cz=ps.reduce((s,p)=>s+p[1],0)/4;
   const pts=ps.map(p=>[mix(p[0],cx,.035),mix(p[1],cz,.035)]);
   // Add one small edge chip per slab. Natural variation, not a tiled sidewalk.
   const a=pts[0],b=pts[1];pts.splice(1,0,[mix(a[0],b[0],.32),mix(a[1],b[1],.32)-.045*(.5+rand())]);
   slab(pts,y+(rand()-.5)*.028,.31+(j%3)*.035,j*7+k,flags);
  }
 }
 for(let j=0;j<7;j++)for(let k=0;k<7;k++){
  let x=X+(k-3)*1.72,z=-2.85-j*1.43,dx=.76+rand()*.04,dz=.68+rand()*.025;
  if(Math.abs(x-X)>5.3&&j>4)continue;
  slab([[x-dx,z-dz],[x+dx,z-dz+.04],[x+dx+.045,z+dz],[x-dx,z+dz]],.02,.25,54+j*7+k,flags)
 }
 for(let j=0;j<7;j++)for(let k=0;k<5;k++){
  const x=X+(k-2)*1.35,z=-12.8-j*1.1;
  slab([[x-.65,z-.52],[x+.65,z-.53],[x+.64,z+.53],[x-.65,z+.52]],.02,.21,113+j*5+k,flags)
 }
 // Merge the stationary flags into one draw call, retaining their individual shapes.
 flags.updateMatrixWorld(true);
 const verts=[],normals=[],uvs=[];
 for(const m of flags.children){const g=m.geometry,pp=g.attributes.position,nn=g.attributes.normal,uu=g.attributes.uv;for(let i=0;i<pp.count;i++){verts.push(pp.getX(i),pp.getY(i),pp.getZ(i));normals.push(nn.getX(i),nn.getY(i),nn.getZ(i));uvs.push(uu.getX(i),uu.getY(i))}g.dispose()}
 const fg=new T.BufferGeometry();fg.setAttribute('position',new T.Float32BufferAttribute(verts,3));fg.setAttribute('normal',new T.Float32BufferAttribute(normals,3));fg.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));flags.clear();const ff=mesh(flags,fg,paving);ff.castShadow=true;
 // Small moss patches occupy only the edges, avoiding a uniform green border.
 const moss=new T.InstancedMesh(scans[0],mossMat,110);for(let i=0;i<110;i++){const side=i%2?1:-1,j=Math.floor(i/8)%14,z=16.6-j*1.4+(rand()-.5)*1.2,y=-1.38+Math.min(j*1.4,15)*.092;dummy.position.set(centre(z)+side*(width(z)-.23+rand()*.24),y+.008,z);dummy.rotation.set(0,rand()*6.28,0);dummy.scale.set(.23+rand()*.43,.022+rand()*.07,.35+rand()*.35);dummy.updateMatrix();moss.setMatrixAt(i,dummy.matrix)}moss.receiveShadow=true;scene.add(moss);
 // Distant islands retain a natural tapered silhouette, with scan details and ruined columns.
 const islands=[];
 const layout=[[-8,4,-5,2.5],[13,6,-11,3.5],[20,1,-25,4.8],[-15,2,-22,3.4],[11,-5,8,2.5],[-9,-5,6,2.3],[19,9,-36,3.5],[-18,7,-35,3.2],[9,10,-29,2.2]];
 for(let i=0;i<layout.length;i++){
  const [x,y,z,h]=layout[i],g=new T.Group();g.position.set(x,y,z);scene.add(g);
  mesh(g,islandGeometry(h*1.05,h*.78,h*1.65,i+22,.5),stone);
  const cap=mesh(g,scans[i%2],mossMat,0,-.18,0);cap.scale.set(h*.92,.27,h*.72);
  if(i===1||i===2||i===7){for(let k=0;k<3;k++){const xx=(k-1)*h*.46;const c=mesh(g,new T.CylinderGeometry(.085*h,.105*h,h*.9,14),masonry,xx,h*.44,-.1);mesh(g,new T.BoxGeometry(h*.26,h*.08,h*.26),masonry,xx,h*.9,-.1)}}
  if(i<6){fit(g,models[i%2],h*.23,-h*.60,.08,h*.98,h*1.23,h*.84,i*.65);fit(g,models[(i+1)%2],-h*.25,-h*.68,-.12,h*.88,h*1.12,h*.68,i*.65+2.3)}
  islands.push({g,y,phase:rand()*6.28})
 }
 // Physical rocks beneath the far mission terrace.
 const far=mesh(scene,islandGeometry(5.3,5.8,7.3,47,.5),stone,X,-.2,-16.6);far.receiveShadow=true;
 return {main,bridge,flags,islands,fit,centre,width};
}
