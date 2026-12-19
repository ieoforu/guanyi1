import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {reviewZiweiQuestionContext} from '../src/ziweiQuestionContext.js';
import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';
import {buildProfessionalChart,buildTopicReading,professionalPeriods} from '../src/ziweiProfessional.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
const read=(question,criterion='',extra={})=>interpretZiweiQuestion({question,criterion,referenceDate:'2026-11-30',...extra}),ids=r=>r.requestedEvents.map(e=>e.id),row=(r,id)=>r.definitionReview.rows.find(r=>r.id===id);

test('家庭联系、完成沟通与双方约定分别核对，不能用一个阶段替另一个',()=>{
 for(const [q,c] of [['2027年能和父母恢复联系吗？','2027年完成家庭沟通'],['2027年亲子沟通能完成吗？','2027年达成亲子约定'],['2027年能达成亲子约定吗？','2027年恢复联系']]){
  const r=read(q,c);assert.deepEqual(ids(r),['family-communication']);assert.equal(row(r,'family-communication').status,'stage-mismatch');
 }
 const yes=read('2027年能完成亲子沟通并达成约定吗？','2027年完成亲子沟通并达成亲子约定');assert.equal(row(yes,'family-communication').status,'corresponding');
 const vague=read('2027年亲子沟通能完成吗？','2027年亲子关系改善');assert.equal(row(vague,'family-communication').status,'stage-unspecified');
});

test('照护分工、开始执行与约定期间落实分别核对，不回答健康结果',()=>{
 for(const [q,c] of [['2027年家庭照护能开始吗？','2027年确定照护安排'],['2027年能按约定执行照护吗？','2027年开始家庭照护']])assert.equal(row(read(q,c),'family-care').status,'stage-mismatch');
 const yes=read('2027年能按约定执行照护吗？','2027年按约定执行照护');assert.equal(row(yes,'family-care').status,'corresponding');assert.match(yes.requestedEvents[0].separate,/不判断健康/);
 const plan=read('2027年照护安排能确定吗？','2027年确定照护分工');assert.equal(row(plan,'family-care').status,'corresponding');
 assert.deepEqual(ids(read('2027年孩子的病会好吗？')),[]);
});

test('家庭资助与应收款分流，承诺、部分与全额不替实际完成',()=>{
 for(const [q,c] of [['2027年父母资助款全额到账吗？','2027年父母资助款部分到账'],['2027年父母资助款能实际到账吗？','2027年父母承诺资助']]){
  const r=read(q,c);assert.deepEqual(ids(r),['family-support']);assert.equal(row(r,'family-support').status,'result-mismatch');
 }
 const yes=read('2027年家庭资助款能全额到账吗？','2027年家庭资助款分批全额实际到账');assert.equal(row(yes,'family-support').status,'corresponding');
 const both=read('2027年父母资助款到账，客户工程款能回款吗？','2027年父母资助款实际到账，客户工程款全额回款');assert.ok(ids(both).includes('family-support'));assert.ok(ids(both).includes('payment'));
 assert.deepEqual(ids(read('2027年客户货款能到账吗？')),['payment']);
 assert.deepEqual(ids(read('2027年父母资助协议能达成约定吗？')),['family-support']);
 assert.deepEqual(ids(read('2027年能与父母沟通并确认家庭资助安排吗？')),['family-communication','family-support']);
});

test('已沟通、已开始照护及已收到资助只是用户背景，否定假设和安排不升级',()=>{
 for(const q of ['已经完成亲子沟通','已经开始家庭照护','已经收到父母资助款']){const r=read(q+'，2027年能达成亲子约定吗？','2027年达成亲子约定');assert.equal(r.knownEvents.length,1);assert.equal(r.knownEvents[0].status,'reported-occurred');assert.deepEqual(ids(r),['family-communication']);assert.deepEqual(r.years,[2027]);}
 for(const q of ['如果已经开始家庭照护','尚未完成亲子沟通','可能已经收到父母资助款'])assert.equal(read(q).knownEvents.length,0);
 assert.equal(read('已经安排家庭照护，后续如何？').knownEvents[0].status,'reported-planned');
});

test('家庭动机、现实选择和排盘复查不沿用事件标准',()=>{
 const mind=read('父母心里是否讨厌我？','2027年完成家庭沟通');assert.equal(mind.isMind,true);assert.equal(mind.criterionActive,false);assert.match(mind.answer,/亲属等他人的真实想法/);
 const decision=read('2027年要不要共同照护父母？','2027年开始家庭照护');assert.equal(decision.realDecision,true);assert.equal(decision.criterionActive,false);
 assert.equal(read('家庭照护的排盘为什么不同？','2027年开始家庭照护',{task:'review'}).criterionActive,false);
});

test('家庭问题阶段不符时暂停日期跳转，修正后仍不认定实际事件',()=>{
 const bad=read('2027年家庭照护能开始吗？','2027年确定照护安排'),a=reviewZiweiQuestionContext({result:bad,topicId:'career',date:'2026-11-30'});
 assert.equal(a.blocked,true);assert.ok(a.targets.every(t=>t.disabled));assert.deepEqual(a.suggestedTopics.map(t=>t.id),['family','health']);
 const good=read('2027年家庭照护能开始吗？','2027年开始家庭照护'),b=reviewZiweiQuestionContext({result:good,topicId:'family',date:'2026-11-30'});assert.equal(b.blocked,false);assert.ok(b.targets.every(t=>!t.disabled));assert.match(good.answer,/尚不足以单独确认/);
});

test('家道条件可追溯也不排除现实家庭事件的其他结果，错主题不借依据',()=>{
 const c=buildProfessionalChart({date:'1990-06-15',time:'14:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'}).candidates[0],h=professionalPeriods(c,'2027-06-15');
 const synthesis=synthesizeZiweiTopic(buildTopicReading(c,'family',h,{date:'2027-06-15',timeIndex:0}),analyzeZiweiLayers(c,'family',h,fixtureLayerQuery(h)));
 const interpretation=read('2027年家庭照护能开始吗？','2027年开始家庭照护'),r=reviewZiweiEventEvidence({interpretation,synthesis,topicId:'family',date:'2027-06-15'});
 assert.equal(r.events[0].definitionStatus,'corresponding');assert.equal(r.events[0].outcomeStatus,'unresolved');assert.ok(r.events[0].alternatives.includes('分工或计划'));assert.ok(r.methods.find(m=>m.id==='zhang-reference').findings.some(f=>f.id==='source:family:roles'));assert.equal(r.score,undefined);
 const wrong=reviewZiweiEventEvidence({interpretation,synthesis,topicId:'career',date:'2027-06-15'});assert.equal(wrong.events[0].topicStatus,'mismatch');assert.deepEqual(wrong.events[0].methodIds,[]);
});
