import * as T from '../assets/immersive/vendor/three.module.min.js';
const TAU=Math.PI*2;
function dist(x,y,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/Math.max(1e-8,dx*dx+dy*dy)));return Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t)}
function curve(fn,n=50){return Array.from({length:n+1},(_,i)=>fn(i/n*TAU))}
function tree(){const paths=[[[0,-.30],[0,.03],[-.03,.27]],[[0,-.12],[-.13,-.02],[-.23,.14]],[[0,-.03],[.15,.06],[.25,.20]],[[-.13,-.02],[-.14,.13]],[[.15,.06],[.12,.22]],[[-.03,.17],[-.14,.26]]];for(const p of [[-.03,.27],[-.23,.14],[.25,.20],[-.14,.13],[.12,.22],[-.14,.26]])paths.push(curve(t=>[p[0]+.021*Math.cos(t),p[1]+.021*Math.sin(t)],12));return paths}
function glyph(i){if(i===2||i===3||i===8||i===9)return [curve(t=>[.19*Math.sin(t)*Math.cos(t)*2,.30*Math.sin(t)],72),[[0,-.35],[0,.35]]];if(i%3===0)return tree();if(i%3===1)return [[[0,.32],[.065,.09],[.23,0],[.065,-.09],[0,-.32],[-.065,-.09],[-.23,0],[-.065,.09],[0,.32]],[[0,-.17],[0,.17]]];return [[[0,-.29],[.16,-.05],[0,.24],[-.16,-.05],[0,-.29]],[[-.26,.09],[-.12,.21],[0,.16],[.12,.21],[.26,.09]]]}
export function engravedSector({inner,outer,a,b,index,material,noise,low=false}){
 const mid=(a+b)*.5,paths=glyph(index),A=low?76:124,R=low?44:72,W=A+1;
 const pos=[],uv=[],ids=[],depth=[],colors=[];
 const dark=new T.Color(0x514859),lit=new T.Color(0xcac5cd),c=new T.Color();
 const edge=(r,t)=>Math.min(r-inner,outer-r,(t-a)*r,(b-t)*r);
 function sample(x,y){let d=10;for(const p of paths)for(let k=1;k<p.length;k++)d=Math.min(d,dist(x,y,p[k-1],p[k]));return d}
 for(let side=0;side<2;side++)for(let j=0;j<=R;j++)for(let k=0;k<=A;k++){
  const t=a+(b-a)*k/A,r=inner+(outer-inner)*j/R,e=edge(r,t),x=r*Math.cos(t),y=r*Math.sin(t);
  const xx=-Math.sin(mid)*x+Math.cos(mid)*y,yy=Math.cos(mid)*x+Math.sin(mid)*y-(inner+outer)*.5;
  const d=sample(xx,yy),g=side===0?Math.max(0,1-d/.039):0,glow=side===0?Math.max(0,1-d/.016):0;
  const rough=(noise(x*17,y*17,index*.7)-.5)*.036,bevel=.065*(1-Math.min(1,e/.09));
  let z=(side===0?1:-1)*(.30-bevel+rough)-(side===0?g*g*.082:0);
  pos.push(x,y,z);uv.push(x*.58+z*.14,y*.58+z*.14);depth.push(glow*glow);
  c.copy(lit).lerp(dark,g*.83).multiplyScalar(.88+noise(x*3,y*3,index)*.24);colors.push(c.r,c.g,c.b);
  if(j<R&&k<A){const n=side*W*(R+1)+j*W+k; if(side===0)ids.push(n,n+W,n+1,n+1,n+W,n+W+1);else ids.push(n,n+1,n+W,n+1,n+W+1,n+W)}
 }
 const n=W*(R+1),loop=[];for(let k=0;k<=A;k++)loop.push(k);for(let j=1;j<=R;j++)loop.push(j*W+A);for(let k=A-1;k>=0;k--)loop.push(R*W+k);for(let j=R-1;j>0;j--)loop.push(j*W);
 for(let k=0;k<loop.length;k++){const a=loop[k],b=loop[(k+1)%loop.length];ids.push(a,b,a+n,b,b+n,a+n)}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setAttribute('carving',new T.Float32BufferAttribute(depth,1));geo.setIndex(ids);geo.computeVertexNormals();
 const mat=material.clone();mat.vertexColors=true;mat.color.set(0xaaa2b6);mat.side=T.DoubleSide;mat.roughness=.86;mat.metalness=.03;
 const color=new T.Color(Math.cos(mid)<0?0xa952aa:0x1cb4ef);
 mat.onBeforeCompile=shader=>{shader.uniforms.etchTint={value:color};shader.vertexShader='attribute float carving; varying float vEtch;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvEtch=carving;');shader.fragmentShader='uniform vec3 etchTint; varying float vEtch;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance += etchTint * vEtch * 0.36;');};
 mat.customProgramCacheKey=()=> 'stone-etch-v1';
 const mesh=new T.Mesh(geo,mat);mesh.castShadow=false;mesh.receiveShadow=true;return mesh;
}