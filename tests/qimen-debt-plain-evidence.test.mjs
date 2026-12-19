import test from 'node:test';
import assert from 'node:assert/strict';
import fixtures from './fixtures/qimen/external-0.2.1.json' with {type:'json'};
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {debtPlainEvidence} from '../src/qimenDebtPlainEvidence.js';
import {qimenMarkdown} from '../src/qimenExport.js';
import {sealQimenRecord,verifyQimenRecord} from '../src/qimenAudit.js';
import {buildResultMaskedPacket} from '../src/qimenValidation.js';
const questions=['这笔借款至少一部分能否追回？','这笔借款能否全额追回？'];
const form={asker:'白话条件链测试',purpose:'界面测试',category:'回款',methodCase:'debt-collection',deadline:'2027-12-31',questions:questions.join('\n'),success:'这笔借款至少部分实际收回',questionCriteria:[{index:2,question:questions[1],success:'全部借款实际收回'}]};
const report=date=>makeQimenReport(castQimen(date),form);

test('1080盘的白话条件链逐项对应本题已保存前提，六条均覆盖且倾向数量保持4和2',()=>{
 const seen=new Set(),issued=[0,0];
 for(const f of fixtures.fixtures){const r=report(f.input);
  for(const [i,q] of r.questions.entries()){
   if(q.ruleAssessment.issued)issued[i]++;
   for(const o of q.plainAnswer.observations.filter(o=>o.basis)){
    const b=o.basis,d=q.reasoning.debt.ruleDetails.items.find(d=>d.id===b.ruleId);
    seen.add(b.ruleId);assert.equal(d.met,true);assert(d.parts.every(p=>p.met===true));
    assert.deepEqual(b.parts,d.parts);assert.notEqual(b.parts,d.parts);assert.deepEqual(b.source,d.source);
    assert.equal(b.target,i===0?'recovery':'amount');assert.match(o.text,/第一，.*第二，/);
    assert.doesNotMatch(o.text,/天乙|九星|旺相|休囚|旬空|门迫|生债|克债/);
    assert.match(q.plainAnswer.evidenceGuide,/不表示现实中一定有三个人/);
    assert.equal(q.plainAnswer.outcome,null);
   }
  }
 }
 assert.equal(seen.size,6);assert.deepEqual(issued,[4,2]);
});

test('缺前提、未对应、调换谓词、重复规则或目标错误时不生成完整条件链',()=>{
 const q=report('2026-01-31T08:00').questions[0],o=q.plainAnswer.observations.find(o=>o.basis),details=q.reasoning.debt.ruleDetails;
 for(const change of [d=>{delete d.items.find(x=>x.id===o.basis.ruleId).parts[0].predicateId;},d=>{d.items.find(x=>x.id===o.basis.ruleId).parts[1].met=null;},d=>{d.items.find(x=>x.id===o.basis.ruleId).parts.reverse();},d=>{d.items.push(structuredClone(d.items.find(x=>x.id===o.basis.ruleId)));},d=>{d.items.find(x=>x.id===o.basis.ruleId).targets=['amount'];}]){
  const d=structuredClone(details);change(d);assert.equal(debtPlainEvidence(o,d),null);
 }
 assert.equal(debtPlainEvidence(o,undefined),null);
 const scoped=makeQimenReport(castQimen('2026-01-31T08:00'),{...form,questions:'借款本金能否收回？\n何时追回借款？\n工程款能否到账？',questionCriteria:[]});
 assert(scoped.questions.every(q=>!q.plainAnswer.observations.some(o=>o.basis)));
});

test('新说明封存和导出同源，改写可发现，旧档缺字段不补造且遮蔽包不携带条件链',async()=>{
 const r=report('2026-01-31T08:00'),q=r.questions[0],o=q.plainAnswer.observations.find(o=>o.basis),saved=structuredClone(o);
 q.reasoning.debt.ruleDetails.items.find(d=>d.id===o.basis.ruleId).parts[0].fact='专业快照修改测试';assert.deepEqual(o,saved);
 const md=qimenMarkdown(r);assert(md.includes(o.text));assert(md.includes(q.plainAnswer.evidenceGuide));
 const old=structuredClone(r);for(const q of old.questions){delete q.plainAnswer.evidenceGuide;for(const o of q.plainAnswer.observations)delete o.basis;}
 assert.doesNotMatch(qimenMarkdown(old),/不表示现实中一定有三个人/);
 const sealed=await sealQimenRecord({id:'debt-plain-evidence',report:{...r,caseInfo:{...r.caseInfo,purpose:'前瞻观察'}},feedback:{actual:''}});
 assert.equal((await verifyQimenRecord(sealed)).status,'valid');
 assert.doesNotMatch(JSON.stringify(await buildResultMaskedPacket([sealed])),/GY-QM-DEBT-PLAIN-EVIDENCE|本题已同时对应两项传统条件/);
 sealed.report.questions[0].plainAnswer.observations.find(o=>o.basis).basis.parts[0].met=false;
 assert.equal((await verifyQimenRecord(sealed)).status,'invalid');
});
