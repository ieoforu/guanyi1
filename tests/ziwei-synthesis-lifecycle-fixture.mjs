import {fixture,lifecycle,shallowReactive} from './solid-harness.mjs';

import * as context from '../src/ziweiComparisonContext.js';

// Exercise the production setup and watchers, controlling only the asynchronous
// comparison boundary so requests can finish in a deliberately different order.
export function synthesisLifecycle(compute){

 const Component=fixture('ZiweiSynthesisSensitivity',{compareZiweiSynthesis:compute,...context});
 const node=()=>({children:[],parent:null}),renderer=lifecycle();
 const props=shallowReactive({packet:{candidates:[]},topicId:'career',date:'2028-06-15',timeIndex:0});let state;
 const app=renderer.createApp({setup(){state=Component.setup(props,{expose(){}});return()=>null;}});app.mount(node());
 return {props,state,unmount:()=>app.unmount()};
}
