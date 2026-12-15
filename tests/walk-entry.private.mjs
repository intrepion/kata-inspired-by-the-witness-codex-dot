import assert from 'node:assert/strict';
import {test} from 'node:test';
import {registerHooks} from 'node:module';
test('Keyboard exploration resumes the same tablet trace and completing or leaving returns to walking',async()=>{
 const nodes=new Map(), writes=[], win={}, doc={}, frames=[], tones=[];
 let viewCanvas,denyWrite=false;
 const vendor=new URL('../src/vendor/three/three.module.min.js',import.meta.url).href;
 const three=new URL('../src/walk-three.js',import.meta.url).href;
 const fixture='data:text/javascript,'+encodeURIComponent(
   'export * from '+JSON.stringify(vendor)+';'+
   'export class WebGLRenderer {constructor({canvas}){this.canvas=canvas;} setPixelRatio(n){this.canvas.dpr=n;} setSize(w,h){this.canvas.size=[w,h];} render(scene,camera){this.canvas.scene=scene;this.canvas.camera=camera;} dispose(){this.canvas.disposed=true;}}');
 const hook=registerHooks({resolve(spec,ctx,next){
  if(ctx.parentURL===new URL("../src/walk.ts",import.meta.url).href&&spec==="./walk-three")return next(three,ctx);
  if(ctx.parentURL===three&&spec==='./vendor/three/three.module.min.js')return {url:fixture,shortCircuit:true};
  return next(spec,ctx);
 }});
 let focus, lockRequests=0, captured=null;
 const elem=id=>{
   if(!nodes.has(id))nodes.set(id,{events:{},attrs:{},style:{},addEventListener(k,f){this.events[k]=f;},setAttribute(k,v){this.attrs[k]=v;},focus(){focus=id;}});
   return nodes.get(id);
 };
 const canvas=elem('garden');
 const deny=()=>{++lockRequests;return Promise.reject(new Error('Pointer lock declined'));};
 const noop=()=>{};
 const ctx=Object.fromEntries('beginPath closePath fill moveTo lineTo clearRect fillRect setTransform fillText save restore clip stroke'.split(' ').map(k=>[k,noop]));
 ctx.measureText=t=>({width:t.length*7});
 ctx.createLinearGradient=()=>({addColorStop:noop});
 Object.assign(canvas,{requestPointerLock:deny,setPointerCapture(id){captured=id;},hasPointerCapture(id){return captured===id;},releasePointerCapture(){captured=null;},clientWidth:1100,clientHeight:640,getBoundingClientRect:()=>({width:1100,height:640,left:0,top:0}),getContext:()=>ctx,before(node){viewCanvas=node;}});
 Object.assign(globalThis,{
   window:{addEventListener:(k,f)=>win[k]=f},
   document:{querySelector:elem,getElementById:elem,createElement:()=>({style:{},setAttribute(){}}),addEventListener:(k,f)=>doc[k]=f},
   location:{search:'?view=three'}, HTMLElement:class {},
   localStorage:{getItem(){throw Error('fixture storage denied');},setItem:(k,v)=>{
    if(denyWrite)throw Error('fixture storage full');
    writes.push([k,JSON.parse(v)]);
   }},
   AudioContext:class{
    currentTime=2;destination={};
    async resume(){}
    createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}};}
    createOscillator(){return {frequency:{},connect(){},start(){tones.push(this.frequency.value);},stop(){}};}
   },
   requestAnimationFrame:f=>frames.push(f),matchMedia:()=>({matches:true}),devicePixelRatio:1,
 });
 const {GardenRenderer}=await import('../src/walk-render.ts');
 const render=GardenRenderer.prototype.render;
 let renderer, camera;
 GardenRenderer.prototype.render=function(...args){renderer=this;camera={...args[0]};return render.apply(this,args);};
 await import('../src/entry.ts');
 await import('../src/walk.ts');
 const {createGardenThree}=await import('../src/walk-three.js');
 await new Promise(setImmediate);
 hook.deregister();
 assert.equal(viewCanvas.id,'garden-three');
 assert.equal(viewCanvas.dpr,1);
 assert.match(elem('storage-note').textContent,/unavailable/i);
 assert.equal(elem('pause').hidden,false);
 elem('keyboard').onclick();
 assert.equal(focus,'garden');
 assert.equal(elem('pause').hidden,true);
 assert.equal(lockRequests,0);
 elem('capture-hint').onclick();
 await Promise.resolve();
 assert.equal(lockRequests,1);
 assert.equal(elem('capture-hint').hidden,false);
 assert.equal(elem('pause').hidden,true);
 win.blur();
 assert.equal(elem('pause').hidden,false);
 assert.match(elem('status').textContent,/while you were away/);
 elem('keyboard').onclick();
 assert.match(elem('mode').textContent,/ARROWS LOOK/);
 assert.equal(lockRequests,1);
 // A pending browser request is not sent twice. A late rejection after
 // pausing must not disturb the current keyboard exploration.
 let rejectLate;
 canvas.requestPointerLock=()=>{lockRequests++;return new Promise((_,reject)=>{rejectLate=reject;});};
 elem('capture-hint').onclick();elem('capture-hint').onclick();
 assert.equal(lockRequests,2);
 win.blur();
 rejectLate(Error('late decline'));await Promise.resolve();
 assert.equal(elem('pause').hidden,false);
 elem('keyboard').onclick();
 canvas.requestPointerLock=()=>{throw Error('synchronous decline');};
 elem('capture-hint').onclick();
 assert.equal(elem('pause').hidden,true);
 assert.equal(elem('capture-hint').hidden,false);
 doc.pointerlockerror();
 assert.equal(elem('pause').hidden,true);
 canvas.requestPointerLock=deny;
 // Mouse buttons do not steal keys while a help control has focus.
 const actionTarget=new HTMLElement();
 actionTarget.closest=()=>actionTarget;
 win.keydown({code:'KeyW',target:actionTarget,preventDefault(){throw Error('interactive key intercepted');}});
 win.blur();elem('keyboard').onclick();
 let now=performance.now();
 const framesFor=n=>{for(let i=0;i<n;i++)frames.shift()(now+=50);};
 framesFor(1);assert.deepEqual(viewCanvas.size,[1100,640]);
 assert.ok(viewCanvas.scene.children.length>30);
 const down=code=>win.keydown({code,preventDefault:noop});
 const up=code=>win.keyup({code});
 const hold=(code,n)=>{down(code);framesFor(n);up(code);};
 hold('KeyA',20); hold('KeyW',14);
 assert.match(elem('nearby').textContent,/CLICK \/ E/);
 const downPointer={button:0,clientX:30,clientY:30,pointerId:1,pointerType:'mouse'};
 canvas.events.pointerdown(downPointer);
 assert.equal(captured,1);
 canvas.events.mousemove({buttons:1,clientX:630,clientY:30});
 framesFor(1);
 assert.equal(elem('nearby').textContent,'');
 canvas.events.mousemove({buttons:1,clientX:30,clientY:30});
 framesFor(1);
 assert.match(elem('nearby').textContent,/CLICK \/ E/);
 canvas.events.pointerup(downPointer);
 assert.equal(captured,null);
 canvas.events.mousemove({buttons:0,clientX:630,clientY:30});
 framesFor(1);
 assert.match(elem('nearby').textContent,/CLICK \/ E/);
 canvas.events.pointerdown({button:0,pointerType:'touch',clientX:550,clientY:320,pointerId:9});
 assert.equal(elem('trace-ui').hidden,false);
 down('Enter'); down('Enter');
 assert.match(elem('status').textContent,/channel is still quiet/);
 assert.deepEqual(tones,[140,110]);
 framesFor(12);
 const spring=renderer.gridPoint(0,[0,2]);assert.ok(spring);
 const restart={button:0,pointerType:'touch',pointerId:3,clientX:spring.x,clientY:spring.y,preventDefault:noop};
 canvas.events.pointerdown(restart);canvas.events.pointerup(restart);
 assert.doesNotMatch(elem('status').textContent,/channel is still quiet/);
 down('KeyR');
 assert.match(elem('status').textContent,/fresh line/);
 down('Enter'); down('ArrowRight'); down('ArrowRight'); down('Backspace'); down('Escape');
 assert.equal(elem('pause').hidden,false);
 assert.match(elem('enter').textContent,/^Resume /);
 elem('enter').onclick();
 assert.equal(elem('trace-ui').hidden,false);
 assert.match(elem('status').textContent,/trace is kept/i);
 document.hidden=true;doc.visibilitychange();
 assert.equal(elem('pause').hidden,false);
 document.hidden=false;elem('keyboard').onclick();
 for(const k of ['ArrowRight','ArrowUp','ArrowUp','Enter'])down(k);
 assert.equal(elem('pause').hidden,true);
 assert.equal(elem('trace-ui').hidden,true);
 assert.match(elem('status').textContent,/Channel restored/);
 assert.deepEqual(writes.at(-1)[1].solved[0],[[0,2],[1,2],[2,2],[2,1],[2,0]]);
 assert.deepEqual(tones.slice(-3),[330,440,660]);
 framesFor(1); down('KeyE'); assert.equal(elem('trace-ui').hidden,false);
 down('KeyE');assert.equal(elem('trace-ui').hidden,true);
 assert.equal(elem('pause').hidden,true);
 framesFor(1);down('KeyE');assert.equal(elem('trace-ui').hidden,false);
 canvas.events.pointerdown({button:2,preventDefault:noop});
 doc.contextmenu({preventDefault:noop});
 assert.equal(elem('trace-ui').hidden,true);
 assert.equal(elem('pause').hidden,true);
 framesFor(1); down('KeyE');
 assert.equal(elem('trace-ui').hidden,false);
 framesFor(18);
 const route=[[0,2],[1,2],[2,2],[2,1],[2,0]];
 const event=position=>{
   const p=renderer.gridPoint(0,position);
   assert.ok(p);
   return {button:0,pointerId:2,clientX:p.x,clientY:p.y,pointerType:'mouse',preventDefault:noop};
 };
 canvas.events.pointerdown(event(route[0]));
 assert.equal(captured,2);
 canvas.events.pointermove(event(route[1]));
 canvas.events.pointercancel();
 assert.equal(captured,null);
 assert.equal(elem('trace-ui').hidden,false);
 down('KeyR');
 canvas.events.pointerdown(event(route[0]));
 for(const p of route.slice(1))canvas.events.pointermove(event(p));
 assert.equal(elem('trace-ui').hidden,false);
 denyWrite=true;
 canvas.events.pointerup(event(route.at(-1)));
 assert.equal(captured,null);
 assert.equal(elem('trace-ui').hidden,true);
 assert.equal(elem('pause').hidden,true);
 assert.match(elem('status').textContent,/channel remembers/i);
 assert.deepEqual(writes.at(-1)[1].solved[0],route);
 canvas.requestPointerLock=()=>{document.pointerLockElement=canvas;doc.pointerlockchange();};
 document.exitPointerLock=()=>{document.pointerLockElement=null;doc.pointerlockchange();};
 elem('capture-hint').onclick();
 elem('capture-hint').onclick();
 assert.equal(elem('capture-hint').hidden,true);
 assert.equal(elem('pause').hidden,true);
 framesFor(1);
 const yaw=camera.yaw;
 canvas.events.mousemove({movementX:250,movementY:0,timeStamp:1});
 framesFor(1);assert.equal(camera.yaw,yaw);
 canvas.events.mousemove({movementX:30,movementY:0,timeStamp:2});
 framesFor(1);assert.ok(camera.yaw>yaw);
 down('Escape');
 assert.equal(document.pointerLockElement,null);
 assert.equal(elem('pause').hidden,false);
 // Reacquire after an intentional pause, then simulate an unexpected release.
 elem('enter').onclick();
 assert.equal(document.pointerLockElement,canvas);
 document.pointerLockElement=null;doc.pointerlockchange();
 assert.equal(elem('pause').hidden,false);
 assert.match(elem('status').textContent,/mouse released/i);
 elem('keyboard').onclick();
 assert.match(elem('mode').textContent,/ARROWS LOOK/);
 assert.equal(elem('pause').hidden,true);
 globalThis.devicePixelRatio=undefined;
 const finale={};
 const oneFrame=createGardenThree(finale);
 oneFrame.render({x:0,y:1.65,z:-26,yaw:0,pitch:0},{gate:[1,1,1],save:{arrived:true}},640,360);
 assert.equal(finale.dpr,1);
 assert.equal(finale.scene.children.at(-1).material.color.getHexString(),'ffe5a2');
 oneFrame.dispose();
 assert.equal(finale.disposed,true);
});
