import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,buildTopicReading,professionalPeriods,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {buildFeixingGraph} from '../src/ziweiFeixing.js';
import {resolveFeixingRoleProfile} from '../src/ziweiFeixingProfiles.js';
import {reviewFeixingProfileLu} from '../src/ziweiFeixingProfileLu.js';
import {buildZiweiMoneySynthesis,ZIWEI_MONEY_SOURCE_BOUNDARY} from '../src/ziweiMoneySynthesis.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {compareZiweiSynthesis} from '../src/ziweiSynthesisSensitivity.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';
const input={date:'1990-06-15',time:'14:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},candidate=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
const read=(a,date='2026-11-30')=>{const h=professionalPeriods(a,date);return synthesizeZiweiTopic(buildTopicReading(a,'money',h,{date,timeIndex:0}),analyzeZiweiLayers(a,'money',h,fixtureLayerQuery(h)));};

test('后天财产承接家道并只扩三座论禄桥，置产和事业配置继续分开',()=>{
 const g=buildFeixingGraph(candidate()),p=resolveFeixingRoleProfile(g,'earned-wealth'),r=reviewFeixingProfileLu(g,'earned-wealth');
 assert.equal(p.profile.body,'田宅');assert.deepEqual(p.profile.uses,['命宫','福德','迁移']);assert.deepEqual(p.profile.bridges,['疾厄','夫妻','兄弟','父母','财帛','官禄','交友']);assert.equal(r.palaces.length,11);assert.ok(!r.allowedFrom.includes('子女'));assert.deepEqual(p.optionalPalaces,[]);
 assert.match(p.profile.source.locator,/第二项/);assert.match(p.profile.source.locator,/事业对应本盘官禄/);assert.deepEqual(resolveFeixingRoleProfile(g,'family-background').profile.bridges,['疾厄','夫妻','兄弟','父母']);assert.deepEqual(resolveFeixingRoleProfile(g,'property').profile.uses,['兄弟','财帛']);assert.ok(resolveFeixingRoleProfile(g,'career-achievement').profile.bridges.includes('子女'));
 assert.deepEqual(r.paths.filter(p=>p.role==='用宫').map(p=>p.from),['命宫','福德','迁移']);
});

test('真实1988教学盘的财帛天机禄仅在财产范围承接，不借到家道或增加强度',()=>{
 const g=buildFeixingGraph(candidate({date:'1988-06-15',time:'02:00'})),before=JSON.stringify(g),family=reviewFeixingProfileLu(g,'family-background'),wealth=reviewFeixingProfileLu(g,'earned-wealth');
 const extra=wealth.paths[0].trace.steps.flatMap(s=>s.donors).find(d=>d.edge.from==='财帛');assert.ok(extra);assert.equal(extra.edge.star,'天机');assert.equal(extra.edge.to,'交友');assert.ok(family.paths[0].trace.steps.some(s=>s.outsideLu.some(e=>e.id===extra.edge.id)));assert.ok(!family.paths[0].trace.origins.some(e=>e.id===extra.edge.id));
 for(const p of wealth.paths)for(const s of p.trace.steps){assert.ok(s.donors.every(d=>(d.edge.from==='生年'||wealth.allowedFrom.includes(d.edge.from))&&d.edge.star===s.edge.star));assert.ok(s.outsideLu.every(e=>!wealth.allowedFrom.includes(e.from)));}
 assert.equal(JSON.stringify(g),before);assert.equal(wealth.score,undefined);
});

test('十二项财产阅读保留待核性格前提，不因路径可读提升成完整财务判法',()=>{
 const a=candidate(),before=JSON.stringify(a),out=buildZiweiMoneySynthesis(a),r=read(a),own=r.findings.filter(f=>f.id.startsWith('source:money:'));
 assert.equal(out.findings.length,12);assert.deepEqual(own.filter(f=>f.status==='held').map(f=>f.id),['source:money:temperament']);assert.equal(r.methods.find(m=>m.id==='zhang-reference').status,'partial');assert.equal(r.methods.find(m=>m.id==='wang-reference').status,'limited-ready');
 assert.deepEqual(own.filter(f=>f.coverageKind==='topic-specific').map(f=>f.id),['source:money:scope','source:money:roles','source:money:profile-lu','source:money:temperament']);
 for(const f of own){assert.ok(f.qualification.includes(ZIWEI_MONEY_SOURCE_BOUNDARY));const es=evidenceForZiweiFinding(r,f);assert.equal(es.length,f.refs.length);assert.ok(es.every(e=>e.fact&&e.roles.length));}
 const pending=own.find(f=>f.id==='source:money:temperament'),es=evidenceForZiweiFinding(r,pending);assert.deepEqual(es.filter(e=>e.fact.scope==='natal-role-palace-reference').map(e=>e.fact.name),['命宫','福德','疾厄']);assert.ok(es.every(e=>e.roles.every(v=>v.includes('待核'))));assert.ok(pending.condition.requirements.every(p=>p.status==='held'));assert.equal(new Set(r.evidence.map(e=>e.id)).size,r.evidence.length);assert.equal(JSON.stringify(a),before);
});

test('软件四化和浏览日期不覆盖网页财产范围，缺生年仍保留已知位置',()=>{
 const a=candidate(),b=candidate({transformationTable:'transcription'});assert.deepEqual(buildZiweiMoneySynthesis(a),buildZiweiMoneySynthesis(b));assert.deepEqual(read(a).findings.filter(f=>f.id.startsWith('source:money:')),read(a,'2027-01-10').findings.filter(f=>f.id.startsWith('source:money:')));
 a.chart.rawDates.chineseDate.yearly=[];const r=buildZiweiMoneySynthesis(a);assert.equal(r.findings.find(f=>f.id==='source:money:roles').status,'ready');assert.equal(r.findings.find(f=>f.id==='source:money:profile-lu').status,'held');assert.equal(r.findings.find(f=>f.id==='source:money:temperament').status,'held');assert.ok(r.evidence.every(e=>e.fact.from!=='生年'));
});

test('坏候选不补猜财产原位，静态出处与未知条件继续分别显示',()=>{
 const r=buildZiweiMoneySynthesis(null);assert.deepEqual(r.findings.map(f=>[f.id,f.status]),[['source:money:scope','ready'],['source:money:roles','held'],['source:money:temperament','held']]);assert.ok(r.evidence.every(e=>!e.fact.branchIndex));
});

test('财产条目不借到另外十三主题，动态财务六方向保留自身出处',()=>{
 const a=candidate();for(const t of PROFESSIONAL_TOPICS.filter(t=>t.id!=='money'))assert.ok(buildTopicReading(a,t.id).sourceReview.findings.every(f=>!f.id.startsWith('source:money:')));
 const r=read(a);for(const id of ['source:feixing:timing:decadal-body','source:feixing:timing:yearly-body']){const f=r.findings.find(f=>f.id===id);assert.ok(f.source.url.endsWith('hot_243371.html'));assert.equal(f.condition.finance,true);}
});

test('跨时辰财产位置和禄路线可比较，性格前提同样待核也不算一致',async()=>{
 const p=buildProfessionalChart({...input,time:'08:59',rangeEnd:'1990-06-15T09:01'}),r=await compareZiweiSynthesis(p,'money','2026-11-30',0,{yieldControl:()=>Promise.resolve()});
 for(const id of ['source:money:roles','source:money:profile-lu'])assert.equal(r.rows.find(r=>r.id===id).status,'different');const pending=r.rows.find(r=>r.id==='source:money:temperament');assert.equal(pending.status,'held');assert.equal(pending.methodId,'zhang-reference');assert.ok(pending.values.every(v=>v.available===false));assert.ok(pending.knownDifferences.length);
});

test('实际回款的依据展开保留财产附加条件，不用田宅路径代答到账结果',()=>{
 const interpretation=interpretZiweiQuestion({question:'2027年客户货款能到账吗？',criterion:'2027年客户货款实际到账',referenceDate:'2026-11-30'}),r=reviewZiweiEventEvidence({interpretation,synthesis:read(candidate(),'2027-06-15'),topicId:'money',date:'2027-06-15'});
 assert.equal(r.events[0].outcomeStatus,'unresolved');const pending=r.methods.flatMap(m=>m.findings).find(f=>f.id==='source:money:temperament');assert.equal(pending.referenceStatus,'held');assert.ok(pending.pending.some(p=>p.id==='temperament-method'));assert.ok(r.events[0].alternatives.includes('承诺或协议'));
});
