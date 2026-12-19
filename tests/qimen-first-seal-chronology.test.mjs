import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {sealQimenRecord,verifyQimenRecord,digest} from '../src/qimenAudit.js';
import {reviewFirstSealChronology} from '../src/qimenFirstSealChronology.js';
import {buildValidationInventory} from '../src/qimenValidationInventory.js';
import {buildReadingComparison} from '../src/qimenReadingComparison.js';
import {qimenMarkdown} from '../src/qimenExport.js';
async function sample(id,at,createdAt='2024-12-24T14:00:00Z'){
 const report=makeQimenReport(castQimen('2024-12-24T22:00'),{asker:'首次封存合成核验',purpose:'研习记录',category:'求职',methodCase:'civil-job-self',questions:'能否取得这份工作？',success:'取得所问文职工作',deadline:'2025-12-31'});
 // Synthetic historical declarations, not newly registered real predictions.
 report.createdAt=createdAt;report.caseInfo.purpose='前瞻观察';report.questions[0].ruleAssessment.forecast.registeredAsPrediction=true;
 return sealQimenRecord({id,report,feedback:{actual:''}},{at});
}
test('生成时未过期不能掩盖首次封存已过期，UTC+8截止日午夜边界单独核对',async()=>{
 const inTime=await sample('within','2025-12-31T15:59:59Z'),late=await sample('late','2025-12-31T16:00:00Z');
 assert.equal((await verifyQimenRecord(late)).status,'valid');
 assert(reviewFirstSealChronology(inTime).localTimeGatePassed);
 const r=reviewFirstSealChronology(late);assert.equal(r.sealedBeijingDay,'2026-01-01');assert.equal(r.deadlineRelationAtSeal,'ended');assert(r.eventBound);assert(r.issues.some(g=>g.id==='FIRST-SEAL-AFTER-DEADLINE'));assert(!r.localTimeGatePassed);
 const records=[inTime,late],before=JSON.stringify(records),inventory=await buildValidationInventory(records);
 assert.equal(inventory.registrationChronology.localTimeGatePassedRecords,2);assert.deepEqual(inventory.firstSealChronology,{localTimeGatePassedRecords:1,withIssuesRecords:1,endedDeadlineRecords:1,beforeGenerationRecords:0,unknownSealTimeRecords:0});
 assert.equal(inventory.prospectiveQuestions,2);assert.equal(inventory.issuedQuestions,2);assert.equal(inventory.validatedSampleCount,null);assert.equal(JSON.stringify(records),before);
});
test('封存早于生成、无效时点、未绑定首事件和补封存分别保留，缺失不拿现在补齐',async()=>{
 const reverse=await sample('reverse','2024-12-24T14:00:00Z','2024-12-24T14:00:00.001Z');assert(reviewFirstSealChronology(reverse).issues.some(g=>g.id==='FIRST-SEAL-BEFORE-GENERATION'));
 await assert.rejects(sample('invalid-date','2026-02-30T00:00:00Z'),/封存时间无效/);
 // Historical malformed-time fixture only. Rebuild this synthetic event's
 // hash to prove matching hashes no longer make an impossible date valid.
 const invalid=await sample('historical-invalid','2024-12-24T14:00:00Z');invalid.seal.sealedAt=invalid.events[0].at='2026-02-30T00:00:00Z';
 const {hash,...body}=invalid.events[0];invalid.events[0].hash=await digest(body);
 assert.equal((await verifyQimenRecord(invalid)).status,'invalid');assert.equal(reviewFirstSealChronology(invalid).sealedBeijingDay,null);
 assert(reviewFirstSealChronology(invalid).issues.some(g=>g.id==='FIRST-SEAL-TIME-UNKNOWN'));
 const base=await sample('base','2024-12-24T14:00:00Z');
 for(const [mutate,id] of [[r=>delete r.report.createdAt,'FIRST-SEAL-GENERATION-UNKNOWN'],[r=>r.events[0].at='2024-12-24T14:01:00Z','FIRST-SEAL-EVENT-NOT-BOUND'],[r=>r.seal.legacy=true,'FIRST-SEAL-LEGACY']]){const r=structuredClone(base);mutate(r);assert(reviewFirstSealChronology(r).issues.some(g=>g.id===id));}
});
test('独立解读派生对照与导出保留首次封存提示，不重算或改写原倾向',async()=>{
 const record=await sample('late-reading','2026-01-01T00:00:00Z');
 // A minimal view-only reading exercises the common warning projection;
 // independent import/schema validation is covered by its own workflow tests.
 record.readings=[{id:'view-only',reader:'合成视图',resultUnknown:true,importedAt:'2026-01-02T00:00:00Z',answers:[]}];
 const before=JSON.stringify(record),view=buildReadingComparison(record);
 assert.equal(view.version,'GY-QM-READING-COMPARISON-0.4');assert(view.readings[0].gates.some(g=>g.id==='FIRST-SEAL-AFTER-DEADLINE'));assert.equal(view.accuracy,null);
 assert(qimenMarkdown(record.report,record).includes('首次封存时原判断期限已经结束'));assert.equal(JSON.stringify(record),before);
});
