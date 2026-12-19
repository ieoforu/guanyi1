import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,buildTopicReading,professionalPeriods} from '../src/ziweiProfessional.js';
import {buildFeixingGraph} from '../src/ziweiFeixing.js';
import {readFeixingHome,FEIXING_HOME_RULES} from '../src/ziweiFeixingHome.js';
import {buildZiweiHomeSynthesis} from '../src/ziweiHomeSynthesis.js';
import {traceFeixingLu} from '../src/ziweiFeixingLu.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {compareZiweiSynthesis,compareSynthesizedReadings} from '../src/ziweiSynthesisSensitivity.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},c=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
function moveStar(g,star,to){const p=g.edges.find(e=>e.from===to),move=e=>e.star===star?{...e,to,toBranch:p.fromBranch,toBranchIndex:p.fromBranchIndex,self:e.fromBranchIndex===p.fromBranchIndex}:e;return {...g,edges:g.edges.map(move),natal:g.natal.map(move)};}
const f=(r,key)=>r.findings.find(f=>f.id==='source:home:'+key);

test('田宅禄科逐项匹配十二位置，源宫混写项保持待核且保留实际落点',()=>{
 const g=buildFeixingGraph(c()),before=JSON.stringify(g);
 for(const kind of ['禄','科']){assert.equal(FEIXING_HOME_RULES[kind].length,12);assert.equal(new Set(FEIXING_HOME_RULES[kind].map(r=>r.to)).size,12);const star=g.edges.find(e=>e.from==='田宅'&&e.kind===kind).star;
  for(const rule of FEIXING_HOME_RULES[kind]){const r=readFeixingHome(moveStar(g,star,rule.to),kind);assert.equal(r.edge.to,rule.to);assert.equal(r.rule.id,rule.id);assert.equal(r.exits.self,rule.to==='田宅');assert.equal(r.exits.opposite,rule.to==='子女');if(kind==='禄'&&rule.to==='交友'){assert.equal(r.status,'partial');assert.equal(r.rule.angle,null);assert.match(r.reason,/源宫不一致/);}else assert.equal(r.status,'ready');}
 }
 assert.equal(JSON.stringify(g),before);assert.match(readFeixingHome(g,'科').transferBoundary,/不能独立转忌/);assert.equal(readFeixingHome(g,'科').trace,undefined);assert.match(readFeixingHome(g,'禄').boundary,/位置联系不能替代完成事实/);
});

test('体、用和可参酌宫位按原序文分别列明，八座原位各只保留一份事实',()=>{
 const r=buildZiweiHomeSynthesis(c()),row=f(r,'roles');assert.equal(row.status,'ready');assert.equal(row.condition.profileId,'property');assert.equal(row.condition.palaces.find(p=>p.role==='置产体宫').name,'田宅');assert.deepEqual(row.condition.palaces.filter(p=>p.role==='置产用宫').map(p=>p.name),['兄弟','财帛']);assert.deepEqual(row.condition.palaces.filter(p=>p.role==='原文另列可参酌宫位').map(p=>p.name),['命宫','疾厄','福德','迁移','父母']);assert.equal(row.refs.length,8);assert.equal(new Set(row.refs).size,8);assert.equal(row.checks.length,8);assert.match(row.source.url,/product_cg215560/);assert.ok(evidenceForZiweiFinding(r,row).every(e=>e.fact.scope==='natal-role-palace-reference'));assert.match(row.qualification,/不表示这些宫位的条件已形成完整置产判断/);
});

test('田宅综合接入独立视图，生年、宫干和一般转运分别保留来源与角色',()=>{
 const a=c(),before=JSON.stringify(a),r=buildZiweiHomeSynthesis(a),t=traceFeixingLu(buildFeixingGraph(a),'田宅');
 for(const key of ['lu','ke','roles','birth-positions','lu-transport']){const row=f(r,key);assert.ok(row.refs.length);assert.ok(row.refs.every(id=>row.referenceRoles[id]?.length));assert.ok(evidenceForZiweiFinding(r,row).every(e=>e?.fact));}
 assert.equal(f(r,'lu').checks.length,12);assert.equal(f(r,'ke').checks.length,12);assert.equal(f(r,'lu-transport').condition.steps.length,t.steps.length);assert.ok(evidenceForZiweiFinding(r,f(r,'birth-positions')).every(e=>e.fact.scope==='natal-year-reference'));assert.equal(new Set(r.evidence.map(e=>e.id)).size,r.evidence.length);assert.equal(JSON.stringify(a),before);
 const h=professionalPeriods(a,'2026-11-29'),full=synthesizeZiweiTopic(buildTopicReading(a,'home',h,{date:'2026-11-29',timeIndex:0}),analyzeZiweiLayers(a,'home',h,fixtureLayerQuery(h)));assert.ok(full.methods.find(m=>m.id==='zhang-reference').findingIds.includes('source:home:roles'));assert.ok(!buildTopicReading(a,'money',h).sourceReview.findings.some(f=>f.id.startsWith('source:home:')));
});

