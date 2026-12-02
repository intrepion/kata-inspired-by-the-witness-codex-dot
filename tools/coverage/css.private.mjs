import {registerHooks} from 'node:module';
registerHooks({resolve(s,c,n){
 if(s==='./style.css'&&c.parentURL===new URL('../../src/main.ts',import.meta.url).href)return {url:'data:text/javascript,',shortCircuit:true};
 if(s==='./walk.css'&&c.parentURL===new URL('../../src/walk.ts',import.meta.url).href)return {url:'data:text/javascript,',shortCircuit:true};
 return n(s,c);
}});
