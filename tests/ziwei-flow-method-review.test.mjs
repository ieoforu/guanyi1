import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods,buildTopicReading} from '../src/ziweiProfessional.js';
import {reviewZiweiFlowMethods} from '../src/ziweiFlowMethodReview.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},date='2026-12-02',q={date,timeIndex:0};
const candidate=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
const read=(c=candidate(),query=q,h=professionalPeriods(c,query.date,query.timeIndex))=>reviewZiweiFlowMethods(c,h,query);
const facet=(r,key)=>r.facets.find(f=>f.key===key),value=(r,key,id)=>facet(r,key).values.find(v=>v.id===id);

test('普通月同一候选并排核对各来源位置，初一起点分歧保留实际差一宫',()=>{
 const c=candidate(),h=professionalPeriods(c,date),before=JSON.stringify([c,h]),r=read(c,q,h);
 assert.equal(r.status,'partial');assert.equal(facet(r,'monthly').status,'same');
 assert.equal(facet(r,'daily').status,'different');assert.equal(value(r,'daily','zhang-reference').position.branchIndex,(value(r,'daily','wang-reference').position.branchIndex+1)%12);
 assert.equal(facet(r,'hourly').status,'partial');assert.equal(value(r,'hourly','wang-reference').status,'held');assert.match(value(r,'hourly','wang-reference').text,/流时命宫起点待核/);assert.equal(value(r,'hourly','zhang-reference').position.branchIndex,(value(r,'hourly','software').position.branchIndex+1)%12);
 assert.match(value(r,'daily','wang-reference').rule,/流月命宫起初一/);assert.match(value(r,'daily','zhang-reference').rule,/下一宫起初一/);assert.ok(value(r,'daily','wang-reference').source.pages.includes(86));
 assert.equal(r.eventMergeStatus,'held');assert.match(r.decision,/暂缓跨体系/);assert.match(r.decision,/不按结果是否有利/);assert.equal(JSON.stringify([c,h]),before);
});

test('查询闰月逐层保留已知公式，暂停部分不算作位置冲突或一致',()=>{
 const r=read(candidate(),{date:'2023-04-06',timeIndex:0});assert.equal(r.status,'partial');
 assert.equal(value(r,'monthly','wang-reference').status,'ready');assert.equal(value(r,'monthly','zhang-reference').status,'held');
 for(const key of ['daily','hourly']){assert.equal(value(r,key,'wang-reference').status,'held');assert.equal(value(r,key,'zhang-reference').status,'held');const known=facet(r,key).values.filter(v=>v.status==='ready');assert.equal(facet(r,key).hasDifferences,new Set(known.map(v=>v.position.branchIndex)).size>1);assert.notEqual(facet(r,key).status,'same');}
 assert.equal(value(r,'hourly','wang-lecture-hourly').status,'ready');
 assert.match(value(r,'daily','wang-reference').text,/闰月流日累计/);assert.match(value(r,'monthly','zhang-reference').text,/尚未核定查询闰月/);
});

test('软件流月缺失不借文献补盘，飞星资料的独立月日时位置继续保留',()=>{
 const c=candidate(),h=professionalPeriods(c,date);delete h.monthly;const r=read(c,q,h);
 assert.equal(value(r,'monthly','software').status,'held');assert.equal(value(r,'monthly','wang-reference').status,'held');assert.equal(value(r,'monthly','zhang-reference').status,'ready');assert.equal(facet(r,'monthly').status,'partial');assert.equal(h.monthly,undefined);
});

test('陈旧软件不作为另一体系的计算冲突，独立网页公式仍按当前查询算',()=>{
 const c=candidate(),h=professionalPeriods(c,date);h.solarDate='2026-12-01';const r=read(c,q,h);
 for(const f of r.facets){assert.equal(f.values.find(v=>v.id==='software').status,'held');assert.equal(f.values.find(v=>v.id==='wang-reference').status,'held');assert.equal(f.values.find(v=>v.id==='zhang-reference').status,'ready');const known=f.values.filter(v=>v.status==='ready');assert.equal(f.hasDifferences,new Set(known.map(v=>v.position.branchIndex)).size>1);}
 assert.equal(r.query.effectiveDate,date);
});

test('没有当前查询不从旧运限推断日期，非法候选与查询保持待核',()=>{
 const c=candidate(),h=professionalPeriods(c,date);assert.equal(reviewZiweiFlowMethods(c,h).status,'inactive');
 for(const change of [c=>c.chart.palaces[0].index=12,c=>c.chart.palaces[0].name='错宫',c=>c.chart.palaces[0].ganzhi='甲子']){const a=candidate(),p=professionalPeriods(a,date);change(a);const r=read(a,q,p);assert.ok(r.facets.every(f=>f.status==='held'));}
 const invalid=read(c,{date:'2026-02-30',timeIndex:0},h);assert.ok(invalid.facets.every(f=>f.values.every(v=>v.status==='held')));
});

test('晚子换日只推进一次，两份来源与软件按同一采用日分别比较',()=>{
 const c=candidate({dayBoundary:'zi-start'}),query={date:'2026-12-02',timeIndex:12},r=read(c,query);assert.equal(r.query.effectiveDate,'2026-12-03');assert.equal(r.facets.length,3);assert.ok(r.facets.filter(f=>f.key!=='hourly').every(f=>f.values.every(v=>v.status==='ready')));assert.equal(value(r,'hourly','wang-reference').status,'held');assert.equal(value(r,'hourly','software').status,'ready');assert.equal(value(r,'hourly','zhang-reference').status,'ready');assert.equal(r.eventMergeStatus,'held');
});

test('主题综合接入差异说明，位置分歧不改写来源条件、结果或增加评分档案',()=>{
 const c=candidate(),h=professionalPeriods(c,date),report=buildTopicReading(c,'study',h,q),r=synthesizeZiweiTopic(report,analyzeZiweiLayers(c,'study',h,fixtureLayerQuery(h)));
 assert.equal(r.flowMethodReview.status,'partial');assert.equal(value(r.flowMethodReview,'hourly','wang-reference').status,'held');assert.equal(r.findings.find(f=>f.id==='source:wang:timing:monthly').status,'ready');assert.equal(r.findings.find(f=>f.id==='source:feixing:timing:daily').status,'ready');assert.ok(!r.findings.some(f=>f.id.startsWith('flow-method')));assert.equal(r.score,undefined);assert.equal(r.archive,undefined);assert.equal(r.flowMethodReview.eventMergeStatus,'held');
});
