import {fixture,lifecycle,shallowReactive} from './solid-harness.mjs';

import * as comparisonContext from '../src/ziweiComparisonContext.js';
import * as layerPalace from '../src/ziweiTopicPalaceNavigation.js';
import * as layerStar from '../src/ziweiLayerStarIdentity.js';

// Run the real TSX setup inside Solid's lifecycle, without a browser or child
// rendering. Only the expensive calendar engine and paint scheduling are
// controlled, so tests can switch inputs before a queued calculation starts.
export function timingLifecycle({compute,computeAsync,jointCompute,candidateCompare=()=>({}),candidateCompareAsync,layerAnalyze,yearNavigation=()=>({status:'not-started',entries:[]})}={}){

 const frames=new Map(),timers=new Map(),calls=[];let serial=0,state;
 const saved={requestAnimationFrame:globalThis.requestAnimationFrame,cancelAnimationFrame:globalThis.cancelAnimationFrame,setTimeout:globalThis.setTimeout,clearTimeout:globalThis.clearTimeout};
 globalThis.requestAnimationFrame=fn=>{const id=++serial;frames.set(id,fn);return id;};globalThis.cancelAnimationFrame=id=>frames.delete(id);
 globalThis.setTimeout=fn=>{const id=++serial;timers.set(id,fn);return id;};globalThis.clearTimeout=id=>timers.delete(id);
 const dynamics={analyzeZiweiLayers:layerAnalyze||(()=>({scopes:[{key:'origin'}]})),compareZiweiCandidatesAsync:candidateCompareAsync|| (async(...args)=>({status:'ready',comparison:candidateCompare(...args)}))};
 const calendarEngine={buildZiweiMonthCalendarAsync:async(candidate,year,timeIndex,options)=>{calls.push({candidate:candidate.id,year,timeIndex});return computeAsync?computeAsync(candidate,year,timeIndex,options):compute?compute(candidate,year,timeIndex):{year,candidateId:candidate.id,timeIndex,segments:[]};}};
 const Component=fixture('ZiweiTiming',Object.assign({},dynamics,calendarEngine,{buildZiweiJointCalendar:jointCompute|| (async()=>({status:'ready'}))},{buildZiweiDecadeYearNavigation:yearNavigation},comparisonContext,layerPalace,layerStar));
 const props=shallowReactive({candidate:{id:'a'},packet:{candidates:[{id:'a'}]},periods:{},date:'2027-06-15',timeIndex:0,topicId:'career'});
 const node=(type,text='')=>({type,text,children:[],parent:null});
 const renderer=lifecycle();
 const emitted=[];
 const app=renderer.createApp({setup(){state=Component.setup(props,{expose(){},emit:(name,value)=>emitted.push({name,value})});return ()=>null;}});let mounted=true;
 app.mount(node('root'));
 const unmount=()=>{if(mounted){app.unmount();mounted=false;}};
 return {props,state,calls,frames,timers,emitted,unmount,flushFrames(){const current=[...frames.values()];frames.clear();current.forEach(fn=>fn());},flushTimers(){const current=[...timers.values()];timers.clear();current.forEach(fn=>fn());},restore(){unmount();Object.assign(globalThis,saved);}};
}
