import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {normaliseQuestionCriteria,qimenEventFingerprint,questionCriteriaChanged} from '../src/qimenQuestionCriteria.js';
import {sealQimenRecord,verifyQimenRecord,digest} from '../src/qimenAudit.js';
import {readingCase,readingBinding,prepareIndependentImport} from '../src/qimenIndependent.js';
import {buildResultMaskedPacket} from '../src/qimenValidation.js';
import {qimenMarkdown} from '../src/qimenExport.js';
const questions=['这笔借款能否追回？','能否全额追回这笔借款？','何时追回这笔借款？'];
const form={asker:'逐题标准程序测试',category:'回款',methodCase:'debt-collection',purpose:'研习记录',questions:questions.join('\n'),deadline:'2026-12-31',success:'这笔借款至少有一部分实际收回',questionCriteria:[{index:2,question:questions[1],success:'全部借款实际到账'}]};
const report=extra=>makeQimenReport(castQimen('2026-08-03T14:00'),{...form,...extra});
test('逐题标准覆盖同一原序原题，共用标准回退且封存后不受输入更改影响',async()=>{
 const input=structuredClone(form),r=report(input),record=await sealQimenRecord({id:'criteria',report:r,feedback:{actual:''}});input.questionCriteria[0].success='后来修改';
 assert.deepEqual(r.questions.map(q=>[q.successCriterion,q.criterionSource]),[[form.success,'shared'],['全部借款实际到账','question'],[form.success,'shared']]);
 assert.deepEqual(r.questions.map(q=>q.ruleAssessment.issued),[true,true,false]);assert.deepEqual(r.questions.slice(0,2).map(q=>q.ruleAssessment.forecast.target),['any-recovery','full-recovery']);assert.equal(record.report.questions[1].successCriterion,'全部借款实际到账');assert.equal((await verifyQimenRecord(record)).status,'valid');assert.match(qimenMarkdown(r),/本题成功标准：全部借款实际到账（单独填写）/);
});
test('空白标准不建立覆盖；题序错配、重复、越界和过长均在生成前拒绝',()=>{
 const blank=report({questionCriteria:[{index:2,question:questions[1],success:'  '}]});assert.equal(blank.caseInfo.questionCriteria,undefined);assert.equal(blank.questions[1].criterionSource,'shared');assert.equal(blank.questions[1].ruleAssessment.issued,false);
 assert.match(blank.questions[1].plainAnswer.answer,/目标不一致/);assert.match(blank.questions[1].plainAnswer.explanation,/全额收回和至少收回一部分/);assert.equal(blank.questions[1].plainAnswer.observations.length,0);
 for(const rows of [[{index:1,question:questions[1],success:'全部借款到账'}],[form.questionCriteria[0],form.questionCriteria[0]],[{index:4,question:'其他',success:'全部借款到账'}],[{index:2,question:questions[1],success:'字'.repeat(241)}]])assert.throws(()=>report({questionCriteria:rows}));
 assert.throws(()=>normaliseQuestionCriteria(form.questionCriteria,[questions[1],questions[0],questions[2]]));assert.throws(()=>report({success:'字'.repeat(241)}));assert.throws(()=>report({questions:Array(9).fill('问事').join('\n')}));
});
test('仅修改共用或逐题标准仍属同一事项的资料更正，不另造无关联事件身份',()=>{
 const old={...form,questionCriteria:undefined},next=structuredClone(form);assert.equal(qimenEventFingerprint(old),qimenEventFingerprint(next));assert.equal(questionCriteriaChanged(old,next),true);assert.equal(questionCriteriaChanged(form,structuredClone(form)),false);assert.equal(qimenEventFingerprint(form),qimenEventFingerprint({...form,success:'全部借款实际到账'}));assert.equal(questionCriteriaChanged(form,{...form,success:'全部借款实际到账'}),true);
});
test('逐题标准进入遮蔽绑定而原答案不泄露，更改标准不能挪用既有独立解读',async()=>{
 const r=report(),record=await sealQimenRecord({id:'criteria-binding',report:r,feedback:{actual:''}}),packet=await buildResultMaskedPacket([record]),c=packet.cases[0];assert.deepEqual(c.question.successCriteria,r.questions.map(q=>({index:q.index,question:q.question,success:q.successCriterion,source:q.criterionSource})));assert.equal(c.caseDigest,await digest(readingBinding(readingCase(record))));assert.doesNotMatch(JSON.stringify(packet),/ruleAssessment|ruleClauses|倾向能全额|GY-QM-PLAIN-ANSWER/);
 Object.assign(c.independentReading,{id:'criteria-reader',reader:'合成解读人',method:'仅测试摘要绑定',writtenAt:new Date().toISOString(),resultUnknown:true});for(const a of c.independentReading.answers){a.reason='未作预测，仅测试';a.timing.reason='未给日期';a.baseline.reason='未作基线';}
 const before=JSON.stringify(record);assert.equal((await prepareIndependentImport(JSON.stringify(packet),[record])).added,1);c.question.successCriteria[1].success='至少部分收回';await assert.rejects(prepareIndependentImport(JSON.stringify(packet),[record]),/绑定摘要/);assert.equal(JSON.stringify(record),before);
 const changed=await sealQimenRecord({id:record.id,report:report({questionCriteria:[]}),feedback:{actual:''}});await assert.rejects(prepareIndependentImport(JSON.stringify({...packet,cases:[{...packet.cases[0],question:readingCase(record).question}]}),[changed]),/绑定摘要/);
});
test('保存标准与报告不一致不能重新封存，旧档缺少标准字段保持原绑定且不补写',async()=>{
 const r=report(),bad=structuredClone(r);bad.questions[1].successCriterion='另一个标准';await assert.rejects(sealQimenRecord({id:'bad',report:bad}),/不对应/);
 const record=await sealQimenRecord({id:'tampered',report:r});record.report.caseInfo.questionCriteria[0].success='修改';assert.equal((await verifyQimenRecord(record)).status,'invalid');
 const legacy=report({questionCriteria:[]});for(const q of legacy.questions){delete q.successCriterion;delete q.criterionSource;}legacy.reportVersion='GY-QM-REPORT-0.2.24';const old=await sealQimenRecord({id:'legacy-binding',report:legacy}),before=JSON.stringify(old),c=readingCase(old);assert.equal(Object.hasOwn(c.question,'successCriteria'),false);const packet=await buildResultMaskedPacket([old]);assert.equal(packet.cases[0].caseDigest,await digest(readingBinding(c)));assert.equal(Object.hasOwn(packet.cases[0].question,'successCriteria'),false);assert.equal(JSON.stringify(old),before);assert.doesNotMatch(qimenMarkdown(legacy),/本题成功标准：/);
});
