import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods,buildTopicReading,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {buildFeixingGraph} from '../src/ziweiFeixing.js';
import {reviewFeixingBodyEdge,reviewFeixingDynamicBody,buildFeixingDynamicBodySynthesis} from '../src/ziweiFeixingDynamicBody.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {compareZiweiSynthesis} from '../src/ziweiSynthesisSensitivity.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
const input={date:'1990-06-15',time:'14:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},c=extra=>buildProfessionalChart({...input,...extra}).candidates[0],date='2026-11-29';
const graph=()=>buildFeixingGraph(c()),edge=(g,from,kind='忌')=>g.edges.find(e=>e.from===from&&e.kind===kind),readEdge=(g,from,finance=true,kind='忌')=>reviewFeixingBodyEdge(g,edge(g,from,kind).id,{finance});
function moveStar(g,star,to){const p=edge(g,to),move=e=>e.star===star?{...e,to,toBranch:p.fromBranch,toBranchIndex:p.fromBranchIndex,self:e.fromBranchIndex===p.fromBranchIndex}:e;return {...g,edges:g.edges.map(move),natal:g.natal.map(move)};}

test('P133六组财兄田方向逐项区分，不把忌入我宫一律归为负面',()=>{
 for(const [from,to,rule] of [['财帛','田宅','collection-direction'],['财帛','兄弟','collection-direction'],['兄弟','田宅','collection-direction'],['田宅','财帛','outflow-direction'],['兄弟','财帛','outflow-direction'],['田宅','兄弟','outflow-direction']]){const original=graph(),g=moveStar(original,edge(original,from).star,to),r=readEdge(g,from);assert.equal(r.status,'ready');assert.equal(r.ruleId,rule);assert.equal(r.targetGroup,'self');assert.equal(r.natalFrom,from);assert.equal(r.natalTo,to);assert.equal(r.source.url.endsWith('hot_243371.html'),true);assert.equal(r.score,undefined);}
});

test('我宫按本命命财官田兄疾分类，禄权科只成立有限落点条件；他宫不泛化过手例',()=>{
 const g=graph(),own=new Set(['命宫','财帛','官禄','田宅','兄弟','疾厄']);for(const e of g.edges.filter(e=>e.kind!=='忌')){const r=reviewFeixingBodyEdge(g,e.id);assert.equal(r.targetGroup,own.has(e.to)?'self':'other');assert.equal(r.ruleId,own.has(e.to)?'positive-to-self':'positive-to-other');assert.equal(r.status,'ready');assert.match(r.qualification,/不证明现实事件/);if(!own.has(e.to))assert.match(r.text,/不把原文单个过手例推广/);}
});

test('交友忌先核生年禄但书，命宫禄与其他宫干禄不能替代该例外',()=>{
 const base=graph(),plain=readEdge(base,'交友');assert.equal(plain.ruleId,'friend-ji-finance');assert.equal(plain.birthLuStatus,'absent');assert.equal(plain.relatedEdges[0].from,'生年');
 const born=base.natal.find(e=>e.kind==='禄'),withBirth=moveStar(base,born.star,'交友'),yes=readEdge(withBirth,'交友');assert.equal(yes.ruleId,'friend-birth-lu-exception');assert.equal(yes.birthLuStatus,'present');assert.match(yes.text,/停用本条一般性不利概括/);assert.match(yes.text,/不证明获利/);
 const life=edge(base,'命宫','禄');assert.notEqual(life.star,born.star);const onlyLife=moveStar(base,life.star,'交友'),no=readEdge(onlyLife,'交友');assert.equal(no.ruleId,'friend-ji-finance');assert.equal(no.birthLuStatus,'absent');assert.ok(!no.relatedEdges.some(e=>e.from==='命宫'));
});

test('交友但书生年不足时保持待核，其他完整宫干方向条件仍能逐项核对',()=>{
 const g={...graph(),natal:[]},friend=readEdge(g,'交友');assert.equal(friend.status,'held');assert.equal(friend.birthLuStatus,'held');assert.equal(friend.ruleId,'friend-birth-lu-held');assert.equal(friend.relatedEdges.length,0);const storage=readEdge(g,'财帛');assert.equal(storage.status,'ready');assert.equal(storage.ruleId,'collection-direction');
});

test('未启用财务范围及未登记方向分别保留，不自动替感情或考试生成财务断语',()=>{
 const g=graph(),disabled=readEdge(g,'财帛',false);assert.equal(disabled.ruleId,'ji-finance-not-enabled');assert.match(disabled.text,/未启用财务条文/);const uncovered=readEdge(g,'迁移');assert.equal(uncovered.ruleId,'ji-direction-not-covered');assert.match(uncovered.text,/未登记这一对宫位/);assert.equal(reviewFeixingBodyEdge(g,edge(g,'财帛').id,{finance:'yes'}).status,'held');
});

test('流年与大限改名不改写同一条本命来路，流年财帛踏交友仍核交友忌但书',()=>{
 const a=c({time:'18:30'}),h=professionalPeriods(a,date),year=reviewFeixingDynamicBody(a,date,0,h,{layer:'yearly',finance:true}),p=year.rows.find(p=>p.dynamicName==='财帛');assert.equal(year.status,'ready');assert.equal(p.natal.name,'交友');assert.equal(p.flights.find(f=>f.edge.kind==='忌').reading.ruleId,'friend-ji-finance');
 const decade=reviewFeixingDynamicBody(a,date,0,h,{layer:'decadal',finance:true}),yearById=new Map(year.rows.flatMap(p=>p.flights).map(f=>[f.edge.id,f]));assert.equal(decade.status,'ready');for(const f of decade.rows.flatMap(p=>p.flights)){const original=yearById.get(f.edge.id);assert.equal(f.reading.natalFrom,original.reading.natalFrom);assert.equal(f.reading.natalTo,original.reading.natalTo);assert.equal(f.reading.ruleId,original.reading.ruleId);assert.deepEqual(f.edge,original.edge);}assert.ok(decade.rows.flatMap(p=>p.flights).some(f=>f.dynamicFrom!==yearById.get(f.edge.id).dynamicFrom));
});

test('软件缺层不改写已有独立动盘取舍，第二限前大限不套年盘，损坏本命暂停',()=>{
 const a=c(),h=professionalPeriods(a,date),before=JSON.stringify(a);for(const layer of ['yearly','decadal']){const x=reviewFeixingDynamicBody(a,date,0,h,{layer,finance:true}),bad=structuredClone(h);delete bad[layer];const r=reviewFeixingDynamicBody(a,date,0,bad,{layer,finance:true});assert.equal(r.status,'ready');assert.deepEqual(r.rows,x.rows);}
 const child=reviewFeixingDynamicBody(a,'1991-07-01',0,professionalPeriods(a,'1991-07-01'),{layer:'decadal'});assert.equal(child.status,'not-applicable');assert.deepEqual(child.rows,[]);assert.equal(JSON.stringify(a),before);assert.equal(reviewFeixingDynamicBody(a,date,0,h,{layer:'monthly'}).status,'held');const broken=graph();broken.edges.pop();assert.equal(reviewFeixingBodyEdge(broken,'0:忌').status,'held');assert.equal(reviewFeixingBodyEdge(graph(),{from:'假宫'}).status,'held');assert.equal(reviewFeixingDynamicBody(null,date,0,null).status,'held');
});

test('十四主题按自身范围接入两层取舍，原位事实、年宫与取舍条件的出处不互相覆盖',()=>{
 const a=c(),h=professionalPeriods(a,date),before=JSON.stringify(a);for(const topic of PROFESSIONAL_TOPICS){const r=synthesizeZiweiTopic(buildTopicReading(a,topic.id,h,{date,timeIndex:0}),analyzeZiweiLayers(a,topic.id,h,fixtureLayerQuery(h))),ff=r.findings.filter(f=>['source:feixing:timing:yearly-body','source:feixing:timing:decadal-body'].includes(f.id));assert.equal(ff.length,2);for(const f of ff){assert.equal(f.status,'ready');assert.equal(f.condition.finance,['money','home'].includes(topic.id));assert.equal(f.coverageKind,['money','home'].includes(topic.id)?'topic-specific':'method-common');const refs=evidenceForZiweiFinding(r,f);assert.ok(refs.every(e=>e.fact&&e.roles.length));assert.ok(refs.filter(e=>e.fact.scope==='feixing-dynamic-body-condition').every(e=>e.source.url.endsWith('hot_243371.html')));assert.ok(refs.filter(e=>e.fact.scope==='natal-palace-reference').every(e=>!Object.hasOwn(e.fact,'dynamicFrom')&&!Object.hasOwn(e.fact,'yearFrom')&&!Object.hasOwn(e.fact,'decadeFrom')));assert.ok(r.methods.find(m=>m.id==='zhang-reference').findingIds.includes(f.id));}assert.equal(new Set(r.evidence.map(e=>e.id)).size,r.evidence.length);if(topic.id==='money')assert.equal(r.methods.find(m=>m.id==='zhang-reference').onlyCommon,false);}assert.equal(JSON.stringify(a),before);assert.deepEqual(buildFeixingDynamicBodySynthesis(a,PROFESSIONAL_TOPICS[0],h),{findings:[],evidence:[]});
});

test('真实时辰候选的动盘取舍和生年来会差异逐份保留，不用多数或软件表替换原文条件',async()=>{
 const packet=buildProfessionalChart({...input,time:'08:59',rangeEnd:'1990-06-15T09:01'}),r=await compareZiweiSynthesis(packet,'money',date,0,{yieldControl:()=>Promise.resolve()});for(const layer of ['decadal','yearly']){const row=r.rows.find(r=>r.id==='source:feixing:timing:'+layer+'-body');assert.equal(row.status,'different');assert.equal(row.methodId,'zhang-reference');}
 const a=c(),b=c({transformationTable:'transcription'}),x=reviewFeixingDynamicBody(a,date,0,professionalPeriods(a,date),{finance:true}),y=reviewFeixingDynamicBody(b,date,0,professionalPeriods(b,date),{finance:true});assert.deepEqual(x.rows,y.rows);
});
