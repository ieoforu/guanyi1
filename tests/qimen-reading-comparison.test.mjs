import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {sealQimenRecord,appendQimenReading,appendQimenFeedback,verifyQimenRecord,digest} from '../src/qimenAudit.js';
import {emptyIndependentReading,readingBinding,readingCase} from '../src/qimenIndependent.js';
import {emptyQuestionResults} from '../src/qimenQuestionResults.js';
import {buildResultMaskedPacket} from '../src/qimenValidation.js';
import {buildReadingComparison} from '../src/qimenReadingComparison.js';
import {qimenMarkdown} from '../src/qimenExport.js';
async function base(purpose='前瞻观察'){
 const report=makeQimenReport(castQimen('2026-01-15T08:00'),{asker:'核对流程合成测试',purpose,category:'求职',methodCase:'civil-job-self',deadline:'2026-01-31',success:'仅用于程序核验',questions:'能否取得这份工作？\n能否收到书面通知？\n何时取得工作？'});report.createdAt='2026-01-15T01:00:00Z';
 return sealQimenRecord({id:'reading-comparison-test',report,feedback:{result:'未到期',actual:'',actualDate:'',timing:'未核实'}},{at:'2026-01-15T01:00:00Z'});
}
async function reading(record,at='2026-01-15T03:00:00Z',unknown=true,timing={status:'给出窗口',from:'2026-01-16',to:'2026-01-16',reason:'TEST_WINDOW'}){
 const c=readingCase(record);c.caseDigest=await digest(readingBinding(c));const r=emptyIndependentReading(c);Object.assign(r,{id:'comparison-reader',reader:'合成测试解读人',method:'仅为核对程序测试',writtenAt:'2026-01-15T02:00:00Z',resultUnknown:unknown});
 for(const [i,a]of r.answers.entries()){Object.assign(a,{outcome:['达成','不达成','不判断'][i],reason:'TEST_ONLY',sources:['SQ-JOB'],baseline:{outcome:['不达成','部分达成','不判断'][i],reason:'TEST_BASELINE'},actionChange:{status:i===0?'有':'未说明',note:i===0?'合成测试的行动改变':''}});a.timing=structuredClone(timing);}
 return appendQimenReading(record,r,at);
}
function feedback(record,occurredOn='2026-01-16',observedOn='2026-01-17'){
 const qr=emptyQuestionResults(record.report);for(const [i,a]of qr.answers.entries())Object.assign(a,{outcome:i===1?'部分达成':'达成',occurredOn,observedOn,timing:'期限内',evidence:'COMPARISON_RESULT_SECRET'});
 return {result:'部分达成',actual:'仅为核对流程合成数据',actualDate:occurredOn,timing:'期限内',questionResults:qr};
}
test('逐题结果和基线分别对照：值相同不成为命中，日期落窗也不成为整题命中',async()=>{
 let r=await reading(await base());r=await appendQimenFeedback(r,feedback(r),'2026-01-17T04:00:00Z');const before=JSON.stringify(r),v=buildReadingComparison(r),a=v.readings[0].answers;
 assert.equal(a[0].resultComparison,'recorded-same');assert.equal(a[0].baselineComparison,'recorded-different');assert.equal(a[1].resultComparison,'recorded-different');assert.equal(a[1].baselineComparison,'recorded-same');assert.equal(a[1].timingComparison,'date-inside');assert.equal(a[2].resultComparison,'not-judged');assert.equal(a[2].baselineComparison,'not-judged');
 assert(a.every(x=>x.validatedHit===null));assert.equal(v.accuracy,null);assert(a[0].actionChange.note.includes('合成测试'));assert(a[1].gates.some(g=>g.id==='RULE-SCOPE-UNVERIFIED'));assert(!a[0].gates.some(g=>g.id==='RULE-SCOPE-UNVERIFIED'));assert.equal(JSON.stringify(r),before);assert.equal((await verifyQimenRecord(r)).status,'valid');
});
test('未逐题记录、尚未发生和无法核实不当失败；无发生日期不判断应期匹配',async()=>{
 let r=await reading(await base());const f=feedback(r);Object.assign(f.questionResults.answers[0],{outcome:'尚未发生',occurredOn:'',timing:'尚未发生'});Object.assign(f.questionResults.answers[1],{outcome:'无法核实',occurredOn:'',timing:'未核实'});Object.assign(f.questionResults.answers[2],emptyQuestionResults(r.report).answers[2]);r=await appendQimenFeedback(r,f,'2026-01-17T04:00:00Z');const a=buildReadingComparison(r).readings[0].answers;
 assert.equal(a[0].resultComparison,'pending');assert.equal(a[1].resultComparison,'pending');assert(a.every(x=>x.timingComparison==='no-event-date'));assert.equal(a[2].actual,'未记录');
});
test('导入晚于真实事件与同日先后不明分开，较早自报撰写时间不能补证',async()=>{
 for(const [at,gate]of [['2026-01-17T01:00:00Z','EVENT-BEFORE-IMPORT'],['2026-01-16T01:00:00Z','SAME-DAY-ORDER-UNKNOWN']]){
  let r=await reading(await base(),at);r=await appendQimenFeedback(r,feedback(r),'2026-01-18T01:00:00Z');const a=buildReadingComparison(r).readings[0].answers[0];assert(a.gates.some(g=>g.id===gate));assert.equal(a.resultComparison,'recorded-same');assert.equal(a.validatedHit,null);
 }
});
test('窗口含首尾日期；UTC导入时间先换北京时间再判断同日，无窗口不比较日期',async()=>{
 for(const [occurred,status]of [['2026-01-16','date-inside'],['2026-01-17','date-inside'],['2026-01-18','date-outside']]){let r=await reading(await base(),'2026-01-15T03:00:00Z',true,{status:'给出窗口',from:'2026-01-16',to:'2026-01-17',reason:'TEST_BOUNDARY'});r=await appendQimenFeedback(r,feedback(r,occurred,'2026-01-19'),'2026-01-19T04:00:00Z');assert.equal(buildReadingComparison(r).readings[0].answers[0].timingComparison,status);}
 for(const [at,same]of [['2026-01-15T15:59:00Z',false],['2026-01-15T16:30:00Z',true]]){let r=await reading(await base(),at,true,{status:'未判断',from:'',to:'',reason:'TEST_NO_WINDOW'});r=await appendQimenFeedback(r,feedback(r),'2026-01-17T04:00:00Z');const a=buildReadingComparison(r).readings[0].answers[0];assert.equal(a.gates.some(g=>g.id==='SAME-DAY-ORDER-UNKNOWN'),same);assert.equal(a.timingComparison,'no-window');}
});
test('界面测试、非前瞻、已知结果和导入前回访各自保留，不由结果一致解除',async()=>{
 for(const purpose of ['界面测试','研习记录']){let r=await base(purpose);r=await appendQimenFeedback(r,feedback(r),'2026-01-17T01:00:00Z');r=await reading(r,'2026-01-18T01:00:00Z',false);const v=buildReadingComparison(r).readings[0];assert(v.gates.some(g=>g.id===(purpose==='界面测试'?'TEST-ONLY':'NOT-PROSPECTIVE')));assert(v.gates.some(g=>g.id==='RESULT-KNOWN'));assert(v.gates.some(g=>g.id==='FEEDBACK-BEFORE-IMPORT'));assert(v.answers.every(a=>a.gates.some(g=>g.id==='QUESTION-FEEDBACK-BEFORE-IMPORT')));assert.equal((await verifyQimenRecord(r)).status,'valid');}
});
test('原期限未过的不达成须核终局；更正使用当前回访，原解读及旧回访不改写',async()=>{
 let r=await reading(await base());r=await appendQimenFeedback(r,feedback(r),'2026-01-17T04:00:00Z');const old=JSON.stringify(r),f=feedback(r);Object.assign(f.questionResults.answers[0],{outcome:'不达成',occurredOn:'',timing:'未核实'});const next=await appendQimenFeedback(r,f,'2026-01-18T04:00:00Z'),a=buildReadingComparison(next).readings[0].answers[0];
 assert.equal(a.resultComparison,'recorded-different');assert.equal(a.feedbackRevisions,2);assert(a.gates.some(g=>g.id==='EARLY-FAILURE-NEEDS-REVIEW'));assert.equal(JSON.stringify(r),old);assert.deepEqual(next.readings,r.readings);assert.equal(next.events[2].payload.feedback.questionResults.answers[0].outcome,'达成');assert.equal((await verifyQimenRecord(next)).status,'valid');
});
test('旧版无逐题结果不借整件事项回访补造；当前核对导出说明身份，遮蔽包不泄露分析',async()=>{
 let r=await reading(await base());r=await appendQimenFeedback(r,{result:'按期全部达成',actual:'整件事已达成，仅合成测试',actualDate:'2026-01-16',timing:'期限内'},'2026-01-17T04:00:00Z');const before=JSON.stringify(r),v=buildReadingComparison(r);assert(v.readings[0].answers.every(a=>a.actual==='未记录'&&a.timingComparison==='no-event-date'));
 const md=qimenMarkdown(r.report,r);assert.match(md,/## 当前逐题核对视图/);assert.match(md,/GY-QM-READING-COMPARISON-0.4/);assert.equal(JSON.stringify(r),before);
 const packet=await buildResultMaskedPacket([r]);assert.doesNotMatch(JSON.stringify(packet),/GY-QM-READING-COMPARISON|resultComparison|COMPARISON_RESULT_SECRET|comparison-reader|TEST_BASELINE/);
 assert.equal(buildReadingComparison({...r,readings:[]}).readings.length,0);
});
