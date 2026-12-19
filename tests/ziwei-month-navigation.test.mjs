import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessional.js';
import {buildZiweiMonthNavigation,locateZiweiMonthNavigation} from '../src/ziweiMonthNavigation.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',dayBoundary:'midnight',calculationBasis:'standard-beijing'};
const candidate=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
const immediate={yieldControl:()=>Promise.resolve()};
test('闰二月前半与后半按实际月位分别切换，不按公历加月',async()=>{
 const c=candidate(),before=JSON.stringify(c),r=await buildZiweiMonthNavigation(c,'2023-04-01',0,immediate),p=locateZiweiMonthNavigation(r,'2023-04-01');
 assert.equal(p.current.start,'2023-03-22');assert.equal(p.current.end,'2023-04-05');assert.equal(p.next.start,'2023-04-06');assert.equal(p.next.end,'2023-04-19');assert.match(p.current.label,/闰2月/);assert.match(p.next.label,/闰2月/);
 assert.notEqual(professionalPeriods(c,p.current.start).monthly.index,professionalPeriods(c,p.next.start).monthly.index);assert.equal(JSON.stringify(c),before);
});
test('跨元旦同一流月合并，年龄或大限改变不额外制造流月',async()=>{
 const r=await buildZiweiMonthNavigation(candidate(),'2024-01-01',0,immediate),p=locateZiweiMonthNavigation(r,'2024-01-01');
 assert.ok(p.current.start<'2024-01-01');assert.ok(p.current.end>'2024-01-01');
 for(let i=1;i<r.rows.length;i++){assert.equal(new Date(Date.parse(r.rows[i-1].end+'T00:00:00Z')+86400000).toISOString().slice(0,10),r.rows[i].start);assert.notEqual(r.rows[i-1].key,r.rows[i].key);}
});
test('节气月及晚子进日改变实际月界，查询时辰保持独立',async()=>{
 const c=candidate({dayBoundary:'zi-start',horoscopeDivide:'exact'}),r=await buildZiweiMonthNavigation(c,'2024-02-09',12,immediate),p=locateZiweiMonthNavigation(r,'2024-02-09');assert.equal(r.timeIndex,12);
 assert.equal(p.current.start,'2024-02-09');assert.equal(professionalPeriods(c,p.current.start,12).monthly.heavenlyStem,p.current.ganzhi[0]);
 for(const row of r.rows){const a=professionalPeriods(c,row.start,12),b=professionalPeriods(c,row.end,12);assert.equal(a.monthly.index,b.monthly.index);assert.deepEqual(a.monthly.mutagen,b.monthly.mutagen);}
});
test('出生及2099年末边界不越界；取消与无效查询不交付旧结果',async()=>{
 const c=candidate({date:'2099-01-01',dayBoundary:'zi-start'}),r=await buildZiweiMonthNavigation(c,'2099-01-01',12,immediate),p=locateZiweiMonthNavigation(r,'2099-01-01');assert.equal(p.previous,null);assert.equal(r.rows.at(-1).end,'2099-12-30');assert.equal(locateZiweiMonthNavigation(r,'2099-12-31'),null);
 await assert.rejects(buildZiweiMonthNavigation(c,'2099-01-01',0,immediate),/早于出生时段/);
 let cancelled=false;const stop=await buildZiweiMonthNavigation(c,'2099-01-01',c.options.timeIndex,{shouldCancel:()=>cancelled,yieldControl:async()=>{cancelled=true;}});assert.equal(stop.status,'cancelled');assert.deepEqual(stop.rows,[]);
 await assert.rejects(buildZiweiMonthNavigation(c,'2098-01-01'),/早于出生/);await assert.rejects(buildZiweiMonthNavigation(c,'2099-01-01',13),/时辰/);
});
