import test from 'node:test';import assert from 'node:assert/strict';
import {shiftZiweiQuery as shift,ZIWEI_QUERY_HOURS} from '../src/ziweiQueryNavigation.js';
import {professionalLifecycle,setProfessionalInput} from './ziwei-professional-lifecycle-fixture.mjs';
import {professionalPeriods} from '../src/ziweiProfessional.js';
import {reviewZiweiPeriodBasis} from '../src/ziweiPeriodBasis.js';

test('公历日步进跨月、闰日及年末，沿用查询时辰',()=>{
 for(const [date,amount,expected]of [['2028-02-28',1,'2028-02-29'],['2028-02-29',1,'2028-03-01'],['2027-03-01',-1,'2027-02-28'],['2027-12-31',1,'2028-01-01'],['2028-01-01',-1,'2027-12-31']]){
  const r=shift(date,7,'day',amount);assert.equal(r.date,expected);assert.equal(r.timeIndex,7);assert.equal(r.clampedDay,false);
 }
});

test('公历年步进保留月日，仅目标年无闰日时调整并明示',()=>{
 let r=shift('2028-02-29',12,'year',1);assert.equal(r.date,'2029-02-28');assert.equal(r.timeIndex,12);assert.equal(r.clampedDay,true);assert.match(r.note,/没有2月29日/);
 r=shift('2028-02-29',0,'year',-1);assert.equal(r.date,'2027-02-28');
 assert.equal(shift('2027-12-31',4,'year',1).date,'2028-12-31');
 assert.throws(()=>shift('2027-02-29',0,'year',1),/日期不存在/);
});

test('公历月保留日期和时辰，跨年与大小月不足同日时取目标月末并明示原日',()=>{
 for(const [date,amount,expected,clamped]of [['2027-01-31',1,'2027-02-28',true],['2028-01-31',1,'2028-02-29',true],['2028-03-31',-1,'2028-02-29',true],['2027-03-30',-1,'2027-02-28',true],['2027-05-31',-1,'2027-04-30',true],['2027-12-31',1,'2028-01-31',false],['2028-01-15',-1,'2027-12-15',false],['2028-02-29',1,'2028-03-29',false]]){
  const r=shift(date,12,'month',amount);assert.equal(r.date,expected);assert.equal(r.timeIndex,12);assert.equal(r.unit,'month');assert.equal(r.clampedDay,clamped);assert.equal(r.crossedDate,true);assert.match(r.note,/按公历月/);
  if(clamped){assert.ok(r.note.includes('没有'+Number(date.slice(-2))+'日'));assert.ok(r.note.includes('月末日 '+expected));}else assert.equal(r.note.includes('月末日'),false);
 }
});

test('逐月沿当前已采用日继续浏览，不把上次月末调整暗中恢复为原31日；普通同日可往返',()=>{
 const feb=shift('2027-01-31',4,'month',1),march=shift(feb.date,4,'month',1),jan=shift(feb.date,4,'month',-1);assert.equal(march.date,'2027-03-28');assert.equal(jan.date,'2027-01-28');assert.equal(march.clampedDay,false);
 for(const month of Array.from({length:12},(_,i)=>i+1))for(const direction of [-1,1]){const date='2028-'+String(month).padStart(2,'0')+'-15',next=shift(date,7,'month',direction),back=shift(next.date,next.timeIndex,'month',-direction);assert.equal(back.date,date);assert.equal(back.timeIndex,7);}
});

test('全部十三个查询选项依钟表顺序前后移动，晚子与次日早子分别保留',()=>{
 assert.deepEqual([ZIWEI_QUERY_HOURS[0],ZIWEI_QUERY_HOURS.at(-1)],['早子','晚子']);
 for(let i=0;i<13;i++)for(const amount of [-1,1]){
  const r=shift('2028-02-29',i,'hour',amount);
  const crossed=i===0&&amount===-1||i===12&&amount===1;
  assert.equal(r.timeIndex,(i+amount+13)%13);assert.equal(r.date,crossed?amount===1?'2028-03-01':'2028-02-28':'2028-02-29');
  const back=shift(r.date,r.timeIndex,'hour',-amount);assert.equal(back.date,'2028-02-29');assert.equal(back.timeIndex,i);
 }
});

