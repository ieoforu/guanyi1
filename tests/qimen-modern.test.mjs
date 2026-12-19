import test from 'node:test';
import assert from 'node:assert/strict';
import {reactive} from 'vue';
import {buildQimenPlate,castQimen,makeQimenReport} from '../src/qimen.js';
import {resolveModernRoles,buildModernStudy} from '../src/qimenModern.js';
import {MODERN_STUDY,MODERN_BOOK_EXAMPLE_AUDIT} from '../src/data/qimenModernStudy.js';
import examples from './fixtures/qimen/modern-book-examples.json' with {type:'json'};
import {sealQimenRecord,verifyQimenRecord} from '../src/qimenAudit.js';
import {buildResultMaskedPacket,reviewReadiness} from '../src/qimenValidation.js';
import {qimenMarkdown} from '../src/qimenExport.js';

const form=(extra={})=>({asker:'本人',category:'回款',methodCase:'debt-collection',purpose:'回顾研读',questions:'这笔借款能否全额收回？\n何时实际到账？',deadline:'2026-12-31',success:'全部本息实际到账',...extra});

test('原书三例手录位置：指定局核取用，日期盘匹配另行判断，不能强改局数通过',()=>{
 assert.equal(examples.sourceSha256,MODERN_STUDY.sources[0].sha256);
 for(const e of examples.examples){
  const dateChart=castQimen(e.date),preset=buildQimenPlate(e),method=e.id.includes('JOB')?'civil-job-self':'debt-collection';
  assert.equal(preset.chief.star,e.chiefStar,e.id);assert.equal(preset.chief.starTarget,e.chiefTarget);assert.equal(preset.chief.door,e.door);assert.equal(preset.chief.doorTarget,e.doorTarget);
  const roles=resolveModernRoles(method==='civil-job-self'?dateChart:preset,method);
  assert.deepEqual(Object.fromEntries(roles.map(r=>[r.id,r.palace])),e.roles,e.id);
  if(e.debtorStar)assert.equal(roles.find(r=>r.id==='debtor').symbol,e.debtorStar);
  assert.equal(dateChart.ju===e.ju,e.calendarMatch,e.id);
  if(!e.calendarMatch){assert.equal(dateChart.ju,e.currentJu);assert.equal(dateChart.nextTerm,e.nextTerm);assert.equal(dateChart.nextTermAt,e.nextTermAt);assert.notEqual(dateChart.chief.star,preset.chief.star);}
 }
});

test('天乙取本位星的天盘落宫，角色同宫仍分开，满足组合不转成事件预测',()=>{
 const e=examples.examples[0],chart=castQimen(e.date),before=JSON.stringify(chart),study=buildModernStudy(chart,form());
 assert.equal(study.roles.find(r=>r.id==='debtor').palace,6);assert.match(study.roles.find(r=>r.id==='debtor').basis,/坤二.*天芮.*乾六/);
 assert.equal(study.conditions.find(x=>x.id==='DEBT-RECOVER').met,true);assert.equal(study.prediction,false);assert.equal(study.timing.computedDate,null);assert(study.timing.positions.every(x=>x.region==='内盘'));assert.equal(JSON.stringify(chart),before);
 const second=resolveModernRoles(buildQimenPlate(examples.examples[1]),'debt-collection');assert.equal(second.length,3);assert.equal(second[0].palace,second[1].palace);assert.notEqual(second[0].id,second[1].id);
});

test('范围必须明确匹配，货款不由关键词套讨债，类别改变后旧范围不能混用',()=>{
 const chart=castQimen('2026-11-14T10:00');
 assert.equal(buildModernStudy(chart,form({methodCase:''})).roles.length,0);
 assert.throws(()=>buildModernStudy(chart,form({category:'求职'})),/不匹配/);
 assert.throws(()=>resolveModernRoles(chart,'unregistered'),/尚未登记/);
 const cooperation=buildModernStudy(chart,form({category:'合作',methodCase:'joint-business'}));assert.deepEqual(cooperation.roles.map(x=>x.id),['self','partner','profit']);assert.equal(cooperation.conditions.length,0);assert.equal(cooperation.prediction,false);
});

test('现代研读与古典墓法分开保存，报告、摘要、导出均固定本次版本',async()=>{
 const input=reactive(form()),report=makeQimenReport(castQimen('2026-11-14T10:00'),input);input.methodCase='';
 assert.equal(report.modernStudy.methodCase,'debt-collection');assert.equal(report.modernStudy.reference.primarySource,'SQ-2011');assert.match(report.modernStudy.conflicts.find(x=>x.id==='MC-TOMB').finding,/乾六或坤二/);
 assert.equal(report.rulesSnapshot.find(x=>x.id==='TOMB-01').decision.includes('乙坤二'),true);assert.equal(report.questions.every(q=>q.status==='未形成可验证预测'),true);
 const md=qimenMarkdown(report);assert.match(md,/讨债方/);assert.match(md,/原文件SHA-256 4c8609/);assert.match(md,/PDF 243、244、245页/);
 const record=await sealQimenRecord({id:'modern-snapshot',report,feedback:{actual:''}});assert.equal((await verifyQimenRecord(record)).status,'valid');record.report.modernStudy.roles[0].palace=99;assert.equal((await verifyQimenRecord(record)).status,'invalid');
 const old=structuredClone(report);delete old.modernStudy;
 // A historical pre-modern report has no modern per-question reasoning or
 // assessment. Removing only the overview must retain saved question sources.
 const retained=structuredClone(old);assert.match(qimenMarkdown(retained),/SQ-2011/);
 for(const q of old.questions){delete q.ruleAssessment;delete q.reasoning;}
 assert.doesNotMatch(qimenMarkdown(old),/分类取用研读|SQ-2011|4c8609/);
 report.modernStudy.reference.sources[0].edition='modified snapshot';assert.notEqual(MODERN_STUDY.sources[0].edition,'modified snapshot');
});

test('结果遮蔽包保留同版文献和选定取法，移除本报告组合解读，不计入预测命中',async()=>{
 const report=makeQimenReport(castQimen('2026-11-14T10:00'),form({purpose:'前瞻观察'})),record=await sealQimenRecord({id:'modern-masked',report,feedback:{actual:''}});
 record.report.modernStudy.conditions[0].meaning='ORIGINAL_READING_ANCHOR';
 // Reseal this deliberately edited fixture; a real sealed record cannot be edited.
 const sealed=await sealQimenRecord({id:'modern-masked-2',report:record.report,feedback:{actual:''}}),packet=await buildResultMaskedPacket([sealed]);
 assert.equal(packet.cases[0].question.methodCase,'debt-collection');assert.equal(packet.cases[0].modernReference.primarySource,'SQ-2011');assert.doesNotMatch(JSON.stringify(packet),/ORIGINAL_READING_ANCHOR|DEBT-RECOVER/);assert.equal(reviewReadiness(sealed).predictionCount,0);
 for(const e of MODERN_BOOK_EXAMPLE_AUDIT)assert(!JSON.stringify(packet).includes(e.result),'教学例已知结果不得随文献快照泄露');
});
