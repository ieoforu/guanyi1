import {readFileSync} from 'node:fs';
import {parse,compileScript} from '@vue/compiler-sfc';
import * as Vue from 'vue';
import * as comparisonContext from '../src/ziweiComparisonContext.js';
import * as layerPalace from '../src/ziweiTopicPalaceNavigation.js';
import * as layerStar from '../src/ziweiLayerStarIdentity.js';

// Run the real SFC setup inside Vue's lifecycle, without a browser or child
// rendering. Only the expensive calendar engine and paint scheduling are
// controlled, so tests can switch inputs before a queued calculation starts.
export function timingLifecycle({compute,computeAsync,jointCompute,candidateCompare=()=>({}),candidateCompareAsync,layerAnalyze,yearNavigation=()=>({status:'not-started',entries:[]})}={}){
 const source=readFileSync(new URL('../src/components/ZiweiTiming.vue',import.meta.url),'utf8');
 const script=compileScript(parse(source).descriptor,{id:'timing-lifecycle-test',genDefaultAs:'Component'}).content;
 const code=script.replace(/^import\s+\{([^}]+)\}\s+from ['"]vue['"];?\r?$/gm,'const {$1}=Vue;')
  .replace(/^import\s+(\w+)\s+from ['"][^'"]+\.vue['"];?\r?$/gm,'const $1={};')
  .replace(/^import\s+\{([^}]+)\}\s+from ['"]\.\.\/ziweiDynamics\.js['"];?\r?$/gm,'const {$1}=dynamics;')
  .replace(/^import\s+\{([^}]+)\}\s+from ['"]\.\.\/ziweiComparisonContext\.js['"];?\r?$/gm,'const {$1}=comparisonContext;')
  .replace(/^import\s+\{([^}]+)\}\s+from ['"]\.\.\/ziweiMonthCalendar\.js['"];?\r?$/gm,'const {$1}=calendarEngine;')
  .replace(/^import\s+\{([^}]+)\}\s+from ['"]\.\.\/ziweiJointCalendar\.js['"];?\r?$/gm,'const {$1}=joint;')
  .replace(/^import\s+\{([^}]+)\}\s+from ['"]\.\.\/ziweiDecadeYearNavigation\.js['"];?\r?$/gm,'const {$1}=navigation;')
  .replace(/^import\s+\{([^}]+)\}\s+from ['"]\.\.\/ziweiTopicPalaceNavigation\.js['"];?\r?$/gm,'const {$1}=layerPalace;')
  .replace(/^import\s+\{([^}]+)\}\s+from ['"]\.\.\/ziweiLayerStarIdentity\.js['"];?\r?$/gm,'const {$1}=layerStar;');
 const frames=new Map(),timers=new Map(),calls=[];let serial=0,state;
 const saved={requestAnimationFrame:globalThis.requestAnimationFrame,cancelAnimationFrame:globalThis.cancelAnimationFrame,setTimeout:globalThis.setTimeout,clearTimeout:globalThis.clearTimeout};
 globalThis.requestAnimationFrame=fn=>{const id=++serial;frames.set(id,fn);return id;};globalThis.cancelAnimationFrame=id=>frames.delete(id);
 globalThis.setTimeout=fn=>{const id=++serial;timers.set(id,fn);return id;};globalThis.clearTimeout=id=>timers.delete(id);
 const dynamics={analyzeZiweiLayers:layerAnalyze||(()=>({scopes:[{key:'origin'}]})),compareZiweiCandidatesAsync:candidateCompareAsync|| (async(...args)=>({status:'ready',comparison:candidateCompare(...args)}))};
 const calendarEngine={buildZiweiMonthCalendarAsync:async(candidate,year,timeIndex,options)=>{calls.push({candidate:candidate.id,year,timeIndex});return computeAsync?computeAsync(candidate,year,timeIndex,options):compute?compute(candidate,year,timeIndex):{year,candidateId:candidate.id,timeIndex,segments:[]};}};
 const Component=new Function('Vue','dynamics','calendarEngine','joint','navigation','comparisonContext','layerPalace','layerStar',code+'\nreturn Component;')(Vue,dynamics,calendarEngine,{buildZiweiJointCalendar:jointCompute|| (async()=>({status:'ready'}))},{buildZiweiDecadeYearNavigation:yearNavigation},comparisonContext,layerPalace,layerStar);
 const props=Vue.shallowReactive({candidate:{id:'a'},packet:{candidates:[{id:'a'}]},periods:{},date:'2027-06-15',timeIndex:0,topicId:'career'});
 const node=(type,text='')=>({type,text,children:[],parent:null});
 const renderer=Vue.createRenderer({insert(n,p,anchor){n.parent=p;const i=p.children.indexOf(anchor);p.children.splice(i<0?p.children.length:i,0,n);},remove(n){const p=n.parent;if(p)p.children.splice(p.children.indexOf(n),1);n.parent=null;},createElement:type=>node(type),createText:text=>node('text',text),createComment:text=>node('comment',text),setText(n,text){n.text=text;},setElementText(n,text){n.text=text;},parentNode:n=>n.parent,nextSibling:n=>n.parent?.children[n.parent.children.indexOf(n)+1]||null,patchProp(){}});
 const emitted=[];
 const app=renderer.createApp({setup(){state=Component.setup(props,{expose(){},emit:(name,value)=>emitted.push({name,value})});return ()=>null;}});let mounted=true;
 app.mount(node('root'));
 const unmount=()=>{if(mounted){app.unmount();mounted=false;}};
 return {props,state,calls,frames,timers,emitted,unmount,flushFrames(){const current=[...frames.values()];frames.clear();current.forEach(fn=>fn());},flushTimers(){const current=[...timers.values()];timers.clear();current.forEach(fn=>fn());},restore(){unmount();Object.assign(globalThis,saved);}};
}
