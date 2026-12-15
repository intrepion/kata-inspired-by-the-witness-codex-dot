import assert from 'node:assert/strict';
import { test } from 'node:test';
import { registerHooks } from 'node:module';
import { panels } from '../src/walk-domain.ts';

test('a completed garden remains playable when its optional WebGL renderer is unavailable',async()=>{
 const nodes=new Map(), frames=[];
 let removed=false;
 const elem=id=>{
  if(!nodes.has(id))nodes.set(id,{style:{},focus(){},addEventListener(){},setAttribute(){}});
  return nodes.get(id);
 };
 const canvas=elem('garden'),noop=()=>{};
 const ctx=Object.fromEntries('beginPath closePath fill moveTo lineTo clearRect fillRect setTransform fillText save restore clip stroke'.split(' ').map(k=>[k,noop]));
 ctx.measureText=t=>({width:t.length*7});ctx.createLinearGradient=()=>({addColorStop:noop});
 Object.assign(canvas,{clientWidth:640,clientHeight:380,getBoundingClientRect:()=>({width:640,height:380,left:0,top:0}),getContext:()=>ctx,before(node){
  node.remove=()=>{removed=true;nodes.delete(node.id);};
  nodes.set(node.id,node);
 }});
 const warnings=[],oldWarn=console.warn;
 const solved=Object.fromEntries(panels.map(p=>[p.puzzle.id,p.puzzle.solution]));
 Object.assign(globalThis,{
  document:{querySelector:elem,getElementById:k=>nodes.has(k)||k!=='garden-three'?elem(k):null,
   addEventListener:noop,createElement:()=>({style:{},setAttribute(){},getContext:()=>null,addEventListener:noop})},
  window:{addEventListener:noop},location:{search:'?view=three'},HTMLElement:class {},
  localStorage:{getItem:()=>JSON.stringify({version:1,solved,arrived:true}),setItem(){assert.fail('opening a completed save must not rewrite it');}},
  requestAnimationFrame:f=>frames.push(f),matchMedia:()=>({matches:true}),devicePixelRatio:1,
 });
 const walk=new URL('../src/walk.ts',import.meta.url).href;
 const three=new URL('../src/walk-three.js',import.meta.url).href;
 const hook=registerHooks({resolve(spec,ctx,next){
   return next(ctx.parentURL===walk&&spec==='./walk-three'?three:spec,ctx);
 }});
 try{
  console.warn=(...args)=>warnings.push(args.join(' '));
  await import('../src/walk.ts');
  await import('../src/walk-three.js');
  await new Promise(setImmediate);
  assert.ok(warnings.some(msg=>msg.includes('3D view unavailable; using original view')));
  assert.equal(removed,true);
  assert.match(elem('status').textContent,/restored channels are ready to revisit/);
  assert.equal(elem('pause').hidden,false);
  elem('keyboard').onclick();
  assert.equal(elem('pause').hidden,true);
  assert.doesNotThrow(()=>frames.shift()(performance.now()+50));
 }finally{console.warn=oldWarn;hook.deregister();}
});
