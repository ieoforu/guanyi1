import test from 'node:test';import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessionalChart.js';import {PROFESSIONAL_TOPICS} from '../src/ziweiTopicCatalog.js';import {buildTopicReading} from '../src/ziweiTopicReading.js';import {buildZiweiTopicTimeSummary} from '../src/ziweiTopicTimeSummary.js';import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';import {reviewZiweiPeriodBasis} from '../src/ziweiPeriodBasis.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},q={date:'2027-06-15',timeIndex:0},make=extra=>buildProfessionalChart({...input,...extra}).candidates[0],layer=(r,key)=>r.layers.find(l=>l.key===key);
test('十四主题的旧日期摘要均暂停旧年干与四化，不让原始资料覆盖来源待核',()=>{
 const c=make(),p=professionalPeriods(c,'2026-06-15'),before=JSON.stringify({c,p});for(const t of PROFESSIONAL_TOPICS){const r=buildTopicReading(c,t.id,p,q);assert.equal(layer(r,'yearly').status,'held');assert.equal(layer(r,'decadal').status,'held');assert.deepEqual(r.relevant,[]);assert.doesNotMatch(r.layers.map(l=>l.text).join(''),/丙午|己卯|化权入|化科入/);assert.match(r.reasoning.find(r=>r.name==='时间分层').text,/待核/);assert.ok(r.facts.length);assert.equal(r.layers[0].status,'ready');}assert.equal(JSON.stringify({c,p}),before);
});
test('十四主题缺大限或流年只暂停对应摘要，其他层次和本命保持可读且不崩溃',()=>{
 const c=make();for(const key of ['decadal','yearly']){const p=professionalPeriods(c,q.date);delete p[key];const before=JSON.stringify(p);for(const t of PROFESSIONAL_TOPICS){const r=buildTopicReading(c,t.id,p,q);assert.equal(layer(r,key).status,'held');assert.equal(layer(r,key==='yearly'?'decadal':'yearly').status,'ready');assert.ok(r.structures.length);assert.doesNotMatch(r.layers.map(l=>l.text).join(''),/undefined|NaN/);if(key==='yearly')assert.deepEqual(r.relevant,[]);}assert.equal(JSON.stringify(p),before);}
});
test('完整四化与已核框架分开，坏清单不反称未落入主题，也不删除已知命宫落点',()=>{
 const c=make(),p=professionalPeriods(c,q.date);p.yearly.mutagen=[];p.decadal.mutagen=[];const r=buildTopicReading(c,'move',p,q);assert.equal(layer(r,'yearly').frameStatus,'ready');assert.match(layer(r,'yearly').text,/丁未年.*四化资料待核/);assert.doesNotMatch(layer(r,'yearly').text,/未落入/);assert.match(layer(r,'decadal').text,/己卯大限，命宫落本命田宅.*待核/);assert.deepEqual(r.relevant,[]);
});
test('无明确查询不沿用旧运限，真实童限不显示占位落宫与大限四化',()=>{
 const c=make(),p=professionalPeriods(c,q.date),r=buildTopicReading(c,'move',p);assert.ok(r.layers.slice(1).every(l=>l.status==='held'));assert.deepEqual(r.relevant,[]);assert.doesNotMatch(r.layers.map(l=>l.text).join(''),/己卯|丁未/);
 const query={date:'1991-06-15',timeIndex:0},h=professionalPeriods(c,query.date),a=buildTopicReading(c,'study',h,query);assert.equal(layer(a,'decadal').name,'童限');assert.equal(layer(a,'decadal').status,'not-started');assert.doesNotMatch(layer(a,'decadal').text,/大限|undefined|本命未知/);assert.equal(layer(a,'yearly').status,'ready');
});
test('年层缺失的宽松日期核对必须显式选用，原有调用仍要求流年资料',()=>{
 const c=make(),p=professionalPeriods(c,q.date);delete p.yearly;assert.equal(reviewZiweiPeriodBasis(c,q.date,0,p,{requireMonthly:false}).status,'held');const r=reviewZiweiPeriodBasis(c,q.date,0,p,{requireMonthly:false,requireYearly:false});assert.equal(r.status,'ready');assert.equal(r.yearGanzhi,null);const a=analyzeZiweiLayers(c,'move',p,q);assert.equal(a.scopes.find(s=>s.key==='decadal').status,'ready');assert.equal(a.scopes.find(s=>s.key==='yearly').status,'held');
});
test('晚子时跨春节只采用一次进日，早子旧结果不能进入摘要',()=>{
 const c=make({dayBoundary:'zi-start'}),query={date:'2024-02-09',timeIndex:12},p=professionalPeriods(c,query.date,12),r=buildZiweiTopicTimeSummary(c,'move',p,query);assert.equal(r.query.effectiveDate,'2024-02-10');assert.equal(layer(r,'yearly').status,'ready');assert.match(layer(r,'yearly').text,/甲辰/);const old=buildZiweiTopicTimeSummary(c,'move',professionalPeriods(c,query.date,0),query);assert.ok(old.layers.every(l=>l.status==='held'));assert.deepEqual(old.relevant,[]);
});
test('改采用表后旧四化保持待核；缺流月不影响当前年限摘要',()=>{
 const c=make({transformationTable:'transcription'}),p=professionalPeriods(c,'2028-06-15');delete p.monthly;let r=buildTopicReading(c,'move',p,{date:'2028-06-15',timeIndex:0});assert.ok(r.layers.slice(1).every(l=>l.status==='ready'));p.yearly.mutagen=['贪狼','太阴','右弼','天机'];r=buildTopicReading(c,'move',p,{date:'2028-06-15',timeIndex:0});assert.equal(layer(r,'yearly').status,'held');assert.equal(layer(r,'decadal').status,'ready');assert.deepEqual(r.relevant,[]);
});

test('空日期使用可操作提示，缺失或重复承载宫位不抛错或冒选第一处',()=>{
 const c=make(),p=professionalPeriods(c,q.date),empty=buildZiweiTopicTimeSummary(c,'move',p,{date:'',timeIndex:0});assert.ok(empty.layers.every(l=>l.status==='held'));assert.match(empty.layers[0].text,/请先选择当前运限日期与时辰/);assert.doesNotMatch(empty.layers.map(l=>l.text).join(''),/隐含时区|时分|NaN|undefined/);
 for(const duplicate of [false,true]){const a=make(),periods=professionalPeriods(a,q.date),target=a.chart.palaces.find(t=>t.index===periods.decadal.index);if(duplicate)a.chart.palaces.find(t=>t!==target).index=target.index;else target.index=99;const r=buildZiweiTopicTimeSummary(a,'move',periods,q);assert.equal(layer(r,'decadal').status,'held');assert.equal(layer(r,'decadal').frameStatus,'held');assert.match(layer(r,'decadal').text,duplicate?/十二宫资料不完整/:/索引不对应/);assert.deepEqual(r.relevant,[]);}
});

