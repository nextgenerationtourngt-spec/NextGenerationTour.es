import * as T from '../assets/immersive/vendor/three.module.min.js';
import {makeTerrain} from './terrain-art.js';
import {makeReferenceRelic} from './relic-reference.js';
import assert from 'node:assert/strict';
let seed=12;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const noise=(x,y,z)=>.5+.22*Math.sin(x*1.7+y*2.3+z*.7),fb=noise;
for(const mobile of [()=>false,()=>true]){
 const scene=new T.Scene(),scans=[new T.SphereGeometry(.5,8,6),new T.IcosahedronGeometry(.5,1)];const mat=new T.MeshStandardMaterial(),paving=new T.MeshPhysicalMaterial();
 const t=makeTerrain({scene,scans,models:[],stone:mat,wetStone:mat,mossMat:mat,paving,masonry:mat,bronze:mat,cyan:mat,purple:mat,gold:mat,noise,fb,rand,X:3.15,Z:-3.5,mobile});
 assert.equal(t.islands.length,9);assert.equal(t.flags.geometry.attributes.grooveLight.count,t.flags.geometry.attributes.position.count);
 let verts=0,tri=0,meshes=0;scene.traverse(o=>{if(!o.isMesh)return;meshes++;const g=o.geometry;verts+=g.attributes.position.count;tri+=(g.index?.count??g.attributes.position.count)/3;for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));if(g.index)assert.ok(g.index.array.every(i=>i<g.attributes.position.count));});
 const relic=makeReferenceRelic({front:new T.Texture(),emission:new T.Texture(),normal:new T.Texture(),side:mat,rand});assert.equal(relic.shards.length,8);assert.ok(relic.core);
 const sh={vertexShader:'#include <begin_vertex>',fragmentShader:'#include <emissivemap_fragment>'};t.flags.material.onBeforeCompile(sh);assert.ok(sh.fragmentShader.includes('totalEmissiveRadiance += vGrooveLight;'));
 assert.ok(t.flags.geometry.attributes.grooveLight.array.some(x=>x>.8));console.log(mobile()?'mobile':'desktop',{verts,tri,meshes,runas:t.flags.geometry.attributes.grooveLight.count});
}
