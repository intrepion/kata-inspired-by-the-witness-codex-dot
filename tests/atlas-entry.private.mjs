import assert from 'node:assert/strict';
import {test} from 'node:test';
import {puzzles} from '../src/puzzles.ts';

test('Atlas tablets support pointer and keyboard, restore all regions, and confirm before clearing a save',async()=>{
 const events=()=>({handlers:new Map(),attributes:new Map(),dataset:{},textContent:'',
  addEventListener(name,fn){this.handlers.set(name,fn);},setAttribute(name,value){this.attributes.set(name,value);},
  focus(){document.activeElement=this;},
  trigger(name,props={}){this.handlers.get(name)?.({preventDefault(){},...props});},
 });
 const root=events(); let elements=new Map(), dialog, writes=[], unavailable=true, tones=[];
 const element=(selector,dataset={})=>{
  if(!elements.has(selector))elements.set(selector,Object.assign(events(),{dataset}));
  return elements.get(selector);
 };
 const group=(attr)=>[...root.innerHTML.matchAll(new RegExp('data-'+attr+'="(\\d+)"','g'))].map((m)=>element('[data-'+attr+'="'+m[1]+'"]',{[attr]:m[1]}));
 const vertices=()=>[...root.innerHTML.matchAll(/data-x="(\d+)" data-y="(\d+)"/g)].map((m)=>element('vertex-'+m[1]+'-'+m[2],{x:m[1],y:m[2]}));
 let html='';
 Object.defineProperty(root,'innerHTML',{get(){return html;},set(value){html=value;elements=new Map();}});
 root.querySelector=(selector)=>selector[0]==='#'&&!html.includes('id="'+selector.slice(1)+'"')?null:element(selector);
 root.querySelectorAll=(selector)=>group(selector.slice(6,-1));
 root.append=(node)=>{dialog=node;};
 const board=()=>{
  const b=element('.board');
  b.querySelectorAll=vertices;b.setPointerCapture=(k)=>{b.capture=k;};
  b.getBoundingClientRect=()=>({width:400,height:400,left:0,top:0});return b;
 };
 const panelButtons=()=>[element('#close'),element('#hint')];
 globalThis.document={querySelector:(s)=>s==='#app'?root:s==='.board'?board():element(s),
  querySelectorAll:panelButtons,createElement(){
   const box=events(), buttons=new Map();
   box.querySelector=(s)=>{if(!buttons.has(s))buttons.set(s,events());return buttons.get(s);};
   box.remove=()=>{dialog=undefined;};return box;
  }};
 globalThis.localStorage={getItem(){throw Error('disabled');},setItem(k,v){
  if(unavailable)throw Error('disabled');writes.push([k,JSON.parse(v)]);
 }};
 globalThis.AudioContext=class{
  currentTime=1;
  resume(){return Promise.resolve();}
  createOscillator(){const o={frequency:{},connect(){},start(){tones.push(this.frequency.value);},stop(){}};return o;}
  createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}};}
 };
 await import('../src/main.ts');
 assert.match(html,/Storage is unavailable/);
 const click=(s)=>element(s).trigger('click');
 const open=(id)=>{const button=group('panel').find(b=>b.dataset.panel===String(id));assert.ok(button);button.onclick();};
 click('#sound');assert.equal(tones.length,3);
 open(0);assert.equal(document.activeElement,element('#start'));
 click('#submit');assert.notEqual(element('#feedback').textContent,'');
 click('#hint');assert.match(element('.hint-row span').textContent,/Hint-assisted/);
 element('#close').focus();element('.panel').trigger('keydown',{key:'Tab',shiftKey:true});
 assert.equal(document.activeElement,element('#hint'));
 element('.panel').trigger('keydown',{key:'Tab',shiftKey:false});
 assert.equal(document.activeElement,element('#close'));
 const v=()=>vertices().find(b=>b.dataset.x==='0'&&b.dataset.y==='2');
 v().trigger('pointerdown',{button:2,pointerId:2});
 assert.equal(board().capture,undefined);
 v().trigger('click',{detail:0});
 v().trigger('pointerdown',{button:0,pointerId:3});
 assert.equal(board().capture,3);
 board().trigger('pointermove',{clientX:200,clientY:360});
 assert.match(element('#feedback').textContent,/1 edges/);
 board().trigger('pointermove',{clientX:100,clientY:260});
 board().trigger('pointercancel');
 board().trigger('pointermove',{clientX:360,clientY:360});
 assert.match(element('#feedback').textContent,/1 edges/);
 board().trigger('keydown',{key:'Backspace'});
 click('#undo');click('#reset');click('#cancel');
 assert.match(element('#feedback').textContent,/Trace cancelled/);
 element('.panel').trigger('keydown',{key:'Escape'});
 board().trigger('keydown',{key:'ArrowRight'});
 assert.match(element('#feedback').textContent,/0 edges/);
 click('#close');assert.equal(document.activeElement,group('panel')[0]);
 unavailable=false;
 let region=0;
 for(const p of puzzles){
  if(p.region!==region){click('#next-region');region=p.region;}
  open(p.id);
  click('#start');assert.equal(document.activeElement,board());
  for(const [x,y] of p.solution.slice(1)){
   vertices().find(v=>v.dataset.x===String(x)&&v.dataset.y===String(y)).trigger('click',{detail:0});
  }
  assert.match(element('#feedback').textContent,/Lantern reached/);
  board().trigger('keydown',{key:'Enter'});
  assert.deepEqual(writes.at(-1)[1].solved[p.id],p.solution);
  assert.match(html,/Already restored/);
  click('#close');
 }
 assert.match(html,/14 \/ 14 restored/);
 assert.match(html,/The garden is yours now/);
 click('#fresh');dialog.querySelector('#keep').trigger('click');
 assert.equal(dialog,undefined);assert.match(html,/14 \/ 14 restored/);
 click('#fresh');dialog.querySelector('#confirm-fresh').trigger('click');
 assert.deepEqual(writes.at(-1),['stillwater.v1',{version:1,solved:{},hints:{}}]);
 assert.match(html,/0 \/ 14 restored/);
 group('region')[0].onclick();
 open(0);click('.brand');assert.doesNotMatch(html,/role="dialog"/);
});
