import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,buildTopicReading,professionalPeriods,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {reviewWangReferencedPairs,WANG_REFERENCED_PAIR_EXAMPLE} from '../src/ziweiWangReferencedPairs.js';
import {WANG_STAR_PAIRS,reviewWangPairs} from '../src/ziweiWangPairs.js';
import {buildZiweiWangSynthesis} from '../src/ziweiWangSynthesis.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
import {compareZiweiSynthesis} from '../src/ziweiSynthesisSensitivity.js';
import {ZIWEI_BRANCHES} from '../src/ziweiBase.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},candidate=()=>buildProfessionalChart(input).candidates[0],id='source:wang:referenced-pairs';
const remove=(chart,name)=>chart.palaces.forEach(p=>{for(const k of ['majorStars','supportStars','adjectiveStars'])p[k]=p[k].filter(s=>s.name!==name);});
// A geometry fixture, not a historical birth-chart reconstruction: two empty
// trines refer outside the original quartet, as in the source's worked method.
function fixture(shift=0){
 const b=n=>(n+shift)%12,ps=Array.from({length:12},(_,i)=>({name:'宫'+i,branch:ZIWEI_BRANCHES[i],branchIndex:i,ganzhi:'甲'+ZIWEI_BRANCHES[i],majorStars:[0,4].map(b).includes(i)?[]:[{name:'位置占位'+i}],supportStars:[],adjectiveStars:[]}));
 const locations={'左辅':6,'右弼':8,'文昌':10,'文曲':2,'三台':6,'八座':10,'龙池':10,'凤阁':8,'台辅':6,'封诰':2};
 for(const name of WANG_STAR_PAIRS.flatMap(p=>p.stars))ps[b(locations[name]??1)].adjectiveStars.push({name});
 return {palaces:ps};
}

test('两个空三合宫完整参照后五对分别进入，十二地支轮转不移动原星',()=>{
 for(let shift=0;shift<12;shift++){const chart=fixture(shift),before=JSON.stringify(chart),anchor=(8+shift)%12,r=reviewWangReferencedPairs(chart,anchor);assert.equal(r.status,'ready');assert.equal(r.complete,true);assert.equal(r.rows.length,17);assert.deepEqual(r.examplePairIds,WANG_REFERENCED_PAIR_EXAMPLE);
  for(const pairId of WANG_REFERENCED_PAIR_EXAMPLE){const p=r.rows.find(p=>p.id===pairId);assert.equal(p.status,'present');assert.equal(p.requiresReference,true);for(const m of p.members)for(const route of m.routes){assert.ok([0,4,8,6].map(o=>(anchor+o)%12).includes(route.target.branchIndex));if(route.kind==='opposite-reference')assert.equal((m.sourceBranchIndex+6)%12,route.target.branchIndex);}}
  assert.equal(JSON.stringify(chart),before);assert.equal(r.score,undefined);assert.equal(r.rank,undefined);assert.equal(r.baiguanPattern,undefined);
 }
});

test('参照路线即使呈两侧三合，不把原位范围外双星改成原位同宫或会照',()=>{
 const chart=fixture(),r=reviewWangReferencedPairs(chart,8),p=r.rows.find(p=>p.id==='三台-八座'),native=reviewWangPairs(chart,8).rows.find(p=>p.id==='三台-八座');assert.equal(native.status,'outside-scope');assert.equal(p.status,'present');assert.equal(p.nativeRelation,null);assert.deepEqual(p.members.map(s=>s.sourceBranchIndex),[6,10]);assert.deepEqual(p.members.flatMap(s=>s.routes.map(r=>r.target.branchIndex)),[0,4]);assert.match(r.boundary,/不从参照位置新造同宫/);assert.match(r.boundary,/太阳巨门、日生/);
});

test('真实盘的三合参照来源可以在原四正之外，已有原位与参照两路并存而不重复成两星',()=>{
 const c=candidate(),anchor=c.chart.palaces.find(p=>p.name==='田宅'),r=reviewWangReferencedPairs(c.chart,anchor.branchIndex),p=r.rows.find(p=>p.id==='太阳-太阴'),scope=[0,4,8,6].map(o=>(anchor.branchIndex+o)%12);assert.equal(r.complete,true);assert.equal(p.requiresReference,true);assert.ok(p.members.every(s=>!scope.includes(s.sourceBranchIndex)&&s.routes.some(r=>r.kind==='opposite-reference')));
 const empty=c.chart.palaces.find(p=>!p.majorStars.length),own=reviewWangReferencedPairs(c.chart,empty.branchIndex);assert.ok(own.rows.some(p=>p.members.some(s=>s.routes.some(r=>r.kind==='own')&&s.routes.some(r=>r.kind==='opposite-reference'))));
});

