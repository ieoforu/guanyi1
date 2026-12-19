import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,buildTopicReading,professionalPeriods,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {buildWangReadingSynthesis} from '../src/ziweiWangReadingSynthesis.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';
import {compareZiweiSynthesis} from '../src/ziweiSynthesisSensitivity.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},date='2027-06-15',q={date,timeIndex:0},id='source:wang:reading:career-authority';
const candidate=extra=>buildProfessionalChart({...input,...extra}).candidates[0],topic=PROFESSIONAL_TOPICS.find(t=>t.id==='career'),finding=r=>r.findings.find(f=>f.id===id);

test('上司入口依第125页明确角色，保留父母四正及软件原位，不改宫名或生成主管结论',()=>{
 const c=candidate(),before=JSON.stringify(c),r=buildWangReadingSynthesis(c,topic),f=finding(r),parent=c.chart.palaces.find(p=>p.name==='父母');assert.equal(f.status,'ready');assert.ok(f.source.pages.includes(125));assert.equal(f.condition.role,'career-authority');assert.equal(f.condition.scope,'natal');assert.equal(f.condition.palaces[0].branchIndex,parent.branchIndex);assert.deepEqual(f.condition.palaces.map(p=>p.branchIndex),[0,4,8,6].map(o=>(parent.branchIndex+o)%12));assert.match(f.text,/具体人事结果保留未决/);assert.match(f.qualification,/亲属题例条件不迁移/);assert.equal(JSON.stringify(c),before);assert.equal(r.score,undefined);
});

test('同一父母原位供家庭背景和上司观察使用，但本条角色不被其他用途污染',()=>{
 const c=candidate(),r=buildWangReadingSynthesis(c,topic),f=finding(r),context=r.findings.find(f=>f.id==='source:wang:reading:context'),parent=c.chart.palaces.find(p=>p.name==='父母'),key='wang:palace:'+parent.branchIndex,a=evidenceForZiweiFinding(r,f).find(e=>e.id===key),b=evidenceForZiweiFinding(r,context).find(e=>e.id===key);assert.deepEqual(a.fact,b.fact);assert.ok(a.roles.every(role=>role.startsWith('事业上司观察')));assert.deepEqual(b.roles,['文献背景观察']);assert.equal(r.evidence.filter(e=>e.id===key).length,1);assert.equal(new Set(r.evidence.map(e=>e.id)).size,r.evidence.length);
});

test('真实空父母宫逐宫参照完整星系，来源星保留原宫而不改作本宫同宫',()=>{
 const c=candidate({date:'1990-06-01',time:'00:30'}),before=JSON.stringify(c),parent=c.chart.palaces.find(p=>p.name==='父母');assert.equal(parent.majorStars.length,0);const r=buildWangReadingSynthesis(c,topic),f=finding(r),borrow=f.checks.find(c=>c.id==='borrowing:'+parent.branchIndex),refs=evidenceForZiweiFinding(r,f);assert.equal(f.status,'ready');assert.equal(f.condition.borrowingComplete,true);assert.match(borrow.text,/参照对宫/);assert.ok(refs.some(e=>e.roles.some(role=>role.includes('父母的空宫对宫参照'))&&e.fact.branchIndex===(parent.branchIndex+6)%12));assert.equal(JSON.stringify(c),before);
});

test('主星清单缺失或空宫参照所需清单不足时，位置已知与完整条件分别保留',()=>{
 const c=candidate();c.chart.palaces.find(p=>p.majorStars.length).majorStars.pop();let r=buildWangReadingSynthesis(c,topic),f=finding(r);assert.equal(f.status,'held');assert.equal(f.condition.majorInventoryComplete,false);assert.ok(f.refs.length);assert.match(f.text,/不能把未列清单当作已核空宫/);
 const a=candidate();a.chart.palaces[0].adjectiveStars=undefined;r=buildWangReadingSynthesis(a,topic);f=finding(r);assert.equal(f.status,'held');assert.equal(f.condition.borrowingComplete,false);assert.ok(f.checks.some(c=>c.id==='borrowing-held'));
});

test('角色只接入事业，本命观察不随查询日期改写，也不由旧运限补出上司事件',()=>{
 const c=candidate(),a=buildWangReadingSynthesis(c,topic,professionalPeriods(c,'2026-06-15'),q),b=buildWangReadingSynthesis(c,topic,professionalPeriods(c,date),q);assert.equal(finding(a).status,'ready');assert.deepEqual(finding(a),finding(b));for(const t of PROFESSIONAL_TOPICS.filter(t=>t.id!=='career'))assert.equal(finding(buildWangReadingSynthesis(c,t)),undefined);
});

test('事业事件论证和候选敏感性归入主题步骤，原位可核对仍不确定晋升或他人动机',async()=>{
 const c=candidate(),h=professionalPeriods(c,date),r=synthesizeZiweiTopic(buildTopicReading(c,'career',h,q),analyzeZiweiLayers(c,'career',h,fixtureLayerQuery(h))),i=interpretZiweiQuestion({question:'2027年能正式晋升吗？',criterion:'2027年正式职级提升',referenceDate:'2026-12-02'}),event=reviewZiweiEventEvidence({interpretation:i,synthesis:r,topicId:'career',date}).events[0];assert.ok(event.argument.steps.find(s=>s.id==='theme').entries.some(e=>e.id===id));assert.ok(!event.argument.steps.find(s=>s.id==='background').entries.some(e=>e.id===id));assert.equal(event.outcomeStatus,'unresolved');
 const packet=buildProfessionalChart({...input,time:'08:59',rangeEnd:'1990-06-15T09:01'}),comparison=await compareZiweiSynthesis(packet,'career',date,0,{yieldControl:()=>Promise.resolve()});assert.ok(comparison.argumentSteps.find(s=>s.id==='theme').rowIds.includes(id));assert.equal(comparison.rows.find(r=>r.id===id).methodId,'wang-reference');
});
