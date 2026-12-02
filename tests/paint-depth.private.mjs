import assert from 'node:assert/strict';
import {test} from 'node:test';
import {paintBackToFront} from '../src/paint-depth.ts';
const square=z=>[[-1,-1,z],[1,-1,z],[1,1,z],[-1,1,z]];
test('depth ordering does not depend on input order or plane winding',()=>{
 for(const reverse of [false,true]){
  const calls=[];
  const polys=[2,6,4].map(z=>({vertices:reverse?square(z).reverse():square(z),paint:()=>calls.push(z)}));
  paintBackToFront(polys);
  assert.deepEqual(calls,[6,4,2]);
 }
});
test('a crossing surface is split at the true depth plane and painted on both sides',()=>{
 const calls=[];
 paintBackToFront([
   {vertices:square(3),paint:()=>calls.push({name:'splitter'})},
   {vertices:[[0,-1,1],[0,1,1],[0,1,5],[0,-1,5]],paint:verts=>calls.push({name:'crossing',depth:verts.map(v=>v[2])})},
 ]);
 assert.deepEqual(calls.map(x=>x.name),['crossing','splitter','crossing']);
 assert.deepEqual(calls[0].depth.sort((a,b)=>a-b),[3,3,5,5]);
 assert.deepEqual(calls[2].depth.sort((a,b)=>a-b),[1,1,3,3]);
});
test('a fully degenerate surface has nothing to paint',()=>{
 let painted=false;
 paintBackToFront([{vertices:[[0,0,2],[1,0,2],[2,0,2]],paint:()=>{painted=true;}}]);
 assert.equal(painted,false);
});
