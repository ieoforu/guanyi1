import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {qimenMarkdown} from '../src/qimenExport.js';
import {sealQimenRecord,verifyQimenRecord} from '../src/qimenAudit.js';
import {buildResultMaskedPacket} from '../src/qimenValidation.js';
const base={asker:'白话核验',purpose:'界面测试',deadline:'2026-12-31',success:'仅核白话解释与原问题，不作预测'};
const report=(questions,extra={})=>makeQimenReport(castQimen('2026-01-05T04:00'),{...base,category:'求职',methodCase:'civil-job-self',questions,...extra});
const body=a=>JSON.stringify([a.answer,a.explanation,a.observations.map(o=>[o.title,o.text]),a.missing,a.nextSteps,a.timing]);
test('逐题白话回答与具体环节隔离：总体机会不代答书面通知，时间不猜日期',()=>{
 const r=report('3.5万元月薪岗位能否取得？\n何时取得这份工作？\n能否收到书面录用？');
 assert.equal(r.questions[0].plainAnswer.question,'3.5万元月薪岗位能否取得？');
 assert.match(r.questions[0].plainAnswer.answer,/能否拿到这份工作/);assert(r.questions[0].plainAnswer.observations.length);
 assert.match(r.questions[1].plainAnswer.answer,/何时发生/);assert.deepEqual(r.questions[1].plainAnswer.observations.map(o=>o.evidenceIds),[['SQ-STAR-DOOR-TIMING']]);assert.match(r.questions[1].plainAnswer.observations[0].text,/不表示已经算出发生时间/);assert.match(r.questions[1].plainAnswer.timing,/未给出具体发生日期/);
 assert.match(r.questions[2].plainAnswer.explanation,/正式通知/);assert.equal(r.questions[2].plainAnswer.observations.length,0);assert.match(r.questions[2].plainAnswer.missing.join(''),/判断方法/);
 for(const q of r.questions){assert.equal(q.plainAnswer.outcome,null);assert.equal(q.plainAnswer.confidence,null);assert.doesNotMatch(body(q.plainAnswer),/旺相|旬空|日干|年命|反吟|天乙|九星|八门|六仪|入墓|门迫|SQ-|GY-QM-/);}
});
test('白话线索逐项绑定已有依据，不把背景已知结果、符号支持或经验建议说成预测命中',()=>{
 const r=report('能否取得这份工作？',{situation:'已经收到录用通知。'}),q=r.questions[0];
 assert.equal(q.plainAnswer.outcome,null);assert.match(q.plainAnswer.answer,/不能把已知结果登记为事前预测/);assert.equal(q.plainAnswer.observations.length,0);
 for(const o of q.plainAnswer.observations)assert(o.evidenceIds.every(id=>q.reasoning.evidence.some(e=>e.id===id)||['SQ-PALACE-OPPOSITION','JOB-COMPOUND-CAUTIONS'].includes(id)||id==='JOB-STEM-VIGOR'&&q.reasoning.compounds.some(c=>c.roleId==='self'&&c.stateBasis?.vigor)));
 assert.match(q.plainAnswer.actionBoundary,/核实事情进展/);assert.doesNotMatch(q.plainAnswer.nextSteps.join(''),/辞职|接受录用|放弃机会|保证/);
});
test('借贷、合伙与范围外环节的白话说明各自对应，不把符号关系说成对方动机',()=>{
 for(const [category,methodCase,question]of [['回款','debt-collection','借款能否全额追回？'],['合作','joint-business','合伙经营能否给我带来收益？']]){
  const a=report(question,{category,methodCase}).questions[0].plainAnswer;assert.equal(a.outcome,null);assert.doesNotMatch(body(a),/旺相|旬空|日干|年命|反吟|天乙|九星|八门|六仪|入墓|门迫/);assert(a.nextSteps.length);
 }
 const a=report('工程款能否到账？',{category:'回款',methodCase:'debt-collection'}).questions[0].plainAnswer;assert.match(a.explanation,/不能直接借用借款追讨/);assert.equal(a.observations.length,0);
 const b=report('合同能签吗？',{category:'合作',methodCase:'joint-business'}).questions[0].plainAnswer;assert.match(b.explanation,/签合同/);assert.equal(b.observations.length,0);
});
test('白话快照与专业依据同时保存，导出白话在前；旧档无字段不补造，遮蔽包不携带原答案',async()=>{
 const r=report('能否取得这份工作？'),plain=structuredClone(r.questions[0].plainAnswer);
 r.modernStudy.reading.items[0].meaning='changed';assert.deepEqual(r.questions[0].plainAnswer,plain);
 const md=qimenMarkdown(r);assert(md.indexOf('## 白话解读')<md.indexOf('## 逐项回答'));assert(md.includes(plain.answer));
 const old=structuredClone(r);delete old.questions[0].plainAnswer;assert.doesNotMatch(qimenMarkdown(old),/## 白话解读/);
 const sealed=await sealQimenRecord({id:'plain',report:{...r,caseInfo:{...r.caseInfo,purpose:'前瞻观察'}},feedback:{actual:''}});
 const packet=await buildResultMaskedPacket([sealed]);assert.doesNotMatch(JSON.stringify(packet),/GY-QM-PLAIN-ANSWER|plainAnswer|有一项支持求职的线索/);
 sealed.report.questions[0].plainAnswer.answer='一定能拿到工作';assert.equal((await verifyQimenRecord(sealed)).status,'invalid');
});