test('综合条目共用一个星曜原位，参照路径另列可追溯事实与自身引用角色',()=>{
 const c=candidate(),anchor=c.chart.palaces.find(p=>p.name==='田宅').branchIndex,r=buildZiweiWangSynthesis(c,anchor),f=r.findings.find(f=>f.id===id),es=evidenceForZiweiFinding(r,f);assert.equal(f.status,'ready');assert.equal(new Set(r.evidence.map(e=>e.id)).size,r.evidence.length);assert.equal(new Set(f.refs).size,f.refs.length);assert.ok(f.source.pages.includes(124));
 const physical=es.filter(e=>e.fact.scope==='natal-source-review'),routes=es.filter(e=>e.fact.scope==='natal-reference-pair-route');assert.equal(new Set(physical.map(e=>e.fact.name+':'+e.fact.branchIndex)).size,physical.length);assert.ok(routes.some(e=>e.fact.kind==='opposite-reference'));assert.ok(routes.every(e=>e.fact.status==='ready'&&e.roles.length));assert.ok(physical.every(e=>e.roles.every(role=>role.includes('的参照阅读原位'))));
 for(const e of routes){assert.ok(physical.some(p=>p.fact.name===e.fact.star&&p.fact.branchIndex===e.fact.origin.branchIndex));if(e.fact.kind==='opposite-reference')assert.equal((e.fact.origin.branchIndex+6)%12,e.fact.target.branchIndex);}
});

test('缺星、同宫重复成员与双空均保留待核，已有可靠成员和路径仍在',()=>{
 for(const mutate of [chart=>remove(chart,'文曲'),chart=>chart.palaces[2].adjectiveStars.push({name:'文曲'})]){const chart=fixture();mutate(chart);const r=reviewWangReferencedPairs(chart,8),p=r.rows.find(p=>p.id==='文昌-文曲');assert.equal(r.complete,false);assert.equal(p.status,'held');assert.deepEqual(p.members.map(s=>s.name),['文昌']);assert.ok(p.members[0].routes.length);assert.ok(r.present.some(p=>p.id==='三台-八座'));}
 const chart=fixture();chart.palaces[6].majorStars=[];const r=reviewWangReferencedPairs(chart,8),p=r.rows.find(p=>p.id==='三台-八座');assert.equal(r.borrowingComplete,false);assert.equal(p.status,'held');assert.ok(p.members.find(s=>s.name==='八座').routes.length);assert.equal(p.members.find(s=>s.name==='三台').routes.length,0);
 const bad=fixture();bad.palaces[1].adjectiveStars.push(null);assert.equal(reviewWangReferencedPairs(bad,8).status,'held');bad.palaces[1]=null;assert.equal(reviewWangReferencedPairs(bad,8).status,'held');
});

test('十四主题各自接入本主题主宫，换查询年月不改变本命参照路径',()=>{
 const c=candidate(),a=professionalPeriods(c,'2026-12-01'),b=professionalPeriods(c,'2027-12-01');for(const t of PROFESSIONAL_TOPICS){const r=buildTopicReading(c,t.id,a,{date:'2026-12-01',timeIndex:0}),f=r.sourceReview.findings.find(f=>f.id===id),other=buildTopicReading(c,t.id,b,{date:'2027-12-01',timeIndex:0}).sourceReview.findings.find(f=>f.id===id);assert.equal(f.status,'ready');assert.equal(f.condition.anchor,r.facts[0].branchIndex);assert.deepEqual(f,other);}
});

test('真实候选差异进入独立王氏来源比较，缺同一成员不抵消已知路径差异',async()=>{
 const packet=buildProfessionalChart({...input,time:'08:59',rangeEnd:'1990-06-15T09:01'}),options={yieldControl:()=>Promise.resolve()};let r=await compareZiweiSynthesis(packet,'career','2026-12-01',0,options),row=r.rows.find(r=>r.id===id);assert.equal(row.methodId,'wang-reference');assert.equal(row.status,'different');
 packet.candidates.forEach(c=>remove(c.chart,'文曲'));r=await compareZiweiSynthesis(packet,'career','2026-12-01',0,options);row=r.rows.find(r=>r.id===id);assert.equal(row.status,'held');assert.ok(row.hasDifferences);assert.ok(row.knownDifferences.some(d=>d.left.fact.scope==='natal-reference-pair-route'&&d.right.fact.scope==='natal-reference-pair-route'));
 assert.ok(row.knownDifferences.every(d=>d.left.fact.scope===d.right.fact.scope&&['natal-reference-pair-route','natal-source-review'].includes(d.left.fact.scope)));
 for(const d of row.knownDifferences.filter(d=>d.left.fact.scope==='natal-source-review')){assert.equal(d.left.fact.name,d.right.fact.name);assert.notEqual(d.left.evidenceId,d.right.evidenceId);assert.equal(d.left.evidenceId,`wang:star:${d.left.fact.branchIndex}:${d.left.fact.name}`);assert.equal(d.right.evidenceId,`wang:star:${d.right.fact.branchIndex}:${d.right.fact.name}`);}
 assert.ok(row.values.every(v=>!v.available));
});

test('双方无对应已知路径时保持待核，不把各自单边的进入路径冒充已核差异',async()=>{
 const packet=buildProfessionalChart({...input,time:'08:59',rangeEnd:'1990-06-15T09:01'});packet.candidates.forEach(c=>remove(c.chart,'文曲'));const r=await compareZiweiSynthesis(packet,'home','2026-12-01',0,{yieldControl:()=>Promise.resolve()}),row=r.rows.find(r=>r.id===id);assert.equal(row.status,'held');assert.ok(row.values.every(v=>v.evidence.some(e=>e.fact.scope==='natal-reference-pair-route')));assert.equal(row.hasDifferences,false);assert.deepEqual(row.knownDifferences,[]);
});
