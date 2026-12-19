import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods,buildTopicReading} from '../src/ziweiProfessional.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';
const date='2027-06-15',input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'};
const synth=(topic='career',extra={})=>{const c=buildProfessionalChart({...input,...extra}).candidates[0],h=professionalPeriods(c,date);return synthesizeZiweiTopic(buildTopicReading(c,topic,h,{date,timeIndex:0}),analyzeZiweiLayers(c,topic,h,fixtureLayerQuery(h)));};
const question=(text='2027年能正式晋升吗？',criterion='2027年正式职级提升，仅加薪或代理职责不算',realContext='')=>interpretZiweiQuestion({question:text,criterion,referenceDate:'2026-12-02',realContext});
const review=(s=synth(),i=question(),topicId='career',currentDate=date)=>reviewZiweiEventEvidence({interpretation:i,synthesis:s,topicId,date:currentDate});
const arg=r=>r.events.find(e=>e.id==='promotion').argument,entries=a=>a.steps.flatMap(s=>s.entries);

test('全盘、事业及时间分别进入论证链，事实条件和有限阅读可回到同一条目',()=>{
 const s=synth(),before=JSON.stringify(s),r=review(s),a=arg(r);
 assert.equal(a.status,'ready');assert.equal(a.applicationStatus,'limited');assert.deepEqual(a.steps.map(x=>x.id),['background','theme','time']);
 const f=entries(a).find(e=>e.id==='source:career:power'),original=r.methods.flatMap(m=>m.findings).find(e=>e.id===f.id);
 assert.deepEqual(f.facts,original.evidence);assert.deepEqual(f.condition,original.condition);assert.equal(f.reading,original.text);assert.equal(f.qualification,original.qualification);assert.equal(f.methodId,'zhang-reference');
 assert.ok(a.steps[0].entries.every(e=>e.methodId==='wang-reference'));assert.ok(a.steps[1].entries.some(e=>e.id==='anchor'));assert.ok(a.steps[2].entries.some(e=>e.id==='layer:yearly'));
 assert.equal(a.outcomeStatus,'unresolved');assert.match(a.conclusion,/结果仍保留未决/);assert.match(a.timingNote,/流日、流时/);assert.equal(JSON.stringify(s),before);
});

test('必要前提待核与原位引用可核对分开，不把条目ready直接升级成完整条件',()=>{
 const s=synth(),f=s.findings.find(f=>f.id==='source:career:lu');f.condition.requirements=[{id:'example-prerequisite',status:'held',text:'示例待核前提'}];const r=review(s),entry=entries(arg(r)).find(e=>e.id===f.id);
 assert.equal(entry.referenceStatus,'ready');assert.equal(entry.status,'held');assert.deepEqual(entry.pending,[{id:'example-prerequisite',status:'held',text:'示例待核前提'}]);assert.ok(entry.facts.length);assert.match(arg(r).retained,/尚缺前提/);
});

test('某一事业规则缺引用只暂停该条论证，不能借另一条权科或其他来源补齐',()=>{
 const s=synth(),f=s.findings.find(f=>f.id==='source:career:power');f.refs.push('missing-power');f.referenceRoles['missing-power']=['事业权条件'];const r=review(s),a=arg(r);
 const power=entries(a).find(e=>e.id===f.id),lu=entries(a).find(e=>e.id==='source:career:lu');assert.equal(power.status,'held');assert.deepEqual(power.missingRefs,['missing-power']);assert.equal(lu.status,'limited');assert.ok(power.facts.every(f=>f.id!=='missing-power'));assert.equal(a.outcomeStatus,'unresolved');
});

test('辅助与制约共用原位时不抵消，制约不升级为相反事件或失败判断',()=>{
 const a=arg(review(synth('career',{date:'1989-06-15'}))),rows=a.restrictions.facts.filter(f=>f.fact.star==='文曲');assert.equal(rows.length,1);assert.ok(rows[0].roles.includes('制约或牵挂'));assert.match(a.restrictions.boundary,/不自动等于晋升失败/);assert.match(a.restrictions.boundary,/不按数量抵消/);assert.equal(a.outcomeStatus,'unresolved');
});

test('当前日越出观察期时不据当前运限回答目标年，结构事实继续保留',()=>{
 const r=review(synth(),question(),'career','2028-06-15'),a=arg(r);assert.equal(a.applicationStatus,'held');assert.ok(a.contextBlockers.some(b=>/不在所问年份/.test(b)));assert.ok(entries(a).some(e=>e.facts.length));assert.match(a.retained,/暂不充作目标期限/);assert.equal(a.outcomeStatus,'unresolved');
});

test('竞争解释是尚未排除的现实结果，不因用户排除标准或事业权就声称已排除',()=>{
 const a=arg(review());assert.ok(a.alternatives.some(a=>a.label==='代理职责'));assert.ok(a.alternatives.some(a=>a.label==='平级调岗'));assert.ok(a.alternatives.every(a=>a.status==='not-excluded'));assert.equal(a.score,undefined);assert.equal(a.archive,undefined);assert.equal(a.probability,undefined);
});

test('复合提问不把事业论证移交恋爱或考试，现实绩效信息不倒灌盘面',()=>{
 const i=question('2027年能正式晋升并确认恋爱关系吗？','2027年正式职级提升，并由双方确认恋爱关系','绩效获经理认可'),r=review(synth(),i),a=arg(r);assert.equal(a.status,'ready');assert.equal(r.events.find(e=>e.id==='relationship').argument.status,'not-applicable');assert.ok(!JSON.stringify(a).includes('绩效获经理认可'));
 const study=review(synth('study'),question('2027年初试能过线吗？','2027年初试过线'),'study');assert.equal(study.events[0].argument.status,'ready');assert.equal(study.events[0].argument.topicId,'study');assert.ok(entries(study.events[0].argument).every(e=>!e.id.startsWith('source:career:')));
});
