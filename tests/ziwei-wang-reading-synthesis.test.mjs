import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,buildTopicReading,professionalPeriods,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {buildWangReadingSynthesis} from '../src/ziweiWangReadingSynthesis.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {compareZiweiSynthesis} from '../src/ziweiSynthesisSensitivity.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},query={date:'2026-11-29',timeIndex:0};
const c=()=>buildProfessionalChart(input).candidates[0],topic=PROFESSIONAL_TOPICS.find(t=>t.id==='career');
const f=(r,id)=>r.findings.find(f=>f.id==='source:wang:reading:'+id);
test('十四主题接入文献观察与查询分层，引用可追溯且原始盘面不变',()=>{
 const a=c(),h=professionalPeriods(a,query.date),before=JSON.stringify(a);
 for(const t of PROFESSIONAL_TOPICS){const report=buildTopicReading(a,t.id,h,query),r=synthesizeZiweiTopic(report,analyzeZiweiLayers(a,t.id,h,fixtureLayerQuery(h)));for(const id of ['context','paired','focus','decadal','yearly']){const row=f(r,id);assert.equal(row.status,'ready');assert.ok(row.refs.length);assert.ok(row.refs.every(id=>r.evidence.some(e=>e.id===id&&e.fact)));}assert.equal(f(r,'focus').condition.topicId,t.id);assert.ok(r.methods.find(m=>m.id==='wang-reference').findingIds.includes(f(r,'yearly').id));assert.equal(new Set(r.evidence.map(e=>e.id)).size,r.evidence.length);}
 assert.equal(JSON.stringify(a),before);
});
test('没有当前查询上下文时仅提供本命观察，不从旧运限对象猜查询日期或时辰',()=>{
 const a=c(),r=buildWangReadingSynthesis(a,topic,professionalPeriods(a,query.date));assert.deepEqual(r.findings.map(f=>f.id.split(':').at(-1)),['context','paired','focus','career-authority']);assert.ok(!r.evidence.some(e=>e.id.startsWith('wang:layer:')));
});
test('本命原位与分层四化身份分开，寅起索引定位和出生四化不混用',()=>{
 const a=c(),h=professionalPeriods(a,query.date),r=buildWangReadingSynthesis(a,topic,h,query),year=f(r,'yearly');
 for(const t of year.condition.targets){assert.equal(h.yearly.palaceNames[t.landing.index]==='仆役'?'交友':h.yearly.palaceNames[t.landing.index],t.name);assert.equal(a.chart.palaces.find(p=>p.branchIndex===t.landing.branchIndex).name,t.landing.name);}
 const e=r.evidence.filter(e=>e.id.startsWith('wang:layer:yearly:'));assert.ok(e.length);assert.ok(e.every(e=>e.fact.queryDate===query.date&&e.fact.timeIndex===0&&e.fact.scope==='yearly'));assert.match(year.text,/早子时/);assert.match(year.qualification,/沿用当前所选软件口径/);
});
test('陈旧查询与错表暂停文献分层，已核本命观察继续保留',()=>{
 const a=c(),h=professionalPeriods(a,'2026-11-28');let r=buildWangReadingSynthesis(a,topic,h,query);assert.equal(f(r,'context').status,'ready');assert.equal(f(r,'yearly').status,'held');assert.deepEqual(f(r,'yearly').refs,[]);
 const p=professionalPeriods(a,query.date);p.yearly.mutagen.reverse();r=buildWangReadingSynthesis(a,topic,p,query);assert.equal(f(r,'yearly').status,'held');assert.match(f(r,'yearly').text,/四化表不对应/);assert.ok(!r.evidence.some(e=>e.id.startsWith('wang:layer:yearly:')));assert.equal(f(r,'decadal').status,'ready');
});
test('童限明确尚未进入文献大限，查询错误不冒充尚未进入',()=>{
 const a=c(),date='1991-06-15',h=professionalPeriods(a,date);let r=buildWangReadingSynthesis(a,topic,h,{date,timeIndex:0});assert.equal(f(r,'decadal').status,'not-started');assert.equal(f(r,'yearly').status,'ready');
 r=buildWangReadingSynthesis(a,topic,h,{date:'1992-06-15',timeIndex:0});assert.equal(f(r,'decadal').status,'held');
});
test('候选比较实际包含文献分层及出处身份，旧年龄错误保持待核',async()=>{
 const a=c(),b={...c(),id:'b'},opts={yieldControl:()=>Promise.resolve()};let r=await compareZiweiSynthesis({candidates:[a,b]},'career',query.date,0,opts);let row=r.rows.find(r=>r.id==='source:wang:reading:yearly');assert.equal(row.status,'same');assert.equal(row.methodId,'wang-reference');assert.ok(row.values.every(v=>v.checks.length===topic.palaces.length));
 const p=buildProfessionalChart({...input,date:'2024-02-09',time:'23:30',dayBoundary:'compare'});r=await compareZiweiSynthesis(p,'career',query.date,0,opts);assert.equal(r.rows.find(r=>r.id==='source:wang:reading:decadal').status,'different');assert.equal(r.rows.find(r=>r.id==='source:wang:reading:yearly').status,'different');
});
