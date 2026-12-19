import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {debtAmountCheckTexts} from '../src/qimenDebtLanguage.js';
const base={asker:'债务金额说明测试',category:'回款',methodCase:'debt-collection',purpose:'界面测试',deadline:'2026-12-31',success:'这笔借款至少部分实际收回'};
const report=(question,extra={})=>makeQimenReport(castQimen('2026-08-03T14:00'),{...base,questions:question,...extra});
test('债务名词前的标识金额不冒充预测金额，原题、成功标准和判断目标保留',()=>{
 const baseline=report('这笔借款能否追回？').questions[0];assert(baseline.ruleAssessment.issued);
 for(const text of ['这笔10万元借款能否追回？','3.5万元借款能否追回？','这笔三万元借款能收回吗？','那笔人民币10000元的借款能否追回？']){
  const q=report(text).questions[0];assert(q.ruleAssessment.issued,text);assert.equal(q.question,text);assert.equal(q.ruleAssessment.forecast.target,baseline.ruleAssessment.forecast.target);assert.equal(q.ruleAssessment.forecast.direction,baseline.ruleAssessment.forecast.direction);
 }
 const text='这笔10万元借款能否追回？',success='这笔10万元借款至少部分实际收回',q=report(text,{success}).questions[0];assert(q.ruleAssessment.issued);assert.equal(q.successCriterion,success);
 const full=report('这笔10万元借款能否全额追回？',{success:'全部借款实际收回'}).questions[0];assert(full.ruleAssessment.issued);assert.equal(full.ruleAssessment.forecast.target,'full-recovery');assert.equal(full.ruleAssessment.forecast.confidence,null);
});
test('回收金额门槛、范围差异及其他限制仍保留，不以标识金额替代成功标准',()=>{
 for(const text of ['这笔借款能否收回10万元？','这笔10万元借款能否收回5万元？','至少10万元借款能否追回？','这笔10万元借款能否收回一半？','这笔10万元借款的利息能否追回？','明天这笔10万元借款能否追回？','这笔10万元借款和工程款能否追回？','这笔10万元借款已经收回，还能追回吗？'])assert.equal(report(text).questions[0].ruleAssessment.issued,false,text);
 for(const text of ['至少10亿元借款能否追回？','这笔借款能否收回十亿元？','这笔借款能否收回100块？'])assert.equal(report(text).questions[0].ruleAssessment.issued,false,text);
 for(const success of ['这笔借款至少实际收回5万元','这笔20万元借款至少部分实际收回'])assert.equal(report('这笔10万元借款能否追回？',{success}).questions[0].ruleAssessment.issued,false,success);
 const a=debtAmountCheckTexts('这笔10万元借款能否追回？','这笔20万元借款至少部分实际收回');assert(a.success.includes('20万元'));
});
