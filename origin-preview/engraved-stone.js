import * as T from '../assets/immersive/vendor/three.module.min.js';
const TAU=Math.PI*2;
function dist(x,y,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/Math.max(1e-8,dx*dx+dy*dy)));return Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t)}
function curve(fn,n=50){return Array.from({length:n+1},(_,i)=>fn(i/n*TAU))}
// Nine original founding motifs, traced as curves from the supplied visual reference.
const path=(fn,n=48)=>Array.from({length:n+1},(_,i)=>fn(i/n));
const oval=(x,y,rx,ry)=>curve(t=>[x+rx*Math.cos(t),y+ry*Math.sin(t)],40);
const star=(x,y,r)=>Array.from({length:9},(_,i)=>{const a=Math.PI/2+i*Math.PI/4,k=i%2?r*.24:r;return [x+k*Math.cos(a),y+k*Math.sin(a)]});
const diamond=(x,y,w,h)=>[[x,y+h],[x+w,y],[x,y-h],[x-w,y],[x,y+h]];
function tree(){const p=[[[0,-.28],[0,.10],[0,.31]], [[0,-.12],[-.12,.02],[-.24,.14],[-.27,.23]],[[0,-.12],[.12,.02],[.24,.14],[.27,.23]],[[-.12,.02],[-.16,.17],[-.13,.28]],[[.12,.02],[.16,.17],[.13,.28]],[[-.24,.14],[-.31,.10] ],[[.24,.14],[.31,.10]],[[0,.06],[-.06,.18],[-.07,.30]],[[0,.06],[.06,.18],[.07,.30]],[[0,-.19],[-.10,-.28]],[[0,-.19],[.10,-.28]]];for(const [x,y] of [[0,.31],[-.27,.23],[.27,.23],[-.13,.28],[.13,.28],[-.31,.10],[.31,.10],[-.07,.30],[.07,.30]])p.push(oval(x,y,.021,.021));return p;}
function glyph(i){switch(i){
 case 0:return [path(t=>[.115*Math.sin(t*TAU),-.31+.62*t]),path(t=>[-.115*Math.sin(t*TAU),-.31+.62*t]),diamond(0,.20,.045,.09),diamond(0,-.20,.045,.09)]; // Transformación
 case 1:return [curve(t=>[.31*Math.sin(t),.23*Math.sin(t)*Math.cos(t)],96),star(0,.25,.08),star(0,-.25,.08)]; // Conexión
 case 2:return tree(); // Expansión
 case 3:return [star(0,0,.33),[[0,-.32],[0,.32]],[[-.32,0],[.32,0]],diamond(0,0,.07,.07)]; // Exploración
 case 4:return [[[0,.31],[-.31,-.22],[.31,-.22],[0,.31]],[[0,.16],[-.18,-.15],[.18,-.15],[0,.16]],star(0,-.30,.04)]; // Creación
 case 5:return [[[-.29,.08],[0,.31],[.29,.08]],[[-.24,-.02],[0,.18],[.24,-.02]],diamond(0,-.13,.14,.18)]; // Alineación
 case 6:return [0,1,2].map(k=>path(t=>{const a=k*TAU/3+t*4.8,r=.025+.29*t;return [r*Math.cos(a),r*Math.sin(a)]},56)); // Inmersión
 case 7:return [path(t=>[-.32+.64*t,.19*Math.sin(Math.PI*t)]),path(t=>[-.32+.64*t,-.19*Math.sin(Math.PI*t)]),oval(0,0,.12,.12),[[0,.20],[0,.32]],[[0,-.20],[0,-.32]]]; // Percepción
 default:return [path(t=>[.12*Math.sin(TAU*t),-.20+.51*(1-Math.abs(2*t-1))]),...[-1,1].flatMap(k=>[path(t=>[k*.27*Math.sin(Math.PI*t),-.20+.40*Math.sin(Math.PI*t*.87)]),path(t=>[k*.33*Math.sin(Math.PI*t*.72),-.20+.17*Math.sin(Math.PI*t)])]),diamond(0,-.25,.05,.07)]; // Evolución
}}
export async function engravedSector({inner,outer,a,b,index,material,noise,low=false,yieldFrame=()=>Promise.resolve()}){
 const mid=(a+b)*.5,paths=[...glyph(index),...Array.from({length:4},(_,k)=>path(t=>{const a=k*Math.PI/2+.10+t*(Math.PI/2-.20);return [.365*Math.cos(a),.365*Math.sin(a)]},20))],A=low?76:124,R=low?44:72,W=A+1;
 const pos=[],uv=[],ids=[],depth=[],colors=[];
 const dark=new T.Color(0x514859),lit=new T.Color(0xcac5cd),c=new T.Color();
 const edge=(r,t)=>Math.min(r-inner,outer-r,(t-a)*r,(b-t)*r);
 // Spatial bins contain only segments close enough to affect the carving.
 const cell=.08,margin=.043,bins=new Map();for(const p of paths)for(let k=1;k<p.length;k++){const a=p[k-1],b=p[k],dx=b[0]-a[0],dy=b[1]-a[1],seg={x:a[0],y:a[1],dx,dy,inv:1/Math.max(1e-8,dx*dx+dy*dy)};for(let iy=Math.floor((Math.min(a[1],b[1])-margin)/cell);iy<=Math.floor((Math.max(a[1],b[1])+margin)/cell);iy++)for(let ix=Math.floor((Math.min(a[0],b[0])-margin)/cell);ix<=Math.floor((Math.max(a[0],b[0])+margin)/cell);ix++){const key=ix+','+iy;if(!bins.has(key))bins.set(key,[]);bins.get(key).push(seg);}}
 function sample(x,y){const list=bins.get(Math.floor(x/cell)+','+Math.floor(y/cell));if(!list)return 1;let d2=.043*.043;for(const s of list){const t=Math.max(0,Math.min(1,((x-s.x)*s.dx+(y-s.y)*s.dy)*s.inv)),ex=x-s.x-s.dx*t,ey=y-s.y-s.dy*t;d2=Math.min(d2,ex*ex+ey*ey);}return Math.sqrt(d2);}
 let slice=performance.now();for(let side=0;side<2;side++)for(let j=0;j<=R;j++){if(performance.now()-slice>4){await yieldFrame();slice=performance.now();}for(let k=0;k<=A;k++){
  const t=a+(b-a)*k/A,r=inner+(outer-inner)*j/R,e=edge(r,t),x=r*Math.cos(t),y=r*Math.sin(t);
  const xx=Math.sin(mid)*x-Math.cos(mid)*y,yy=Math.cos(mid)*x+Math.sin(mid)*y-(inner+outer)*.5;
  const d=side===0?sample(xx,yy):1,g=side===0?Math.max(0,1-d/.042):0,glow=side===0?Math.max(0,1-d/.022):0;
  const rough=(noise(x*17,y*17,index*.7)-.5)*.036,bevel=.065*(1-Math.min(1,e/.09));
  let z=(side===0?1:-1)*(.30-bevel+rough)-(side===0?g*g*.090:0);
  pos.push(x,y,z);uv.push(x*.58+z*.14,y*.58+z*.14);depth.push(glow*glow);
  c.copy(lit).lerp(dark,g*.83).multiplyScalar(.88+noise(x*3,y*3,index)*.24);colors.push(c.r,c.g,c.b);
  if(j<R&&k<A){const n=side*W*(R+1)+j*W+k; if(side===0)ids.push(n,n+W,n+1,n+1,n+W,n+W+1);else ids.push(n,n+1,n+W,n+1,n+W+1,n+W)}
 }}
 await yieldFrame();const n=W*(R+1),loop=[];for(let k=0;k<=A;k++)loop.push(k);for(let j=1;j<=R;j++)loop.push(j*W+A);for(let k=A-1;k>=0;k--)loop.push(R*W+k);for(let j=R-1;j>0;j--)loop.push(j*W);
 for(let k=0;k<loop.length;k++){const a=loop[k],b=loop[(k+1)%loop.length];ids.push(a,b,a+n,b,b+n,a+n)}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setAttribute('carving',new T.Float32BufferAttribute(depth,1));geo.setIndex(ids);geo.computeVertexNormals();
 const mat=material.clone();mat.vertexColors=true;mat.color.set(0xaaa2b6);mat.side=T.DoubleSide;mat.roughness=.86;mat.metalness=.03;
 const color=new T.Color(Math.cos(mid)<0?0xa952aa:0x1cb4ef);
 mat.onBeforeCompile=shader=>{shader.uniforms.etchTint={value:color};shader.vertexShader='attribute float carving; varying float vEtch;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvEtch=carving;');shader.fragmentShader='uniform vec3 etchTint; varying float vEtch;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance += etchTint * vEtch * 0.78;');};
 mat.customProgramCacheKey=()=> 'foundation-rune-v2';
 const mesh=new T.Mesh(geo,mat);mesh.castShadow=false;mesh.receiveShadow=true;return mesh;
}