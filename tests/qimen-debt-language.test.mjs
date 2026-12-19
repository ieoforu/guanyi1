import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
const form={asker:'口语核验',category:'回款',methodCase:'debt-collection',purpose:'界面测试',deadline:'2026-12-31',success:'这笔借款至少部分实际收回'};
const question=(text,extra={})=>makeQimenReport(castQimen('2026-08-03T14:00'),{...form,questions:text,...extra}).questions[0];
test('明确借出的钱及收得回来等口语对应原目标，原题与标准原样保存',()=>{
 const base=question('这笔借款能否追回？');assert(base.ruleAssessment.issued);
 for(const text of ['我借给他的钱能收回吗？','我借给他的这笔钱能要得回来吗？','他借走的那笔钱收得回来吗？','他向我借的钱能讨回来吗？','他从我这里借的这笔钱能拿得回来吗？']){
  const q=question(text);assert.equal(q.question,text);assert(q.ruleAssessment.issued,text);assert.equal(q.ruleAssessment.forecast.target,base.ruleAssessment.forecast.target);assert.equal(q.ruleAssessment.forecast.direction,base.ruleAssessment.forecast.direction);
 }
 const success='我借给他的钱至少部分实际收回',q=question('我借给他的钱能追回吗？',{success});assert(q.ruleAssessment.issued);assert.equal(q.successCriterion,success);
});
test('口语不跨越未出借、其他款项、时间、反向目标和已知结果边界',()=>{
 for(const text of ['他欠我的钱能要回来吗？','我准备借给他的钱能收回吗？','我还没借给他的钱能收回吗？','我借给他的钱和工程款能收回吗？','周五前我借给他的钱能收回吗？','我借给他的钱要不回来吗？','我借给他的钱已经收回，还能再追回吗？'])assert.equal(question(text).ruleAssessment.issued,false,text);
 assert.equal(question('我借给他的钱不能收得回来吗？').ruleAssessment.issued,false);
 assert(question('我借给他的钱能收回吗？',{situation:'打算借给他，还没转账'}).ruleAssessment.gates.some(g=>g.id==='DEBT-NOT-ESTABLISHED'));
});
