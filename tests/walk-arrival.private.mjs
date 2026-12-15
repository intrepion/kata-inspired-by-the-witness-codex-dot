import assert from 'node:assert/strict';
import {test} from 'node:test';
import {panels,WALK_STORAGE} from '../src/walk-domain.ts';

test('walking through restored gates lights the final lantern and records arrival',async()=>{
 const nodes=new Map(), writes=[], win={}, doc={}, frames=[];
 const elem=id=>{
  if(!nodes.has(id))nodes.set(id,{events:{},style:{},attrs:{},focus(){},remove(){},
   addEventListener(k,f){this.events[k]=f;},setAttribute(k,v){this.attrs[k]=v;}});
  return nodes.get(id);
 };
 const canvas=elem('garden'), noop=()=>{};
 const ctx=Object.fromEntries('beginPath closePath fill moveTo lineTo clearRect fillRect setTransform fillText save restore clip stroke'.split(' ').map(k=>[k,noop]));
 ctx.measureText=t=>({width:t.length*7});
 ctx.createLinearGradient=()=>({addColorStop:noop});
 Object.assign(canvas,{clientWidth:560,clientHeight:325,getBoundingClientRect:()=>({width:560,height:325,left:0,top:0}),getContext:()=>ctx});
 const solved=Object.fromEntries(panels.map(p=>[p.puzzle.id,p.puzzle.solution]));
 Object.assign(globalThis,{
  window:{addEventListener:(k,f)=>win[k]=f},
  document:{querySelector:elem,getElementById:elem,addEventListener:(k,f)=>doc[k]=f,createElement:()=>({style:{},setAttribute(){}})},
  location:{search:''}, HTMLElement:class {},
  localStorage:{getItem:k=>k===WALK_STORAGE?JSON.stringify({version:1,solved,arrived:false}):null,setItem:(k,v)=>writes.push([k,JSON.parse(v)])},
  requestAnimationFrame:f=>frames.push(f),matchMedia:()=>({matches:true}),devicePixelRatio:1,
 });
 await import('../src/walk.ts');
 assert.equal(elem('pause').hidden,false);
 elem('keyboard').onclick();
 assert.equal(elem('pause').hidden,true);
 const down=code=>win.keydown({code,preventDefault:noop});
 let now=performance.now();
 down('ShiftRight');down('KeyW');
 for(let i=0;i<220&&!writes.some(([,s])=>s.arrived);i++)frames.shift()(now+=50);
 const receipt=writes.find(([key,data])=>key===WALK_STORAGE&&data.arrived);
 assert.ok(receipt,'the player reached the lantern after walking through the open gates');
 assert.deepEqual(receipt[1].solved,solved);
 assert.match(elem('status').textContent,/Every channel flows again/);
 assert.match(elem('place').textContent,/LANTERN GARDEN/);
 assert.equal(elem('saved').textContent,'PROGRESS SAVED');
});
