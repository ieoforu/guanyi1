import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,buildTopicReading,professionalPeriods} from '../src/ziweiProfessional.js';
import {buildFeixingGraph} from '../src/ziweiFeixing.js';
import {readFeixingCareerKeJi,FEIXING_CAREER_KE_JI_RULES} from '../src/ziweiFeixingCareerKeJi.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {compareZiweiSynthesis} from '../src/ziweiSynthesisSensitivity.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},c=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
function moveStar(g,star,to){const p=g.edges.find(e=>e.from===to),move=e=>e.star===star?{...e,to,toBranch:p.fromBranch,toBranchIndex:p.fromBranchIndex,self:e.fromBranchIndex===p.fromBranchIndex}:e;return {...g,edges:g.edges.map(move),natal:g.natal.map(move)};}
test('科忌分别按本命官禄宫干核对，出处及转运限制独立，图不变',()=>{
 const g=buildFeixingGraph(c()),before=JSON.stringify(g);
 for(const kind of ['科','忌']){const r=readFeixingCareerKeJi(g,kind);assert.equal(r.status,'ready');assert.equal(r.edge.from,'官禄');assert.equal(r.edge.kind,kind);assert.equal(r.rule.to,r.edge.to);assert.equal(r.rule.status,'reviewed');assert.ok(r.source.url.endsWith(kind==='科'?'hot_124300.html':'hot_163604.html'));assert.equal(r.trace,undefined);assert.match(r.boundary,/未把流年四化代入/);}
 assert.equal(JSON.stringify(g),before);assert.match(readFeixingCareerKeJi(g,'科').transferBoundary,/不允许科单独转忌/);assert.match(readFeixingCareerKeJi(g,'忌').transferBoundary,/不采用忌数分级/);
});
test('两类十二落点均匹配，自化、对宫与对外位置不混用',()=>{
 const g=buildFeixingGraph(c());for(const kind of ['科','忌']){assert.equal(FEIXING_CAREER_KE_JI_RULES[kind].length,12);const star=g.edges.find(e=>e.from==='官禄'&&e.kind===kind).star;
  for(const rule of FEIXING_CAREER_KE_JI_RULES[kind]){const r=readFeixingCareerKeJi(moveStar(g,star,rule.to),kind);assert.equal(r.rule.id,rule.id);assert.equal(r.exits.self,rule.to==='官禄');assert.equal(r.exits.opposite,rule.to==='夫妻');assert.equal(r.exits.external,['迁移','父母'].includes(rule.to));}}
});
test('生年条件单列，缺生年为未知；损坏宫干关系和不支持化曜暂停',()=>{
 const g=buildFeixingGraph(c());for(const kind of ['科','忌']){const missing=readFeixingCareerKeJi({...g,natal:[]},kind);assert.equal(missing.status,'ready');assert.equal(missing.birth.status,'held');assert.equal(missing.birth.matches,null);const born=readFeixingCareerKeJi(moveStar(g,g.natal.find(e=>e.kind===kind).star,'官禄'),kind);assert.equal(born.birth.matches,true);assert.equal(readFeixingCareerKeJi({...g,edges:g.edges.slice(1)},kind).status,'held');}
 assert.equal(readFeixingCareerKeJi(null,'科').status,'held');assert.equal(readFeixingCareerKeJi(g,'禄').status,'held');
});
test('网页表独立于所选软件覆盖，事业综合四化单项齐列且生年缺失不伪装一致',async()=>{
 const a=c(),b=c({transformationTable:'transcription'});for(const kind of ['科','忌'])assert.deepEqual(readFeixingCareerKeJi(buildFeixingGraph(a),kind),readFeixingCareerKeJi(buildFeixingGraph(b),kind));
 const h=professionalPeriods(a,'2026-11-29'),r=synthesizeZiweiTopic(buildTopicReading(a,'career',h),analyzeZiweiLayers(a,'career',h,fixtureLayerQuery(h)));for(const id of ['lu','power','ke','ji'])assert.equal(r.findings.find(f=>f.id==='source:career:'+id).status,'ready');assert.equal(r.findings.find(f=>f.id==='source:career:integration').condition.sourceConditions.length,4);
 for(const id of ['ke','ji'])assert.equal(r.findings.find(f=>f.id==='source:career:'+id).checks.length,12);
 a.chart.rawDates.chineseDate.yearly=[];const result=await compareZiweiSynthesis({candidates:[a,{...a,id:'b'}]},'career','2026-11-29',0,{yieldControl:()=>Promise.resolve()});for(const id of ['ke','ji']){assert.equal(result.rows.find(r=>r.id==='source:career:'+id).status,'same');assert.equal(result.rows.find(r=>r.id==='source:career:'+id+'-birth').status,'held');}
});
test('真实晚子候选比较新增科忌位置，保留来源身份且不借给其他主题',async()=>{
 const p=buildProfessionalChart({...input,date:'2024-02-09',time:'23:30',dayBoundary:'compare'}),r=await compareZiweiSynthesis(p,'career','2026-11-29',0,{yieldControl:()=>Promise.resolve()});for(const id of ['ke','ji']){const row=r.rows.find(r=>r.id==='source:career:'+id);assert.equal(row.status,'different');assert.equal(row.methodId,'zhang-reference');}
 const a=c(),h=professionalPeriods(a,'2026-11-29'),other=buildTopicReading(a,'money',h);assert.ok(!other.sourceReview.findings.some(f=>['source:career:ke','source:career:ji'].includes(f.id)));
});
