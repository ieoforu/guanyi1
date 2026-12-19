import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {qimenMarkdown} from '../src/qimenExport.js';
const form={asker:'合伙成功标准测试',purpose:'界面测试',category:'合作',methodCase:'joint-business',deadline:'2027-12-31',questions:'这次经营能否让我获利？',success:'我方本次经营实际获利'};
const report=extra=>makeQimenReport(castQimen('2026-01-01T12:00'),{...form,...extra});

test('利害与实际利润的明确目标不同则单列冲突，逐题专业及白话不以另一项代答',()=>{
 for(const extra of [{questions:'合伙经营对我方有利吗？',success:'我方实际获得利润，收入超过成本'},{success:'本次合作对我方有利'}]){
  const r=report(extra),q=r.questions[0];assert.equal(q.reasoning.partnerCriterionIssue.kind,'focus-mismatch');
  assert(q.ruleAssessment.gates.some(g=>g.id==='PARTNER-SUCCESS-SCOPE-UNVERIFIED'));
  assert.match(q.plainAnswer.answer,/不是同一类合伙目标/);assert.deepEqual(q.plainAnswer.observations,[]);
  assert.deepEqual(q.reasoning.evidence,[]);assert(!q.reasoning.partner);assert.equal(q.ruleAssessment.forecast,null);
  assert(qimenMarkdown(r).includes(q.plainAnswer.answer));
 }
});

test('成功标准中的本金、分红、签约、数额及他方收益保持独立；期限条件不被一般收益代答',()=>{
 for(const success of ['本金实际收回','我方实际拿到分红','合作合同实际签订','我方实际获利五万元','对方实际获得利润']){
  const q=report({success}).questions[0];assert(q.reasoning.partnerCriterionIssue,success);assert(!q.reasoning.partner);assert.equal(q.ruleAssessment.issued,false);
  assert.equal(q.plainAnswer.observations.length,0);assert(q.ruleAssessment.gates.some(g=>g.id==='PARTNER-SUCCESS-SCOPE-UNVERIFIED'));
 }
 const q=report({success:'冬至前我方实际获利'}).questions[0];assert(q.ruleAssessment.gates.some(g=>g.id==='PARTNER-TIMING-PENDING'));
 assert.match(q.plainAnswer.explanation,/成功标准另有时间要求/);assert.equal(q.ruleAssessment.forecast,null);
});

test('逐题标准只影响绑定问题，相同目标继续保留研读；旧快照和泛研习说明不补造冲突',()=>{
 const second='本次合伙经营能否让我获利？',r=report({questions:form.questions+'\n'+second,questionCriteria:[{index:2,question:second,success:'本金实际收回'}]});
 assert(r.questions[0].reasoning.partner);assert(!r.questions[0].reasoning.partnerCriterionIssue);
 assert(r.questions[1].reasoning.partnerCriterionIssue);assert.equal(r.questions[1].criterionSource,'question');
 const study=report({questions:'合伙经营对我方有利吗？',success:'仅核双方利害与我方收益，不作预测'}).questions[0];assert(!study.reasoning.partnerCriterionIssue);assert(study.reasoning.partner.benefit);
 const old=structuredClone(r);old.questions[0].plainAnswer.answer='旧快照原说明';const before=JSON.stringify(old);assert(qimenMarkdown(old).includes('旧快照原说明'));assert.equal(JSON.stringify(old),before);
});
