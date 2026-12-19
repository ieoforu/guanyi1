import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {qimenMarkdown} from '../src/qimenExport.js';
const form={asker:'债务目标范围合成核验',purpose:'界面测试',category:'回款',methodCase:'debt-collection',questions:'这笔借款能否全额收回？',success:'全部借款实际收回',deadline:'2027-12-31'};
const report=extra=>makeQimenReport(castQimen('2026-08-03T14:00'),{...form,...extra});
test('多笔与并列欠债目标不能借单笔全额路径发倾向，原文和导出保留',()=>{
 assert(report().questions[0].ruleAssessment.issued);
 for(const questions of ['这两笔借款能否全额收回？','这十一笔借款能否全额收回？','张三和李四的借款能否全额收回？','张三和李四共同欠我的这笔借款能否全额收回？','这笔借款及另一笔欠款能否全额追回？']){
  const r=report({questions}),q=r.questions[0];assert.equal(q.ruleAssessment.issued,false,questions);assert.equal(q.ruleAssessment.forecast,null);assert(q.ruleAssessment.gates.some(g=>g.id==='DEBT-MULTIPLE-TARGETS'));assert.equal(q.question,questions);assert(!q.reasoning.debt);assert.deepEqual(q.reasoning.evidence,[]);assert.deepEqual(q.plainAnswer.observations,[]);assert.match(q.plainAnswer.answer,/多笔债务或并列对象/);assert(qimenMarkdown(r).includes(q.plainAnswer.answer));
 }
});
test('本人还款与债务处置不改写为向他人追款，成功标准同样检查',()=>{
 for(const questions of ['我能否全额偿还这笔借款？','本人能否全额归还这笔借款？','我方是否能够全部还清这笔欠款？','我欠对方的这笔借款能否全额偿还？']){
  const q=report({questions}).questions[0];assert.equal(q.ruleAssessment.issued,false,questions);assert(q.ruleAssessment.gates.some(g=>g.id==='DEBT-OWN-REPAYMENT'));assert.match(q.plainAnswer.answer,/本人还款/);assert.deepEqual(q.plainAnswer.observations,[]);
 }
 for(const questions of ['这笔借款能否全额收回并免除我的债务？','这笔借款能否通过抵债全额收回？','这笔借款能否债转股并全额收回？']){const q=report({questions}).questions[0];assert(q.ruleAssessment.gates.some(g=>g.id==='DEBT-DISPOSAL-TARGET'));assert(!q.ruleAssessment.issued);assert.match(q.plainAnswer.answer,/其他债务处理方式/);}
 const q=report({success:'我实际全额偿还这笔借款'}).questions[0];assert(q.reasoning.debtTargetScope.issues.some(i=>i.source==='success-criterion'&&i.id==='DEBT-OWN-REPAYMENT'));assert(!q.ruleAssessment.issued);
});
test('逐题标准独立，帮助追讨与同笔催还不误调角色，旧档不补新分析',()=>{
 for(const questions of ['朋友帮我追讨的这笔借款能否全额收回？','我能否让他全额偿还这笔借款？','欠债人本人能否全额偿还这笔借款？','第二笔借款能否全额收回？','第十二笔借款能否全额收回？','这笔借款能否全额收回？']){const q=report({questions}).questions[0];assert(q.ruleAssessment.issued,questions);assert.deepEqual(q.reasoning.debtTargetScope.issues,[]);}
 const second='这笔借款能否全部追回？',r=report({questions:form.questions+'\n'+second,questionCriteria:[{index:2,question:second,success:'这两笔借款全部实际收回'}]});assert(r.questions[0].ruleAssessment.issued);assert(!r.questions[1].ruleAssessment.issued);assert(r.questions[1].reasoning.debtTargetScope.issues.some(i=>i.source==='success-criterion'));
 const old=report();delete old.questions[0].reasoning.debtTargetScope;old.questions[0].plainAnswer.answer='旧报告保存的原文';const before=JSON.stringify(old);assert(qimenMarkdown(old).includes('旧报告保存的原文'));assert.equal(JSON.stringify(old),before);
});
