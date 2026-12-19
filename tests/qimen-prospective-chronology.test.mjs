import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {reviewProspectiveChronology,applyProspectiveChronology} from '../src/qimenProspectiveChronology.js';
import {sealQimenRecord,verifyQimenRecord} from '../src/qimenAudit.js';
import {buildValidationInventory} from '../src/qimenValidationInventory.js';
import {buildResultMaskedPacket} from '../src/qimenValidation.js';
import {qimenMarkdown} from '../src/qimenExport.js';
const form={asker:'前瞻时间合成核验',purpose:'前瞻观察',category:'求职',methodCase:'civil-job-self',questions:'能否取得这份工作？',success:'取得所问文职工作',deadline:'2024-12-31'};
const report=extra=>makeQimenReport(castQimen('2024-12-24T22:00'),{...form,...extra});

test('按固定UTC+8核对生成日及分钟，午夜边界、时区偏移和历史夏令时不混用',()=>{
 const base={createdAt:'2026-01-01T16:00:00.000Z',chartInput:'2026-01-02T00:00',deadline:'2026-01-02'};
 const exact=reviewProspectiveChronology(base);assert.equal(exact.generatedBeijingDay,'2026-01-02');assert.equal(exact.chartRelation,'same-minute');assert.equal(exact.deadlineRelation,'same-day');assert(exact.localTimeGatePassed);
 assert.deepEqual(reviewProspectiveChronology({...base,createdAt:'2026-01-02T00:00:00+08:00'}).issues,[]);
 const future=reviewProspectiveChronology({...base,createdAt:'2026-01-01T15:59:59.999Z'});assert.equal(future.chartRelation,'future-minute');assert(future.issues.some(g=>g.id==='PROSPECTIVE-CHART-IN-FUTURE'));
 const ended=reviewProspectiveChronology({...base,deadline:'2026-01-01'});assert.equal(ended.deadlineRelation,'ended');assert(!ended.localTimeGatePassed);
 const summer=reviewProspectiveChronology({createdAt:'1988-06-01T15:30:00Z',chartInput:'1988-06-01T23:30',deadline:'1988-06-01'});assert.equal(summer.generatedBeijingDay,'1988-06-01');assert(summer.localTimeGatePassed);
 for(const createdAt of [undefined,'2026-02-30T00:00:00Z','2026-01-01T24:00:00Z','2026-01-01T00:00:00','2026-01-01T00:00:00+99:00','9999-12-31T23:00:00Z']){
  const r=reviewProspectiveChronology({...base,createdAt});assert.equal(r.generatedBeijingDay,null);assert(r.issues.some(g=>g.id==='PROSPECTIVE-GENERATION-TIME-UNKNOWN'));
 }
});

test('已过期或未来起局不登记新的前瞻预测，仍保留研习能力及其他门槛，不改变原输入',()=>{
 const original={...form},r=report(),q=r.questions[0];assert.deepEqual(form,original);
 assert.equal(r.registrationReview.createdAt,r.createdAt);assert(r.registrationReview.applies);assert.equal(q.ruleAssessment.issued,false);assert.equal(q.ruleAssessment.forecast,null);
 assert(q.ruleAssessment.gates.some(g=>g.id==='PROSPECTIVE-DEADLINE-ENDED'));assert.match(q.plainAnswer.answer,/期限已经结束/);assert.deepEqual(q.plainAnswer.observations,[]);assert(!q.plainAnswer.jobReview);assert.match(q.conclusion,/未登记新的前瞻预测/);
 const study=report({purpose:'研习记录'});assert.equal(study.registrationReview.applies,false);assert.equal(study.questions[0].ruleAssessment.issued,true);assert.equal(study.questions[0].ruleAssessment.forecast.registeredAsPrediction,false);
 const later=makeQimenReport(castQimen('2099-12-31T12:00'),{...form,deadline:'2099-12-31'}).questions[0];assert(later.ruleAssessment.gates.some(g=>g.id==='PROSPECTIVE-CHART-IN-FUTURE'));assert.equal(later.ruleAssessment.forecast,null);assert.match(later.plainAnswer.answer,/起局时间尚未到/);
 const assessment={issued:true,forecast:{outcome:'达成'},gates:[{id:'existing',reason:'原有条件'}]},before=JSON.stringify(assessment),held=applyProspectiveChronology(assessment,r.registrationReview,'前瞻观察');assert.equal(JSON.stringify(assessment),before);assert.equal(held.forecast,null);assert.equal(held.gates[0].id,'existing');
});

test('旧前瞻声明按其原生成时点派生核查，不补当前时间，不改旧判定或减少声明分母',async()=>{
 const records=[];
 for(const [id,createdAt,deadline] of [['old-open','2024-12-24T14:00:00Z','2025-12-31'],['old-ended','2026-01-01T00:00:00Z','2024-12-31'],['old-future','2024-12-24T13:00:00Z','2025-12-31'],['old-unknown',undefined,'2025-12-31']]){
  // Synthetic old declarations: the new report path deliberately does not
  // create these registrations. Preserve their saved fields for the audit.
  const r=report({purpose:'研习记录',deadline});r.reportVersion='GY-QM-REPORT-0.2.58';delete r.registrationReview;r.caseInfo.purpose='前瞻观察';r.questions[0].ruleAssessment.forecast.registeredAsPrediction=true;
  if(createdAt)r.createdAt=createdAt;else delete r.createdAt;
  records.push(await sealQimenRecord({id,report:r,feedback:{actual:''}}));
 }
 const before=JSON.stringify(records),inventory=await buildValidationInventory(records);
 assert.equal(inventory.schema,'GY-QM-VALIDATION-INVENTORY-4');assert.equal(inventory.dispositions.prospectiveDeclared,4);assert.equal(inventory.prospectiveQuestions,4);assert.equal(inventory.issuedQuestions,4);
 assert.deepEqual(inventory.registrationChronology,{localTimeGatePassedRecords:1,withIssuesRecords:3,unknownGenerationRecords:1,endedDeadlineRecords:1,futureChartRecords:1});
 assert.equal(inventory.cohorts.flatMap(c=>c.questions).find(q=>q.recordId==='old-open').registrationReview.deadlineRelation,'future-day');assert.equal(inventory.validatedSampleCount,null);assert.equal(JSON.stringify(records),before);
});

test('前瞻时间核对封存、专业门槛及导出同源，旧快照不补造，遮蔽包不泄露核对解释',async()=>{
 const r=report(),q=r.questions[0],saved=structuredClone(q.ruleAssessment.registrationReview);r.registrationReview.issues[0].reason='顶层快照修改测试';assert.deepEqual(q.ruleAssessment.registrationReview,saved);
 const md=qimenMarkdown(r);assert(md.includes('本地前瞻时间核对'));assert(md.includes(q.plainAnswer.answer));assert(md.includes(saved.issues[0].reason));
 const old=report({purpose:'研习记录'});delete old.registrationReview;const before=JSON.stringify(old);assert(!qimenMarkdown(old).includes('## 本地前瞻时间核对'));assert.equal(JSON.stringify(old),before);
 const record=await sealQimenRecord({id:'prospective-time',report:report(),feedback:{actual:''}});assert.equal((await verifyQimenRecord(record)).status,'valid');
 assert.doesNotMatch(JSON.stringify(await buildResultMaskedPacket([record])),/GY-QM-PROSPECTIVE-CHRONOLOGY|registrationReview|期限已经结束/);
 record.report.registrationReview.localTimeGatePassed=true;assert.equal((await verifyQimenRecord(record)).status,'invalid');
});
