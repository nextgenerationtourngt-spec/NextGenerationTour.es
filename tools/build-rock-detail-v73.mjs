import fs from 'node:fs/promises';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer';
await Promise.all([MeshoptDecoder.ready,MeshoptSimplifier.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
const out=[];
for(const name of ['rock_face_a.glb','rock_face_b.glb']){
 const doc=await io.read('assets/immersive/media/'+name),pr=doc.getRoot().listMeshes()[0].listPrimitives()[0];
 const pos=pr.getAttribute('POSITION'),indices=new Uint32Array(pr.getIndices().getArray());
 const vertices=pos.getCount(),positions=new Float32Array(vertices*3),p=[0,0,0];
 for(let i=0;i<vertices;i++){pos.getElement(i,p);positions.set(p,i*3);}
 const target=Math.floor(indices.length*.28/3)*3;
 const [simplified,error]=MeshoptSimplifier.simplify(indices,positions,3,target,.06);
 if(simplified.length>=indices.length||simplified.length%3!==0)throw Error('LOD did not simplify '+name);
 let hash=2166136261;for(const v of indices)hash=Math.imul(hash^v,16777619);
 out.push({name,vertices,originalIndices:indices.length,hash:hash>>>0,indices:Array.from(simplified),error});
 console.log(name,'original',indices.length/3,'LOD',simplified.length/3,'error',error);
}
await fs.writeFile('origin-preview/rock-detail-v73.json',JSON.stringify(out));
