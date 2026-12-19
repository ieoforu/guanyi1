import test from 'node:test';
import assert from 'node:assert/strict';
import {auditTimingWindowChronology} from '../src/qimenTimingChronology.js';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {sealQimenRecord,appendQimenReading,appendQimenFeedback,verifyQimenRecord,digest} from '../src/qimenAudit.js';
import {emptyIndependentReading,readingBinding,readingCase} from '../src/qimenIndependent.js';
import {emptyQuestionResults} from '../src/qimenQuestionResults.js';
import {buildReadingComparison} from '../src/qimenReadingComparison.js';
import {buildResultMaskedPacket} from '../src/qimenValidation.js';
import {qimenMarkdown} from '../src/qimenExport.js';
const window={status:'给出窗口',from:'2026-01-16',to:'2026-01-17',reason:'合成测试窗口'};

test('按北京时间区分窗口未开始、同日起始、已开始和已结束，不将UTC日期当本地日期',()=>{
 for(const [at,status]of [['2026-01-15T15:59:59Z','future'],['2026-01-15T16:00:00Z','same-day'],['2026-01-16T16:00:00Z','started'],['2026-01-17T16:00:00Z','ended']]){
  const r=auditTimingWindowChronology(window,{writtenAt:at,importedAt:at});
  assert.equal(r.written.status,status);assert.equal(r.imported.status,status);
  assert.equal(r.gates.length,status==='future'?0:2);
 }
 assert.deepEqual(auditTimingWindowChronology(window,{writtenAt:'2026-01-16T00:00:00+08:00'}).written,auditTimingWindowChronology(window,{writtenAt:'2026-01-15T16:00:00Z'}).written);
 assert.equal(auditTimingWindowChronology(window).written.status,'unknown-time');
 assert.equal(auditTimingWindowChronology({...window,from:'2026-02-30'}).written.status,'invalid-window');
 assert.equal(auditTimingWindowChronology({status:'未判断'}).gates.length,0);
});

async function recordWithReading({writtenAt='2026-01-15T02:00:00Z',importedAt='2026-01-18T02:00:00Z'}={}){
 const report=makeQimenReport(castQimen('2026-01-15T08:00'),{asker:'应期先后合成测试',purpose:'前瞻观察',category:'求职',methodCase:'civil-job-self',deadline:'2026-01-31',success:'取得所问文职工作',questions:'能否取得这份工作？'});
 report.createdAt='2026-01-15T01:00:00Z';
 let record=await sealQimenRecord({id:'window-chronology',report,feedback:{result:'未到期',actual:'',timing:'未核实'}},{at:report.createdAt});
 const c=readingCase(record);c.caseDigest=await digest(readingBinding(c));const reading=emptyIndependentReading(c);
 Object.assign(reading,{id:'synthetic-reader',reader:'合成解读人',method:'程序核对，不是真实预测',writtenAt,resultUnknown:true});
 Object.assign(reading.answers[0],{outcome:'达成',reason:'仅为程序测试',sources:['SQ-JOB'],timing:structuredClone(window),baseline:{outcome:'不判断',reason:'合成基线'},actionChange:{status:'无',note:''}});
 return appendQimenReading(record,reading,importedAt);
}

test('没有实际结果也先标出已结束窗口；较早自报撰写时间不能解除导入时序问题',async()=>{
 const r=await recordWithReading(),before=JSON.stringify(r),a=buildReadingComparison(r).readings[0].answers[0];
 assert.equal(a.timingComparison,'no-event-date');assert.equal(a.timingChronology.written.status,'future');assert.equal(a.timingChronology.imported.status,'ended');
 assert(a.gates.some(g=>g.id==='TIMING-WINDOW-IMPORT'&&g.status==='ended'));assert(!a.gates.some(g=>g.id==='EVENT-BEFORE-IMPORT'));
 assert.equal(a.validatedHit,null);assert.equal(JSON.stringify(r),before);assert.equal((await verifyQimenRecord(r)).status,'valid');
 assert.match(qimenMarkdown(r.report,r),/应期窗口已经结束/);
 const packet=await buildResultMaskedPacket([r]);assert.doesNotMatch(JSON.stringify(packet),/TIMING-WINDOW-IMPORT|timingChronology|GY-QM-TIMING-WINDOW-CHRONOLOGY/);
});

test('撰写与导入分别核对，日期在窗内仍不解除晚交标记，不改变原解读或旧反馈',async()=>{
 let r=await recordWithReading({writtenAt:'2026-01-18T01:00:00Z'});
 const originals=JSON.stringify(r.readings),qr=emptyQuestionResults(r.report);
 Object.assign(qr.answers[0],{outcome:'达成',occurredOn:'2026-01-16',observedOn:'2026-01-19',timing:'期限内',evidence:'仅为合成回访，非真实案例'});
 r=await appendQimenFeedback(r,{result:'按期全部达成',actual:'合成测试',actualDate:'2026-01-16',timing:'期限内',questionResults:qr},'2026-01-19T02:00:00Z');
 const v=buildReadingComparison(r),a=v.readings[0].answers[0];
 assert.equal(a.timingComparison,'date-inside');assert(a.gates.some(g=>g.id==='TIMING-WINDOW-WRITING'&&g.status==='ended'));assert(a.gates.some(g=>g.id==='TIMING-WINDOW-IMPORT'&&g.status==='ended'));
 assert.equal(a.validatedHit,null);assert.equal(v.accuracy,null);assert.equal(JSON.stringify(r.readings),originals);assert.equal((await verifyQimenRecord(r)).status,'valid');
});
