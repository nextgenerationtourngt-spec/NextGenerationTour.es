import * as T from '../assets/immersive/vendor/three.module.min.js';
export async function mountScannedTrees({scene,gltf,media,X,mobile,world}){
 const asset=await gltf.loadAsync(new URL('island_tree_02-web.glb',media).href);
 const original=asset.scene; original.updateMatrixWorld(true);
 const bounds=new T.Box3().setFromObject(original),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
 if(size.y<=.001||size.x<=.001)throw Error('Invalid tree geometry');
 const tree=new T.Group();tree.name='Scanned coastal trees';scene.add(tree);
 original.traverse(o=>{if(!o.isMesh)return; o.castShadow=!mobile();o.receiveShadow=true;
  const mats=Array.isArray(o.material)?o.material:[o.material];
  for(const m of mats){if(m.isMeshStandardMaterial){m.envMapIntensity=.84; if(m.transparent||m.alphaTest>0){m.transparent=false;m.alphaTest=.48;m.depthWrite=true;m.side=T.DoubleSide}}}
 });
 function mount(x,y,z,height,angle,tilt=0){
  const root=new T.Group(),model=original.clone(true); model.position.sub(center);model.position.y+=size.y*.5;
  root.add(model);root.position.set(x,y,z);root.rotation.set(0,angle,tilt);root.scale.setScalar(height/size.y);tree.add(root);return root
 }
 // Full scanned trunk and canopy. Foreground trees are rooted outside the camera corridor.
 mount(X+8.1,-1.5,-13.6,15.8,.8,-.12);
 // Left foreground tree removed: preserve open space behind hero copy.
 mount(18.8,-3.5,7.0,15.0,2.35,.20);
 world.dataset.tree='island_tree_02-web';
 return tree;
}
// Low-resolution-density integration in actual scene-space boxes. No background photograph.
export function makeAtmosphere(scene,X,Z,mobile){
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.FrontSide,uniforms:{time:{value:0},fade:{value:1}},
 vertexShader:'varying vec3 localP; varying vec3 worldP; void main(){localP=position;worldP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(worldP,1.);}',
 fragmentShader:`
 varying vec3 localP;varying vec3 worldP;uniform float time;uniform float fade;
 float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
 float density(vec3 p){float f=n(p*3.2+vec3(time*.018,0.,0.))*.68+n(p*6.8)*.22+n(p*13.0)*.10;float edge=max(max(abs(p.x),abs(p.y)),abs(p.z))*2.;return smoothstep(.48,.82,f)*pow(max(0.,1.-edge),1.2);}
 void main(){vec3 ro=localP;vec3 rd=normalize(worldP-cameraPosition);vec3 dir=normalize(vec3(rd.x/38.,rd.y/7.,rd.z/26.));vec3 inv=1./(dir+sign(dir)*.000001+vec3(.000001));vec3 t0=(-.5-ro)*inv,t1=(.5-ro)*inv;vec3 hi=max(t0,t1);float farT=max(0.,min(hi.x,min(hi.y,hi.z)));float stepT=farT/float(STEPS);vec4 acc=vec4(0.);for(int i=0;i<STEPS;i++){vec3 p=ro+dir*((float(i)+.5)*stepT);float d=density(p);float a=1.-exp(-d*stepT*5.);float light=clamp(.65+p.y*.6+(.5-density(p+vec3(.06,.08,-.06)))*.5,0.,1.);vec3 c=mix(vec3(.10,.12,.20),vec3(.42,.47,.60),light);acc.rgb+=(1.-acc.a)*a*c;acc.a+=(1.-acc.a)*a;}gl_FragColor=vec4(acc.rgb/max(acc.a,.0001),acc.a*fade*.22);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,defines:{STEPS:mobile()?14:28}});
 const fog=new T.Mesh(new T.BoxGeometry(1,1,1),mat);fog.position.set(X,-8.8,Z-7);fog.scale.set(38,7,26);// The original cloud sprites and low mist give depth without a per-pixel raymarch.
 fog.visible=false;scene.add(fog);
 // Six low world-space mist layers with continuous density and smooth distant falloff.
 // They are horizontal and depth-tested: rocks and steps occlude the fog naturally.
 const mistU={time:{value:0},fade:{value:1},islandX:{value:X}};
 const mistMat=new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,side:T.DoubleSide,toneMapped:false,uniforms:mistU,
 vertexShader:`varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
 fragmentShader:`varying vec3 wp;uniform float time,fade,islandX;
 float h(vec3 p){p=fract(p*.3183099+.1)*17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
 void main(){float u=clamp((17.4-wp.z)/19.8,0.,1.);float center=mix(-.12,islandX,u*u*(3.-2.*u));float grade=-1.38+clamp(16.9-wp.z,0.,15.)*.092;float d=abs(wp.x-center);float side=smoothstep(1.25,3.9,d);
 float level=mix(grade-.57,grade-1.30,side);float height=exp(-pow((wp.y-level)/mix(.35,.92,side),2.));
 vec3 q=wp*vec3(.30,.83,.25)+vec3(time*.09,0.,-time*.052);float warp=n(q*.78);float a=n(q+vec3(warp*1.4,0.,warp*.8));float b=n(q*2.13);float wisps=smoothstep(.28,.80,a*.72+b*.28);
 float edge=1.-smoothstep(22.,48.,length((wp.xz-vec2(islandX,2.))*vec2(1.,.84)));float alpha=height*wisps*edge*mix(.014,.095,side)*fade;
 vec3 tint=mix(vec3(.30,.20,.43),vec3(.31,.48,.62),smoothstep(islandX-6.,islandX+7.,wp.x));tint+=vec3(.10)*wisps;gl_FragColor=vec4(tint,alpha);}`});
 const mistGeo=new T.PlaneGeometry(130,130);const layers=mobile()?2:3;
 for(let i=0;i<layers;i++){const m=new T.Mesh(mistGeo,mistMat);m.rotation.x=-Math.PI/2;m.position.set(X,-3.1+i*(2.95/(layers-1)),2.);m.name='Continuous low mist layer '+i;scene.add(m);}
 return{update(time,p){mat.uniforms.time.value=time;mat.uniforms.fade.value=1-.36*p;mistU.time.value=time;mistU.fade.value=1.-.55*p;}};
}
