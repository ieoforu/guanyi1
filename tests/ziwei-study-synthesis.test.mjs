import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,buildTopicReading,professionalPeriods} from '../src/ziweiProfessional.js';
import {buildFeixingGraph} from '../src/ziweiFeixing.js';
import {readFeixingStudy,FEIXING_STUDY_RULES} from '../src/ziweiFeixingStudy.js';
import {buildZiweiStudySynthesis} from '../src/ziweiStudySynthesis.js';
import {traceFeixingLu} from '../src/ziweiFeixingLu.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {compareZiweiSynthesis,compareSynthesizedReadings} from '../src/ziweiSynthesisSensitivity.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},c=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
function moveStar(g,star,to){const p=g.edges.find(e=>e.from===to),move=e=>e.star===star?{...e,to,toBranch:p.fromBranch,toBranchIndex:p.fromBranchIndex,self:e.fromBranchIndex===p.fromBranchIndex}:e;return {...g,edges:g.edges.map(move),natal:g.natal.map(move)};}
const f=(r,key)=>r.findings.find(f=>f.id==='source:study:'+key);

test('父母禄科各十二落宫按原文匹配，自化不与迁移课件的未列条件混同',()=>{
 const g=buildFeixingGraph(c()),before=JSON.stringify(g),all=['命宫','兄弟','夫妻','子女','财帛','疾厄','迁移','交友','官禄','田宅','福德','父母'];
 for(const kind of ['禄','科']){assert.deepEqual(FEIXING_STUDY_RULES[kind].map(r=>r.to).sort(),[...all].sort());const star=g.edges.find(e=>e.from==='父母'&&e.kind===kind).star;
  for(const to of all){const r=readFeixingStudy(moveStar(g,star,to),kind);assert.equal(r.status,'ready');assert.equal(r.edge.from,'父母');assert.equal(r.rule.to,to);assert.equal(r.exits.self,to==='父母');assert.equal(r.exits.opposite,to==='疾厄');assert.match(r.source.url,kind==='禄'?/hot_170112/:/hot_170156/);}
 }
 assert.equal(JSON.stringify(g),before);assert.equal(readFeixingStudy(g,'禄').birthKe,null);assert.equal(readFeixingStudy(g,'科').trace,undefined);assert.match(readFeixingStudy(g,'科').transferBoundary,/不能单独转忌/);
});

test('学习、教育环境与其他领域按实际条目分开，资金或关系项不改写为考试',()=>{
 const expected={禄:{direct:['命宫','疾厄','福德','迁移','交友','官禄','父母'],context:['子女','田宅'],other:['兄弟','夫妻','财帛']},科:{direct:['命宫','疾厄','交友','官禄'],context:['子女','田宅','福德'],other:['兄弟','夫妻','财帛','迁移','父母']}};
 for(const kind of ['禄','科'])for(const relevance of ['direct','context','other'])assert.deepEqual(FEIXING_STUDY_RULES[kind].filter(r=>r.relevance===relevance).map(r=>r.to).sort(),expected[kind][relevance].sort());
 const g=buildFeixingGraph(c()),star=g.edges.find(e=>e.from==='父母'&&e.kind==='禄').star,r=readFeixingStudy(moveStar(g,star,'财帛'),'禄');assert.equal(r.status,'ready');assert.equal(r.rule.relevance,'other');assert.match(r.boundary,/不代替初试、复试/);assert.match(r.source.identity,/不借当前单人盘代算父母自身命盘/);
});

test('生年科坐父母单独核对，不以宫干科或缺资料补填生年条件',()=>{
 const g=buildFeixingGraph(c()),star=g.natal.find(e=>e.kind==='科').star,yes=readFeixingStudy(moveStar(g,star,'父母'),'科');assert.equal(yes.birthKe.matches,true);
 const no=readFeixingStudy(moveStar(g,star,'夫妻'),'科');assert.equal(no.birthKe.matches,false);const missing=readFeixingStudy({...g,natal:[]},'科');assert.equal(missing.status,'ready');assert.equal(missing.birthKe.matches,null);assert.equal(missing.birthKe.status,'held');
 const broken=structuredClone(g);broken.edges[0].self=!broken.edges[0].self;assert.equal(readFeixingStudy(broken,'科').status,'held');assert.equal(readFeixingStudy(null,'禄').status,'held');assert.equal(readFeixingStudy(g,'权').status,'held');
});

