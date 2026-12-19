import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewRuleAssessments} from '../src/qimenRuleAssessmentReview.js';
test('附条件解释不是已登记预测，即使事后发生也不进入倾向对照',()=>{
 const record={report:{createdAt:'2026-01-01T00:00:00Z',caseInfo:{purpose:'前瞻观察'},questions:[{index:1,question:'能否取得工作？',ruleAssessment:{issued:false,forecast:null},reasoning:{conditionalReading:{eventOutcome:null}}}]},feedback:{questionResults:{answers:[{index:1,question:'能否取得工作？',outcome:'达成'}]}}};
 assert.deepEqual(reviewRuleAssessments(record).answers,[]);assert.equal(reviewRuleAssessments(record).accuracy,null);
});
test('无应期倾向在回访期限后仍未发生，不自动认定终局或命中',()=>{
 for(const prediction of ['达成','不达成'])for(const actual of ['不达成','尚未发生']){
  const record={seal:{legacy:false},report:{createdAt:'2026-01-01T00:00:00Z',caseInfo:{purpose:'前瞻观察',deadline:'2026-02-01'},questions:[{index:1,question:'能否取得工作？',ruleAssessment:{issued:true,forecast:{outcome:prediction,registeredAsPrediction:true,timing:{status:'未判断'}}}}]},feedback:{questionResults:{answers:[{index:1,question:'能否取得工作？',outcome:actual,observedOn:'2026-03-01'}]}}};
  const before=JSON.stringify(record),review=reviewRuleAssessments(record);
  assert(review.answers[0].gates.some(g=>g.includes('回访截止日期不是预测期限')));assert.equal(review.answers[0].validatedHit,null);assert.equal(review.accuracy,null);assert.equal(JSON.stringify(record),before);
 }
});
