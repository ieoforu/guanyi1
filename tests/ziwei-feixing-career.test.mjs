import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessional.js';
import {buildFeixingGraph} from '../src/ziweiFeixing.js';
import {FEIXING_CAREER_RULES,readFeixingCareerPower} from '../src/ziweiFeixingCareer.js';
const candidate=extra=>buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',dayBoundary:'midnight',calculationBasis:'standard-beijing',...extra}).candidates[0];
const graph=()=>buildFeixingGraph(candidate());
// Synthetic relocation tests the rule's stated predicates, not the existence of
// a real birth chart with every possible landing.
function moveStar(g,star,to){
 const target=g.edges.find(e=>e.from===to),relocate=e=>e.star===star?{...e,to,toBranch:target.fromBranch,toBranchIndex:target.fromBranchIndex,self:e.fromBranchIndex===target.fromBranchIndex}:e;
 return {...g,edges:g.edges.map(relocate),natal:g.natal.map(relocate)};
}

test('按实际官禄宫干化权匹配，不以生年权或流年权代入；输入不变',()=>{
 const g=graph(),before=JSON.stringify(g),r=readFeixingCareerPower(g);
 assert.equal(r.status,'ready');assert.equal(r.edge.from,'官禄');assert.equal(r.edge.kind,'权');assert.equal(r.edge.star,'武曲');assert.equal(r.rule.to,'命宫');
 assert.equal(r.birth.matches,false);assert.equal(r.birth.edge.from,'生年');assert.equal(r.birth.edge.kind,'权');assert.equal(r.careerFlights.length,4);
 const yearly=professionalPeriods(candidate(),'2026-11-28').yearly;assert.ok(!Object.hasOwn(r,'yearly'));assert.notEqual(yearly.mutagen[1],r.edge.star);
 assert.equal(JSON.stringify(g),before);assert.match(r.transferBoundary,/不允许化权单独转忌/);
});

test('十二个目标条件分别核对，自化、对宫与形于外分开；田宅正文不一致保持暂缓',()=>{
 assert.equal(FEIXING_CAREER_RULES.length,12);const g=graph(),star=g.edges.find(e=>e.from==='官禄'&&e.kind==='权').star;
 for(const rule of FEIXING_CAREER_RULES){const r=readFeixingCareerPower(moveStar(g,star,rule.to));
  assert.equal(r.rule.id,rule.id);assert.equal(r.status,rule.to==='田宅'?'source-held':'ready');
  assert.equal(r.exits.self,rule.to==='官禄');assert.equal(r.exits.opposite,rule.to==='夫妻');assert.equal(r.exits.external,['迁移','父母'].includes(rule.to));
  if(rule.to==='田宅'){assert.match(r.reason,/导语.*财帛/);assert.equal(r.rule.reading,null);}else assert.ok(r.rule.reading);
 }
});

test('同星事实逐个来源列出，生年独立于宫干；不将同宫另一星曜误作同星',()=>{
 const g=graph(),r=readFeixingCareerPower(g);
 assert.ok(r.coFacts.some(e=>e.scope==='birth'));assert.ok(r.coFacts.some(e=>e.scope==='palace'));
 assert.equal(new Set(r.coFacts.map(e=>e.id)).size,r.coFacts.length);assert.ok(r.coFacts.every(e=>e.star===r.edge.star&&e.id!==r.edge.id));
 const born=moveStar(g,g.natal.find(e=>e.kind==='权').star,'官禄'),b=readFeixingCareerPower(born);assert.equal(b.birth.matches,true);assert.equal(b.exits.self,true);
});

test('网页表不继承当前四化覆盖，缺生年或生年干错配只暂停生年项',()=>{
 const a=readFeixingCareerPower(buildFeixingGraph(candidate({transformationTable:'software'}))),b=readFeixingCareerPower(buildFeixingGraph(candidate({transformationTable:'transcription'})));
 assert.deepEqual(a.edge,b.edge);assert.deepEqual(a.rule,b.rule);
 for(const g of [{...graph(),natal:[]},{...graph(),yearStem:'乙'}]){const r=readFeixingCareerPower(g);assert.equal(r.status,'ready');assert.equal(r.birth.status,'held');assert.ok(r.coFacts.every(e=>e.scope==='palace'));}
});

test('缺边、重复宫名、错承星和不同落点明确暂缓，不补猜事业规则',()=>{
 assert.equal(readFeixingCareerPower(null).status,'held');
 const missing=graph();missing.edges.pop();assert.equal(readFeixingCareerPower(missing).status,'held');
 const duplicate=graph();duplicate.edges[0]={...duplicate.edges[0],from:duplicate.edges.find(e=>e.from!==duplicate.edges[0].from).from};assert.equal(readFeixingCareerPower(duplicate).status,'held');
 const wrong=graph();wrong.edges[0]={...wrong.edges[0],star:'不存在'};assert.equal(readFeixingCareerPower(wrong).status,'held');
 const landing=graph(),e=landing.edges[0],target=landing.edges.find(t=>t.fromBranchIndex!==e.toBranchIndex);landing.edges[0]={...e,to:target.from,toBranchIndex:target.fromBranchIndex,toBranch:target.fromBranch,self:e.fromBranchIndex===target.fromBranchIndex};assert.equal(readFeixingCareerPower(landing).status,'held');
});
