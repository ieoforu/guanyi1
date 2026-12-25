import {nextTick} from "./solid-harness.mjs";
import test from 'node:test';import assert from 'node:assert/strict';
import {timingLifecycle} from './ziwei-timing-lifecycle-fixture.mjs';
const pending=rows=>(...args)=>new Promise((resolve,reject)=>rows.push({args,resolve,reject}));
async function start(h){const task=h.state.loadCalendar();await nextTick();h.flushFrames();h.flushTimers();return {task};}

test('全年月段运行中显示边界进度，用户取消后不交付旧数据',async()=>{
 const jobs=[],h=timingLifecycle({computeAsync:pending(jobs)});try{
  const {task}=await start(h),options=jobs[0].args[3];options.onProgress({year:2027,done:8,total:70});assert.equal(h.state.calendarProgress.value,'2027年 · 已核对8/70个候选边界');
  h.state.clearCalendar();assert.equal(options.shouldCancel(),true);assert.equal(h.state.busy.value,false);assert.equal(h.state.calendarProgress.value,'');
  options.onProgress({year:2027,done:16,total:70});jobs[0].resolve({year:2027,segments:[]});await task;assert.equal(h.state.calendar.value,null);assert.equal(h.state.calendarProgress.value,'');
 }finally{h.restore();}
});

test('已进入批次后切换候选、年份、时辰或卸载，同样令当前计算取消',async()=>{
 for(const change of [h=>{h.props.candidate={id:'b'};},h=>{h.state.year.value=2028;},h=>{h.props.timeIndex=12;},h=>h.unmount()]){
  const jobs=[],h=timingLifecycle({computeAsync:pending(jobs)});try{
   const {task}=await start(h);change(h);await nextTick();assert.equal(jobs[0].args[3].shouldCancel(),true);
   jobs[0].resolve({year:2027,segments:[]});await task;assert.equal(h.state.calendar.value,null);assert.equal(h.state.busy.value,false);
  }finally{h.restore();}
 }
});

test('旧批次结束不清空新年历的进度或等待状态，完成后才提交新结果',async()=>{
 const jobs=[],h=timingLifecycle({computeAsync:pending(jobs)});try{
  const old=await start(h),fresh=await start(h);jobs[1].args[3].onProgress({year:2027,done:8,total:70});jobs[0].resolve({year:2026,segments:[]});await old.task;
  assert.equal(h.state.busy.value,true);assert.equal(h.state.calendar.value,null);assert.equal(h.state.calendarProgress.value,'2027年 · 已核对8/70个候选边界');
  jobs[1].resolve({year:2027,segments:[]});await fresh.task;assert.equal(h.state.calendar.value.year,2027);assert.equal(h.state.busy.value,false);assert.equal(h.state.calendarProgress.value,'');
 }finally{h.restore();}
});

test('共同年历分清年内边界与共同段进度；旧请求或取消不能覆盖新结果',async()=>{
 const jobs=[],h=timingLifecycle({jointCompute:pending(jobs)});try{
  const old=h.state.loadJoint(),first=jobs[0].args[4];first.onProgress({phase:'calendar-boundaries',candidate:1,candidates:2,done:8,total:70});assert.equal(h.state.jointProgress.value,'候选1/2 · 月段边界 8/70');
  const fresh=h.state.loadJoint(),second=jobs[1].args[4];assert.equal(h.state.jointProgress.value,'');assert.equal(first.shouldCancel(),true);
  second.onProgress({phase:'segments',done:1,total:20});first.onProgress({phase:'calendars',done:2,total:2});jobs[0].resolve({status:'ready',year:2026});await old;
  assert.equal(h.state.jointBusy.value,true);assert.equal(h.state.jointProgress.value,'比较共同日期段 1/20');assert.equal(h.state.joint.value,null);
  h.state.clearJoint();assert.equal(second.shouldCancel(),true);jobs[1].resolve({status:'ready',year:2027});await fresh;assert.equal(h.state.joint.value,null);assert.equal(h.state.jointBusy.value,false);assert.equal(h.state.jointProgress.value,'');
 }finally{h.restore();}
});

test('整组资料、主题、查询时辰及年份改变会取消共同年历，同组内改看候选不取消',async()=>{
 for(const change of [h=>{h.props.packet={candidates:[{id:'new'}]};},h=>{h.props.topicId='money';},h=>{h.props.timeIndex=12;},h=>{h.state.year.value=2028;},h=>h.unmount()]){
  const jobs=[],h=timingLifecycle({jointCompute:pending(jobs)});try{const task=h.state.loadJoint();change(h);await nextTick();assert.equal(jobs[0].args[4].shouldCancel(),true);jobs[0].resolve({status:'ready'});await task;assert.equal(h.state.joint.value,null);}finally{h.restore();}
 }
 const jobs=[],h=timingLifecycle({jointCompute:pending(jobs)});try{
  const task=h.state.loadJoint();h.props.candidate={id:'b'};h.props.date='2027-08-01';await nextTick();assert.equal(jobs[0].args[4].shouldCancel(),false);
  jobs[0].resolve({status:'ready',year:2027});await task;assert.equal(h.state.joint.value.year,2027);
 }finally{h.restore();}
});

test('批次中的计算错误清理进度，后续当前请求仍可正常完成',async()=>{
 const jobs=[],h=timingLifecycle({computeAsync:pending(jobs)});try{
  let request=await start(h);jobs[0].args[3].onProgress({year:2027,done:8,total:70});jobs[0].reject(new Error('合成年历错误'));await request.task;
  assert.equal(h.state.error.value,'合成年历错误');assert.equal(h.state.busy.value,false);assert.equal(h.state.calendarProgress.value,'');
  request=await start(h);jobs[1].resolve({year:2027,segments:[]});await request.task;assert.equal(h.state.error.value,'');assert.equal(h.state.calendar.value.year,2027);
 }finally{h.restore();}
});
