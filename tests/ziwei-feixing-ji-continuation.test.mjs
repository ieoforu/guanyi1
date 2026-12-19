import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,buildTopicReading,professionalPeriods} from '../src/ziweiProfessional.js';
import {buildFeixingGraph} from '../src/ziweiFeixing.js';
import {analyzeFeixingRoles} from '../src/ziweiFeixingRoles.js';
import {reviewFeixingJiContinuation} from '../src/ziweiFeixingJiContinuation.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {compareZiweiSynthesis} from '../src/ziweiSynthesisSensitivity.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
const input={date:'1990-06-15',time:'14:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'};
const candidate=extra=>buildProfessionalChart({...input,...extra}).candidates[0],graph=()=>buildFeixingGraph(candidate());
const ji=(g,name)=>g.edges.find(e=>e.from===name&&e.kind==='忌');
const roles=(g,body='田宅',uses=['福德'])=>analyzeFeixingRoles(g,ji(g,body).fromBranchIndex,uses.map(n=>ji(g,n).fromBranchIndex));
const read=(g,body='田宅',uses=['福德'])=>reviewFeixingJiContinuation(g,roles(g,body,uses));
const path=r=>r.paths.find(p=>p.name==='田宅');
function moveStar(g,star,to){const p=ji(g,to),move=e=>e.star===star?{...e,to,toBranch:p.fromBranch,toBranchIndex:p.fromBranchIndex,self:e.fromBranchIndex===p.fromBranchIndex}:e;return {...g,edges:g.edges.map(move),natal:g.natal.map(move)};}

test('初转可以先行，初转落点无新来会即停止，不按几何路径一直走下去',()=>{
 const g=graph(),r=read(g),p=path(r);assert.equal(r.status,'ready');assert.equal(p.initial.to,'财帛');assert.equal(p.steps.length,2);assert.equal(p.steps[0].gate,'first-transfer');assert.equal(p.steps[0].transport.to,'兄弟');assert.equal(p.steps[0].transported,true);assert.equal(p.steps[1].gate,'renewal');assert.equal(p.steps[1].transported,false);assert.equal(p.stop,'no-donor');assert.ok(p.steps[1].usedTransport.some(e=>e.id===ji(g,'财帛').id));assert.deepEqual(p.origins.map(e=>e.from),['田宅']);assert.equal(r.score,undefined);
});

test('相关宫位直接来忌可以异曜承接，下一条运输不新增该运输宫来源',()=>{
 const g=moveStar(graph(),ji(graph(),'福德').star,'兄弟'),p=path(read(g));assert.equal(p.steps[1].state,'continue');assert.equal(p.steps[1].transport.to,'父母');const donor=p.steps[1].donors.find(d=>d.edge.from==='福德');assert.ok(donor&&!donor.reused);assert.notEqual(donor.edge.star,p.steps[0].transport.star);assert.ok(p.origins.some(e=>e.id===donor.edge.id));assert.ok(!p.origins.some(e=>e.from==='兄弟'));assert.equal(p.steps[2].transported,false);
});

test('同一来忌在范围外时不延长，扩大选宫后只按明确新增的相关起点重新核对',()=>{
 const g=moveStar(graph(),ji(graph(),'福德').star,'兄弟'),excluded=path(read(g,'田宅',['迁移']));assert.equal(excluded.stop,'outside-scope');assert.ok(excluded.steps[1].outside.some(e=>e.from==='福德'));assert.ok(!excluded.origins.some(e=>e.from==='福德'));assert.equal(excluded.steps[1].transported,false);const included=path(read(g,'田宅',['迁移','福德']));assert.equal(included.steps[1].state,'continue');assert.ok(included.origins.some(e=>e.from==='福德'));
});

test('生年忌及命忌按原文另作来会参考，不要求命宫先选为用宫',()=>{
 for(const mode of ['birth','life']){let g=graph();const e=mode==='birth'?g.natal.find(e=>e.kind==='忌'):ji(g,'命宫');g=moveStar(g,e.star,'兄弟');const r=read(g),p=path(r),d=p.steps[1].donors.find(d=>d.edge.id===e.id);assert.equal(p.steps[1].state,'continue');assert.ok(d&&!d.reused);assert.ok(p.origins.some(x=>x.id===e.id));assert.ok(!r.scope.allowedIndices.includes(ji(g,'命宫').fromBranchIndex));}
});

test('自化只列停止出口，初始自化和后续自化均不再运输或新增自化来源',()=>{
 for(const name of ['田宅','兄弟']){let g=graph();g=moveStar(g,ji(g,name).star,name);const p=path(read(g));assert.equal(p.stop,'self');assert.equal(p.steps.at(-1).transport.self,true);assert.ok(!p.origins.some(e=>e.self));assert.equal(p.steps.at(-1).state,'self');assert.equal(p.steps.filter(s=>s.index===ji(g,name).fromBranchIndex).length,1);assert.ok(!p.steps.slice(0,-1).some(s=>s.transport.self));}
});

