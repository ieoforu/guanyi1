import {nextTick} from "./solid-harness.mjs";
import test from 'node:test';import assert from 'node:assert/strict';import {timingLifecycle} from './ziwei-timing-lifecycle-fixture.mjs';
const queued=async(_p,_t,_d,_h,options)=>{await options.yieldControl();if(options.shouldCancel())return {status:'cancelled'};options.onProgress({phase:'periods',done:1,total:2});await options.yieldControl();return options.shouldCancel()?{status:'cancelled'}:{status:'ready',comparison:{rows:[]}};};
test('取消或更换输入释放首帧及计时器，离开组件也不回写旧结果',async()=>{
 for(const change of [h=>h.state.clearSensitivity(),h=>h.props.date='2028-01-01',h=>h.props.timeIndex=12,h=>h.props.topicId='study',h=>h.props.packet={candidates:[]},h=>h.props.candidate={id:'b'},h=>h.unmount()]){
  const h=timingLifecycle({candidateCompareAsync:queued});try{const task=h.state.compareCandidates();assert.equal(h.state.candidateBusy.value,true);assert.equal(h.frames.size,1);change(h);await nextTick();await task;assert.equal(h.frames.size,0);assert.equal(h.timers.size,0);assert.equal(h.state.sensitivity.value,null);assert.equal(h.state.candidateBusy.value,false);}finally{h.restore();}
 }
});
test('批次之间呈现进度，取消会立即释放等待计时器',async()=>{
 const h=timingLifecycle({candidateCompareAsync:queued});try{const task=h.state.compareCandidates();h.flushFrames();assert.equal(h.timers.size,1);h.flushTimers();await Promise.resolve();assert.match(h.state.candidateProgress.value,/核对候选运限 1\/2/);assert.equal(h.timers.size,1);h.state.clearSensitivity();await task;assert.equal(h.timers.size,0);assert.equal(h.state.sensitivity.value,null);assert.equal(h.state.candidateProgress.value,'');}finally{h.restore();}
});
test('旧请求完成不能擦除新请求等待状态，也不能覆盖新结果',async()=>{
 const resolvers=[],h=timingLifecycle({candidateCompareAsync:()=>new Promise(resolve=>resolvers.push(resolve))});
 try{const a=h.state.compareCandidates(),b=h.state.compareCandidates();resolvers[0]({status:'ready',comparison:{tag:'old'}});await a;assert.equal(h.state.candidateBusy.value,true);assert.equal(h.state.sensitivity.value,null);resolvers[1]({status:'ready',comparison:{tag:'new'}});await b;assert.equal(h.state.sensitivity.value.tag,'new');assert.equal(h.state.candidateBusy.value,false);}finally{h.restore();}
});
