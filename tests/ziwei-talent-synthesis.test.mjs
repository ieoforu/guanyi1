import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,buildTopicReading,professionalPeriods,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {buildFeixingGraph} from '../src/ziweiFeixing.js';
import {analyzeFeixingRoles} from '../src/ziweiFeixingRoles.js';
import {reviewFeixingTalent,buildZiweiTalentSynthesis,FEIXING_TALENT_SOURCE,FEIXING_TALENT_BODIES,FEIXING_TALENT_USES} from '../src/ziweiTalentSynthesis.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
import {compareZiweiSynthesis} from '../src/ziweiSynthesisSensitivity.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},candidate=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
const read=c=>{const p=professionalPeriods(c,'2026-11-30');return synthesizeZiweiTopic(buildTopicReading(c,'self',p),analyzeZiweiLayers(c,'self',p,fixtureLayerQuery(p)));};
test('根器才华第七项准确保留三体两用，不借正文性格三宫或事业选宫',()=>{
 assert.deepEqual(FEIXING_TALENT_BODIES,['福德','迁移','子女']);assert.deepEqual(FEIXING_TALENT_USES,['命宫','疾厄']);assert.match(FEIXING_TALENT_SOURCE.locator,/格局示例第七项/);assert.match(FEIXING_TALENT_SOURCE.url,/hot_119161/);
 const r=reviewFeixingTalent(buildFeixingGraph(candidate()));assert.equal(r.status,'ready');assert.equal(r.palaces.length,5);assert.deepEqual(r.palaces.filter(p=>p.role==='体宫').map(p=>p.name),FEIXING_TALENT_BODIES);assert.deepEqual(r.palaces.filter(p=>p.role==='用宫').map(p=>p.name),FEIXING_TALENT_USES);assert.match(r.boundary,/逐体查看属于观易/);assert.equal(r.score,undefined);
});
test('三体各自核两座用宫与直接路径，不合并成一座体宫或新增其他用宫',()=>{
 const g=buildFeixingGraph(candidate()),before=JSON.stringify(g),r=reviewFeixingTalent(g),indices=r.palaces.filter(p=>p.role==='用宫').map(p=>p.branchIndex);
 for(const b of r.bodies){assert.deepEqual(b.review,analyzeFeixingRoles(g,b.branchIndex,indices));assert.deepEqual(b.review.rows.map(r=>r.name),FEIXING_TALENT_USES);assert.equal(b.review.body.name,b.name);assert.ok([b.review.bodyTrace,...b.review.rows.map(x=>x.path)].every(p=>p.steps.every(s=>g.edges.some(e=>e.id===s.edge.id))));}assert.equal(JSON.stringify(g),before);
});
test('六条综合依据保留本条角色，联合取舍始终待核且不生成能力结论',()=>{
 const c=candidate(),before=JSON.stringify(c),out=buildZiweiTalentSynthesis(c),r=read(c),own=r.findings.filter(f=>f.id.startsWith('source:self:talent:'));assert.equal(own.length,6);assert.equal(out.findings.length,6);assert.equal(new Set(r.evidence.map(e=>e.id)).size,r.evidence.length);
 for(const f of own){assert.ok(f.source.url);assert.ok(f.refs.length);assert.ok(evidenceForZiweiFinding(r,f).every(e=>e.fact&&e.roles.length));}
 for(const b of FEIXING_TALENT_BODIES){const f=own.find(f=>f.id==='source:self:talent:body:'+b);assert.equal(f.coverageKind,'method-common');assert.deepEqual(f.condition.uses,FEIXING_TALENT_USES);assert.ok(evidenceForZiweiFinding(r,f).every(e=>e.roles.every(role=>role.startsWith(b+'视图'))));}
 const pending=own.find(f=>f.id.endsWith(':integration'));assert.equal(pending.status,'held');assert.equal(pending.condition.jointRuleStatus,'held');assert.match(pending.text,/不从这些位置生成天赋/);assert.equal(r.methods.find(m=>m.id==='zhang-reference').status,'partial');assert.equal(JSON.stringify(c),before);
});
test('软件四化表独立，生年不齐只影响已明确需要生年的身份',()=>{
 const c=candidate();assert.deepEqual(buildZiweiTalentSynthesis(c),buildZiweiTalentSynthesis(candidate({transformationTable:'transcription'})));c.chart.rawDates.chineseDate.yearly=[];const r=reviewFeixingTalent(buildFeixingGraph(c));assert.equal(r.status,'ready');assert.equal(r.natalStatus,'held');assert.equal(r.bodies.length,3);assert.ok(buildZiweiTalentSynthesis(c).evidence.every(e=>e.fact.from!=='生年'));
});
test('坏候选只保留静态选宫来源，改坏原始关系不靠缓存继续路径',()=>{
 const r=buildZiweiTalentSynthesis(null);assert.deepEqual(r.findings.map(f=>[f.id,f.status]),[['source:self:talent:scope','ready'],['source:self:talent:roles','held'],['source:self:talent:integration','held']]);assert.equal(r.evidence.length,1);
 const g=buildFeixingGraph(candidate());g.edges[0].to='伪造宫';assert.equal(reviewFeixingTalent(g).status,'held');assert.deepEqual(reviewFeixingTalent(g).bodies,[]);
});
test('三体选宫只进入自我主题，其他十三主题不借其身份',()=>{
 const c=candidate();for(const t of PROFESSIONAL_TOPICS.filter(t=>t.id!=='self'))assert.ok(buildTopicReading(c,t.id).sourceReview.findings.every(f=>!f.id.startsWith('source:self:talent:')));
});
test('实际跨时辰差异进入独立来源比较，双方联合待核不判一致',async()=>{
 const packet=buildProfessionalChart({...input,time:'08:59',rangeEnd:'1990-06-15T09:01'}),r=await compareZiweiSynthesis(packet,'self','2026-11-30',0,{yieldControl:()=>Promise.resolve()});
 const roles=r.rows.find(r=>r.id==='source:self:talent:roles'),pending=r.rows.find(r=>r.id==='source:self:talent:integration');assert.equal(roles.status,'different');assert.equal(roles.methodId,'zhang-reference');assert.equal(pending.status,'held');assert.equal(pending.hasDifferences,true);assert.ok(pending.knownDifferences.length);assert.ok(pending.values.every(v=>v.available===false));assert.equal(r.rows.find(r=>r.id==='source:self:talent:scope').status,'same');
});
