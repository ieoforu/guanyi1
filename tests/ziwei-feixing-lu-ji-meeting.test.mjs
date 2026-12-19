import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,buildTopicReading,PROFESSIONAL_TOPICS,professionalPeriods} from '../src/ziweiProfessional.js';
import {buildFeixingGraph} from '../src/ziweiFeixing.js';
import {reviewFeixingLuJiMeeting,buildFeixingLuJiMeetingSynthesis} from '../src/ziweiFeixingLuJiMeeting.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
import {compareZiweiSynthesis} from '../src/ziweiSynthesisSensitivity.js';
const input={date:'1990-06-15',time:'14:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},c=extra=>buildProfessionalChart({...input,...extra}).candidates[0],graph=()=>buildFeixingGraph(c());
test('实际教学盘按不同宫干、同宫同曜核交会，两条来源身份各自保留',()=>{
 const g=graph(),before=JSON.stringify(g),r=reviewFeixingLuJiMeeting(g);assert.equal(r.status,'ready');assert.equal(r.checkedEdges.length,24);assert.equal(new Set(r.checkedEdges.map(e=>e.id)).size,24);
 const m=r.matches.find(m=>m.lu.from==='田宅'&&m.ji.from==='财帛');assert.equal(m.star,'贪狼');assert.equal(m.landing,'兄弟');for(const x of r.matches){assert.notEqual(x.lu.fromBranchIndex,x.ji.fromBranchIndex);assert.equal(x.lu.kind,'禄');assert.equal(x.ji.kind,'忌');assert.equal(x.lu.star,x.ji.star);assert.equal(x.lu.toBranchIndex,x.ji.toBranchIndex);assert.ok(g.edges.includes(x.lu)&&g.edges.includes(x.ji));}assert.equal(new Set(r.matches.map(m=>m.id)).size,r.matches.length);assert.equal(JSON.stringify(g),before);
});
test('同宫异曜单列，不把对宫、运输缓存或生年加作另一宫干来源',()=>{
 const g=graph(),r=reviewFeixingLuJiMeeting(g);assert.ok(r.samePalaceOtherStars.length);assert.ok(r.samePalaceOtherStars.every(m=>m.lu.toBranchIndex===m.ji.toBranchIndex&&m.lu.star!==m.ji.star));assert.ok(r.matches.every(m=>!m.lu.id.startsWith('birth')&&!m.ji.id.startsWith('birth')));g.transports=[{...g.edges[0],kind:'忌',star:'伪造星'}];g.meetings=[{fake:true}];assert.deepEqual(reviewFeixingLuJiMeeting(g),r);assert.equal(r.natalScope,'not-applied');assert.equal(r.transportScope,'not-applied');
});
test('自化出口与本命我他分类分别保留，不由主题体宫重命名或输出得失',()=>{
 const r=reviewFeixingLuJiMeeting(graph()),m=r.matches.find(m=>m.lu.from==='迁移'&&m.ji.from==='命宫');assert.ok(m.ji.self);assert.deepEqual(m.selfExits,[m.ji.id]);assert.equal(m.groups.luFrom.group,'other');assert.equal(m.groups.jiFrom.group,'self');assert.equal(m.groups.landing.group,'self');assert.ok(r.classificationSource.url.endsWith('hot_243371.html'));assert.match(r.boundary,/不相加成强度/);assert.equal(r.score,undefined);assert.equal(m.gain,undefined);
});
test('观察入口只筛相关直接来源或落点，非法范围和坏图暂停',()=>{
 const g=graph(),r=reviewFeixingLuJiMeeting(g,{palaces:['田宅']});assert.ok(r.matches.length);assert.ok(r.matches.every(m=>[m.lu.from,m.ji.from,m.landing].includes('田宅')));for(const palaces of [[],['未知'],['田宅','田宅']])assert.equal(reviewFeixingLuJiMeeting(g,{palaces}).status,'held');for(const change of [g=>g.edges.pop(),g=>g.edges[0].star='伪造星',g=>g.edges[0].toBranchIndex=99]){const g=graph();change(g);assert.equal(reviewFeixingLuJiMeeting(g).status,'held');}assert.equal(reviewFeixingLuJiMeeting(null).status,'held');
});
test('宫干核对不依赖生年完整，不让软件四化表改变独立网页结果',()=>{
 const g=graph(),r=reviewFeixingLuJiMeeting(g);g.natal=[];assert.deepEqual(reviewFeixingLuJiMeeting(g),r);assert.deepEqual(buildFeixingLuJiMeetingSynthesis(c(),PROFESSIONAL_TOPICS[0]),buildFeixingLuJiMeetingSynthesis(c({transformationTable:'transcription'}),PROFESSIONAL_TOPICS[0]));
});
test('十四主题接入通用位置而非专属事件判断，角色与两类出处分别追溯',()=>{
 const a=c(),h=professionalPeriods(a,'2026-11-30');for(const t of PROFESSIONAL_TOPICS){const r=synthesizeZiweiTopic(buildTopicReading(a,t.id,h),analyzeZiweiLayers(a,t.id,h,fixtureLayerQuery(h))),f=r.findings.find(f=>f.id==='source:feixing:relation:lu-ji'),es=evidenceForZiweiFinding(r,f);assert.equal(f.status,'ready');assert.equal(f.coverageKind,'method-common');assert.ok(r.methods.find(m=>m.id==='zhang-reference').findingIds.includes(f.id));assert.ok(es.length);assert.ok(es.every(e=>e.fact&&e.roles.length));assert.ok(es.filter(e=>e.fact.scope==='feixing-natal-palace-group').every(e=>e.source.url.endsWith('hot_243371.html')));assert.ok(es.filter(e=>e.fact.scope==='feixing-lu-ji-meeting').every(e=>e.source.url.endsWith('hot_117577.html')));assert.equal(new Set(r.evidence.map(e=>e.id)).size,r.evidence.length);}
});
test('实际跨时辰交会与我他落点差异进入来源独立的候选比较',async()=>{
 const p=buildProfessionalChart({...input,time:'08:59',rangeEnd:'1990-06-15T09:01'}),r=await compareZiweiSynthesis(p,'career','2026-11-30',0,{yieldControl:()=>Promise.resolve()}),row=r.rows.find(r=>r.id==='source:feixing:relation:lu-ji');assert.equal(row.status,'different');assert.equal(row.methodId,'zhang-reference');
});