test('回到已经走过的运输边时停止，已有参考来源不再复制运输',()=>{
 let g=graph();g=moveStar(g,ji(g,'福德').star,'兄弟');g=moveStar(g,g.natal.find(e=>e.kind==='忌').star,'父母');g=moveStar(g,ji(g,'命宫').star,'财帛');const p=path(read(g));assert.equal(p.stop,'repeated');assert.equal(p.steps.at(-1).transport.id,p.steps[0].transport.id);assert.equal(p.steps.at(-1).transported,false);const moved=p.steps.filter(s=>s.transported&&!s.transport.self).map(s=>s.transport.id);assert.equal(moved.length,new Set(moved).size);assert.ok(p.steps.at(-1).donors.some(d=>d.edge.from==='命宫'&&d.reused));assert.equal(p.origins.length,new Set(p.origins.map(e=>e.id)).size);
});

test('生年不足保留已核初转和已知来会，无法排除未知生年时停止于待核',()=>{
 const g={...graph(),natal:[]},r=read(g),p=path(r);assert.equal(r.status,'partial');assert.equal(r.scope.natalStatus,'held');assert.equal(p.steps[0].transported,true);assert.equal(p.stop,'missing-natal');assert.equal(p.steps[1].transported,false);assert.ok(!p.origins.some(e=>e.from==='生年'));let known=moveStar(g,ji(g,'福德').star,'兄弟');const q=path(read(known));assert.equal(q.steps[1].state,'continue');assert.ok(q.origins.some(e=>e.from==='福德'));assert.equal(q.stop,'missing-natal');
});

test('所选用宫顺序与陈旧路径不控制新图，完整范围有限且读取无副作用',()=>{
 const g=graph(),rr=roles(g,'田宅',['福德','迁移']),before=JSON.stringify([g,rr]),a=reviewFeixingJiContinuation(g,rr),b=read(g,'田宅',['迁移','福德']);assert.deepEqual(a,b);assert.equal(JSON.stringify([g,rr]),before);rr.body.name='旧体';rr.rows.forEach(r=>{r.hasContact=false;r.path.steps=[];});assert.deepEqual(reviewFeixingJiContinuation(g,rr),a);assert.ok(a.paths.every(p=>p.steps.length<=13));for(const p of a.paths)for(const s of p.steps)assert.ok(s.donors.every(d=>d.edge.from==='生年'||d.edge.from==='命宫'||a.scope.allowedIndices.includes(d.edge.fromBranchIndex)));
});

test('损坏关系及无效体用暂停；软件所选四化表不改写网页来会条件',()=>{
 const g=graph(),rr=roles(g);for(const mutate of [g=>g.edges.pop(),g=>g.edges[0].star='假星',g=>g.edges[0].toBranchIndex=99]){const bad=structuredClone(g);mutate(bad);assert.equal(reviewFeixingJiContinuation(bad,rr).status,'held');}const invalid=structuredClone(rr);invalid.rows[0].index=invalid.body.index;assert.equal(reviewFeixingJiContinuation(g,invalid).status,'held');assert.equal(reviewFeixingJiContinuation(null,null).status,'held');const other=buildFeixingGraph(candidate({transformationTable:'transcription'}));assert.deepEqual(read(g),read(other));
});

test('事业学业置产接入独立继续条件，选宫、来会与停止分开引用且候选差异可复查',async()=>{
 const c=candidate(),date='2026-11-29',h=professionalPeriods(c,date),packet=buildProfessionalChart({...input,time:'08:59',rangeEnd:'1990-06-15T09:01'});
 for(const topic of ['career','study','home']){const result=synthesizeZiweiTopic(buildTopicReading(c,topic,h,{date,timeIndex:0}),analyzeZiweiLayers(c,topic,h,fixtureLayerQuery(h))),id=`source:${topic}:ji-renewal`,f=result.findings.find(f=>f.id===id);assert.equal(f.status,'ready');assert.equal(f.coverageKind,'method-common');assert.ok(result.methods.find(m=>m.id==='zhang-reference').findingIds.includes(id));const refs=evidenceForZiweiFinding(result,f);assert.ok(refs.every(e=>e.fact&&e.roles.length));assert.ok(refs.some(e=>e.fact.scope==='feixing-ji-renewal-selection'&&!e.source.url.endsWith('hot_118554.html')));assert.ok(refs.some(e=>e.fact.scope==='feixing-ji-renewal-scope'&&e.source.url.endsWith('hot_118554.html')));assert.ok(refs.some(e=>e.fact.scope==='feixing-ji-renewal-step'&&e.source.url.endsWith('hot_118554.html')));assert.ok(refs.some(e=>e.fact.scope==='feixing-ji-renewal-stop'&&e.source.url.endsWith('hot_234680.html')));assert.equal(new Set(result.evidence.map(e=>e.id)).size,result.evidence.length);const cmp=await compareZiweiSynthesis(packet,topic,date,0,{yieldControl:()=>Promise.resolve()}),row=cmp.rows.find(r=>r.id===id);assert.equal(row.methodId,'zhang-reference');assert.equal(row.status,'different');assert.match(f.qualification,/不评分/);}
});
