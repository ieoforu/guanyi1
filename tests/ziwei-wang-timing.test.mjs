import test from 'node:test';
import assert from 'node:assert/strict';
import {Lunar} from 'lunar-javascript';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessional.js';
import {reviewWangTiming} from '../src/ziweiWangTiming.js';
const base={date:Lunar.fromYmd(1984,5,1).getSolar().toYmd(),time:'05:30',gender:'男',recordBasis:'standard-beijing',dayBoundary:'midnight',calculationBasis:'standard-beijing'};
const c=buildProfessionalChart(base).candidates[0];
test('PDF第85页子年五月卯时例：斗君在亥，正月起亥',()=>{
 const date='2020-01-25',r=reviewWangTiming(c,date,0,professionalPeriods(c,date));
 assert.equal(r.scope.doujun,'亥');assert.equal(r.rows[0].branch,'亥');assert.ok(r.rows.filter(r=>r.key!=='hourly').every(r=>r.agrees));assert.equal(r.rows.find(r=>r.key==='hourly').referenceStatus,'held');
});
test('十干流昌曲与执行软件逐项对照，大限到流时不混合层次',()=>{
 const stems=[];
 for(let year=2004;year<2014;year++){
  const date=`${year}-07-01`,r=reviewWangTiming(c,date,3,professionalPeriods(c,date,3));
  const yearly=r.flowRows.filter(r=>r.scope==='流年');assert.equal(yearly.length,2);stems.push(yearly[0].stem);
  assert.equal(r.flowRows.length,10);assert.ok(r.flowRows.filter(r=>r.status==='ready').every(r=>r.agrees));assert.ok(r.flowRows.filter(r=>r.status==='held').every(r=>r.scope==='流月'&&r.reason.includes('闰月')));
 }
 assert.equal(new Set(stems).size,10);
});
test('闰月流日累计未核定时不以软件结果补造；缺数据和陈旧日期独立暂停',()=>{
 const date='2023-04-01',r=reviewWangTiming(c,date,0,professionalPeriods(c,date));
 assert.equal(r.dayHeld,true);assert.equal(r.rows.length,1);assert.match(r.reason,/校勘/);
 assert.equal(reviewWangTiming(c,date,0,null).status,'held');
 assert.equal(reviewWangTiming(c,'2026-11-28',0,professionalPeriods(c,date)).status,'held');
 const leap=buildProfessionalChart({...base,date:'2023-04-01'}).candidates[0];
 assert.equal(reviewWangTiming(leap,'2026-11-28',0,professionalPeriods(leap,'2026-11-28')).status,'held');
});
