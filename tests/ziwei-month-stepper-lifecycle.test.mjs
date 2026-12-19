import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {parse,compileScript} from '@vue/compiler-sfc';import * as Vue from 'vue';
import {locateZiweiMonthNavigation} from '../src/ziweiMonthNavigation.js';
import {buildZiweiMonthNavigation} from '../src/ziweiMonthNavigation.js';
import {professionalLifecycle,setProfessionalInput} from './ziwei-professional-lifecycle-fixture.mjs';
function mount({candidate={id:'a'},date='2027-03-01',timeIndex=0,build}={}){
 const script=compileScript(parse(readFileSync(new URL('../src/components/ZiweiMonthStepper.vue',import.meta.url),'utf8')).descriptor,{id:'month-stepper-lifecycle-test',genDefaultAs:'Component'}).content;
 const code=script.replace(/^import\s+\{([^}]+)\}\s+from ['"]vue['"];?\r?$/gm,'const {$1}=Vue;').replace(/^import\s+\{([^}]+)\}\s+from ['"]\.\.\/ziweiMonthNavigation\.js['"];?\r?$/gm,'const {$1}=navigation;');
 const calls=[],emitted=[],navigation={locateZiweiMonthNavigation,buildZiweiMonthNavigation:build||((candidate,date,timeIndex,options)=>new Promise((resolve,reject)=>calls.push({candidate,date,timeIndex,options,resolve,reject})))};
 const Component=new Function('Vue','navigation',code+'\nreturn Component;')(Vue,navigation),props=Vue.shallowReactive({candidate,date,timeIndex});let state;
 const renderer=Vue.createRenderer({insert(){},remove(){},createElement:()=>({}),createText:()=>({}),createComment:()=>({}),setText(){},setElementText(){},parentNode:()=>null,nextSibling:()=>null,patchProp(){}});
 const app=renderer.createApp({setup(){state=Component.setup(props,{expose(){},emit:(name,value)=>emitted.push({name,value})});return ()=>null;}});app.mount({});let mounted=true;
 return {state,props,calls,emitted,unmount(){if(mounted){app.unmount();mounted=false;}}};
}
const ready=()=>({status:'ready',timeIndex:0,rows:[{start:'2027-02-01',end:'2027-02-28'},{start:'2027-03-01',end:'2027-03-31'},{start:'2027-04-01',end:'2027-04-30'}]});

test('实际相邻月组件显示当前批次进度，成功后结束等待并发送相邻段首',async()=>{
 const f=mount();try{
  const task=f.state.load(),call=f.calls[0];assert.equal(f.state.busy.value,true);assert.equal(call.date,'2027-03-01');
  call.options.onProgress({year:2027,done:8,total:70});assert.equal(f.state.progress.value,'2027年 · 已核对8／70个候选边界');
  call.resolve(ready());await task;assert.equal(f.state.busy.value,false);assert.equal(f.state.progress.value,'');
  f.state.select(f.state.position.value.next);assert.deepEqual(f.emitted,[{name:'select-date',value:{date:'2027-04-01',scope:'monthly'}}]);
 }finally{f.unmount();}
});

test('主动取消、日期、候选、查询时辰修改或卸载后，旧批次不写回进度与结果',async()=>{
 for(const change of [f=>f.state.cancel(),f=>{f.props.date='2027-04-01';},f=>{f.props.candidate={id:'b'};},f=>{f.props.timeIndex=12;},f=>f.unmount()]){
  const f=mount();try{
   const task=f.state.load(),call=f.calls[0];call.options.onProgress({year:2027,done:8,total:70});change(f);await Vue.nextTick();
   assert.equal(call.options.shouldCancel(),true);assert.equal(f.state.busy.value,false);assert.equal(f.state.progress.value,'');
   call.options.onProgress({year:2027,done:16,total:70});call.resolve(ready());await task;assert.equal(f.state.result.value,null);assert.equal(f.state.progress.value,'');
  }finally{f.unmount();}
 }
});

test('新的请求替代旧请求时，旧任务结束不清空新任务的进度与忙碌状态',async()=>{
 const f=mount();try{
  const old=f.state.load(),fresh=f.state.load(),first=f.calls[0],second=f.calls[1];assert.equal(first.options.shouldCancel(),true);
  second.options.onProgress({year:2027,done:8,total:70});first.resolve(ready());await old;
  assert.equal(f.state.busy.value,true);assert.equal(f.state.progress.value,'2027年 · 已核对8／70个候选边界');assert.equal(f.state.result.value,null);
  second.resolve(ready());await fresh;assert.ok(f.state.position.value);assert.equal(f.state.busy.value,false);assert.equal(f.state.progress.value,'');
 }finally{f.unmount();}
});

test('待核错误不冒充已完成，当前有效旧结果仍可定位；候选或时辰改变后清空',async()=>{
 const f=mount();try{
  let task=f.state.load();f.calls[0].resolve(ready());await task;assert.ok(f.state.position.value);
  task=f.state.load();f.calls[1].reject(new Error('合成边界错误'));await task;assert.equal(f.state.error.value,'合成边界错误');assert.equal(f.state.progress.value,'');assert.equal(f.state.busy.value,false);assert.ok(f.state.position.value);
  f.props.timeIndex=12;await Vue.nextTick();assert.equal(f.state.result.value,null);assert.equal(f.state.error.value,'');
 }finally{f.unmount();}
});

test('只接收当前相邻段的原条目，重算中与卸载后的旧按钮不再发送日期',async()=>{
 const f=mount();try{
  let task=f.state.load();f.calls[0].resolve(ready());await task;const p=f.state.position.value;
  for(const row of [p.current,{...p.next},{start:'1950-01-01'},null])f.state.select(row);assert.equal(f.emitted.length,0);
  task=f.state.load();f.state.select(p.next);assert.equal(f.emitted.length,0);f.state.cancel();f.state.select(p.previous);assert.equal(f.emitted.length,1);assert.equal(f.emitted[0].value.date,'2027-02-01');
  f.calls[1].resolve(ready());await task;f.unmount();f.state.select(p.next);await f.state.load();assert.equal(f.emitted.length,1);assert.equal(f.calls.length,2);
 }finally{f.unmount();}
});

test('候选同id替换、时辰改变及离开覆盖范围时立即撤回旧位置，不等待下一轮渲染',async()=>{
 for(const change of [f=>{f.props.candidate={id:'a'};},f=>{f.props.timeIndex=12;},f=>{f.props.date='2028-03-01';}]){
  const f=mount();try{const task=f.state.load();f.calls[0].resolve(ready());await task;const row=f.state.position.value.next;change(f);assert.equal(f.state.position.value,null);f.state.select(row);assert.equal(f.emitted.length,0);}
  finally{f.unmount();}
 }
});

test('新结果替换后同日期的旧条目也不能复用，旧任务的错误不覆盖新结果',async()=>{
 const f=mount();try{
  let task=f.state.load();f.calls[0].resolve(ready());await task;const old=f.state.position.value.next;
  const stale=f.state.load();task=f.state.load();f.calls[2].resolve(ready());await task;f.state.select(old);assert.equal(f.emitted.length,0);f.state.select(f.state.position.value.next);assert.equal(f.emitted.length,1);
  f.calls[1].reject(new Error('旧任务错误'));await stale;assert.equal(f.state.error.value,'');assert.ok(f.state.position.value);
 }finally{f.unmount();}
});

test('真实闰二月月段从主盘按段首切换，保留当前出生候选、时辰及问题参考日',async()=>{
 const main=professionalLifecycle();let f;try{
  const s=main.state;await setProfessionalInput(s,{date:'1990-06-15',time:'12:00'});s.periodDate.value='2023-04-01';s.periodTime.value=0;s.calculatePeriod();s.scope.value='monthly';
  const candidate=s.candidate.value,packet=s.packet.value,selected=s.selectedBranch.value,reference=s.questionReferenceDate.value;
  f=mount({candidate,date:s.periodDate.value,timeIndex:0,build:(c,d,h,opts)=>buildZiweiMonthNavigation(c,d,h,{...opts,yieldControl:()=>Promise.resolve()})});await f.state.load();const p=f.state.position.value;
  assert.equal(p.current.start,'2023-03-22');assert.equal(p.next.start,'2023-04-06');f.state.select(p.next);assert.equal(f.emitted.length,1);await s.selectTiming(f.emitted[0].value);
  assert.equal(s.periodDate.value,'2023-04-06');assert.equal(s.periodTime.value,0);assert.equal(s.scope.value,'monthly');assert.equal(s.candidate.value,candidate);assert.equal(s.packet.value,packet);assert.equal(s.selectedBranch.value,selected);assert.equal(s.questionReferenceDate.value,reference);assert.equal(s.periodError.value,'');
  f.props.date=s.periodDate.value;assert.equal(f.state.position.value.current.start,'2023-04-06');assert.equal(f.state.position.value.previous.start,'2023-03-22');
 }finally{f?.unmount();main.unmount();}
});
