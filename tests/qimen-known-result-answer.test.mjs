import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {qimenMarkdown} from '../src/qimenExport.js';
import {hasKnownJobResult} from '../src/qimenKnownJobResult.js';
const job={asker:'已知状态测试',purpose:'界面测试',category:'求职',methodCase:'civil-job-self',questions:'能否取得这份工作？',success:'取得所问工作',deadline:'2027-12-31'};
const debt={...job,category:'回款',methodCase:'debt-collection',questions:'这笔借款能否追回？',success:'这笔借款至少部分实际收回'};
const report=(form,situation)=>makeQimenReport(castQimen('2024-12-24T22:00'),{...form,situation});

test('待录用、已申请和收到面试资料不作已知求职结果，明确录用及拒绝继续拦截',()=>{
 for(const situation of ['已经沟通过，但尚未被录用','已经沟通过但尚未录用','已经申请这份工作','已经收到面试通知','已收到工作介绍资料','已经拿到岗位资料','已经问过工作，是否能录用']){
  assert.equal(hasKnownJobResult(situation),false,situation);
  const q=report(job,situation).questions[0];assert(!q.ruleAssessment.gates.some(g=>g.id==='KNOWN-RESULT'),situation);
 }
 for(const situation of ['已经收到正式录用通知','已被正式录用','已经拿到offer','已获这份工作','岗位已经确定','已经签订劳动合同','已明确未录用','已经明确落选','已经被拒绝']){
  assert(hasKnownJobResult(situation),situation);
  const q=report(job,situation).questions[0];assert(q.ruleAssessment.gates.some(g=>g.id==='KNOWN-RESULT'));assert.equal(q.ruleAssessment.issued,false);
 }
});

test('已知结果在白话中不再显示预测线索，回收与录用说明各自对应，不补算已发生日期',()=>{
 for(const [form,situation]of [[job,'已经收到录用通知'],[debt,'这笔借款已经还清']]){
  const r=report(form,situation),q=r.questions[0],p=q.plainAnswer;
  assert.match(p.answer,/不能把已知结果登记为事前预测/);assert.deepEqual(p.observations,[]);assert(!p.evidenceGuide);
  assert.equal(p.outcome,null);assert.equal(p.confidence,null);assert(!q.ruleAssessment.forecast);assert(qimenMarkdown(r).includes(p.answer));
  if(form===job)assert.doesNotMatch(p.explanation,/已发生的还款/);else assert.doesNotMatch(p.explanation,/已签合同|录用决定/);
 }
 const timed=report({...debt,questions:'何时追回这笔借款？'},'借款已经还清').questions[0];assert.match(timed.plainAnswer.timing,/按凭证记录/);
 const mixed=report(debt,'这笔借款已经还清；另笔准备借出').questions[0];assert.match(mixed.plainAnswer.explanation,/同时包含.*尚未确认是否指同一笔/);assert.deepEqual(mixed.plainAnswer.observations,[]);
});

test('背景中的已字不跨字段连接未来问题；问题内询问能否还款不当已偿还，旧档不回写',()=>{
 for(const [situation,questions]of [['我已借出这笔钱','能否追回这笔借款？'],['','这笔钱已借出能否偿还这笔借款？']]){
  const r=report({...debt,questions},situation);assert(!r.questions[0].ruleAssessment.gates.some(g=>g.id==='KNOWN-RESULT'));
 }
 const old=report(debt,'已经还清');old.questions[0].plainAnswer.answer='旧报告保存的局部线索说明';const before=JSON.stringify(old);assert(qimenMarkdown(old).includes('旧报告保存的局部线索说明'));assert.equal(JSON.stringify(old),before);
});
