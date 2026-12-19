import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';
import {buildFeixingGraph} from '../src/ziweiFeixing.js';
import {traceFeixingLu} from '../src/ziweiFeixingLu.js';
import {readFeixingCareerLu,FEIXING_CAREER_LU_RULES} from '../src/ziweiFeixingCareerLu.js';
import {compareFeixingCareerLuCandidates} from '../src/ziweiFeixingCareerLuSensitivity.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',dayBoundary:'midnight',calculationBasis:'standard-beijing'};
const candidate=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
const graph=()=>buildFeixingGraph(candidate());
function moveStar(g,star,to){const p=g.edges.find(e=>e.from===to),move=e=>e.star===star?{...e,to,toBranch:p.fromBranch,toBranchIndex:p.fromBranchIndex,self:e.fromBranchIndex===p.fromBranchIndex}:e;return {...g,edges:g.edges.map(move),natal:g.natal.map(move)};}
const facet=(r,k)=>r.facets.find(f=>f.key===k);

test('事业禄起点与十二落宫逐项匹配，自化与对宫保留，图不变',()=>{
 const g=graph(),before=JSON.stringify(g),e=g.edges.find(e=>e.from==='官禄'&&e.kind==='禄');
 assert.equal(FEIXING_CAREER_LU_RULES.length,12);
 for(const rule of FEIXING_CAREER_LU_RULES){const r=readFeixingCareerLu(moveStar(g,e.star,rule.to));assert.equal(r.status,'ready');assert.equal(r.rule.id,rule.id);assert.equal(r.exits.self,rule.to==='官禄');assert.equal(r.exits.opposite,rule.to==='夫妻');assert.equal(r.exits.external,['迁移','父母'].includes(rule.to));assert.equal(r.edge.kind,'禄');assert.equal(r.edge.from,'官禄');}
 const r=readFeixingCareerLu(g);assert.deepEqual(r.trace,traceFeixingLu(g,'官禄'));assert.equal(JSON.stringify(g),before);assert.match(r.boundary,/没有据此指定职业/);
});

test('生年禄与宫干禄分开，缺生年只暂缓该项及完整汇集；不继承当前四化覆盖',()=>{
 const g=graph(),born=moveStar(g,g.natal.find(e=>e.kind==='禄').star,'官禄');assert.equal(readFeixingCareerLu(born).birth.matches,true);
 const missing=readFeixingCareerLu({...g,natal:[]});assert.equal(missing.status,'ready');assert.equal(missing.birth.status,'held');assert.equal(missing.trace.status,'partial');assert.ok(missing.trace.origins.every(e=>e.from!=='生年'));
 const a=readFeixingCareerLu(buildFeixingGraph(candidate({transformationTable:'software'}))),b=readFeixingCareerLu(buildFeixingGraph(candidate({transformationTable:'transcription'})));assert.deepEqual(a.edge,b.edge);assert.deepEqual(a.trace,b.trace);
});

test('非法完整关系不套事业禄条件，不以残缺星曜补猜',()=>{
 assert.equal(readFeixingCareerLu(null).status,'held');const g=graph();
 for(const bad of [{...g,edges:g.edges.slice(1)},{...g,edges:g.edges.map((e,i)=>i===0?{...e,star:'太阳'}:e)}])assert.equal(readFeixingCareerLu(bad).status,'held');
});

test('真实跨年晚子候选分别计算禄路径、生年及来源差异，原资料不变',()=>{
 const p=buildProfessionalChart({...input,date:'2024-02-09',time:'23:30',dayBoundary:'compare'}),before=JSON.stringify(p),r=compareFeixingCareerLuCandidates(p);
 assert.equal(r.status,'different');assert.equal(r.allComparable,true);assert.equal(facet(r,'path').status,'different');assert.equal(facet(r,'birth').status,'different');assert.equal(facet(r,'origins').status,'different');assert.equal(JSON.stringify(p),before);
 for(const f of r.facets)assert.ok(f.values.every(v=>v.available&&v.fact));
});

test('候选宫位数组顺序不制造禄路径或同曜来源差异',()=>{
 const a=candidate(),b={...a,id:'same',chart:{...a.chart,palaces:a.chart.palaces.slice().reverse()}};const r=compareFeixingCareerLuCandidates({candidates:[a,b]});assert.equal(r.status,'same');assert.ok(r.facets.every(f=>f.status==='same'));
});

test('相同缺失与损坏不是一致，保留已知宫干路径，单候选和重复标识暂停',()=>{
 const a=candidate(),missing={...a,chart:{...a.chart,rawDates:{...a.chart.rawDates,chineseDate:{...a.chart.rawDates.chineseDate,yearly:[]}}}};
 const r=compareFeixingCareerLuCandidates({candidates:[{...missing,id:'a'},{...missing,id:'b'}]});assert.equal(r.status,'held');assert.equal(facet(r,'path').status,'same');assert.equal(facet(r,'transport').status,'same');assert.equal(facet(r,'birth').availableCount,0);assert.equal(facet(r,'origins').status,'held');
 const bad={...a,chart:{...a.chart,palaces:[]}},b=compareFeixingCareerLuCandidates({candidates:[{...bad,id:'a'},{...bad,id:'b'}]});assert.ok(b.facets.every(f=>f.status==='held'));
 assert.equal(compareFeixingCareerLuCandidates(null).status,'held');assert.equal(compareFeixingCareerLuCandidates({candidates:[a]}).status,'held');assert.equal(compareFeixingCareerLuCandidates({candidates:[a,a]}).status,'held');
});
