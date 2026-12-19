import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods,buildTopicReading} from '../src/ziweiProfessional.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';
const date='2027-06-15',input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'};
const interpret=(question,criterion)=>interpretZiweiQuestion({question,criterion,referenceDate:'2026-12-02'});
const synth=(topicId,extra={},currentDate=date)=>{const c=buildProfessionalChart({...input,...extra}).candidates[0],h=professionalPeriods(c,currentDate);return synthesizeZiweiTopic(buildTopicReading(c,topicId,h,{date:currentDate,timeIndex:0}),analyzeZiweiLayers(c,topicId,h,fixtureLayerQuery(h)));};
const review=(topicId,q,c,s=synth(topicId),currentDate=date)=>reviewZiweiEventEvidence({interpretation:interpret(q,c),synthesis:s,topicId,date:currentDate});
const theme=a=>a.steps.find(s=>s.id==='theme');
const fixtures=[
 ['career','raise','2027年能加薪吗？','2027年基本工资正式提高','source:career:'],
 ['romance','relationship','2027年能脱单吗？','2027年双方确认恋爱关系','source:romance:'],
 ['marriage','marry','2027年能结婚登记吗？','2027年完成婚姻登记','source:romance:'],
 ['study','exam','2027年考研初试能过线吗？','2027年初试过线','source:study:'],
 ['move','move','2027年能长期迁居海外吗？','2027年实际长期迁居海外','source:move:'],
 ['home','home','2027年能买房吗？','2027年正式签署购房合同','source:home:'],
 ['money','payment','2027年欠款能收回吗？','2027年约定全额欠款实际到账','source:money:'],
 ['business','partnership','2027年能建立合伙吗？','2027年签署合伙协议并完成实缴出资','source:business:'],
 ['family','family-care','2027年能开始承担照护责任吗？','2027年实际承担照护责任','source:family:'],
 ['health','family-care','2027年能开始承担照护责任吗？','2027年实际承担照护责任',null],
 ['dispute','payment','2027年欠款能收回吗？','2027年约定全额欠款实际到账',null],
];

test('十一类事件主题采用自有条件，通用论证流程不改变条文来源与适用范围',()=>{
 for(const [topicId,eventId,q,c,prefix] of fixtures){const s=synth(topicId),before=JSON.stringify(s),r=review(topicId,q,c,s),e=r.events.find(e=>e.id===eventId);assert.ok(e,topicId);const a=e.argument;assert.equal(a.status,'ready',topicId);assert.equal(a.topicId,topicId);assert.equal(a.outcomeStatus,'unresolved');assert.deepEqual(a.steps.map(s=>s.id),['background','theme','time']);
  assert.equal(a.sourceCoverage,prefix?'limited-conditions':'shared-only');if(prefix)assert.ok(theme(a).entries.some(e=>e.id.startsWith(prefix)),topicId);else assert.equal(a.applicationStatus,'held');
  for(const entry of a.steps.flatMap(s=>s.entries)){const original=r.methods.flatMap(m=>m.findings).find(f=>f.id===entry.id);assert.equal(entry.reading,original.text);assert.equal(entry.qualification,original.qualification);assert.deepEqual(entry.facts,original.evidence);}
  assert.equal(JSON.stringify(s),before);assert.equal(a.score,undefined);assert.equal(a.archive,undefined);assert.equal(a.probability,undefined);
 }
});

test('恋爱与婚姻使用关系条目，切换主题不虚构双方意愿或完整婚姻方法',()=>{
 const romance=review('romance',fixtures[1][2],fixtures[1][3]).events[0].argument,marriage=review('marriage',fixtures[2][2],fixtures[2][3]).events[0].argument;
 assert.match(theme(romance).boundary,/双方意愿/);assert.match(theme(marriage).boundary,/没有因切到婚姻主题就新增完整/);assert.ok(romance.alternatives.some(a=>a.label==='单方好感'));assert.ok(marriage.alternatives.some(a=>a.label==='婚姻登记'));assert.ok(theme(romance).entries.every(e=>!e.id.startsWith('source:career:')));
});

