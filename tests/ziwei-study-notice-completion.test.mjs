import test from 'node:test';
import assert from 'node:assert/strict';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {reviewZiweiQuestionContext} from '../src/ziweiQuestionContext.js';
import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';
const read=(question,criterion)=>interpretZiweiQuestion({question,criterion,referenceDate:'2026-12-02'}),row=r=>r.definitionReview.rows.find(e=>e.id==='exam'),question='2027年6月能实际收到正式录取通知书吗？',context=r=>reviewZiweiQuestionContext({result:r,topicId:'study',date:'2027-06-15'});

test('实际收到录取通知不能被校方计划、承诺或寄发替代，范围入口保持待核',()=>{
 for(const criterion of ['2027年6月学校计划发放正式录取通知书','2027年6月校方承诺收到正式录取通知书','2027年6月正式录取通知书已寄出','2027年6月预计拿到正式录取通知书','2027年6月正式录取名单公示本人姓名']){const r=read(question,criterion);assert.equal(row(r).status,'result-mismatch');assert.match(row(r).reason,/本人收到/);assert.ok(context(r).targets.every(t=>t.disabled));assert.equal(r.criterion,criterion);}
});

test('明确收到、领取或签收的动作可对应，但不自动核实通知或事件真实发生',()=>{
 for(const criterion of ['2027年6月收到正式录取通知书','2027年6月领取正式录取通知书','2027年6月实际签收正式录取通知书','2027年6月学校承诺寄发正式录取通知书，2027年6月实际收到正式录取通知书']){const r=read(question,criterion);assert.equal(row(r).status,'corresponding');const e=reviewZiweiEventEvidence({interpretation:r,synthesis:{status:'ready',findings:[],evidence:[]},topicId:'study',date:'2027-06-15'}).events.find(e=>e.id==='exam');assert.equal(e.outcomeStatus,'unresolved');}
});

test('未收到和计划收到不能因包含收到二字就提升为完成标准',()=>{
 for(const criterion of ['2027年6月尚未收到正式录取通知书','2027年6月没有拿到正式录取通知书','2027年6月计划实际收到正式录取通知书'])assert.equal(row(read(question,criterion)).status,'result-mismatch');
});

test('阶段不符优先保留拟录取与正式录取区别，不拿另一阶段的接收动作补齐',()=>{
 assert.equal(row(read(question,'2027年6月收到拟录取通知书')).status,'stage-mismatch');assert.equal(row(read(question,'2027年6月被录取')).status,'stage-unspecified');assert.equal(row(read('2027年6月能收到拟录取通知书吗？','2027年6月收到拟录取通知书')).status,'corresponding');assert.equal(row(read('2027年6月能收到拟录取通知书吗？','2027年6月计划发放拟录取通知书')).status,'result-mismatch');
 assert.equal(row(read(question,'2027年6月收到拟录取通知书且正式录取通知书已寄出')).status,'result-mismatch');
});

test('仅问正式录取或名单时不强加本人签收要求，标准可按用户所问限定',()=>{
 assert.equal(row(read('2027年6月正式录取名单会有我吗？','2027年6月正式录取名单公布本人姓名')).status,'corresponding');assert.equal(row(read('2027年6月能正式录取吗？','2027年6月收到正式录取通知书')).status,'corresponding');
});

test('多阶段中通知承诺只暂停录取阶段，初试的标准和期限继续保留',()=>{
 const q='2027年3月初试能通过，2027年6月能收到正式录取通知书吗？',r=read(q,'2027年3月初试通过，2027年6月学校承诺寄发正式录取通知书'),c=context(r),pre=c.studyStageContexts.find(s=>s.key==='prelim'),admission=c.studyStageContexts.find(s=>s.key==='admission');assert.equal(pre.status,'bound');assert.equal(pre.context.blocked,false);assert.equal(admission.status,'held');assert.equal(admission.definition.status,'result-mismatch');assert.ok(admission.context.targets.every(t=>t.disabled));
});

test('收到通知仍不代替实际入学，多阶段不会借另一个阶段的已收到通知',()=>{
 assert.equal(row(read('2027年9月能实际入学报到吗？','2027年9月收到正式录取通知书')).status,'result-mismatch');const r=read('2027年5月能收到拟录取通知书，2027年6月能收到正式录取通知书吗？','2027年5月收到拟录取通知书，2027年6月正式录取通知书已寄出');assert.equal(r.studyStageTimes.find(s=>s.key==='provisional-admission').status,'bound');assert.equal(r.studyStageTimes.find(s=>s.key==='admission').status,'held');
});

test('排除的收取动作不充作正向完成条件，原文不改写且没有评分归档',()=>{
 const r=read(question,'2027年6月学校计划寄发正式录取通知书；2028年收到正式录取通知书不算');assert.equal(row(r).status,'result-mismatch');assert.ok(!r.years.includes(2028));assert.ok(r.time.sources[1].excludedText.includes('收到'));assert.equal(r.score,undefined);assert.equal(r.archive,undefined);
});
