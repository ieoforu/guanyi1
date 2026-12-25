import {nextTick} from "./solid-harness.mjs";
import test from 'node:test';import assert from 'node:assert/strict';
import {timingLifecycle} from './ziwei-timing-lifecycle-fixture.mjs';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessional.js';
import {buildZiweiDecadeYearNavigation} from '../src/ziweiDecadeYearNavigation.js';

test('等待绘制时切换候选，不把排队的旧点击变成新候选的多余计算',async()=>{
 const h=timingLifecycle();try{const task=h.state.loadCalendar();await nextTick();assert.equal(h.frames.size,1);h.props.candidate={id:'b'};await nextTick();h.flushFrames();h.flushTimers();await task;assert.deepEqual(h.calls,[]);assert.equal(h.state.calendar.value,null);}finally{h.restore();}
});

test('离开年月组件后，排队任务不再运行计算或写入已卸载组件',async()=>{
 const h=timingLifecycle();try{const task=h.state.loadCalendar();await nextTick();h.unmount();h.flushFrames();h.flushTimers();await task;assert.deepEqual(h.calls,[]);assert.equal(h.state.calendar.value,null);}finally{h.restore();}
});

test('正常点击先呈现等待状态，再按点击时的候选、年份及时辰计算一次',async()=>{
 const h=timingLifecycle();try{const task=h.state.loadCalendar();assert.equal(h.state.busy.value,true);assert.deepEqual(h.calls,[]);await nextTick();assert.equal(h.frames.size,1);h.flushFrames();assert.equal(h.timers.size,1);assert.deepEqual(h.calls,[]);h.flushTimers();await task;assert.deepEqual(h.calls,[{candidate:'a',year:2027,timeIndex:0}]);assert.equal(h.state.calendar.value.year,2027);assert.equal(h.state.busy.value,false);assert.equal(h.frames.size,0);assert.equal(h.timers.size,0);}finally{h.restore();}
});

test('改浏览年份、查询时辰或跨年浏览日立即释放等待任务，取消不必等下一帧',async()=>{
 for(const change of [h=>h.state.year.value=2028,h=>h.props.timeIndex=12,h=>h.props.date='2028-02-01']){
  const h=timingLifecycle();try{const task=h.state.loadCalendar();await nextTick();change(h);await nextTick();assert.equal(h.frames.size,0);assert.equal(h.timers.size,0);assert.equal(h.state.busy.value,false);await task;assert.deepEqual(h.calls,[]);}finally{h.restore();}
 }
});

test('绘制帧已过但计算计时器尚未执行时，卸载也会清理计时器并完成取消',async()=>{
 const h=timingLifecycle();try{const task=h.state.loadCalendar();await nextTick();h.flushFrames();assert.equal(h.timers.size,1);h.unmount();assert.equal(h.timers.size,0);assert.equal(h.frames.size,0);await task;assert.equal(h.state.busy.value,false);assert.equal(h.state.calendar.value,null);assert.deepEqual(h.calls,[]);}finally{h.restore();}
});

test('新请求替代旧请求时，旧任务的结束不清除新任务的等待状态或回调',async()=>{
 const h=timingLifecycle();try{const first=h.state.loadCalendar();await nextTick();const second=h.state.loadCalendar();await nextTick();await first;assert.equal(h.state.busy.value,true);assert.equal(h.frames.size,1);assert.deepEqual(h.calls,[]);h.flushFrames();h.flushTimers();await second;assert.equal(h.calls.length,1);assert.equal(h.state.busy.value,false);assert.ok(h.state.calendar.value);}finally{h.restore();}
});

test('首次绘制前卸载不安排任何回调，已成功的月段在后续候选变更时清空',async()=>{
 let h=timingLifecycle();try{const task=h.state.loadCalendar();h.unmount();await nextTick();await task;assert.equal(h.frames.size,0);assert.equal(h.timers.size,0);assert.deepEqual(h.calls,[]);}finally{h.restore();}
 h=timingLifecycle();try{const task=h.state.loadCalendar();await nextTick();h.flushFrames();h.flushTimers();await task;assert.ok(h.state.calendar.value);h.props.candidate={id:'b'};await nextTick();assert.equal(h.state.calendar.value,null);assert.equal(h.state.error.value,'');}finally{h.restore();}
});

test('正常计算报错后可重新计算当前输入；同年浏览与主题切换不取消独立软件年历',async()=>{
 let fail=true;const h=timingLifecycle({compute:(c,year)=>{if(fail)throw new Error('合成计算失败');return {candidateId:c.id,year};}});
 try{let task=h.state.loadCalendar();await nextTick();h.flushFrames();h.flushTimers();await task;assert.equal(h.state.error.value,'合成计算失败');assert.equal(h.state.busy.value,false);fail=false;
  h.state.year.value=2028;await nextTick();task=h.state.loadCalendar();await nextTick();h.props.date='2028-07-01';h.props.topicId='money';await nextTick();assert.equal(h.frames.size,1);h.flushFrames();h.flushTimers();await task;assert.equal(h.state.error.value,'');assert.equal(h.state.calendar.value.year,2028);assert.equal(h.state.busy.value,false);
 }finally{h.restore();}
});

test('年份入口发送已核对的具体日期，晚子时不被按钮重置，失效的旧入口不再跳转',async()=>{
 const c=buildProfessionalChart({date:'1990-12-31',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'zi-start',ageDivide:'birthday'}).candidates[0];
 const h=timingLifecycle({yearNavigation:buildZiweiDecadeYearNavigation});try{Object.assign(h.props,{candidate:c,date:'2027-07-01',timeIndex:12,periods:professionalPeriods(c,'2027-07-01',12)});await nextTick();const first=h.state.annualNavigation.value.entries[0];assert.equal(first.date,'2022-12-08');h.state.selectYear(first);assert.deepEqual(h.emitted,[{name:'select-date',value:{date:'2022-12-08',scope:'yearly'}}]);assert.equal(h.props.timeIndex,12);assert.equal(h.state.year.value,2022);assert.equal(h.state.selectedLayer.value,'yearly');h.state.selectYear({year:2022,date:'2022-07-01'});assert.equal(h.emitted.length,1);}finally{h.restore();}
});
