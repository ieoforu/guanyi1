import test from 'node:test';
import assert from 'node:assert/strict';
import {hasExplicitJobAcquisitionQuestion} from '../src/qimenRuleAssessment.js';
import {castQimen,makeQimenReport} from '../src/qimen.js';
test('公司录用本人的明确问法与取得工作同义，仍保留问题原文',()=>{
 const base={category:'求职',methodCase:'civil-job-self',success:'取得所问文职工作',deadline:'2027-12-31',purpose:'界面测试'};
 const run=questions=>makeQimenReport(castQimen('2024-12-24T22:00'),{...base,questions}).questions[0];
 const original=run('能否取得这份工作？');assert.equal(original.ruleAssessment.issued,true);
 for(const text of ['这家公司会录用我吗？','该单位是否录用我？','公司会不会录用我？']){
  const q=run(text);assert.equal(q.question,text);assert.equal(q.ruleAssessment.issued,true);assert.equal(q.ruleAssessment.forecast.outcome,original.ruleAssessment.forecast.outcome);
 }
});
test('不将他人、概率、已经录用或未完成句子当作新增同义目标',()=>{
 for(const q of ['公司会录用他吗？','公司录用我的概率有多大？','公司已经录用我','如果公司会录用我','公司会录用我们吗？'])assert.equal(hasExplicitJobAcquisitionQuestion(q),false,q);
});
test('同义问法不绕过时间、环节、成功标准及已知结果核对',()=>{
 const base={category:'求职',methodCase:'civil-job-self',success:'取得所问文职工作',deadline:'2027-12-31',purpose:'界面测试',questions:'这家公司会录用我吗？'};
 for(const [extra,gate] of [
  [{questions:'这家公司会录用我吗？何时通知？'},'EVENT-SCOPE'],
  [{questions:'这家公司会录用我吗，面试能通过吗？'},'EVENT-SCOPE'],
  [{success:'本月取得所问文职工作'},'TIME-BOUND-TARGET'],
  [{success:'收到岗位书面录用通知'},'EVENT-SCOPE'],
  [{success:'取得所问工作以外的其他机会'},'JOB-TARGET-MISMATCH'],
  [{situation:'已经获得这份工作'},'KNOWN-RESULT']
 ]){
  const q=makeQimenReport(castQimen('2024-12-24T22:00'),{...base,...extra}).questions[0];
  assert.equal(q.ruleAssessment.issued,false,JSON.stringify(extra));assert.equal(q.ruleAssessment.forecast,null);
  assert(q.ruleAssessment.gates.some(g=>g.id===gate),gate);
 }
});
