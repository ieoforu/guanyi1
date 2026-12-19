import test from 'node:test';
import assert from 'node:assert/strict';
import fixtures from './fixtures/qimen/external-0.2.1.json' with {type:'json'};
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {qimenMarkdown} from '../src/qimenExport.js';
const generic='这笔借款能否追回？',explicit='这笔借款能否全额追回？';
const form={asker:'逐题全额目标核验',purpose:'界面测试',category:'回款',methodCase:'debt-collection',deadline:'2027-12-31',success:'全部借款实际收回',questions:generic+'\n'+explicit};

test('1080盘：原题未写全额但成功标准要求全额时，与明确全额问题的白话和专业判断一致',()=>{
 let held=0,issued=0;
 for(const f of fixtures.fixtures){const r=makeQimenReport(castQimen(f.input),form),[a,b]=r.questions;
  assert(a.reasoning.debt.amount);assert(b.reasoning.debt.amount);
  assert.equal(a.plainAnswer.answer,b.plainAnswer.answer,f.input);
  assert.equal(a.plainAnswer.explanation,b.plainAnswer.explanation,f.input);
  assert.deepEqual(a.plainAnswer.observations,b.plainAnswer.observations,f.input);
  assert.deepEqual(a.ruleAssessment,b.ruleAssessment,f.input);
  assert.match(a.plainAnswer.answer,/全额|全部/);
  assert.equal(a.plainAnswer.outcome,null);
  if(a.ruleAssessment.issued)issued++;else held++;
 }
 assert.equal(issued,2);assert.equal(held,1078);
});

test('共用标准与逐题标准分别采用，时间、分项和部分全额冲突继续保留各自边界',()=>{
 const second='这笔借款是否可以追回？',r=makeQimenReport(castQimen('2026-01-31T08:00'),{...form,questions:generic+'\n'+second,success:'这笔借款至少部分实际收回',questionCriteria:[{index:2,question:second,success:'全部借款实际收回'}]});
 const [a,b]=r.questions;assert(!a.reasoning.debt.amount);assert(b.reasoning.debt.amount);
 assert.equal(a.ruleAssessment.issued,true);assert.equal(b.ruleAssessment.issued,false);
 assert.match(a.plainAnswer.answer,/难以追回/);assert.match(b.plainAnswer.answer,/全额/);
 assert.equal(a.criterionSource,'shared');assert.equal(b.criterionSource,'question');
 const timed=makeQimenReport(castQimen('2026-01-31T08:00'),{...form,questions:generic,success:'冬至前全部借款实际收回'}).questions[0];
 assert.match(timed.plainAnswer.answer,/全额/);assert(timed.ruleAssessment.gates.some(g=>g.id==='TIME-BOUND-TARGET'));assert.match(timed.plainAnswer.explanation,/不能用不含时间限制/);
 for(const [question,success,phrase] of [[generic,'本金实际收回',/分项/],['这笔借款至少一部分能否追回？','全部借款实际收回',/目标不一致/]]){
  const q=makeQimenReport(castQimen('2026-01-31T08:00'),{...form,questions:question,success}).questions[0];assert.equal(q.ruleAssessment.issued,false);assert.match(q.plainAnswer.answer,phrase);assert.equal(q.plainAnswer.observations.length,0);
 }
});

test('导出保留全额答案；已保存白话不因新版生成逻辑或缺失专业字段被重写',()=>{
 const r=makeQimenReport(castQimen('2026-01-31T08:00'),{...form,questions:generic});
 assert.match(r.questions[0].plainAnswer.answer,/全额/);assert(qimenMarkdown(r).includes(r.questions[0].plainAnswer.answer));
 const old=structuredClone(r);old.reportVersion='GY-QM-REPORT-0.2.52';old.questions[0].plainAnswer.answer='旧档保存的一般回收说明';delete old.questions[0].reasoning.debt.amount;
 const before=JSON.stringify(old),md=qimenMarkdown(old);assert(md.includes('旧档保存的一般回收说明'));assert.equal(JSON.stringify(old),before);
});
