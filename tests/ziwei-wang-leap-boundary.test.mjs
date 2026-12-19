import test from 'node:test';
import assert from 'node:assert/strict';
import {Lunar,LunarMonth,LunarYear} from 'lunar-javascript';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessional.js';
import {reviewWangTiming} from '../src/ziweiWangTiming.js';
import {reviewLuFlowStems} from '../src/ziweiLuFlowStems.js';
import {reviewZiweiFlowMethods} from '../src/ziweiFlowMethodReview.js';
const input={date:'1984-06-01',time:'05:30',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'};
const candidate=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
const read=(c,date,hour=0)=>reviewWangTiming(c,date,hour,professionalPeriods(c,date,hour));
const dateOf=(y,m,d)=>Lunar.fromYmd(y,m,d).getSolar().toYmd();
const monthRows=r=>r.flowRows.filter(r=>r.scope==='流月');
const vectors=[{year:2023,month:2,ganzhi:'乙卯',first:'卯',fifteenth:'巳',after:'丙辰'},{year:2025,month:6,ganzhi:'癸未',first:'酉',fifteenth:'亥',after:'甲申'},{year:2033,month:11,ganzhi:'甲子',first:'戌',fifteenth:'子',after:'乙丑'}];

test('闰月之前的同名普通月仍按初一起流日，早中晚闰月年份分别核对',()=>{
 const c=candidate();assert.equal(c.chart.rawDates.lunarDate.lunarMonth,5);
 for(const v of vectors){
  assert.equal(LunarYear.fromYear(v.year).getLeapMonth(),v.month);
  for(const [day,branch] of [[1,v.first],[15,v.fifteenth]]){const r=read(c,dateOf(v.year,v.month,day));assert.equal(r.scope.leap,false);assert.equal(r.scope.leapMonth,v.month);assert.equal(r.dayHeld,false);assert.equal(r.rows.find(r=>r.key==='daily').branch,branch);assert.ok(monthRows(r).every(r=>r.referenceStatus==='ready'&&r.referenceGanzhi===v.ganzhi));assert.match(r.calendarNote,/尚未进入闰/);}
 }
});

test('普通同名月末日与实际闰初一分别保留，不能按月数提前触发待核',()=>{
 const c=candidate();for(const v of vectors){const last=LunarMonth.fromYm(v.year,v.month).getDayCount(),before=read(c,dateOf(v.year,v.month,last)),after=read(c,dateOf(v.year,-v.month,1));assert.equal(before.dayHeld,false);assert.equal(before.rows.length,3);assert.equal(after.dayHeld,true);assert.equal(after.scope.leap,true);assert.equal(after.rows.length,1);assert.ok(monthRows(before).every(r=>r.referenceStatus==='ready'));assert.ok(monthRows(after).every(r=>r.referenceStatus==='held'));assert.match(after.calendarNote,/正?处于闰/);}
 const last=read(c,'2023-03-21');assert.equal(last.rows.find(r=>r.key==='daily').branch,'申');
});

test('闰月前后半只保留已核月宫公式，月干与流日累计不因普通月恢复而补填',()=>{
 const c=candidate();for(const day of [1,15,16,29]){const r=read(c,dateOf(2023,-2,day));assert.equal(r.scope.leap,true);assert.equal(r.dayHeld,true);assert.equal(r.rows[0].branch,day<=15?'卯':'辰');assert.ok(!r.rows.some(r=>r.key==='daily'));assert.ok(monthRows(r).every(r=>r.referenceStatus==='held'&&r.referenceGanzhi===null&&r.branch===null));assert.match(r.reason,/已经?进入实际闰月/);}
});

test('闰月之后普通月月干不依赖流日累计，两个已核范围分别显示',()=>{
 const c=candidate();for(const v of vectors){const date=dateOf(v.year,v.month+1,1),r=read(c,date),lu=reviewLuFlowStems(c,date,0,professionalPeriods(c,date));assert.equal(r.dayHeld,true);assert.equal(r.scope.leap,false);assert.equal(r.rows.length,1);assert.ok(monthRows(r).every(r=>r.referenceStatus==='ready'&&r.referenceGanzhi===v.after));assert.equal(lu.rows[0].status,'ready');assert.equal(lu.rows[0].reference,v.after);assert.match(r.calendarNote,/月干按本月月数另算/);assert.match(r.calendarNote,/流日宫位.*仍待核/);}
});

test('两份月干来源只在实际闰月暂停，既不提前暂停普通同名月也不互借闰月规则',()=>{
 const c=candidate();for(const month of [2,-2,3]){const date=dateOf(2023,month,1),h=professionalPeriods(c,date),lu=reviewLuFlowStems(c,date,0,h),wang=reviewWangTiming(c,date,0,h);assert.equal(lu.rows[0].status,month<0?'held':'ready');assert.ok(monthRows(wang).every(r=>r.referenceStatus===(month<0?'held':'ready')));assert.notEqual(lu.source.url,wang.source.url);if(month<0)assert.match(lu.rows[0].reason,/正处实际闰月/);}
});

test('晚子跨进闰初一时才暂停，0点换日仍核普通月末日且不改输入',()=>{
 const current=candidate(),forward=candidate({dayBoundary:'zi-start'}),date='2023-03-21',before=JSON.stringify([current,forward]);
 const r=read(current,date,12),late=read(forward,date,12),next=read(forward,'2023-03-22',0);assert.equal(r.dayHeld,false);assert.equal(r.scope.effectiveDate,date);assert.equal(late.scope.effectiveDate,'2023-03-22');assert.equal(late.dayHeld,true);assert.deepEqual(late.flowRows.filter(r=>r.scope==='流日').map(r=>r.referenceGanzhi),next.flowRows.filter(r=>r.scope==='流日').map(r=>r.referenceGanzhi));assert.equal(JSON.stringify([current,forward]),before);
});

test('时间体系对照在普通同名月恢复文献流日，实际闰月仍暂停且流时选法不被解除',()=>{
 const c=candidate();for(const [date,ready] of [['2023-03-21',true],['2023-03-22',false],['2023-04-20',false]]){const r=reviewZiweiFlowMethods(c,professionalPeriods(c,date),{date,timeIndex:0}),daily=r.facets.find(f=>f.key==='daily').values.find(v=>v.id==='wang-reference'),hourly=r.facets.find(f=>f.key==='hourly');assert.equal(daily.status,ready?'ready':'held');assert.equal(hourly.values.find(v=>v.id==='wang-reference').status,'held');assert.equal(hourly.values.find(v=>v.id==='wang-lecture-hourly').status,'ready');assert.equal(r.eventMergeStatus,'held');}
});
