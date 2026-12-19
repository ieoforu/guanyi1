import test from 'node:test';
import assert from 'node:assert/strict';
import {luMonthGanzhi,luHourGanzhi,reviewLuFlowStems} from '../src/ziweiLuFlowStems.js';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessional.js';
const candidate=extra=>buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',dayBoundary:'midnight',calculationBasis:'standard-beijing',...extra}).candidates[0];
test('五虎正月与五鼠子时十干分组，甲日子丑寅例及晚子不重复进日',()=>{
 for(const [pair,month,hour] of [['甲己','丙寅','甲子'],['乙庚','戊寅','丙子'],['丙辛','庚寅','戊子'],['丁壬','壬寅','庚子'],['戊癸','甲寅','壬子']])for(const stem of pair){assert.equal(luMonthGanzhi(stem,1),month);assert.equal(luHourGanzhi(stem,0),hour);assert.equal(luHourGanzhi(stem,12),hour);}
 assert.equal(luHourGanzhi('甲',1),'乙丑');assert.equal(luHourGanzhi('甲',2),'丙寅');assert.equal(luMonthGanzhi('甲',12),'丁丑');
 assert.throws(()=>luMonthGanzhi('甲',13));assert.throws(()=>luHourGanzhi('甲',13));
});
test('跨十年十三时辰核对已满足条件的公式，闰月待核与原候选保留',()=>{
 const c=candidate(),before=JSON.stringify(c);
 for(let year=2020;year<2030;year++)for(let h=0;h<13;h++){
  const date=year+'-02-01',r=reviewLuFlowStems(c,date,h,professionalPeriods(c,date,h));assert.equal(r.status,'ready');assert.ok(r.rows.every(row=>row.status==='held'||row.agrees),date+' '+h);
 }
 assert.equal(JSON.stringify(c),before);
});
test('节气与农历月可有差异，闰月待核不阻止流时，晚子先用采用日日干',()=>{
 const c=candidate({horoscopeDivide:'exact',dayBoundary:'zi-start'}),date='2022-02-02',r=reviewLuFlowStems(c,date,0,professionalPeriods(c,date));assert.equal(r.rows[0].reference,'庚寅');assert.equal(r.rows[0].software,'辛丑');assert.equal(r.rows[0].agrees,false);assert.match(r.yearNote,/分别保留/);
 const leap='2023-04-01',l=reviewLuFlowStems(c,leap,0,professionalPeriods(c,leap));assert.equal(l.rows[0].status,'held');assert.equal(l.rows[1].status,'ready');assert.ok(l.rows[1].agrees);
 const d='2024-02-09',late=reviewLuFlowStems(c,d,12,professionalPeriods(c,d,12));assert.equal(late.effectiveDate,'2024-02-10');assert.ok(late.rows[1].agrees);
});
test('日期陈旧、缺天干或时辰非法暂停，不补造软件干支',()=>{
 const c=candidate(),date='2026-11-28',h=professionalPeriods(c,date);assert.equal(reviewLuFlowStems(c,'2026-11-29',0,h).status,'held');assert.equal(reviewLuFlowStems(c,date,13,h).status,'held');
 delete h.hourly;const r=reviewLuFlowStems(c,date,0,h);assert.equal(r.rows[1].status,'held');assert.equal(r.rows[1].agrees,null);h.yearly.heavenlyStem='假';assert.equal(reviewLuFlowStems(c,date,0,h).status,'held');
});
