import {nextTick} from "./solid-harness.mjs";
import test from 'node:test';import assert from 'node:assert/strict';
import {synthesisLifecycle} from './ziwei-synthesis-lifecycle-fixture.mjs';
test('真实综合组件更换查询或开始新比较时恢复全部显示，旧任务不恢复旧筛选',async()=>{
 const pending=[],h=synthesisLifecycle(()=>new Promise(resolve=>pending.push(resolve))),{props,state}=h;
 try{
  for(const change of [()=>props.date='2028-06-16',()=>props.topicId='study',()=>props.timeIndex=12,()=>props.packet={candidates:[]}]){state.methodFilter.value='wang-reference';state.stateFilter.value='same';change();await nextTick();assert.equal(state.methodFilter.value,'all');assert.equal(state.stateFilter.value,'all');}
  state.methodFilter.value='shared';state.stateFilter.value='pending';const old=state.compare();assert.equal(state.methodFilter.value,'all');assert.equal(state.stateFilter.value,'all');
  props.date='2028-06-17';await nextTick();pending[0]({status:'ready',rows:[],argumentSteps:[]});await old;assert.equal(state.result.value,null);assert.equal(state.methodFilter.value,'all');assert.equal(state.stateFilter.value,'all');
 }finally{h.unmount();}
});
