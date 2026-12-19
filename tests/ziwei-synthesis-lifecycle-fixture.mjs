import {readFileSync} from 'node:fs';
import {parse,compileScript} from '@vue/compiler-sfc';
import * as Vue from 'vue';
import * as context from '../src/ziweiComparisonContext.js';

// Exercise the production setup and watchers, controlling only the asynchronous
// comparison boundary so requests can finish in a deliberately different order.
export function synthesisLifecycle(compute){
 const text=readFileSync(new URL('../src/components/ZiweiSynthesisSensitivity.vue',import.meta.url),'utf8');
 const script=compileScript(parse(text).descriptor,{id:'synthesis-lifecycle',genDefaultAs:'Component'}).content
  .replace(/^import\s+\{([^}]+)\}\s+from ['"]vue['"];?\r?$/gm,'const {$1}=Vue;')
  .replace(/^import\s+\{compareZiweiSynthesis\}\s+from [^;]+;?\r?$/gm,'const compareZiweiSynthesis=compute;')
  .replace(/^import\s+\{([^}]+)\}\s+from ['"]\.\.\/ziweiComparisonContext\.js['"];?\r?$/gm,'const {$1}=context;')
  .replace(/^import\s+(\w+)\s+from ['"][^'"]+\.vue['"];?\r?$/gm,'const $1={};');
 const Component=new Function('Vue','compute','context',script+'\nreturn Component;')(Vue,compute,context);
 const node=()=>({children:[],parent:null}),renderer=Vue.createRenderer({insert(n,p){n.parent=p;p.children.push(n);},remove(){},createElement:node,createText:node,createComment:node,setText(){},setElementText(){},parentNode:n=>n.parent,nextSibling:()=>null,patchProp(){}});
 const props=Vue.shallowReactive({packet:{candidates:[]},topicId:'career',date:'2028-06-15',timeIndex:0});let state;
 const app=renderer.createApp({setup(){state=Component.setup(props,{expose(){}});return()=>null;}});app.mount(node());
 return {props,state,unmount:()=>app.unmount()};
}
