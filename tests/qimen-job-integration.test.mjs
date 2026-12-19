import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {buildModernStudy} from '../src/qimenModern.js';
import {qimenMarkdown} from '../src/qimenExport.js';
import {sealQimenRecord,verifyQimenRecord} from '../src/qimenAudit.js';
import {buildResultMaskedPacket} from '../src/qimenValidation.js';
import external from './fixtures/qimen/external-0.2.1.json' with {type:'json'};
const form={asker:'综合核验',category:'求职',methodCase:'civil-job-self',purpose:'界面测试',deadline:'2026-12-31',success:'仅核依据，不作预测',questions:'能否取得这份工作？\n何时取得这份工作？\n能否收到书面录用？'};
const integration=s=>s.reading.synthesis.integration;
test('六项支持齐全与飞干格并存：不以支持覆盖制约，白话明确解释为何未确认录用',()=>{
 const r=makeQimenReport(castQimen('2026-01-15T16:00'),form),s=r.modernStudy,i=integration(s);
 assert.equal(s.reading.compounds[0].met,true);assert.equal(i.status,'support-with-constraints');assert(i.conditions.some(g=>g.names.includes('飞干格')));assert.equal(i.outcome,null);
 assert.match(r.questions[0].plainAnswer.answer,/支持.*制约/);assert.match(r.questions[0].plainAnswer.explanation,/条件已经齐全/);assert.equal(r.questions[0].plainAnswer.outcome,null);
 assert(!r.questions[1].reasoning.synthesis);assert(!r.questions[2].reasoning.synthesis);
});
test('同一实际丙庚位置兼荧入太白与悖格，三吉门例外只限定悖格',()=>{
 const s=buildModernStudy(castQimen('2026-01-01T08:00'),form),g=integration(s).conditions.find(g=>g.names.includes('悖格')&&g.names.includes('荧入太白'));
 assert(g);assert.equal(g.rules.find(r=>r.name==='悖格').status,'exception-qualified');assert.equal(g.rules.find(r=>r.name==='荧入太白').status,'retained-context');assert.equal(g.rules.find(r=>r.name==='荧入太白').exceptions.length,0);
 assert(g.sourceRefs.some(r=>r.printedPages.includes(127)));assert(g.sourceRefs.some(r=>r.printedPages.includes(132)));
});
test('日干年命共用同一事实不重复登记，支持差异不选择有利路径',()=>{
 const same=integration(buildModernStudy(castQimen('2026-01-15T16:00'),{...form,natalGz:'己巳'}));assert(same.paths.find(p=>p.roleId==='natal').sharedWith);assert.equal(new Set(same.conditions.map(g=>g.id)).size,same.conditions.length);
 const fly=same.conditions.find(g=>g.names.includes('飞干格'));assert(fly.roleIds.includes('self')&&fly.roleIds.includes('natal'));assert.equal(same.locationCautions.length,1);
 const different=integration(buildModernStudy(castQimen('2026-01-15T16:00'),{...form,natalGz:'甲寅'}));assert.equal(different.status,'paths-differ');assert.equal(different.outcome,null);
});
test('1080盘综合事实去重、例外不跨格使用，不改变基盘、不投票生成成败',()=>{
 let complete=0,qualified=0;
 for(const f of external.fixtures){const c=castQimen(f.input),before=JSON.stringify(c),s=buildModernStudy(c,form),i=integration(s);
  if(i.paths.some(p=>p.complete))complete++;assert.equal(i.outcome,null);assert.equal(JSON.stringify(c),before);assert.equal(new Set(i.conditions.map(g=>g.id)).size,i.conditions.length);
  for(const g of i.conditions)for(const rule of g.rules)if(rule.status==='exception-qualified'){qualified++;assert.equal(rule.name,'悖格');assert(rule.exceptions.length);}
  assert.match(i.boundary,/不构成独立票数/);
 }
 assert(complete>0&&qualified>0);
});
test('综合优先级待核随报告导出和封存，旧档不补新综合，遮蔽包不携带原分析',async()=>{
 const r=makeQimenReport(castQimen('2026-01-15T16:00'),form),md=qimenMarkdown(r);assert.match(md,/GY-QM-JOB-INTEGRATION-0.2/);assert.match(md,/SQ-JOB-INTEGRATION 正文129、132、146、190页/);
 const old=structuredClone(r);delete old.modernStudy.reading.synthesis.integration;for(const q of old.questions)if(q.reasoning.synthesis)delete q.reasoning.synthesis.integration;assert.doesNotMatch(qimenMarkdown(old),/GY-QM-JOB-INTEGRATION-0.2/);
 const record=await sealQimenRecord({id:'integration',report:{...r,caseInfo:{...r.caseInfo,purpose:'前瞻观察'}},feedback:{actual:''}}),packet=await buildResultMaskedPacket([record]);assert.doesNotMatch(JSON.stringify(packet),/GY-QM-JOB-INTEGRATION-0.2|exception-qualified|support-with-constraints/);
 record.report.questions[0].reasoning.synthesis.integration.conditions[0].rules[0].status='cleared';assert.equal((await verifyQimenRecord(record)).status,'invalid');
});