test('不存在的日期、无效时辰和越界目标不被日期库滚动成另一份查询',()=>{
 for(const date of ['',null,'2027-2-01','2027-04-31','1949-12-31','2100-01-01'])assert.throws(()=>shift(date,0,'day',1));
 for(const index of [-1,13,0.5,'0',null,NaN])assert.throws(()=>shift('2027-01-01',index,'hour',1));
 for(const [unit,amount]of [['week',1],['day',0],['day',2],['year','1'],['month',0],['month',2]])assert.throws(()=>shift('2027-01-01',0,unit,amount));
 for(const [date,index,unit,amount]of [['1950-01-01',0,'day',-1],['1950-01-01',0,'hour',-1],['2099-12-31',12,'hour',1],['2099-12-31',0,'day',1],['2099-01-01',0,'year',1],['1950-01-31',12,'month',-1],['2099-12-01',0,'month',1]])assert.throws(()=>shift(date,index,unit,amount),/1950—2099/);
});

async function prepare(extra={}){const f=professionalLifecycle();await setProfessionalInput(f.state,extra);f.state.periodDate.value='2027-06-15';f.state.periodTime.value=0;f.state.calculatePeriod();return f;}

test('实际主盘逐日及逐年更新真实运限，保留层次、宫位和提问参考日期',async()=>{
 const f=await prepare();try{
  const s=f.state;s.periodDate.value='2028-02-29';s.periodTime.value=7;s.calculatePeriod();s.scope.value='daily';
  const selected=s.selectedBranch.value,reference=s.questionReferenceDate.value,packet=s.packet.value;
  s.queryStep.value='day';s.stepQuery(1);assert.equal(s.periodDate.value,'2028-03-01');assert.equal(s.periodTime.value,7);assert.deepEqual(s.periods.value,professionalPeriods(s.candidate.value,'2028-03-01',7));
  s.stepQuery(-1);s.queryStep.value='year';s.stepQuery(1);assert.equal(s.periodDate.value,'2029-02-28');assert.match(s.periodNavigationNote.value,/2月29日/);
  assert.equal(s.scope.value,'daily');assert.equal(s.selectedBranch.value,selected);assert.equal(s.questionReferenceDate.value,reference);assert.equal(s.packet.value,packet);assert.equal(s.periodError.value,'');
 }finally{f.unmount();}
});

test('实际主盘按公历月移动采用日，保留农历与节气两套运限月界、层次和当前出生资料',async()=>{
 for(const horoscopeDivide of ['normal','exact']){
  const f=await prepare({horoscopeDivide});try{
   const s=f.state;s.periodDate.value='2028-01-31';s.periodTime.value=7;s.calculatePeriod();s.scope.value='monthly';const packet=s.packet.value,selected=s.selectedBranch.value,reference=s.questionReferenceDate.value;
   s.queryStep.value='month';s.stepQuery(1);assert.equal(s.periodDate.value,'2028-02-29');assert.equal(s.periodTime.value,7);assert.deepEqual(s.periods.value,professionalPeriods(s.candidate.value,'2028-02-29',7));assert.match(s.periodNavigationNote.value,/没有31日.*月末日 2028-02-29/);
   s.stepQuery(1);assert.equal(s.periodDate.value,'2028-03-29');assert.equal(s.scope.value,'monthly');assert.equal(s.candidate.value.options.config.horoscopeDivide,horoscopeDivide);assert.equal(s.packet.value,packet);assert.equal(s.selectedBranch.value,selected);assert.equal(s.questionReferenceDate.value,reference);assert.equal(s.periodError.value,'');
  }finally{f.unmount();}
 }
});

