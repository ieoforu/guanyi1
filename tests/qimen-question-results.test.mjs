import {reactive} from './solid-harness.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';

import {castQimen,makeQimenReport} from '../src/qimen.js';
import {feedbackDraft,emptyQuestionResults,changeQuestionOutcome,validateQuestionResults} from '../src/qimenQuestionResults.js';
import {sealQimenRecord,appendQimenFeedback,verifyQimenRecord} from '../src/qimenAudit.js';
import {prepareQimenImport,buildResultMaskedPacket,reviewReadiness} from '../src/qimenValidation.js';
import {qimenMarkdown} from '../src/qimenExport.js';
const at='2026-11-14T15:00:00Z';
const report=()=>makeQimenReport(castQimen('2026-01-15T16:00'),{asker:'逐题结果测试',category:'求职',methodCase:'civil-job-self',purpose:'前瞻观察',questions:'能否取得这份工作？\n何时取得这份工作？\n能否收到书面录用？',deadline:'2026-06-30',success:'实际取得工作'});
const sample=()=>sealQimenRecord({id:'question-results',report:report(),feedback:{result:'未到期',actual:'',actualDate:'',timing:'未核实'}});
function fill(draft){Object.assign(draft,{result:'部分达成',actual:'仅为流程测试',actualDate:'2026-01-16',timing:'期限内'});Object.assign(draft.questionResults.answers[0],{outcome:'达成',observedOn:'2026-01-17',occurredOn:'2026-01-16',timing:'期限内',evidence:'RESULT_SECRET_1'});Object.assign(draft.questionResults.answers[2],{outcome:'尚未发生',observedOn:'2026-01-17',timing:'尚未发生',evidence:'RESULT_SECRET_3'});return draft;}
test('逐题草稿深拷贝，编辑Solid嵌套结果不回写已封存记录，原文原序保留',async()=>{
 const r=reactive(await sample()),before=JSON.stringify(r),draft=reactive(feedbackDraft(r));fill(draft);assert.equal(JSON.stringify(r),before);assert.equal(draft.questionResults.answers[1].outcome,'未记录');assert.equal(validateQuestionResults(draft.questionResults,r.report,at),true);
 assert.equal(r.feedback.questionResults,undefined);
});
test('原题改写、漏题、顺序交换、无说明、未来核实与时间结果矛盾不能提交',()=>{
 const r=report(),valid=fill({questionResults:emptyQuestionResults(r)}).questionResults;
 for(const mutate of [x=>x.answers.reverse(),x=>x.answers.pop(),x=>x.answers[0].question='改题',x=>x.answers[0].evidence='',x=>x.answers[0].observedOn='2027-01-01',x=>x.answers[0].occurredOn='2026-01-18',x=>x.answers[0].timing='超过期限',x=>x.answers[2].occurredOn='2026-01-16',x=>x.answers[0].observedOn='2026-02-30']){const copy=structuredClone(valid);mutate(copy);assert.throws(()=>validateQuestionResults(copy,r,at));}
 const boundary=structuredClone(valid);Object.assign(boundary.answers[0],{occurredOn:'2026-06-30',observedOn:'2026-07-01',timing:'期限内'});assert(validateQuestionResults(boundary,r,at));boundary.answers[0].timing='超过期限';assert.throws(()=>validateQuestionResults(boundary,r,at));
});
test('切换未发生或未记录清理不相容草稿字段，不能保留隐藏发生日期',()=>{
 const a=fill({questionResults:emptyQuestionResults(report())}).questionResults.answers[0];changeQuestionOutcome(a,'尚未发生');assert.equal(a.occurredOn,'');assert.equal(a.timing,'尚未发生');assert.equal(a.evidence,'RESULT_SECRET_1');changeQuestionOutcome(a,'未记录');assert.equal(a.observedOn,'');assert.equal(a.evidence,'');assert.equal(a.timing,'未核实');
});
test('回访逐题追加与更正保留旧历史，不改报告，草稿提交后再编辑不污染事件',async()=>{
 const r=await sample(),original=JSON.stringify(r.report),draft=fill(feedbackDraft(r)),pending=appendQimenFeedback(r,draft,at);draft.questionResults.answers[0].evidence='LATER_EDIT';const next=await pending;
 assert.equal(next.feedback.questionResults.answers[0].evidence,'RESULT_SECRET_1');assert.equal(next.events.length,2);assert.equal(JSON.stringify(next.report),original);assert.equal((await verifyQimenRecord(next)).status,'valid');
 const corrected=feedbackDraft(next);corrected.questionResults.answers[0].evidence='CORRECTION';const third=await appendQimenFeedback(next,corrected,'2026-11-14T15:01:00Z');assert.equal(third.events[1].payload.feedback.questionResults.answers[0].evidence,'RESULT_SECRET_1');assert.equal(third.events[2].payload.feedback.questionResults.answers[0].evidence,'CORRECTION');assert.equal((await verifyQimenRecord(third)).status,'valid');
});
test('逐题结果篡改导入整批拒绝，遮蔽包排除结果与凭证，不自动计命中',async()=>{
 const r=await sample(),next=await appendQimenFeedback(r,fill(feedbackDraft(r)),at),bad=structuredClone(next);bad.feedback.questionResults.answers[0].outcome='不达成';assert.equal((await verifyQimenRecord(bad)).status,'invalid');await assert.rejects(prepareQimenImport(JSON.stringify({schema:3,records:[next,bad]})));
 const packet=await buildResultMaskedPacket([next]);assert.doesNotMatch(JSON.stringify(packet),/RESULT_SECRET|questionResults|observedOn|occurredOn/);assert.equal(reviewReadiness(next).predictionCount,0);assert.match(reviewReadiness(next).state,/不能计命中/);
 const md=qimenMarkdown(next.report,next);assert.match(md,/## 逐题实际结果/);assert.match(md,/RESULT_SECRET_1/);assert.doesNotMatch(qimenMarkdown(r.report,r),/## 逐题实际结果/);
});