test('学业独立依据链保留四项来源和条目角色，不污染其他主题或原始资料',()=>{
 const a=c(),before=JSON.stringify(a),r=buildZiweiStudySynthesis(a),trace=traceFeixingLu(buildFeixingGraph(a),'父母');
 for(const key of ['lu','ke','birth-ke','lu-transport']){const row=f(r,key);assert.equal(row.status,'ready');assert.ok(row.refs.length);assert.ok(row.refs.every(id=>row.referenceRoles[id]?.length));assert.ok(evidenceForZiweiFinding(r,row).every(e=>e?.fact));}
 assert.equal(f(r,'lu').checks.length,12);assert.equal(f(r,'ke').checks.length,12);assert.equal(f(r,'lu-transport').condition.steps.length,trace.steps.length);assert.ok(evidenceForZiweiFinding(r,f(r,'birth-ke')).every(e=>e.fact.scope==='natal-year-reference'));assert.equal(new Set(r.evidence.map(e=>e.id)).size,r.evidence.length);assert.equal(JSON.stringify(a),before);
 const h=professionalPeriods(a,'2026-11-29'),full=synthesizeZiweiTopic(buildTopicReading(a,'study',h,{date:'2026-11-29',timeIndex:0}),analyzeZiweiLayers(a,'study',h,fixtureLayerQuery(h)));assert.ok(full.methods.find(m=>m.id==='zhang-reference').findingIds.includes('source:study:lu-transport'));assert.ok(!buildTopicReading(a,'move',h).sourceReview.findings.some(f=>f.id.startsWith('source:study:')));
});

test('生年缺失保留直接宫干条件，完整运输和生年条件同样缺失仍待核',()=>{
 const a=c();a.chart.rawDates.chineseDate.yearly=[];const r=buildZiweiStudySynthesis(a);assert.equal(f(r,'lu').status,'ready');assert.equal(f(r,'ke').status,'ready');assert.equal(f(r,'birth-ke').status,'held');assert.equal(f(r,'lu-transport').status,'held');const rows=compareSynthesizedReadings([{id:'a',result:r},{id:'b',result:r}]);assert.equal(rows.find(r=>r.id==='source:study:lu').status,'same');assert.equal(rows.find(r=>r.id==='source:study:birth-ke').status,'held');assert.equal(rows.find(r=>r.id==='source:study:lu-transport').status,'held');
});

test('软件表与查询年月不改变本命网页条件，真实出生候选保持独立来源比较',async()=>{
 const a=c();assert.deepEqual(buildZiweiStudySynthesis(a),buildZiweiStudySynthesis(c({transformationTable:'transcription'})));
 const results=['2026-11-29','2027-11-29'].map(date=>{const h=professionalPeriods(a,date);return {id:date,result:synthesizeZiweiTopic(buildTopicReading(a,'study',h,{date,timeIndex:0}),analyzeZiweiLayers(a,'study',h,fixtureLayerQuery(h)))};});const rows=compareSynthesizedReadings(results);for(const key of ['lu','ke','birth-ke','lu-transport'])assert.equal(rows.find(r=>r.id==='source:study:'+key).status,'same');
 const p=buildProfessionalChart({...input,time:'08:59',rangeEnd:'1990-06-15T09:01'}),r=await compareZiweiSynthesis(p,'study','2026-11-29',0,{yieldControl:()=>Promise.resolve()});for(const key of ['lu','ke']){const row=r.rows.find(r=>r.id==='source:study:'+key);assert.equal(row.status,'different');assert.equal(row.methodId,'zhang-reference');}
});
