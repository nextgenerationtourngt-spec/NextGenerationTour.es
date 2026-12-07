import * as T from '../assets/immersive/vendor/three.module.min.js';
import {engravedSector} from './engraved-stone.js';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const noise=(x,y,z)=>.5+.2*Math.sin(x+y+z),smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
const src=readFileSync(new URL('./origin.js',import.meta.url),'utf8');
const floorSrc=src.slice(src.indexOf(' const floorRadius='),src.indexOf(' const anchorsM='));
function check(g){for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));if(g.index)assert.ok(g.index.array.every(i=>i<g.attributes.position.count));}
for(const low of [false,true]){
 const signatures=[];
 for(let i=0;i<9;i++){const a=Math.PI/2-Math.PI/9+i*Math.PI*2/9+.025,b=a+Math.PI*2/9-.05;const m=engravedSector({inner:2.58,outer:3.43,a,b,index:i,material:new T.MeshStandardMaterial(),noise,low});check(m.geometry);const attr=m.geometry.attributes.carving;assert.ok(attr.array.some(x=>x>.6));signatures.push(attr.array.reduce((a,b)=>a+b,0).toFixed(2));const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <emissivemap_fragment>'};m.material.onBeforeCompile(shader);assert.ok(shader.fragmentShader.includes('etchTint * vEtch'));}
 assert.equal(new Set(signatures).size,9);
 const scene=new T.Scene(),missionFloor=new T.MeshPhysicalMaterial();const mesh=(parent,g,m,x,y,z)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o;};
 const floor=new Function('T','scene','missionFloor','mesh','X','mobile','noise','smooth',floorSrc+'\nreturn floor;')(T,scene,missionFloor,mesh,3.15,()=>low,noise,smooth);check(floor.geometry);
 const p=floor.geometry.attributes.position,e=floor.geometry.attributes.ringLight;let bottom=0,lit=0,err=0;for(let i=0;i<p.count;i++){let r=Math.hypot(p.getX(i),p.getZ(i)),d=Math.min(...[1.8,2.08,2.9,3.8].map(v=>Math.abs(v-r)));if(d<.0001){assert.ok(Math.abs(p.getY(i)+.072)<.001);bottom++;}if(e.getX(i)+e.getY(i)+e.getZ(i)>.01){lit++;if(d>.04)err++;}}assert.ok(bottom>400&&lit>0);assert.equal(err,0);assert.ok(floor.geometry.attributes.normal.array.some((v,i)=>i%3===1&&v>.99));const sh={vertexShader:'#include <begin_vertex>',fragmentShader:'#include <emissivemap_fragment>'};floor.material.onBeforeCompile(sh);assert.ok(sh.fragmentShader.includes('vRingLight'));console.log(low?'mobile':'desktop','nine distinct carved motifs and 4 recessed glowing rings', {bottom,lit,signatures});
}
