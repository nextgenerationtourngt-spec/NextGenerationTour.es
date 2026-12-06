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
 mount(X+5.8,-.35,-10.4,14.8,.8,-.12);
 mount(-12.2,-3.0,8.0,15.5,-1.15,-.19);
 mount(15.5,-3.5,10.4,15.0,2.35,.20);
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
 float density(vec3 p){float f=n(p*5.+vec3(time*.025,0.,0.))*.62+n(p*11.)*.25+n(p*23.)*.13;float edge=max(max(abs(p.x),abs(p.y)),abs(p.z))*2.;return smoothstep(.38,.74,f)*pow(max(0.,1.-edge),.6);}
 void main(){vec3 ro=localP;vec3 rd=normalize(worldP-cameraPosition);vec3 dir=normalize(vec3(rd.x/38.,rd.y/7.,rd.z/26.));vec3 inv=1./(dir+sign(dir)*.000001+vec3(.000001));vec3 t0=(-.5-ro)*inv,t1=(.5-ro)*inv;vec3 hi=max(t0,t1);float farT=max(0.,min(hi.x,min(hi.y,hi.z)));float stepT=farT/float(STEPS);vec4 acc=vec4(0.);for(int i=0;i<STEPS;i++){vec3 p=ro+dir*((float(i)+.5)*stepT);float d=density(p);float a=1.-exp(-d*stepT*5.);float light=clamp(.65+p.y*.6+(.5-density(p+vec3(.06,.08,-.06)))*.5,0.,1.);vec3 c=mix(vec3(.09,.12,.21),vec3(.53,.58,.72),light);acc.rgb+=(1.-acc.a)*a*c;acc.a+=(1.-acc.a)*a;}gl_FragColor=vec4(acc.rgb/max(acc.a,.0001),acc.a*fade*.62);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,defines:{STEPS:mobile()?14:28}});
 const fog=new T.Mesh(new T.BoxGeometry(1,1,1),mat);fog.position.set(X,-8.8,Z-7);fog.scale.set(38,7,26);scene.add(fog);
 return{update(time,p){mat.uniforms.time.value=time;mat.uniforms.fade.value=1-.36*p}};
}