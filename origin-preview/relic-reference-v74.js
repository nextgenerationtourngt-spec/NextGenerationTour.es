import * as T from '../assets/immersive/vendor/three.module.min.js';
// Reference contours traced in an 800 x 800 coordinate system. Every piece is a solid mesh.
const contours=[
[[391,24],[365,34],[335,45],[302,57],[281,74],[257,76],[239,93],[211,97],[189,106],[171,122],[173,132],[198,145],[221,163],[237,190],[258,214],[278,230],[304,210],[332,200],[359,191],[392,187]],
[[409,24],[434,35],[466,45],[491,65],[523,74],[548,89],[581,94],[608,109],[627,121],[627,133],[602,146],[579,162],[559,193],[540,220],[522,230],[498,213],[468,203],[440,192],[410,187]],
[[153,137],[140,147],[126,175],[109,187],[91,216],[84,242],[73,267],[69,293],[59,319],[50,350],[55,357],[218,357],[221,331],[231,307],[252,279],[279,254],[266,237],[239,213],[218,183],[192,161],[166,148]],
[[647,137],[660,146],[672,175],[690,189],[708,216],[716,242],[727,266],[730,293],[741,319],[748,349],[744,357],[581,357],[578,331],[568,308],[548,280],[521,254],[533,237],[560,213],[582,183],[608,161],[634,146]],
[[55,374],[219,374],[220,401],[231,430],[251,463],[276,491],[260,506],[238,528],[218,554],[193,578],[170,594],[157,609],[137,582],[125,560],[110,543],[93,513],[83,489],[74,463],[66,441],[62,414],[54,391]],
[[744,374],[581,374],[578,401],[566,430],[549,461],[524,491],[540,506],[561,529],[582,556],[606,580],[632,595],[645,609],[664,582],[675,559],[691,540],[707,512],[718,489],[726,461],[735,440],[739,414],[743,390]],
[[170,620],[193,608],[218,584],[239,557],[258,527],[280,506],[302,523],[327,535],[359,543],[392,550],[392,736],[373,727],[349,709],[328,700],[306,694],[279,680],[259,663],[233,661],[205,647],[187,639]],
[[630,620],[607,609],[581,584],[560,557],[542,527],[520,506],[497,523],[472,535],[442,543],[409,550],[409,736],[431,726],[450,710],[472,700],[496,693],[520,680],[541,664],[566,660],[595,647],[613,639]],
[[391,230],[410,230],[431,240],[455,260],[483,286],[503,308],[526,330],[541,349],[545,377],[538,405],[522,424],[497,448],[472,472],[444,490],[421,502],[409,506],[391,506],[375,501],[351,488],[326,468],[302,446],[278,425],[260,403],[255,378],[258,351],[275,330],[297,308],[320,285],[345,264],[369,242]]];
export function makeReferenceRelic({front,emission,normal,side,rand}){
 const carved=new T.MeshStandardMaterial({map:front,normalMap:normal,normalScale:new T.Vector2(.75,.75),emissiveMap:emission,emissive:0xffffff,emissiveIntensity:.95,roughness:.64,metalness:.10,color:0xffffff,envMapIntensity:.65});
 carved.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * 0.11;');};carved.customProgramCacheKey=()=> 'reference-relic-v1';
 const edge=side.clone();edge.color.set(0x797887);edge.roughness=.94;
 // V33: restore the original stone sidewalls; keep only a clean gold outer contour.
 const stoneSide=side.clone();
 stoneSide.roughness=Math.min(.98,stoneSide.roughness??.95);
 stoneSide.metalness=0.03;stoneSide.color.set(0xaaa0ac);stoneSide.aoMapIntensity=.50;stoneSide.emissive.set(0x241b26);stoneSide.emissiveIntensity=.19;
 const goldLip=new T.MeshStandardMaterial({color:0xffd18a,metalness:.60,roughness:.29,emissive:0xf8aa3c,emissiveIntensity:.70});
 const shards=[];let core;
 for(let i=0;i<contours.length;i++){const points=contours[i],shape=new T.Shape();points.forEach(([x,y],j)=>{let a=(x-400)/153,b=(365-y)/153;j?shape.lineTo(a,b):shape.moveTo(a,b)});shape.closePath();
 const body=new T.ExtrudeGeometry(shape,{depth:.62,bevelEnabled:true,bevelSize:.018,bevelThickness:.035,bevelSegments:2,steps:1});body.translate(0,0,-.40);const uv=body.attributes.uv,p=body.attributes.position;for(let k=0;k<p.count;k++)uv.setXY(k,p.getX(k)*.76+p.getZ(k)*.35,p.getY(k)*.76+p.getZ(k)*.65);
 const group=new T.Group(),solid=new T.Mesh(body,[edge,stoneSide]);solid.castShadow=true;solid.receiveShadow=true;group.add(solid);
 // Follow the real irregular contour at the rear shoulder, with no shared circular halo.
 const trace=points.map(([x,y])=>new T.Vector3((x-400)/153,(365-y)/153,-.365));trace.push(trace[0].clone());
 const rim=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(trace.slice(0,-1),true,'centripetal'),points.length*3,.018,6,true),goldLip);rim.name='Gold rear contour';group.add(rim);
 const frontTrace=trace.slice(0,-1).map(p=>new T.Vector3(p.x,p.y,.266));const frontGold=goldLip.clone();frontGold.emissiveIntensity=.36;frontGold.roughness=.36;const frontRim=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(frontTrace,true,'centripetal'),points.length*2,.011,5,true),frontGold);frontRim.name='Subtle gold front contour';group.add(frontRim);
 const geo=new T.ShapeGeometry(shape);geo.translate(0,0,.261);const a=geo.attributes.position,u=geo.attributes.uv;for(let k=0;k<a.count;k++)u.setXY(k,(a.getX(k)*153+400)/800,1-(365-a.getY(k)*153)/800);group.add(new T.Mesh(geo,carved));
 if(i===8){core=group;continue;}const cx=points.reduce((n,p)=>n+p[0],0)/points.length,cy=points.reduce((n,p)=>n+p[1],0)/points.length;shards.push({mesh:group,a:Math.atan2(365-cy,cx-400),phase:rand()*6.28});}
 return {carved,shards,core};}
