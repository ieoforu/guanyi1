import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
const base={asker:'部分目标测试',category:'回款',methodCase:'debt-collection',purpose:'界面测试',deadline:'2026-12-31',success:'这笔借款至少部分实际收回'};
const get=(date,questions,extra={})=>makeQimenReport(castQimen(date),{...base,questions,...extra});
test('至少部分回收在未发倾向时仍回答实际回收，不串入全额限制和全额白话',()=>{
 for(const date of ['2026-01-01T02:00','2026-01-01T20:00']){
  const r=get(date,'这笔借款至少一部分能否追回？'),q=r.questions[0];
  assert(q.aspects.includes('数量或完整程度'));assert.equal(q.ruleAssessment.issued,false);
  assert(!q.reasoning.debt.amount);assert(!q.reasoning.evidence.some(e=>e.id==='DEBT-WEAK-GENERATE'));
  assert.doesNotMatch(q.plainAnswer.answer,/全额|全部到账/);assert.equal(q.plainAnswer.outcome,null);
 }
});
test('部分与全额逐题隔离，明确金额和混合目标仍不能借部分回收放行',()=>{
 const questions='这笔借款至少一部分能否追回？\n这笔借款能否全额追回？';
 const r=get('2026-08-03T14:00',questions,{questionCriteria:[{index:2,question:questions.split('\n')[1],success:'全部借款实际收回'}]});
 assert(r.questions.every(q=>q.ruleAssessment.issued));assert.equal(r.questions[0].ruleAssessment.forecast.target,'any-recovery');assert.equal(r.questions[1].ruleAssessment.forecast.target,'full-recovery');assert(!r.questions[0].reasoning.debt.amount);assert(r.questions[1].reasoning.debt.amount);
 const mismatch=get('2026-08-03T14:00','这笔借款至少一部分能否追回？',{success:'全部借款实际收回'}).questions[0];assert.equal(mismatch.ruleAssessment.issued,false);assert(mismatch.ruleAssessment.gates.some(g=>g.id==='SUCCESS-TARGET-MISMATCH'));
 for(const question of ['这笔借款至少部分能否追回5万元？','这笔借款能否全额或至少部分追回？'])assert.equal(get('2026-08-03T14:00',question).questions[0].ruleAssessment.issued,false);
});
