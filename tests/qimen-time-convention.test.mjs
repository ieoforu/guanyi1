import test from 'node:test';
import assert from 'node:assert/strict';
import {parseQimenTimestamp,qimenBeijingDay} from '../src/qimenTime.js';
import {auditTimingWindowChronology} from '../src/qimenTimingChronology.js';
import {reviewProspectiveChronology} from '../src/qimenProspectiveChronology.js';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {validateQuestionResults,emptyQuestionResults} from '../src/qimenQuestionResults.js';
import {sealQimenRecord,appendQimenReading,appendQimenFeedback,verifyQimenRecord,digest} from '../src/qimenAudit.js';
import {readingCase,readingBinding,emptyIndependentReading,prepareIndependentImport} from '../src/qimenIndependent.js';
import {validateReading} from '../src/qimenReadingSchema.js';
import {buildReadingComparison} from '../src/qimenReadingComparison.js';
import {reviewRuleAssessments} from '../src/qimenRuleAssessmentReview.js';
import {qimenMarkdown} from '../src/qimenExport.js';
const form={asker:'固定时制合成核验',purpose:'界面测试',category:'求职',methodCase:'civil-job-self',questions:'能否取得这份工作？',success:'取得所问文职工作',deadline:'1990-07-31'};
test('带时区时间严格检查真实日期、时分秒与偏移，不归一化24点或无效输入',()=>{
 for(const s of ['2026-02-30T12:00:00Z','2026-01-01T24:00:00Z','2026-01-01T23:60:00Z','2026-01-01T23:59:60Z','2026-01-01T00:00:00+24:00','2026-01-01T00:00:00+08:60','2026-01-01T00:00:00','2026-01-01','0000-01-01T00:00:00Z','1900-02-29T00:00:00Z',null,0]){assert.equal(parseQimenTimestamp(s),null,String(s));assert.equal(qimenBeijingDay(s),null,String(s));}
 assert.equal(parseQimenTimestamp('1970-01-01T00:00:00Z'),0);
 assert.equal(qimenBeijingDay('2000-02-29T15:59:59.999Z'),'2000-02-29');assert.equal(qimenBeijingDay('2000-02-29T16:00:00Z'),'2000-03-01');
 assert.equal(parseQimenTimestamp('2026-01-01T00:00:00+08:00'),parseQimenTimestamp('2025-12-31T16:00:00.000Z'));
});
test('历史夏季及闰日也固定UTC+8，窗口与前瞻核对使用相同日期边界',()=>{
 const w={status:'给出窗口',from:'1990-07-02',to:'1990-07-03'};
 for(const [at,day,status]of [['1990-07-01T15:30:00Z','1990-07-01','future'],['1990-07-01T16:00:00Z','1990-07-02','same-day'],['1990-07-02T16:00:00Z','1990-07-03','started']]){
  assert.equal(qimenBeijingDay(at),day);const a=auditTimingWindowChronology(w,{writtenAt:at,importedAt:at});assert.equal(a.written.day,day);assert.equal(a.imported.status,status);
  assert.equal(reviewProspectiveChronology({createdAt:at,chartInput:'1990-07-01T08:00',deadline:'1990-07-31'}).generatedBeijingDay,day);
 }
 assert.equal(auditTimingWindowChronology(w,{writtenAt:'1990-07-01T24:00:00Z'}).written.status,'unknown-time');
 assert.equal(auditTimingWindowChronology({...w,from:'0000-01-01'}).written.status,'invalid-window');
});
async function base(){
 const report=makeQimenReport(castQimen('1990-07-01T08:00'),form);report.createdAt='1990-07-01T00:00:00Z';
 const record=await sealQimenRecord({id:'fixed-eight-synthetic',report,feedback:{actual:''}},{at:report.createdAt});
 const c=readingCase(record);c.caseDigest=await digest(readingBinding(c));const reading=emptyIndependentReading(c);
 Object.assign(reading,{id:'synthetic-reader',reader:'合成核验者',method:'仅验证程序，不是真实预测',resultUnknown:true,writtenAt:'1990-07-01T10:00:00Z'});
 Object.assign(reading.answers[0],{outcome:'达成',reason:'合成程序核验',sources:['SQ-JOB'],timing:{status:'给出窗口',from:'1990-07-02',to:'1990-07-03',reason:'合成窗口'},baseline:{outcome:'不判断',reason:'合成基线'}});
 return {record,reading,c};
}
test('回访今天按固定时制，历史午夜附近不能提前填写下一日；无时区回访与封存不接收',async()=>{
 const {record}=await base(),answers=emptyQuestionResults(record.report);Object.assign(answers.answers[0],{outcome:'达成',observedOn:'1990-07-02',occurredOn:'1990-07-01',timing:'期限内',evidence:'合成凭证'});
 assert.throws(()=>validateQuestionResults(answers,record.report,'1990-07-01T15:30:00Z'),/不能早于起局或晚于今天/);
 assert(validateQuestionResults(answers,record.report,'1990-07-01T16:00:00Z'));
 assert.throws(()=>validateQuestionResults(answers,record.report,'1990-07-02T12:00:00'),/回访时间无效/);
 await assert.rejects(sealQimenRecord(record,{at:'1990-07-01T24:00:00Z'}),/封存时间无效/);
});
test('无效撰写或导入时间整批拒绝且原记录不变，标准ISO形式仍可追加',async()=>{
 const {record,reading,c}=await base(),before=JSON.stringify(record);
 assert.throws(()=>validateReading({...reading,writtenAt:'1990-07-01T24:00:00Z'},record.report),/ISO撰写时间/);
 const packet=JSON.stringify({schema:'GY-QM-READINGS-1',cases:[{id:c.id,caseDigest:c.caseDigest,independentReading:reading}]});
 for(const at of ['1990-07-01T24:00:00Z','1990-07-01T15:30:00','1990-07-01']){
  await assert.rejects(prepareIndependentImport(packet,[record],at),/导入时间无效/);
  await assert.rejects(appendQimenReading(record,reading,at),/时间不一致/);
 }
 assert.equal(JSON.stringify(record),before);
 const imported=await prepareIndependentImport(packet,[record],'1990-07-01T15:30:00Z');assert.equal(imported.added,1);assert.equal((await verifyQimenRecord(imported.records[0])).status,'valid');
});
test('独立解读与原倾向的派生核对同用固定日，历史事件不误判早一天；历史字节不回写',async()=>{
 const {record,reading}=await base();let r=await appendQimenReading(record,reading,'1990-07-01T15:30:00Z');
 const answers=emptyQuestionResults(r.report);Object.assign(answers.answers[0],{outcome:'达成',observedOn:'1990-07-02',occurredOn:'1990-07-01',timing:'期限内',evidence:'合成凭证，不是真实案例'});
 r=await appendQimenFeedback(r,{result:'按期全部达成',actual:'合成回访',timing:'期限内',questionResults:answers},'1990-07-02T02:00:00Z');
 const before=JSON.stringify(r),view=buildReadingComparison(r),a=view.readings[0].answers[0];
 assert(a.gates.some(g=>g.id==='SAME-DAY-ORDER-UNKNOWN'));assert(!a.gates.some(g=>g.id==='EVENT-BEFORE-IMPORT'));assert.equal(a.timingChronology.imported.status,'future');assert.equal(a.validatedHit,null);
 assert(qimenMarkdown(r.report,r).includes('本题只有日期，事件与导入在同一天'));assert.equal(JSON.stringify(r),before);assert.equal((await verifyQimenRecord(r)).status,'valid');
 // Minimal derived-view fixture only: no assertion that this is a newly
 // imported or genuine historical forecast, and no saved report rewrite.
 const derived=structuredClone(r);derived.report.createdAt='1990-07-01T15:30:00Z';derived.report.questions[0].ruleAssessment={issued:true,forecast:{outcome:'达成',registeredAsPrediction:false,timing:{status:'未判断'}}};
 const review=reviewRuleAssessments(derived).answers[0];assert(review.gates.some(g=>g.includes('报告创建同日')));assert(!review.gates.some(g=>g.includes('早于原报告创建')));
 derived.report.createdAt='1990-07-01T24:00:00Z';assert(reviewRuleAssessments(derived).answers[0].gates.some(g=>g.includes('缺少有效')));
});
