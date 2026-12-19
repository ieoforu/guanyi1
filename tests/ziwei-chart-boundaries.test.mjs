import test from 'node:test';
import assert from 'node:assert/strict';
import {Lunar} from 'lunar-javascript';
import {buildProfessionalChart,buildProfessionalChartAsync,professionalPeriods} from '../src/ziweiProfessionalChart.js';
import {reviewZiweiPeriodBasis} from '../src/ziweiPeriodBasis.js';
import {calculateZiweiHoroscope,calculateZiweiNatal} from '../src/ziweiCalculationScope.js';
import {reviewZiweiCandidateTime} from '../src/ziweiCandidateTimeReview.js';
import {buildZiweiMonthCalendar} from '../src/ziweiMonthCalendar.js';
import {buildZiweiDecadeYearNavigation} from '../src/ziweiDecadeYearNavigation.js';
import {reviewZiweiNatalMetadata} from '../src/ziweiNatalMetadata.js';

const base={date:'2000-03-20',time:'20:00',gender:'男',recordBasis:'standard-beijing',dayBoundary:'compare',calculationBasis:'standard-beijing'};
const one=extra=>buildProfessionalChart({...base,...extra}).candidates[0];

test('普通二月生日进入闰二月，虚岁、大限和小限保持连续，流日仍按真实日期',()=>{
 const c=one({ageDivide:'birthday'}),normal=one(),calendar=buildZiweiMonthCalendar(c,2023,6);
 for(const d of ['2023-03-21','2023-03-22','2023-04-05','2023-04-06']){
  const actual=professionalPeriods(c,d,6),reference=professionalPeriods(normal,d,6);
  assert.equal(actual.age.nominalAge,24,d);
  assert.equal(actual.decadal.earthlyBranch,'未');
  assert.deepEqual(actual,reference);
  assert.deepEqual(calculateZiweiHoroscope(c.options,d,6),actual);
  assert.equal(reviewZiweiPeriodBasis(c,d,6,actual).status,'ready');
  const segment=calendar.segments.find(s=>s.start<=d&&d<=s.end);
  assert.deepEqual(segment.periods.age,actual.age);
  assert.deepEqual(segment.periods.decadal,actual.decadal);
 }
 const d='2023-03-22',p=professionalPeriods(c,d,6);
 assert.equal(buildZiweiDecadeYearNavigation(c,d,6,p).status,'ready');
 const stale=structuredClone(p);stale.age.nominalAge--;
 assert.equal(reviewZiweiPeriodBasis(c,d,6,stale).status,'different');
});

test('闰月出生遇同名闰月只过一次生日，无同名闰月按普通月，保留生日次日加岁',()=>{
 const date=(y,m,d)=>Lunar.fromYmd(y,m,d).getSolar().toYmd();
 const c=one({date:date(2004,-2,10),ageDivide:'birthday'});
 for(const [y,m,d,age] of [[2023,2,11,19],[2023,2,30,19],[2023,-2,1,19],[2023,-2,10,19],[2023,-2,11,20],[2024,2,10,20],[2024,2,11,21]]){
  const q=date(y,m,d),p=professionalPeriods(c,q,6);
  assert.equal(p.age.nominalAge,age,q);
  assert.equal(reviewZiweiPeriodBasis(c,q,6,p).age.expected,age);
 }
});

test('仅切换运限年界不会移动本命杂曜或更改出生干支，运限仍按各自年月界计算',()=>{
 for(const yearDivide of ['normal','exact']){
  const settings={date:'2024-02-06',time:'12:00',yearDivide};
  const a=one({...settings,horoscopeDivide:'normal'}),b=one({...settings,horoscopeDivide:'exact'});
  assert.deepEqual(a.chart,b.chart);
  assert.equal(JSON.stringify(a.decades),JSON.stringify(b.decades));
  assert.deepEqual(calculateZiweiNatal(a.options),calculateZiweiNatal(b.options));
  assert.equal(reviewZiweiNatalMetadata(b).status,'ready');
  const annual=c=>professionalPeriods(c,'2026-02-10',6).yearly.earthlyBranch;
  assert.equal(annual(a),'巳');assert.equal(annual(b),'午');
 }
});

test('真太阳时一分内从亥跨晚子，三份候选的秒区间、日界和核对一致',async()=>{
 const input={...base,date:'2024-02-09',time:'23:28',longitude:116.418757,calculationBasis:'true-solar'};
 const p=buildProfessionalChart(input),cs=p.candidates;
 assert.equal(p.status,'choose-candidate');
 assert.deepEqual(cs.map(c=>[c.time.hour,c.time.policy,c.chart.fiveElementsClass]),[
  ['亥时','midnight','水二局'],['晚子时','midnight','金四局'],['晚子时','zi-start','火六局']]);
 assert.equal(cs[0].recordRangeStart.slice(-2),'00');
 assert.equal(Number(cs[0].recordRangeEnd.slice(-2))+1,Number(cs[1].recordRangeStart.slice(-2)));
 assert.equal(cs[1].recordRangeEnd.slice(-2),'59');
 assert.equal(cs[1].recordRangeStart,cs[2].recordRangeStart);
 for(const c of cs)assert.equal(reviewZiweiCandidateTime(c,p.input).status,'ready');
 assert.match(p.reason,/分钟/);
 const asyncResult=await buildProfessionalChartAsync(input,{yieldControl:()=>Promise.resolve()});
 assert.equal(JSON.stringify(asyncResult.packet),JSON.stringify(p));
 for(const [time,count]of [['23:28:00',1],['23:28:59',2],['23:27',1]]){
  assert.equal(buildProfessionalChart({...input,time}).candidates.length,count);
 }
});

