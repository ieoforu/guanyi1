import test from 'node:test';import assert from 'node:assert/strict';
import {hasOppositeOutcomeGoal} from '../src/qimenGoalDirection.js';
import {castQimen,makeQimenReport} from '../src/qimen.js';
const job={asker:'目标方向程序测试',purpose:'研习记录',category:'求职',methodCase:'civil-job-self',questions:'能否取得这份工作？',success:'取得所问的这份文职工作',deadline:'2026-12-31'};
const report=extra=>makeQimenReport(castQimen('2024-12-24T22:00'),{...job,...extra});
test('否定目标不能因含有取得或录用就发正向判断，也不反转为失败预测',()=>{
 assert.equal(report({}).questions[0].ruleAssessment.issued,true);
 for(const questions of ['这份工作能否不被录用？','能否避免取得这份工作？','这份工作是否无法取得？']){const q=report({questions}).questions[0];assert.equal(q.ruleAssessment.issued,false);assert.equal(q.ruleAssessment.forecast,null);assert(q.ruleAssessment.gates.some(g=>g.id==='OPPOSITE-OUTCOME-GOAL'));assert.match(q.plainAnswer.explanation,/不会自动反转/);assert.equal(q.plainAnswer.observations.length,0);}
 for(const success of ['没有取得所问工作','未被录用这份工作','不需要实际取得这份工作'])assert.equal(report({success}).questions[0].ruleAssessment.issued,false);
});
test('正反问句中的会不会、能不能不等于否定目标，待发生背景不改变后句所问',()=>{
 for(const q of ['能不能取得这份工作？','会不会取得这份工作？','可不可以得到这份工作？','还没取得这份工作，能否取得？']){assert.equal(hasOppositeOutcomeGoal(q,'civil-job-self',{question:true}),false,q);assert.equal(report({questions:q}).questions[0].ruleAssessment.issued,true,q);}
 assert.equal(hasOppositeOutcomeGoal('是否不能取得这份工作？','civil-job-self',{question:true}),true);
});
test('原题已经给出求职结果时不包装成事前预测，即使背景栏为空',()=>{
 for(const questions of ['已经取得这份工作，能否算取得工作成功？','这份岗位已拿到，能否取得这份工作？']){const q=report({questions}).questions[0];assert.equal(q.ruleAssessment.issued,false);assert(q.ruleAssessment.gates.some(g=>g.id==='KNOWN-RESULT'));assert.equal(q.ruleAssessment.forecast,null);}
});
test('回收否定标准及逐题相反目标单独检查，不改动同盘正常目标',()=>{
 const questions=['这笔借款能否追回？','这笔借款能否不实际收回？'];const r=makeQimenReport(castQimen('2026-08-03T14:00'),{...job,category:'回款',methodCase:'debt-collection',questions:questions.join('\n'),success:'这笔借款至少有一部分实际收回',questionCriteria:[{index:2,question:questions[1],success:'这笔借款没有至少部分实际收回'}]});assert.equal(r.questions[0].ruleAssessment.issued,true);assert.equal(r.questions[1].ruleAssessment.issued,false);assert.equal(r.questions[1].ruleAssessment.forecast,null);assert(r.questions[1].ruleAssessment.gates.some(g=>g.id==='OPPOSITE-OUTCOME-GOAL'));
});