test('逐月查询保留晚子钟表时段，0点或23点换日只交给当前引擎处理一次',async()=>{
 for(const dayBoundary of ['midnight','zi-start']){
  const f=await prepare({dayBoundary});try{
   const s=f.state;s.periodDate.value='2027-01-31';s.periodTime.value=12;s.calculatePeriod();s.scope.value='hourly';s.queryStep.value='month';s.stepQuery(1);
   assert.equal(s.periodDate.value,'2027-02-28');assert.equal(s.periodTime.value,12);assert.equal(s.scope.value,'hourly');const basis=reviewZiweiPeriodBasis(s.candidate.value,s.periodDate.value,12,s.periods.value);assert.equal(basis.status,'ready');assert.equal(basis.effectiveDate,dayBoundary==='zi-start'?'2027-03-01':'2027-02-28');
  }finally{f.unmount();}
 }
});

test('实际主盘从亥到晚子再到次日早子，0点与23点换日都只由引擎推进一次',async()=>{
 for(const dayBoundary of ['midnight','zi-start']){
  const f=await prepare({dayBoundary});try{
   const s=f.state;s.periodDate.value='2027-02-05';s.periodTime.value=11;s.calculatePeriod();s.scope.value='hourly';s.queryStep.value='hour';
   s.stepQuery(1);assert.equal(s.periodDate.value,'2027-02-05');assert.equal(s.periodTime.value,12);
   const late=reviewZiweiPeriodBasis(s.candidate.value,s.periodDate.value,12,s.periods.value);assert.equal(late.status,'ready');assert.equal(late.effectiveDate,dayBoundary==='zi-start'?'2027-02-06':'2027-02-05');
   s.stepQuery(1);assert.equal(s.periodDate.value,'2027-02-06');assert.equal(s.periodTime.value,0);
   assert.deepEqual(s.periods.value,professionalPeriods(s.candidate.value,'2027-02-06',0));assert.equal(reviewZiweiPeriodBasis(s.candidate.value,s.periodDate.value,0,s.periods.value).effectiveDate,'2027-02-06');
   s.stepQuery(-1);assert.equal(s.periodDate.value,'2027-02-05');assert.equal(s.periodTime.value,12);assert.equal(s.scope.value,'hourly');
  }finally{f.unmount();}
 }
});

test('目标早于出生或晚子进到2100时，实际主盘保留原查询、运限与层次',async()=>{
 const f=await prepare({dayBoundary:'zi-start'});try{
  const s=f.state;
  for(const [date,hour,unit,amount,reason]of [['1986-12-31',6,'day',-1,/出生/],['1986-12-31',6,'hour',-1,/早于出生时段/],['1987-01-30',0,'month',-1,/出生/],['2099-12-31',11,'hour',1,/2100/],['2099-12-31',11,'day',1,/1950—2099/],['2099-12-01',0,'month',1,/1950—2099/]]){
   s.periodDate.value=date;s.periodTime.value=hour;s.calculatePeriod();s.scope.value='hourly';const periods=s.periods.value;
   s.queryStep.value=unit;s.stepQuery(amount);assert.equal(s.periodDate.value,date);assert.equal(s.periodTime.value,hour);assert.equal(s.periods.value,periods);assert.equal(s.scope.value,'hourly');assert.match(s.periodError.value,reason);assert.equal(s.periodNavigationNote.value,'');
  }
 }finally{f.unmount();}
});

test('没有候选或当前日期无效时不制造新运限，成功后清除旧错误，手动查询清除步进说明',async()=>{
 const f=await prepare();try{
  const s=f.state;s.periodDate.value='2027-04-31';const previous=s.periods.value;s.queryStep.value='day';s.stepQuery(1);assert.equal(s.periodDate.value,'2027-04-31');assert.equal(s.periods.value,previous);assert.match(s.periodError.value,/日期不存在/);
  s.periodDate.value='2027-04-30';s.stepQuery(1);assert.equal(s.periodError.value,'');assert.ok(s.periodNavigationNote.value);s.calculatePeriod();assert.equal(s.periodNavigationNote.value,'');
  s.clear();s.stepQuery(1);assert.equal(s.periods.value,null);assert.match(s.periodError.value,/候选/);
 }finally{f.unmount();}
});
