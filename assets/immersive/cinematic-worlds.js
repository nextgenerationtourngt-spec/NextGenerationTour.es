import * as T from './vendor/three.module.min.js';
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';
import {MeshoptDecoder} from './vendor/libs/meshopt_decoder.module.js';
export {T};
export async function createWorlds(renderer,cards){
 const media=new URL('./media/',import.meta.url), loader=new T.TextureLoader(), gltf=new GLTFLoader();gltf.setMeshoptDecoder(MeshoptDecoder);
 const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), V=0x89226e,B=0x1cb4ef,L=0x93dded, clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t;
 async function tex(name,color=false,optional=false){try{let t=await loader.loadAsync(new URL(name,media).href);if(color)t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t}catch(e){if(optional)return null;throw e}}
 const [col,norm,rough,wet,wetN,wetR,islandPhoto,artifactPhoto,museumPhoto,scan]=await Promise.all([tex('dark_stone_color.webp',true),tex('dark_stone_normal.webp'),tex('dark_stone_orm.webp'),tex('wet_rock_color.webp',true),tex('wet_rock_normal.webp'),tex('wet_rock_orm.webp'),tex('references/island.webp',true,true),tex('references/artifact.webp',true,true),tex('references/museum.webp',true,true),gltf.loadAsync(new URL('standing_stone_broad.glb',media).href)]);
 for(const t of [col,norm,rough,wet,wetN,wetR])t.wrapS=t.wrapT=T.RepeatWrapping;
 const basalt=new T.MeshStandardMaterial({map:wet,normalMap:wetN,roughnessMap:wetR,roughness:.94,metalness:0,color:0xe0e0eb,normalScale:new T.Vector2(1.1,1.1)});
 const marble=new T.MeshStandardMaterial({color:0xc9bdae,map:col,normalMap:norm,normalScale:new T.Vector2(.22,.22),roughness:.49});
 const brass=new T.MeshStandardMaterial({color:0x998165,metalness:.7,roughness:.34});
 const metal=new T.MeshStandardMaterial({color:0x171b25,metalness:.8,roughness:.27});
 const glass=new T.MeshPhysicalMaterial({color:0x131d2b,metalness:.38,roughness:.12,clearcoat:1,clearcoatRoughness:.07});
 const emit=(c,e=.7)=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:e,roughness:.4});
 const cyan=emit(B,1.1),violet=emit(V,1.3),ice=emit(L,.65);
 function world(color,amb=1.8){let s=new T.Scene();s.background=new T.Color(color);let hemi=new T.HemisphereLight(0xe2efff,0x413749,amb),key=new T.DirectionalLight(0xffeedc,2.8);key.position.set(-6,9,8);s.add(hemi,key);return{s,hemi,key,c:new T.PerspectiveCamera(43,innerWidth/innerHeight,.05,150)}}
 function mesh(p,g,m,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o}
 function box(p,x,y,z,w,h,d,m){return mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z)}
 function cyl(p,x,y,z,rt,rb,h,m,n=48){return mesh(p,new T.CylinderGeometry(rt,rb,h,n),m,x,y,z)}
 function ring(p,x,y,z,r,t,m,flat=false){let o=mesh(p,new T.TorusGeometry(r,t,8,80),m,x,y,z);if(flat)o.rotation.x=-Math.PI/2;return o}
 function line(p,pts,r,m){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>v(...a))),64,r,7,false),m)}
 function light(p,c,i,x,y,z,range=20){let l=new T.PointLight(c,i,range,2);l.position.set(x,y,z);p.add(l);return l}
 scan.scene.updateMatrixWorld(true);let src;scan.scene.traverse(o=>{if(o.isMesh&&(!src||o.geometry.attributes.position.count>src.geometry.attributes.position.count))src=o});if(!src)throw Error('Invalid rock scan');
 let rg=src.geometry.index?src.geometry.toNonIndexed():src.geometry.clone(),p=rg.attributes.position,fp=new Float32Array(p.count*3);
 for(let i=0;i<p.count;i++){fp[i*3]=p.getX(i);fp[i*3+1]=p.getY(i);fp[i*3+2]=p.getZ(i)}rg.setAttribute('position',new T.BufferAttribute(fp,3));rg.deleteAttribute('normal');rg.applyMatrix4(src.matrixWorld);rg.computeBoundingBox();let bounds=rg.boundingBox,sz=bounds.getSize(v()),ce=bounds.getCenter(v());rg.translate(-ce.x,-ce.y,-ce.z);rg.scale(1/sz.y,1/sz.y,1/sz.y);rg.computeVertexNormals();p=rg.attributes.position;let uv=new Float32Array(p.count*2);
 for(let i=0;i<p.count;i+=3){let a=v().fromBufferAttribute(p,i),b=v().fromBufferAttribute(p,i+1),c=v().fromBufferAttribute(p,i+2),n=b.sub(a).cross(c.sub(a)).normalize();for(let j=0;j<3;j++){let k=i+j;uv[k*2]=(Math.abs(n.x)>Math.abs(n.z)?p.getZ(k):p.getX(k))*2;uv[k*2+1]=p.getY(k)*2}}rg.setAttribute('uv',new T.BufferAttribute(uv,2));
 function rock(parent,x,y,z,h,sx=1,sy=1,rot=0,m=basalt){let o=mesh(parent,rg,m,x,y,z);o.scale.set(h*sx,h*sy,h);o.rotation.set(.12,rot,.08);return o}
 // Front projection on a relief mesh; the near rocks and relic are actual 3D.
 function relief(parent,photo,w,h,z,y,brand){if(!photo)return;const g=new T.PlaneGeometry(w,h,72,42),a=g.attributes.position;
 for(let i=0;i<a.count;i++){let x=a.getX(i)/w,yy=a.getY(i)/h;let depth=brand?1.6*Math.exp(-Math.pow(x/.29,2)-Math.pow((yy+.12)/.28,2))+.4*Math.exp(-Math.pow((Math.abs(x)-.43)/.12,2)):1.3*Math.exp(-Math.pow((Math.abs(x)-.4)/.17,2));a.setZ(i,depth)}g.computeVertexNormals();
 const m=new T.ShaderMaterial({uniforms:{photo:{value:photo},brand:{value:brand?1:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D photo;uniform float brand;varying vec2 u;void main(){vec3 c=texture2D(photo,u).rgb;float lum=dot(c,vec3(.2126,.7152,.0722));float green=smoothstep(.015,.20,c.g-c.r)*smoothstep(.01,.18,c.g-c.b);float warm=smoothstep(.05,.24,c.r-c.b)*smoothstep(.15,.55,lum);vec3 energy=mix(vec3(.537,.133,.431),vec3(.11,.706,.937),smoothstep(.15,.85,u.x));c=mix(c,mix(vec3(lum*.8),energy*(.45+lum*.9),.65),brand*clamp(green*.85+warm*.7,0.,.9));gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});mesh(parent,g,m,0,y,z)}
 const island=world(0x141025);island.s.fog=new T.FogExp2(0x191729,.013);relief(island.s,islandPhoto,41,23,-20,3,true);
 const land=new T.Group();land.position.set(.8,-1.4,-1.8);island.s.add(land);rock(land,0,0,0,3.6,2.4,.32,.2);
 for(let i=0;i<9;i++){let a=i*6.283/9,r=rock(land,Math.cos(a)*2.5,-1-Math.sin(a*3)*.2,Math.sin(a)*1.35,2.1,1,1.15,a);r.rotation.z=Math.PI+.12*Math.sin(a)}
 for(let i=0;i<5;i++){let a=i*2.4;rock(island.s,Math.cos(a)*8,1.4+Math.sin(a*2)*2,-8-i,2,.9,.8,a)}
 const artifact=new T.Group();artifact.position.set(.8,2,-.2);island.s.add(artifact);const front=artifactPhoto?new T.MeshStandardMaterial({map:artifactPhoto,roughness:.72,metalness:.05,emissive:0xffffff,emissiveMap:artifactPhoto,emissiveIntensity:.17}):basalt,shards=[];
 function boundary(a,o){return o?2.45+.10*Math.sin(a*7.4)+.10*Math.sin(a*13.9)+.04*Math.sin(a*36):1.28+.055*Math.sin(a*8.5)}
 function extrude(shape,depth){let g=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:.06,bevelThickness:.075,bevelSegments:3,steps:1});g.translate(0,0,-depth*.5);const p=g.attributes.position,u=g.attributes.uv;for(let k=0;k<p.count;k++){let x=p.getX(k),y=p.getY(k),z=p.getZ(k);u.setXY(k,z>depth*.35?.5+x/5.58:x*.38+z*.22,z>depth*.35?.5+y/5.58:y*.38+z*.22)}g.computeVertexNormals();return g}
 for(let i=0;i<8;i++){let a0=i*Math.PI/4+.026,a1=(i+1)*Math.PI/4-.026,s=new T.Shape();for(let j=0;j<=24;j++){let a=mix(a0,a1,j/24),r=boundary(a,true);j===0?s.moveTo(r*Math.cos(a),r*Math.sin(a)):s.lineTo(r*Math.cos(a),r*Math.sin(a))}for(let j=24;j>=0;j--){let a=mix(a0,a1,j/24),r=boundary(a,false);s.lineTo(r*Math.cos(a),r*Math.sin(a))}s.closePath();let m=mesh(artifact,extrude(s,.46),[front,basalt]),a=(a0+a1)/2;shards.push({m,a});if(!artifactPhoto){let pts=[];for(let j=0;j<=16;j++){let t=mix(a0,a1,j/16),r=1.67+.15*Math.sin(j*.4);pts.push([Math.cos(t)*r,Math.sin(t)*r,.32])}line(m,pts,.024,i<4?violet:cyan)}}
 let s=new T.Shape();[[-.88,0],[-.64,.45],[0,.88],[.64,.45],[.88,0],[.64,-.45],[0,-.88],[-.64,-.45]].forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();let core=mesh(artifact,extrude(s,.42),[front,basalt]);
 if(!artifactPhoto){let c=document.createElement('canvas');c.width=512;c.height=256;let x=c.getContext('2d');x.font='bold 132px Georgia';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#dce8f5';x.fillText('NGT',256,128);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;mesh(core,new T.PlaneGeometry(1.5,.75),new T.MeshBasicMaterial({map:t,transparent:true}),0,0,.32)}
 light(island.s,V,34,-3,3,3);light(island.s,B,36,4,3,3);
 // Black wraparound wearable; separate lens, frame, bridge and temples.
 const wear=world(0x080b12,1.6),glasses=new T.Group(),pieces=[];wear.s.add(glasses);
 function lens(sign,frame){let s=new T.Shape();s.moveTo(.05*sign,.19);s.bezierCurveTo(.35*sign,.41,.89*sign,.48,1.19*sign,.27);s.bezierCurveTo(1.32*sign,.17,1.29*sign,-.28,1.04*sign,-.36);s.bezierCurveTo(.68*sign,-.51,.32*sign,-.41,.17*sign,-.17);s.bezierCurveTo(.11*sign,-.06,.06*sign,.02,.05*sign,.19);let g=new T.ExtrudeGeometry(s,{depth:frame?.075:.04,bevelEnabled:true,bevelSize:frame?.036:.013,bevelThickness:.025,bevelSegments:4,curveSegments:32}),a=g.attributes.position;for(let i=0;i<a.count;i++)a.setZ(i,a.getZ(i)-.16*a.getX(i)*a.getX(i));g.computeVertexNormals();return g}
 function part(g,m,o,spread,r=[0,0,0]){let x=mesh(glasses,g,m);pieces.push({m:x,origin:v(...o),spread:v(...spread),rot:v(...r)})}
 for(const k of [-1,1]){part(lens(k,true),metal,[0,0,-.035],[k*2.4,.85,-.6],[0,k*.5,k*.17]);part(lens(k,false),glass,[0,0,.045],[k*2.9,-.8,1],[0,k*.75,k*.28]);part(new T.BoxGeometry(.16,.18,1.32),metal,[k*1.22,.10,-.68],[k*2.1,.6,-1.8],[.15,k*.5,.35])}part(new T.BoxGeometry(.31,.13,.13),metal,[0,.13,.01],[0,2,0],[.4,0,.5]);light(wear.s,L,13,3,3,3);light(wear.s,V,8,-3,1,3);
 // Museum: photographic relief at the far end plus actual floor, vaulted roof, columns and exhibits.
 const museum=world(0x35333a,2.15);museum.s.fog=new T.FogExp2(0x55545b,.012);relief(museum.s,museumPhoto,32,18,-23,6,false);
 box(museum.s,0,-.14,-4,26,.25,43,new T.MeshStandardMaterial({color:0x918c83,roughness:.33,metalness:.12,map:col,normalMap:norm,normalScale:new T.Vector2(.12,.12)}));
 const wall=new T.MeshStandardMaterial({color:0x574249,roughness:.67});
 for(let i=0;i<7;i++){let z=8-i*4.8;for(const k of [-1,1]){let x=k*10.5;box(museum.s,x,.32,z,1.7,.64,1.7,marble);cyl(museum.s,x,3.25,z,.4,.55,5.6,marble,32);cyl(museum.s,x,6.05,z,.73,.59,.38,marble);box(museum.s,x,6.34,z,1.6,.22,1.6,marble);if(i<6)box(museum.s,k*12,3.2,z-2.4,.35,6.4,4.5,wall)}let pts=[];for(let j=0;j<=28;j++){let a=j*Math.PI/28;pts.push([10.5*Math.cos(a),6.4+4.6*Math.sin(a),z])}line(museum.s,pts,.16,marble)}
 for(let i=0;i<9;i++)box(museum.s,-10.4+i*2.6,.005,-4,.025,.008,42,brass);
 for(let i=0;i<7;i++)box(museum.s,0,.007,7-i*4.8,24,.009,.035,brass);
 const skylight=emit(0xddeef8,.7);for(let i=0;i<6;i++)for(let j=0;j<8;j++){let x=-9.1+j*2.6,z=5-i*4.8,m=box(museum.s,x,6.6+4.5*Math.sqrt(Math.max(0,1-(x/10.6)**2)),z,2.48,.045,4.55,skylight);m.rotation.z=-Math.atan(x/9.5)*.65}
 const museumLight=light(museum.s,0xffe7c8,70,0,7,0,26),themeLight=light(museum.s,B,0,0,4,-5,24),palette=[0xc98b55,V,0x43c0ef,0xe7c58c,0xc58a63,B,0xe3bd83];
 function family(parent,i,scale=1){let g=new T.Group();parent.add(g);g.scale.setScalar(scale);const m=emit(palette[i],.5),neutral=i===3||i===4||i===6?marble:metal;
 if(i===0){let hull=mesh(g,new T.SphereGeometry(1,32,16,0,Math.PI*2,0,Math.PI/2),neutral);hull.rotation.z=Math.PI;hull.scale.set(1.6,.53,.65);cyl(g,0,.6,0,.035,.05,1.6,brass);let sail=mesh(g,new T.PlaneGeometry(1.35,.8),new T.MeshStandardMaterial({color:0xd6c4a7,side:T.DoubleSide,roughness:.85}),0,.78,0);sail.rotation.y=.14}
 else if(i===1){for(let j=0;j<3;j++){let a=j*2.1,o=mesh(g,new T.OctahedronGeometry(.48+(j===0?.2:0)),m,Math.cos(a)*.62,.55+Math.sin(a)*.16,Math.sin(a)*.55);o.scale.y=1.8;o.rotation.z=.3*Math.sin(a)}ring(g,0,.38,0,1.05,.018,m,true)}
 else if(i===2){for(let j=0;j<5;j++){let a=j*6.28/5,o=mesh(g,j%2?new T.TorusGeometry(.28,.09,12,24):new T.SphereGeometry(.28,24,16),emit([L,0xa952aa,B,0xe2bd85,V][j],.25),Math.cos(a)*.75,.55+Math.sin(a)*.26,Math.sin(a)*.45);o.rotation.set(a,.4,a*.3)}}
 else if(i===3){cyl(g,0,.06,0,.46,.53,.13,neutral);let o=mesh(g,new T.SphereGeometry(.47,32,24),neutral,0,.62,0);o.scale.set(.83,1.35,.76);mesh(g,new T.SphereGeometry(.29,32,24),neutral,0,1.18,0)}
 else if(i===4){rock(g,0,.38,0,1.03,1.1,1,.2,marble);ring(g,0,.48,.49,.4,.033,brass);box(g,0,.48,.51,.05,.61,.04,brass)}
 else if(i===5){for(let j=0;j<3;j++){let o=ring(g,0,.66,0,.4+j*.24,.035,m);o.rotation.set(.3*j,.8*j,.4*j)}mesh(g,new T.IcosahedronGeometry(.26,1),metal,0,.66,0)}
 else{let pts=[[.01,0],[.4,.03],[.5,.28],[.44,.62],[.25,.84],[.3,.99]].map(p=>new T.Vector2(...p));mesh(g,new T.LatheGeometry(pts,48),neutral,0,.08,0);for(let j=0;j<3;j++)ring(g,0,.27+j*.19,0,.44-j*.04,.018,brass,true)}return g}
 const stations=new T.Group(),themes=new T.Group(),points=[],objects=[],themeGroups=[];museum.s.add(stations,themes);
 for(let i=0;i<cards.length;i++){let x=(i-(cards.length-1)/2)*2.42,z=-5.3-Math.abs(i-3)*.28;box(stations,x,.53,z,1.57,1.06,1.6,marble);box(stations,x,1.07,z,1.66,.1,1.68,brass);let g=family(stations,i,.78);g.position.set(x,1.18,z);objects.push(g);points.push(v(x,1.0,z+.78));
 let th=new T.Group();th.visible=false;themes.add(th);const central=family(th,i,3.15);central.position.set(1.1,.48,-6.2);for(let j=0;j<7;j++){let a=j*6.28/7,o=family(th,i,.65+(j%3)*.14);o.position.set(Math.cos(a)*6,1.2+(j%3)*.42,-6+Math.sin(a)*4.1)}let r=ring(th,0,.06,-6,5,.028,emit(palette[i],1.1),true);themeGroups.push({g:th,central,ring:r});
 // Original catalogue art becomes a recessed virtual window during the transformed museum.
 if(cards[i].img){let t=loader.load(cards[i].img,undefined,undefined,()=>{});t.colorSpace=T.SRGBColorSpace;const mat=new T.MeshBasicMaterial({map:t,transparent:true,opacity:.74,depthWrite:false});let o=mesh(th,new T.PlaneGeometry(7.5,4.2),mat,0,3.4,-12);o.rotation.y=.02;box(th,0,1.19,-12,7.6,.055,.055,cyan)}
 }
 function studio(contact=false){let w=world(contact?0x101522:0x12121e);w.s.fog=new T.FogExp2(0x181525,.024);box(w.s,0,-.16,-4,34,.25,36,new T.MeshStandardMaterial({color:0x242530,roughness:.29,metalness:.22,map:wet,normalMap:wetN,normalScale:new T.Vector2(.25,.25)}));for(let i=0;i<7;i++){let x=-12+i*4;box(w.s,x,3,-13,3.78,6,.55,basalt);box(w.s,x,3.05,-12.68,.018,5.6,.02,i%2?cyan:violet)}light(w.s,V,35,-5,4,-5);light(w.s,B,45,5,4,2);
 if(!contact){cyl(w.s,2.8,.3,-4,2.4,2.6,.6,basalt);let g=new T.Group();g.position.set(2.8,2.65,-4);w.s.add(g);for(let i=0;i<6;i++){let a=i*6.28/6,o=rock(g,Math.cos(a)*1.48,Math.sin(a)*.75,0,1.2,1,.65,a);o.rotation.z=a}ring(g,0,0,0,1.42,.024,cyan);ring(g,0,0,0,1.75,.014,violet);w.center=mesh(g,new T.OctahedronGeometry(.7,1),new T.MeshPhysicalMaterial({color:0x6588a2,metalness:.5,roughness:.18,clearcoat:1}));w.object=g}
 else for(let i=0;i<3;i++){rock(w.s,-4+i*1.8,.75,-6,2.8,1,.65,i);ring(w.s,-4+i*1.8,2.1,-6,1.1,.019,i%2?violet:cyan)}return w}
 const business=studio(),contact=studio(true);
 return{island,wear,museum,business,contact,artifact,shards,core,glasses,pieces,stations,themes,points,objects,themeGroups,themeLight,museumLight,palette,referenceCount:[islandPhoto,artifactPhoto,museumPhoto].filter(Boolean).length}
}
