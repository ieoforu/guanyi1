import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods,buildTopicReading,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {reviewLuChildhood,LU_CHILDHOOD_PALACES} from '../src/ziweiLuChildhood.js';
import {analyzeZiweiLayers,compareZiweiCandidates} from '../src/ziweiDynamics.js';
import {reviewWangReading} from '../src/ziweiWangReading.js';
import {reviewWangTiming} from '../src/ziweiWangTiming.js';
const input={date:'2024-02-10',time:'12:00',gender:'男',recordBasis:'standard-beijing',dayBoundary:'midnight',calculationBasis:'standard-beijing'};
const packet=()=>buildProfessionalChart(input);

test('印刷145页童限顺序独立于小限，只在首次起运前使用',()=>{
 assert.deepEqual(LU_CHILDHOOD_PALACES,['命宫','财帛','疾厄','夫妻','福德','官禄']);
 const c=packet().candidates[0],before=JSON.stringify(c);
 for(const [date,age,name] of [['2024-07-01',1,'命宫'],['2025-07-01',2,'财帛'],['2026-07-01',3,'疾厄']]){
  const h=professionalPeriods(c,date),r=reviewLuChildhood(c,date,0,h);
  assert.equal(r.status,'ready');assert.equal(r.age,age);assert.equal(r.firstAge,4);assert.equal(r.name,name);assert.ok(r.software.agrees);
  assert.equal(r.palaces.length,4);assert.equal(r.palaces[0].name,name);assert.equal(new Set(r.palaces.map(p=>p.branch)).size,4);
  assert.equal(r.rows.filter(p=>p.current).length,1);assert.ok(!('mutagen' in r));assert.equal(h.age.name,'小限');
 }
 assert.equal(JSON.stringify(c),before);
});

test('到首次大限年龄便停止童限，已成年也不套入序列',()=>{
 const c=packet().candidates[0];
 for(const date of ['2027-07-01','2050-07-01']){const r=reviewLuChildhood(c,date,0,professionalPeriods(c,date));assert.equal(r.status,'not-applicable');assert.equal(r.palaces.length,0);assert.equal(r.rows.some(p=>p.current),false);}
 const r=reviewLuChildhood(c,'2026-07-01',0,professionalPeriods(c,'2026-07-01'));assert.deepEqual(r.rows.filter(p=>p.beforeDecade).map(p=>p.age),[1,2,3]);
});

test('童限名称保留到主题、分层及候选事实，不冒称十年大限',()=>{
 const p=packet(),c=p.candidates[0],date='2025-07-01',h=professionalPeriods(c,date),report=buildTopicReading(c,'study',h,fixtureLayerQuery(h));
 assert.equal(report.layers[1].name,'童限');assert.match(report.layers[1].text,/童限/);assert.ok(!report.layers[1].text.includes('大限'));
 assert.equal(analyzeZiweiLayers(c,'study',h,fixtureLayerQuery(h)).scopes.find(s=>s.key==='decadal').name,'童限');
 const compare=compareZiweiCandidates(p,'study',date),f=compare.rows[0].facets.find(f=>f.key==='decadal');assert.equal(f.values[0].fact.layerName,'童限');assert.match(f.values[0].text,/童限/);
 const wr=reviewWangReading(c,PROFESSIONAL_TOPICS.find(t=>t.id==='study'),h).layers[0];assert.equal(wr.name,'童限');assert.equal(wr.status,'held');assert.match(wr.reason,/另查童限/);
 assert.ok(!reviewWangTiming(c,date,0,h).flowRows.some(r=>r.scope==='童限'));
});

test('不同虚岁分界仍标明沿用软件，不把生日边界认定为原文规定',()=>{
 const c=buildProfessionalChart({...input,date:'2024-06-01',ageDivide:'birthday'}).candidates[0],date='2025-03-01',h=professionalPeriods(c,date),r=reviewLuChildhood(c,date,0,h);
 assert.equal(r.status,'ready');assert.equal(r.age,h.age.nominalAge);assert.match(r.ageBasis,/未独立规定公历日期分界/);
 h.decadal.name='大限';assert.equal(reviewLuChildhood(c,date,0,h).software.agrees,false);
});

test('陈旧日期、缺资料、无效年龄和出生前查询暂停，不当作规则不成立',()=>{
 const c=packet().candidates[0],date='2025-07-01',h=professionalPeriods(c,date);
 assert.equal(reviewLuChildhood(c,'2025-07-02',0,h).status,'held');assert.equal(reviewLuChildhood(c,'2023-07-01',0,{...h,solarDate:'2023-7-1'}).status,'held');assert.equal(reviewLuChildhood(c,date,13,h).status,'held');
 for(const mutate of [c=>c.chart.palaces.pop(),c=>{c.chart.palaces[0].branchIndex=15;},c=>{c.chart.palaces[0].majorStars=[null];},c=>{c.decades[0].ageRange[0]=8;}]){const cc=packet().candidates[0];mutate(cc);assert.equal(reviewLuChildhood(cc,date,0,h).status,'held');}
 h.age.nominalAge=0;assert.equal(reviewLuChildhood(c,date,0,h).status,'held');
});