test('平太阳时分钟跨日，农历输入与公历输入保持一致',()=>{
 const input={...base,date:'2024-02-09',time:'23:59',longitude:120.125,calculationBasis:'mean-solar',dayBoundary:'midnight'};
 const a=buildProfessionalChart(input),b=buildProfessionalChart({...input,calendarType:'lunar',lunarYear:2023,lunarMonth:12,lunarDay:30});
 assert.deepEqual(a.candidates.map(c=>[c.recordRangeStart.slice(-2),c.recordRangeEnd.slice(-2),c.options.dateStr]),[['00','29','2024-02-09'],['30','59','2024-02-10']]);
 assert.equal(JSON.stringify(b.candidates),JSON.stringify(a.candidates));
 for(const c of b.candidates)assert.equal(reviewZiweiCandidateTime(c,b.input).status,'ready');
});

test('同日早于出生时段的查询被拒绝，晚子换日后的次日早子有效，年历不包含出生前时段',()=>{
 const date='2024-02-29',p=buildProfessionalChart({...base,date,time:'23:30'});
 for(const c of p.candidates){
  for(const i of [0,11]){
   assert.throws(()=>professionalPeriods(c,date,i),/早于出生/);
   assert.throws(()=>calculateZiweiHoroscope(c.options,date,i),/早于出生/);
   assert.equal(reviewZiweiPeriodBasis(c,date,i,professionalPeriods(c,date,12)).status,'held');
  }
  assert.equal(professionalPeriods(c,date,12).age.nominalAge,1);
  assert.equal(professionalPeriods(c,'2024-03-01',0).age.nominalAge,1);
  assert.equal(buildZiweiMonthCalendar(c,2024,0).segments[0].start,'2024-03-01');
  assert.equal(buildZiweiMonthCalendar(c,2024,12).segments[0].start,date);
 }
 const noon=one({date,time:'12:30'});
 assert.throws(()=>professionalPeriods(noon,date,5),/早于出生/);
 assert.doesNotThrow(()=>professionalPeriods(noon,date,6));
});

test('主盘区分未填秒数和整分，校验秒数并在清空资料时重置',async()=>{
 const {professionalLifecycle,setProfessionalInput}=await import('./ziwei-professional-lifecycle-fixture.mjs');
 const {state,unmount}=professionalLifecycle();
 try{
  const input={date:'2024-02-09',time:'23:28',longitude:116.418757,calculationBasis:'true-solar',dayBoundary:'compare'};
  for(const [birthSecond,count,time] of [['',3,'23:28'],[0,1,'23:28:00'],[32,2,'23:28:32']]){
   await setProfessionalInput(state,{...input,birthSecond});
   const p=state.packet.value;
   assert.equal(p.input.time,time);
   assert.equal(p.candidates.length,count);
   if(birthSecond==='')assert.match(state.candidateLabel(p.candidates[0]),/23:28:00–23:28:31/);
  }
  for(const birthSecond of [-1,60,1.5]){
   await setProfessionalInput(state,{...input,birthSecond});
   assert.match(state.error.value,/秒数/);
   assert.equal(state.packet.value,null);
  }
  state.clear();
  assert.equal(state.form.value.birthSecond,'');
 }finally{unmount();}
});

test('流年按钮沿用所选时辰，出生年只跳到实际可以查询的日期',async()=>{
 const {professionalLifecycle,setProfessionalInput}=await import('./ziwei-professional-lifecycle-fixture.mjs');
 const {state,unmount}=professionalLifecycle();
 try{
  state.periodDate.value='2025-01-01';
  await setProfessionalInput(state,{date:'2024-12-30',time:'23:50'});
  state.periodTime.value=0;
  state.choosePeriodYear(2024);
  assert.equal(state.periodDate.value,'2024-12-31');
  assert.equal(state.periodError.value,'');
  assert.ok(state.periods.value);
  state.periodTime.value=12;
  state.choosePeriodYear(2024);
  assert.equal(state.periodDate.value,'2024-12-30');
  assert.equal(state.periodError.value,'');
  await setProfessionalInput(state,{date:'2024-12-31',time:'23:50'});
  state.periodTime.value=0;
  assert.equal(state.periodYears.value[0],2025);
  state.periodTime.value=12;
  assert.equal(state.periodYears.value[0],2024);
 }finally{unmount();}
});

test('对读的另一人也保留分钟内的全部候选，填写整分后只采用该秒',async()=>{
 const {relationshipLifecycle,secondInput}=await import('./ziwei-relationship-lifecycle-fixture.mjs');
 const {state,unmount}=relationshipLifecycle();
 try{
  secondInput(state,{date:'2024-02-09',time:'23:28',longitude:116.418757,calculationBasis:'true-solar',dayBoundary:'compare'});
  await state.create();
  assert.equal(state.packet.value.candidates.length,3);
  assert.match(state.candidateLabel(state.packet.value.candidates[2]),/23:28:32–23:28:59/);
  state.form.value.birthSecond=0;
  await state.create();
  assert.equal(state.packet.value.candidates.length,1);
  assert.equal(state.candidate.value.time.hour,'亥时');
 }finally{unmount();}
});
