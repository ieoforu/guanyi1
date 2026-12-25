import {nextTick} from "./solid-harness.mjs";
import test from 'node:test';import assert from 'node:assert/strict';
import {timingLifecycle} from './ziwei-timing-lifecycle-fixture.mjs';
test('实际年月组件要求日时查询点比较，日期、时辰、主题、候选组变更均清理旧结果',async()=>{
 const calls=[],h=timingLifecycle({candidateCompare:(packet,topic,date,hour,options)=>{calls.push({packet,topic,date,hour,options});return {rows:[],tag:date+hour};}});
 try{
  for(const change of [()=>h.props.date='2027-06-16',()=>h.props.timeIndex=12,()=>h.props.topicId='study',()=>h.props.packet={candidates:[h.props.candidate,{id:'b'}]},()=>h.props.candidate={id:'b'}]){
   await h.state.compareCandidates();assert.ok(h.state.sensitivity.value);assert.equal(calls.at(-1).options.includeShortPeriods,true);assert.equal(calls.at(-1).hour,h.props.timeIndex);
   change();await nextTick();assert.equal(h.state.sensitivity.value,null);
  }
 }finally{h.restore();}
});
test('比较失败移除上次依据，重试成功清理旧错误',async()=>{
 let fail=false;const h=timingLifecycle({candidateCompare:()=>{if(fail)throw new Error('合成候选比较失败');return {rows:[]};}});
 try{await h.state.compareCandidates();assert.ok(h.state.sensitivity.value);fail=true;await h.state.compareCandidates();assert.equal(h.state.sensitivity.value,null);assert.equal(h.state.candidateError.value,'合成候选比较失败');fail=false;await h.state.compareCandidates();assert.ok(h.state.sensitivity.value);assert.equal(h.state.candidateError.value,'');}finally{h.restore();}
});
