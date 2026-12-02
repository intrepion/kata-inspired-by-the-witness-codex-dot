import assert from 'node:assert/strict';
import {test} from 'node:test';
import {GardenRenderer} from '../src/walk-render.ts';
import {freshWalk} from '../src/walk-domain.ts';
globalThis.devicePixelRatio=2;
globalThis.matchMedia=()=>({matches:true});
function garden(){
 const painted=[], actions=[], gradient={addColorStop:(...x)=>actions.push(['stop',...x])};
 const coords=(kind,...x)=>{assert.ok(x.every(Number.isFinite));actions.push([kind,...x]);};
 const c={
  beginPath(){},closePath(){},fill(){painted.push(this.fillStyle);},
  measureText(text){return {width:text.length*7};},
  moveTo:(...x)=>coords('move',...x),lineTo:(...x)=>coords('line',...x),
  clearRect:(...x)=>coords('clear',...x),fillRect:(...x)=>coords('fill',...x),
  setTransform:(...x)=>coords('transform',...x),fillText(value,...x){coords('text',...x);assert.ok(value);},
  createLinearGradient(){return gradient;},save(){},restore(){},clip(){},stroke(){actions.push(['stroke',this.strokeStyle]);},
 };
 const canvas={width:0,height:0,getBoundingClientRect:()=>({width:1100,height:640}),getContext:k=>{assert.equal(k,'2d');return c;}};
 const renderer=new GardenRenderer(canvas);
 const camera={x:-2.65,y:1.65,z:6.3,yaw:0,pitch:0};
 const state={save:freshWalk(),active:null,path:[],error:false,gate:[0,0,0],time:0};
 return {renderer,canvas,camera,state,painted,actions};
}
test('the fallback renderer fits the canvas, paints a channel and projects a selectable tablet',()=>{
 const g=garden();g.renderer.render(g.camera,g.state);
 assert.deepEqual([g.canvas.width,g.canvas.height],[1650,960]);
 assert.deepEqual(g.actions[0],['transform',1.5,0,0,1.5,0,0]);
 assert.ok(g.actions.some(x=>x[0]==='stroke'&&x[1]==='#596d60'));
 assert.equal(g.actions.filter(x=>x[0]==='stop').length,3);
 const p=g.renderer.gridPoint(0,[1,1]);
 assert.equal(g.renderer.panelAt(p.x,p.y),0);
 assert.deepEqual(g.renderer.nearestVertex(0,p.x,p.y),[1,1]);
 assert.equal(g.renderer.nearestVertex(0,-5000,-5000),null);
});
test('overlay draws only selected panels and panel picking respects the mask',()=>{
 const g=garden();const p=()=>g.renderer.gridPoint(0,[1,1]);
 g.renderer.render(g.camera,g.state,new Set([0]));
 assert.equal(g.renderer.panelAt(p().x,p().y),0);
 assert.ok(g.painted.includes('#ebd9a5'));
 g.painted.length=0;g.actions.length=0;
 g.renderer.render(g.camera,g.state,new Set());
 assert.equal(g.renderer.panelAt(p().x,p().y),null);
 assert.deepEqual(g.painted,[]);
 assert.ok(g.actions.some(x=>x[0]==='clear'));
});
