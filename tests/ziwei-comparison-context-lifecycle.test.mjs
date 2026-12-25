import {nextTick} from "./solid-harness.mjs";
import test from 'node:test';import assert from 'node:assert/strict';
import {timingLifecycle} from './ziwei-timing-lifecycle-fixture.mjs';
import {synthesisLifecycle} from './ziwei-synthesis-lifecycle-fixture.mjs';
const packet=()=>({candidates:[{id:'a',recordRangeStart:'1990-06-15T23:30',recordRangeEnd:'1990-06-15T23:59',time:{calculationTime:'1990-06-15T23:30',calculationBasis:'standard-beijing',recordOffset:'+08:00'},options:{timeIndex:12,config:{dayDivide:'current'}}},{id:'b',time:{calculationTime:'1990-06-16T00:00'},options:{config:{dayDivide:'forward'}}}]});
for(const kind of ['native','synthesis'])test(`${kind}结果与索引共同提交，旧任务、失败、取消和输入更换不遗留旧候选`,async()=>{
 const pending=[],compute=()=>new Promise((resolve,reject)=>pending.push({resolve,reject}));
 const h=kind==='native'?timingLifecycle({candidateCompareAsync:compute}):synthesisLifecycle(compute),s=h.state;
 const run=()=>kind==='native'?s.compareCandidates():s.compare(),reset=()=>kind==='native'?s.clearSensitivity():s.reset(),ready=tag=>kind==='native'?{status:'ready',comparison:{tag}}:{status:'ready',tag,rows:[],argumentSteps:[]},result=()=>kind==='native'?s.sensitivity.value:s.result.value;
 try{
  h.props.packet=packet();await nextTick();const first=run();assert.equal(s.comparisonContext.value,null);
  h.props.packet.candidates.reverse();h.props.packet.candidates[1].time.calculationTime='1991-01-01T00:00';pending[0].resolve(ready('first'));await first;
  assert.equal(s.comparisonContext.value.candidates[0].candidateId,'a');assert.equal(s.comparisonContext.value.candidates[0].calculationTime,'1990-06-15 23:30:00');
  assert.ok(result());h.props.date='2029-01-01';await nextTick();assert.equal(result(),null);assert.equal(s.comparisonContext.value,null);
  const old=run();h.props.date='2030-02-03';await nextTick();const newer=run();pending[1].resolve(ready('old'));await old;assert.equal(s.comparisonContext.value,null);assert.equal(result(),null);
  pending[2].resolve(ready('new'));await newer;assert.equal(result().tag,'new');assert.equal(s.comparisonContext.value.date,'2030-02-03');
  const cancelled=run();reset();pending[3].resolve(ready('cancelled'));await cancelled;assert.equal(s.comparisonContext.value,null);assert.equal(result(),null);
  const failed=run();pending[4].reject(new Error('合成比较错误'));await failed;assert.equal(s.comparisonContext.value,null);assert.equal(result(),null);
  const leaving=run();h.unmount();pending[5].resolve(ready('unmounted'));await leaving;assert.equal(s.comparisonContext.value,null);assert.equal(result(),null);
 }finally{if(kind==='native')h.restore();else h.unmount();}
});
