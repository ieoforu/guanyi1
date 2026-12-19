import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {qimenMarkdown} from '../src/qimenExport.js';
const form={asker:'债务阶段测试',purpose:'界面测试',category:'回款',methodCase:'debt-collection',questions:'这笔借款能否追回？',success:'这笔借款至少部分实际收回',deadline:'2027-12-31'};
const report=(situation,date='2026-08-03T14:00',extra={})=>makeQimenReport(castQimen(date),{...form,situation,...extra});

test('计划出借及未放款不套已有欠款追讨，白话与逐题专业依据同时隔离',()=>{
 for(const situation of ['这笔钱还没有放款，准备明天给他转账','我计划出借这笔钱','我打算借钱给他，还没借出去','尚未放款，正在考虑','这笔贷款目前尚未放款','考虑出借这笔钱','这笔钱还未出借','准备借给他']){
  const r=report(situation),q=r.questions[0];assert.equal(r.caseInfo.situation,situation);
  assert.equal(q.ruleAssessment.issued,false,situation);assert(q.ruleAssessment.gates.some(g=>g.id==='DEBT-NOT-ESTABLISHED'));
  assert.match(q.plainAnswer.answer,/尚未确认.*形成/);assert.match(q.plainAnswer.explanation,/不能用它判断出借后是否能收回/);
  assert.deepEqual(q.plainAnswer.observations,[]);assert(!q.plainAnswer.evidenceGuide);assert.equal(q.plainAnswer.outcome,null);
  assert.deepEqual(q.reasoning.evidence,[]);assert(!q.reasoning.debt);assert(q.reasoning.scopeIssues.some(s=>s.includes('尚未出借')));
  assert.match(q.plainAnswer.nextSteps.join(''),/是否已经实际交付/);
 }
});

test('已有借款的追讨计划及另一方银行待放款不误作尚未出借，正反原规则不变',()=>{
 for(const situation of ['这笔钱已经借出去，明天开始追讨','这笔借款已经形成，欠债人说银行还没有放款，暂时没钱还','欠债人正在申请银行贷款，银行尚未放款；我之前已借给他的钱仍未偿还']){
  for(const date of ['2026-08-03T14:00','2026-01-11T12:00']){const q=report(situation,date).questions[0];assert(!q.ruleAssessment.gates.some(g=>g.id==='DEBT-NOT-ESTABLISHED'),situation);assert.equal(q.ruleAssessment.issued,true);assert(q.reasoning.debt);}
 }
});

test('未出借原问、全额或时间目标不借局部条文放行，原题背景与旧报告保留',()=>{
 const q=report('',undefined,{questions:'我计划出借的这笔借款能否追回？'}).questions[0];assert(!q.ruleAssessment.issued);assert(!q.reasoning.debt);
 for(const extra of [{questions:'这笔借款能否全额追回？',success:'全部借款实际收回'},{questions:'这笔借款何时能追回？'}]){
  const r=report('这笔钱还没有放款',undefined,extra),q=r.questions[0];assert.equal(q.ruleAssessment.issued,false);assert.deepEqual(q.plainAnswer.observations,[]);assert(!q.reasoning.debt);
  assert(qimenMarkdown(r).includes(q.plainAnswer.answer));assert(qimenMarkdown(r).includes('这笔钱还没有放款'));
 }
 const old=report('这笔钱已借出');old.questions[0].plainAnswer.answer='旧报告保存的说明';const before=JSON.stringify(old);assert(qimenMarkdown(old).includes('旧报告保存的说明'));assert.equal(JSON.stringify(old),before);
});

test('已借出后尚未偿还不作已知回收，真正已还清或已到账仍保留已知结果提示',()=>{
 for(const situation of ['我已借给他的钱仍未偿还','这笔钱已借出，尚未收回','我已经借出但没有收回','钱已经借出但无法收回']){
  const q=report(situation).questions[0];assert(!q.ruleAssessment.gates.some(g=>g.id==='KNOWN-RESULT'),situation);assert(q.ruleAssessment.issued,situation);
 }
 for(const situation of ['这笔借款已经还清','已经全部实际到账','这笔借款已归还','追讨已结束']){
  const q=report(situation).questions[0];assert(q.ruleAssessment.gates.some(g=>g.id==='KNOWN-RESULT'),situation);assert.equal(q.ruleAssessment.issued,false);
 }
});
