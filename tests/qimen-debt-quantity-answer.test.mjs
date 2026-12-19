import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
const form={asker:'数量与分项目标测试',category:'回款',methodCase:'debt-collection',purpose:'界面测试',deadline:'2026-12-31',success:'这笔借款至少部分实际收回'};
const question=(date,text,extra={})=>makeQimenReport(castQimen(date),{...form,questions:text,...extra}).questions[0];
test('金额比例与笔数问题不再用全额条文代答，也不混入一般回收观察',()=>{
 for(const text of ['这笔借款能追回多少钱？','这笔借款能收回一半吗？','这笔借款能收回几成？','这批借款能追回几笔？','这笔借款能否追回5万元？']){
  for(const date of ['2026-01-01T20:00','2026-08-03T14:00']){
   const q=question(date,text);assert.equal(q.ruleAssessment.issued,false,text);assert.equal(q.reasoning.debtTargetIssue.kind,'quantity');assert.equal(q.reasoning.debtTargetIssue.source,'question');
   assert(!q.reasoning.debt);assert.equal(q.reasoning.evidence.length,0);assert.equal(q.plainAnswer.observations.length,0);assert.match(q.plainAnswer.answer,/金额、比例或数量/);assert.doesNotMatch(q.plainAnswer.answer,/全额收回存在/);
  }
 }
});
test('本金利息和仅标准中的数量目标分别说明；债务金额标识仍允许原目标判断',()=>{
 for(const text of ['这笔借款本金能否收回？','这笔借款的利息能否追回？']){
  const q=question('2026-08-03T14:00',text);assert(!q.ruleAssessment.issued);assert.equal(q.reasoning.debtTargetIssue.kind,'component');assert.match(q.plainAnswer.answer,/单独判断本金或利息/);assert.equal(q.plainAnswer.observations.length,0);
 }
 const criterion=question('2026-08-03T14:00','这笔借款能否追回？',{success:'这笔借款至少实际收回5万元'});assert(!criterion.ruleAssessment.issued);assert.equal(criterion.reasoning.debtTargetIssue.source,'success-criterion');assert.match(criterion.plainAnswer.answer,/成功标准/);
 const identifier=question('2026-08-03T14:00','这笔10万元借款能否追回？');assert(identifier.ruleAssessment.issued);assert(!identifier.reasoning.debtTargetIssue);
});
