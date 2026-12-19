import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,buildTopicReading,professionalPeriods,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {buildFeixingGraph} from '../src/ziweiFeixing.js';
import {resolveFeixingRoleProfile,matchFeixingRoleProfile} from '../src/ziweiFeixingProfiles.js';
import {reviewFeixingProfileLu} from '../src/ziweiFeixingProfileLu.js';
import {buildZiweiFamilySynthesis,ZIWEI_FAMILY_SOURCE_BOUNDARY} from '../src/ziweiFamilySynthesis.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {compareZiweiSynthesis} from '../src/ziweiSynthesisSensitivity.js';
const input={date:'1990-06-15',time:'14:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'};
const candidate=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
const read=a=>{const h=professionalPeriods(a,'2026-11-30');return synthesizeZiweiTopic(buildTopicReading(a,'family',h),analyzeZiweiLayers(a,'family',h,fixtureLayerQuery(h)));};

test('家道正文、壬年例题与置产分别保留出处及选宫，不借后天财产扩桥',()=>{
 const g=buildFeixingGraph(candidate()),p=resolveFeixingRoleProfile(g,'family-background'),example=resolveFeixingRoleProfile(g,'family'),property=resolveFeixingRoleProfile(g,'property');
 assert.equal(p.status,'ready');assert.equal(p.profile.body,'田宅');assert.deepEqual(p.profile.uses,['命宫','福德','迁移']);assert.deepEqual(p.profile.bridges,['疾厄','夫妻','兄弟','父母']);assert.deepEqual(p.optionalPalaces,[]);
 assert.match(p.profile.source.url,/hot_119161/);assert.match(p.profile.source.locator,/第一项/);assert.match(example.profile.source.url,/hot_195757/);assert.deepEqual(property.profile.uses,['兄弟','财帛']);
 assert.ok(matchFeixingRoleProfile(g,p.bodyIndex,p.useIndices,'family-background'));assert.equal(matchFeixingRoleProfile(g,p.bodyIndex,[...p.useIndices,p.bridgePalaces[0].index],'family-background'),null);assert.equal(reviewFeixingProfileLu(g,'family').status,'held');
});

test('家道论禄只接八宫来源，范围外禄不转为主用宫或搭桥',()=>{
 const g=buildFeixingGraph(candidate()),before=JSON.stringify(g),r=reviewFeixingProfileLu(g,'family-background');
 assert.equal(r.status,'ready');assert.deepEqual(r.allowedFrom,['田宅','命宫','福德','迁移','疾厄','夫妻','兄弟','父母']);assert.equal(r.palaces.length,8);assert.deepEqual(r.paths.filter(p=>p.role!=='生年另核').map(p=>p.from),['田宅','命宫','福德','迁移']);
 for(const p of r.paths){for(const e of p.trace.origins)assert.ok(e.from==='生年'||r.allowedFrom.includes(e.from));for(const s of p.trace.steps){assert.ok(s.donors.every(d=>r.allowedFrom.includes(d.edge.from)||d.edge.from==='生年'));assert.ok(s.outsideLu.every(e=>!r.allowedFrom.includes(e.from)));}}
 assert.equal(JSON.stringify(g),before);assert.equal(r.score,undefined);
});

test('家道十一项逐条带自己的依据角色，三项专属范围不冒充完整亲子判法',()=>{
 const a=candidate(),before=JSON.stringify(a),out=buildZiweiFamilySynthesis(a),r=read(a),own=r.findings.filter(f=>f.id.startsWith('source:family:'));
 assert.equal(out.findings.length,11);assert.equal(own.length,11);assert.deepEqual(own.filter(f=>f.coverageKind==='topic-specific').map(f=>f.id),['source:family:scope','source:family:roles','source:family:profile-lu']);
 for(const f of own){assert.equal(f.status,'ready');assert.ok(f.qualification.includes(ZIWEI_FAMILY_SOURCE_BOUNDARY));assert.ok(f.source.url);assert.ok(f.refs.length);assert.ok(evidenceForZiweiFinding(r,f).every(e=>e.fact&&e.roles.length));}
 assert.equal(new Set(r.evidence.map(e=>e.id)).size,r.evidence.length);assert.equal(JSON.stringify(a),before);assert.match(own[0].text,/不从单人盘认定父母或子女性格/);assert.match(own[0].text,/实际照护责任/);
});

test('忌的主用宫不因论禄搭桥扩张，综合选宫保留独立角色',()=>{
 const r=buildZiweiFamilySynthesis(candidate()),roles=r.findings.find(f=>f.id==='source:family:roles'),lu=r.findings.find(f=>f.id==='source:family:profile-lu');
 assert.deepEqual(roles.condition.uses,['命宫','福德','迁移']);assert.deepEqual(roles.condition.bridges,['疾厄','夫妻','兄弟','父母']);assert.deepEqual(lu.condition.paths.filter(p=>p.role==='用宫').map(p=>p.from),['命宫','福德','迁移']);
 assert.ok(r.findings.filter(f=>f.id.includes(':ji-contact:')).every(f=>f.qualification.includes('未将论禄搭桥宫自动纳入')));assert.ok(roles.condition.palaces.filter(p=>roles.condition.bridges.includes(p.name)).every(p=>p.roles.includes('论禄搭桥')&&!p.roles.includes('用宫')));
});

test('独立网页表不随软件四化表切换，缺生年时只保留已知家道位置',()=>{
 const a=candidate(),b=candidate({transformationTable:'transcription'});assert.deepEqual(buildZiweiFamilySynthesis(a),buildZiweiFamilySynthesis(b));
 a.chart.rawDates.chineseDate.yearly=[];const r=buildZiweiFamilySynthesis(a);assert.equal(r.findings.find(f=>f.id==='source:family:scope').status,'ready');assert.equal(r.findings.find(f=>f.id==='source:family:roles').status,'ready');assert.equal(r.findings.find(f=>f.id==='source:family:profile-lu').status,'held');assert.ok(r.evidence.every(e=>e.fact.from!=='生年'));
});

test('不完整候选只保留静态范围，实际家道宫位暂停',()=>{
 const r=buildZiweiFamilySynthesis(null);assert.deepEqual(r.findings.map(f=>[f.id,f.status]),[['source:family:scope','ready'],['source:family:roles','held']]);assert.equal(r.evidence.length,1);assert.equal(r.evidence[0].fact.scope,'feixing-family-reading-scope');
});

test('家道专属条目不进入其余十三主题',()=>{
 const a=candidate();for(const t of PROFESSIONAL_TOPICS.filter(t=>t.id!=='family'))assert.ok(buildTopicReading(a,t.id).sourceReview.findings.every(f=>!f.id.startsWith('source:family:')));
});

test('跨时辰候选分别比较家道禄与选宫差异，保留来源身份',async()=>{
 const p=buildProfessionalChart({...input,time:'08:59',rangeEnd:'1990-06-15T09:01'}),r=await compareZiweiSynthesis(p,'family','2026-11-30',0,{yieldControl:()=>Promise.resolve()});
 for(const id of ['source:family:roles','source:family:profile-lu']){const row=r.rows.find(r=>r.id===id);assert.equal(row.status,'different');assert.equal(row.methodId,'zhang-reference');}assert.equal(r.rows.find(r=>r.id==='source:family:scope').status,'same');
});