test('照护责任问法进入家庭事件，计划与实际执行仍分开，已发生说明仅为背景',()=>{
 const q=fixtures[8][2],good=interpret(q,'2027年实际承担照护责任'),bad=interpret(q,'2027年确定照护安排');assert.deepEqual(good.requestedEvents.map(e=>e.id),['family-care']);assert.equal(good.definitionReview.rows[0].status,'corresponding');assert.equal(bad.definitionReview.rows[0].status,'stage-mismatch');
 const known=interpret('已经开始承担照护责任，2027年能持续照护吗？','2027年持续实际照护');assert.equal(known.knownEvents[0].status,'reported-occurred');assert.deepEqual(known.requestedEvents.map(e=>e.id),['family-care']);
 assert.deepEqual(interpret('2027年照护能让疾病痊愈吗？','').requestedEvents,[]);
});

test('家道背景、通用身心盘面与纠纷盘面不会互相升级成专属事件规则',()=>{
 for(const index of [8,9,10]){const [topicId,,q,c]=fixtures[index],a=review(topicId,q,c).events[0].argument;if(topicId==='family')assert.match(theme(a).boundary,/家道背景条文/);else {assert.match(a.retained,/专属主题条件尚未接入/);assert.equal(a.sourceCoverage,'shared-only');assert.ok(theme(a).entries.every(e=>!/^source:(?:career|family|money):/.test(e.id)));}assert.equal(a.outcomeStatus,'unresolved');}
});

test('原文附加前提继续停在本条，财产性格前提与合伙禄忌条件不因通用展示变成通过',()=>{
 const money=review('money',fixtures[6][2],fixtures[6][3]).events[0].argument,m=theme(money).entries.find(e=>e.id==='source:money:temperament');assert.equal(m.status,'held');assert.ok(m.pending.some(p=>p.id==='temperament-method'));
 const s=synth('business',{date:'1981-06-15',time:'22:30'}),business=review('business',fixtures[7][2],fixtures[7][3],s).events[0].argument,b=theme(business).entries.find(e=>e.id==='source:business:child-power-life');assert.equal(b.referenceStatus,'ready');assert.equal(b.status,'held');assert.ok(b.pending.some(p=>p.id==='lu-strength'));assert.ok(b.pending.some(p=>p.id==='ji-countercondition'));
});

test('错主题事件不借当前论证，外来事业条目也不会混进学业主题步骤',()=>{
 const r=review('romance','2027年能正式晋升并确认恋爱关系吗？','2027年正式职级提升，并由双方确认恋爱关系');assert.equal(r.events.find(e=>e.id==='promotion').argument.status,'not-applicable');assert.equal(r.events.find(e=>e.id==='relationship').argument.topicId,'romance');
 const s=synth('study'),foreign=synth('career').findings.find(f=>f.id==='source:career:power');s.findings.push({...foreign,refs:[],referenceRoles:{}});const a=review('study',fixtures[3][2],fixtures[3][3],s).events[0].argument;assert.ok(theme(a).entries.every(e=>!e.id.startsWith('source:career:')));assert.ok(theme(a).entries.some(e=>e.id==='source:wang:study:interaction'));
});

test('学业各阶段的标准与期限保留独立状态，通用论证仍只使用当前日期的作者条目',()=>{
 const currentDate='2027-03-01',s=synth('study',{},currentDate),r=review('study','2027年3月初试能通过，2027年6月能收到正式录取通知书吗？','2027年3月初试通过，2027年6月学校承诺寄发正式录取通知书',s,currentDate),e=r.events[0];assert.equal(e.studyStageContexts.find(s=>s.id==='exam:prelim').status,'bound');assert.equal(e.studyStageContexts.find(s=>s.id==='exam:admission').status,'held');assert.equal(e.argument.applicationStatus,'held');assert.equal(e.argument.outcomeStatus,'unresolved');assert.ok(e.studyStageContexts.every(s=>s.outcomeStatus==='unresolved'));
});
