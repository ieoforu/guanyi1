import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {qimenMarkdown} from '../src/qimenExport.js';
const form={asker:'求职对象范围合成核验',purpose:'界面测试',category:'求职',methodCase:'civil-job-self',questions:'我能否取得这份工作？',success:'取得所问文职工作',deadline:'2027-12-31'};
const report=extra=>makeQimenReport(castQimen('2024-12-24T22:00'),{...form,...extra});
test('明确他人或多人求职不再套用本人支持路径，问题与标准均核对',()=>{
 assert.equal(report().questions[0].ruleAssessment.issued,true);
 for(const questions of ['我丈夫能否取得这份工作？','我儿子能否取得这份文职工作？','她能否被录用？','公司能否录用我女儿？','我们俩能否取得工作？']){
  const r=report({questions}),q=r.questions[0];assert(q.ruleAssessment.gates.some(g=>g.id==='JOB-OTHER-PERSON'),questions);assert.equal(q.ruleAssessment.issued,false);assert.equal(q.ruleAssessment.forecast,null);assert(!q.reasoning.synthesis);assert.deepEqual(q.reasoning.compounds,[]);assert.deepEqual(q.reasoning.evidence,[]);assert.deepEqual(q.plainAnswer.observations,[]);assert.match(q.plainAnswer.answer,/不能代答他人/);assert(qimenMarkdown(r).includes(q.plainAnswer.answer));
 }
 const q=report({success:'我儿子实际取得这份工作'}).questions[0];assert(q.reasoning.jobTargetScope.issues.some(i=>i.source==='success-criterion'));assert.equal(q.ruleAssessment.issued,false);
});
test('非文职、晋升调动及标准独有环节隔离，逐题标准只影响绑定的问题',()=>{
 for(const questions of ['我能否取得这个军队武职岗位？','我能否取得这份工作并晋升经理？','我能否调入新单位并取得工作？']){
  const q=report({questions}).questions[0];assert.equal(q.ruleAssessment.issued,false);assert(!q.reasoning.synthesis);assert.deepEqual(q.reasoning.evidence,[]);assert.deepEqual(q.plainAnswer.observations,[]);assert.match(q.plainAnswer.answer,/这类事项/);
 }
 const second='能否取得这个岗位？',r=report({questions:form.questions+'\n'+second,questionCriteria:[{index:2,question:second,success:'通过面试并取得书面录用通知'}]});
 assert.equal(r.questions[0].ruleAssessment.issued,true);assert(!r.questions[1].reasoning.synthesis);assert(r.questions[1].reasoning.jobTargetScope.issues.some(i=>i.source==='success-criterion'));
});
test('家人帮助、朋友公司、军队文职与新应聘经理岗位不凭上下文误换对象或事项，旧档不重写',()=>{
 for(const questions of ['我丈夫帮我联系，我能否取得这份工作？','我能否取得朋友公司的工作？','她推荐的工作我能否取得？','我能否取得这个军队文职岗位？','我能否取得这家公司的经理岗位？','这家公司是否会录用我？']){
  const q=report({questions}).questions[0];assert.equal(q.ruleAssessment.issued,true,questions);assert.deepEqual(q.reasoning.jobTargetScope.issues,[]);
 }
 // This wording is not in the existing acquisition grammar; it still must
 // not be misclassified as a question about multiple candidates.
 assert.deepEqual(report({questions:'我们公司是否会录用我？'}).questions[0].reasoning.jobTargetScope.issues,[]);
 const old=report();old.questions[0].plainAnswer.answer='旧快照原说明';delete old.questions[0].reasoning.jobTargetScope;const before=JSON.stringify(old);assert(qimenMarkdown(old).includes('旧快照原说明'));assert.equal(JSON.stringify(old),before);
});
