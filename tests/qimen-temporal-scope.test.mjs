import test from 'node:test';
import assert from 'node:assert/strict';
import {hasTemporalScope} from '../src/qimenTemporalScope.js';
import {questionAspects,asksTimingBasisOnly} from '../src/data/qimenProtocols.js';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {sealQimenRecord,verifyQimenRecord,canonicalJson} from '../src/qimenAudit.js';
const base={asker:'时间目标程序测试',purpose:'研习记录',category:'回款',methodCase:'debt-collection',questions:'这笔借款能否追回？',success:'这笔借款至少有一部分实际收回',deadline:'2026-12-31'};
const report=extra=>makeQimenReport(castQimen('2026-08-03T14:00'),{...base,...extra});
test('相对时间、月份、节日前后和明确日期进入同一时间识别，不解算日期',()=>{
 for(const term of ['明天','后天','明早','下个月','下个季度','本月','春节前','国庆后','三天内','两周后','半个月内','2026年','12月1日','2026-12-01']){const q=term+'这笔借款能否追回？';assert(hasTemporalScope(q),term);assert(questionAspects(q).includes('时间'),term);const a=report({questions:q}).questions[0];assert.equal(a.ruleAssessment.issued,false,term);assert.equal(a.ruleAssessment.forecast,null);assert(a.ruleAssessment.gates.some(g=>g.id==='TIME-BOUND-TARGET'));}
});
test('成功标准含时间也不能借总体回收或总体求职倾向代答，逐题标准单独检查',()=>{
 const r=report({questions:'这笔借款能否追回？\n这笔借款能否全额追回？',questionCriteria:[{index:2,question:'这笔借款能否全额追回？',success:'明天全部借款实际到账'}]});assert.equal(r.questions[0].ruleAssessment.issued,true);assert.equal(r.questions[1].ruleAssessment.issued,false);assert.match(r.questions[1].plainAnswer.explanation,/本题成功标准含有时间要求/);
 const job=makeQimenReport(castQimen('2024-12-24T22:00'),{...base,category:'求职',methodCase:'civil-job-self',questions:'能否取得这份工作？',success:'明天取得所问的这份文职工作'}).questions[0];assert.equal(job.ruleAssessment.issued,false);assert(job.ruleAssessment.gates.some(g=>g.id==='TIME-BOUND-TARGET'));
});
test('普通业务词不凭年、月、日单字误判时间，能力询问仍保留为应期依据问题',()=>{
 for(const q of ['这笔借款能否追回？','合伙经营对我有利吗？','年度报表岗位能否取得？','日用品经营是否有利？','月薪岗位能否取得？'])assert.equal(hasTemporalScope(q),false,q);
 assert(asksTimingBasisOnly('是否能给出有依据的具体时间？'));assert.deepEqual(questionAspects('何时能全额到账？'),['时间','数量或完整程度']);assert.deepEqual(questionAspects('能否在本月完成？'),['时间','事项结果']);
});
test('时间范围修正只影响新报告，不回写既有封存或原题',async()=>{
 const old=await sealQimenRecord({id:'old-temporal',report:report({}),feedback:{actual:''}}),before=canonicalJson(old);const fresh=report({questions:'明天这笔借款能否追回？'});assert.equal(fresh.questions[0].question,'明天这笔借款能否追回？');assert.equal(fresh.questions[0].ruleAssessment.forecast,null);assert.equal(canonicalJson(old),before);assert.equal((await verifyQimenRecord(old)).status,'valid');
});

test('星期、整月、季度及工作日目标在原题与成功标准中均不借用无期限倾向',()=>{
 assert.equal(report({}).questions[0].ruleAssessment.issued,true);
 for(const term of ['周五前','星期三之前','礼拜二','一个星期内','两个礼拜后','三个工作日内','5月份','五月份','五月前','5月','2026/12','2026-12','下半年','第三季度']){
  assert(hasTemporalScope(term),term);
  for(const extra of [{questions:term+'这笔借款能否追回？'},{success:term+'这笔借款至少有一部分实际收回'}]){
   const q=report(extra).questions[0];assert.equal(q.ruleAssessment.issued,false,term);assert.equal(q.ruleAssessment.forecast,null,term);assert(q.ruleAssessment.gates.some(g=>g.id==='TIME-BOUND-TARGET'),term);
  }
 }
 for(const text of ['五月花公司的这笔借款能否追回？','月度报表岗位能否取得？','季度奖金岗位能否取得？','星期公司的这笔借款能否追回？'])assert.equal(hasTemporalScope(text),false,text);
});

test('节气、星期和以内等期限要求不漏入无期限判断，名称相似的公司词不误取节气',()=>{
 const terms=['立春','雨水','惊蛰','春分','清明','谷雨','立夏','小满','芒种','夏至','小暑','大暑','立秋','处暑','白露','秋分','寒露','霜降','立冬','小雪','大雪','冬至','小寒','大寒'];
 for(const term of [...terms.map(t=>t+'前'),'立春那天','冬至之后','三个工作日以内','三天以内','两周以前','两个月以后','这个星期','这星期','下星期','下个礼拜','今春','明冬','来春']){
  assert(hasTemporalScope(term),term);
  for(const extra of [{questions:term+'这笔借款能否追回？'},{success:term+'这笔借款至少部分实际收回'}]){
   const q=report(extra).questions[0];assert.equal(q.ruleAssessment.issued,false,term);assert(q.ruleAssessment.gates.some(g=>g.id==='TIME-BOUND-TARGET'),term);
  }
 }
 for(const q of ['这笔借款能否追回？','这笔夏至商贸公司的借款能否追回？','这笔小满公司的借款能否追回？','这笔今春商贸公司的借款能否追回？'])assert.equal(hasTemporalScope(q),false,q);
});