test('缺生年仅影响完整来源和生年位置，坏图与同样缺承星不算一致',()=>{
 const a=c();a.chart.rawDates.chineseDate.yearly=[];const r=buildZiweiHomeSynthesis(a);assert.equal(f(r,'ke').status,'ready');assert.equal(f(r,'roles').status,'ready');assert.equal(f(r,'birth-positions').status,'held');assert.equal(f(r,'lu-transport').status,'held');let rows=compareSynthesizedReadings([{id:'a',result:r},{id:'b',result:r}]);assert.equal(rows.find(r=>r.id==='source:home:birth-positions').status,'held');assert.equal(rows.find(r=>r.id==='source:home:roles').status,'same');
 const g=buildFeixingGraph(c());assert.equal(readFeixingHome({...g,edges:g.edges.slice(1)},'禄').status,'held');assert.equal(readFeixingHome(null,'科').status,'held');assert.equal(readFeixingHome(g,'忌').status,'held');const bad=c();for(const p of bad.chart.palaces)p.supportStars=p.supportStars.filter(s=>s.name!=='文曲');const held=buildZiweiHomeSynthesis(bad);rows=compareSynthesizedReadings([{id:'a',result:held},{id:'b',result:held}]);assert.equal(rows.find(r=>r.id==='source:home:lu').status,'held');
});

test('换表与换查询年月不覆盖本命网页条件，出生候选的原位差异仍识别',async()=>{
 const a=c();assert.deepEqual(buildZiweiHomeSynthesis(a),buildZiweiHomeSynthesis(c({transformationTable:'transcription'})));const records=['2026-11-29','2027-11-29'].map(date=>{const h=professionalPeriods(a,date);return {id:date,result:synthesizeZiweiTopic(buildTopicReading(a,'home',h,{date,timeIndex:0}),analyzeZiweiLayers(a,'home',h,fixtureLayerQuery(h)))};});const rows=compareSynthesizedReadings(records);for(const key of ['lu','ke','roles','birth-positions','lu-transport'])assert.equal(rows.find(r=>r.id==='source:home:'+key).status,'same');
 const p=buildProfessionalChart({...input,time:'08:59',rangeEnd:'1990-06-15T09:01'}),r=await compareZiweiSynthesis(p,'home','2026-11-29',0,{yieldControl:()=>Promise.resolve()});assert.equal(r.rows.find(r=>r.id==='source:home:roles').status,'different');assert.equal(r.rows.find(r=>r.id==='source:home:ke').methodId,'zhang-reference');
});

test('真实田宅禄入交友不因一般运输已核而解除源文待核，两份相同待核不计一致',()=>{
 const a=c({date:'1990-06-01',time:'13:30'}),r=buildZiweiHomeSynthesis(a),lu=f(r,'lu');assert.equal(lu.status,'held');assert.equal(lu.condition.reviewStatus,'pending');assert.equal(lu.refs.length,1);assert.ok(evidenceForZiweiFinding(r,lu).every(e=>e.fact.from==='田宅'&&e.fact.to==='交友'));assert.equal(f(r,'lu-transport').status,'ready');assert.equal(f(r,'roles').status,'ready');
 const rows=compareSynthesizedReadings([{id:'a',result:r},{id:'b',result:r}]);assert.equal(rows.find(r=>r.id==='source:home:lu').status,'held');assert.equal(rows.find(r=>r.id==='source:home:lu-transport').status,'same');const date='2026-11-29',h=professionalPeriods(a,date),full=synthesizeZiweiTopic(buildTopicReading(a,'home',h,{date,timeIndex:0}),analyzeZiweiLayers(a,'home',h,fixtureLayerQuery(h)));assert.equal(full.methods.find(m=>m.id==='zhang-reference').status,'partial');
});
