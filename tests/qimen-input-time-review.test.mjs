import test from 'node:test';
import assert from 'node:assert/strict';
import lunar from 'lunar-javascript';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {reviewQimenInputTime,applyInputTimeReview} from '../src/qimenInputTimeReview.js';
import {reviewProspectiveChronology} from '../src/qimenProspectiveChronology.js';
import {reviewFirstSealChronology} from '../src/qimenFirstSealChronology.js';
import {buildValidationInventory} from '../src/qimenValidationInventory.js';
import {sealQimenRecord,verifyQimenRecord} from '../src/qimenAudit.js';
import {buildResultMaskedPacket} from '../src/qimenValidation.js';
import {qimenMarkdown} from '../src/qimenExport.js';
const form={asker:'秒级边界合成核验',purpose:'界面测试',category:'求职',methodCase:'civil-job-self',questions:'能否取得这份工作？',success:'取得所问文职工作',deadline:'2027-12-31'};
const report=(input,extra={})=>makeQimenReport(castQimen(input),{...form,...extra});
test('24节气按交节前一秒及正秒转换，子初和时辰边界保持，分钟旧接口仍可用',()=>{
 const table=lunar.Solar.fromYmdHms(2026,7,1,12,0,0).getLunar().getJieQiTable();
 for(const name of ['冬至','小寒','大寒','立春','雨水','惊蛰','春分','清明','谷雨','立夏','小满','芒种','夏至','小暑','大暑','立秋','处暑','白露','秋分','寒露','霜降','立冬','小雪','大雪']){
  const q=table[name],ms=Date.UTC(q.getYear(),q.getMonth()-1,q.getDay(),q.getHour(),q.getMinute(),q.getSecond());
  const before=castQimen(new Date(ms-1000).toISOString().slice(0,19)),at=castQimen(new Date(ms).toISOString().slice(0,19));assert.notEqual(before.term,name,name);assert.equal(at.term,name,name);
 }
 assert.notEqual(castQimen('2026-11-13T22:59:59').dayGz,castQimen('2026-11-13T23:00:00').dayGz);
 assert.notEqual(castQimen('2026-11-13T00:59:59').hourGz,castQimen('2026-11-13T01:00:00').hourGz);
 assert.equal(castQimen('2024-12-24T22:00').hourGz,castQimen('2024-12-24T22:00:00').hourGz);
 for(const s of ['2026-01-01T12:00:60','2026-01-01T24:00:00','2026-02-30T12:00:00'])assert.throws(()=>castQimen(s));
});
test('分钟内交节保留暂定盘并清除结果倾向与白话支持，精确秒数不猜选另一侧',()=>{
 const minute=report('1997-08-23T10:19'),v=minute.inputTimeReview,q=minute.questions[0];assert.equal(v.precision,'minute');assert.deepEqual(v.events,[{name:'处暑',at:'1997-08-23 10:19:11'}]);assert.equal(minute.chart.ju,2);
 assert.equal(q.ruleAssessment.issued,false);assert.equal(q.ruleAssessment.forecast,null);assert(q.ruleAssessment.gates.some(g=>g.id==='INPUT-MINUTE-CROSSES-TERM'));assert.match(q.plainAnswer.answer,/秒数尚未确定/);assert.deepEqual(q.plainAnswer.observations,[]);assert(!q.plainAnswer.jobReview);assert(q.plainAnswer.nextSteps.some(s=>s.includes('不补猜')));assert.match(q.conclusion,/交节/);
 const original={issued:true,forecast:{outcome:'达成'},gates:[]},before=JSON.stringify(original),applied=applyInputTimeReview(original,v);assert.equal(applied.forecast,null);assert.equal(JSON.stringify(original),before);
 for(const [input,ju]of [['1997-08-23T10:19:10',2],['1997-08-23T10:19:11',1]]){const r=report(input,{timePrecision:'second'});assert.equal(r.chart.ju,ju);assert.equal(r.inputTimeReview.issues.length,0);assert.equal(r.inputTimeReview.precision,'second');}
 const normal=report('2024-12-24T22:00');assert(normal.questions[0].ruleAssessment.issued);assert.equal(normal.inputTimeReview.issues.length,0);
 assert.throws(()=>report('2024-12-24T22:00',{timePrecision:'second'}),/精度与起局输入不一致/);
});
test('同一分钟内未来秒不得登记为已问测，首次封存及清单同步识别',async()=>{
 const options={createdAt:'2024-12-24T14:00:19Z',chartInput:'2024-12-24T22:00:20',deadline:'2027-12-31'},future=reviewProspectiveChronology(options);assert.equal(future.chartRelation,'future-second');assert.equal(future.chartPrecision,'second');assert(!future.localTimeGatePassed);
 assert.equal(reviewProspectiveChronology({...options,createdAt:'2024-12-24T14:00:20.999Z'}).chartRelation,'same-second');
 // Historical declaration fixture only, not a newly accepted forecast.
 const r=report(options.chartInput);r.createdAt=options.createdAt;r.caseInfo.purpose='前瞻观察';
 const record=await sealQimenRecord({id:'second-future',report:r,feedback:{actual:''}},{at:options.createdAt});assert(reviewFirstSealChronology(record).issues.some(i=>i.id==='FIRST-SEAL-BEFORE-CHART'));
 const inventory=await buildValidationInventory([record]);assert.equal(inventory.registrationChronology.futureChartRecords,1);
});
test('精度核对快照封存导出且不补旧档，遮蔽材料不带原分析',async()=>{
 const r=report('1997-08-23T10:19'),before=JSON.stringify(r),md=qimenMarkdown(r);assert(md.includes('起局时间精度核对'));assert(md.includes('1997-08-23 10:19:11'));assert(md.includes(r.questions[0].plainAnswer.answer));assert.equal(JSON.stringify(r),before);
 r.inputTimeReview.events[0].name='仅顶层变更';assert.equal(r.questions[0].ruleAssessment.inputTimeReview.events[0].name,'处暑');
 const old=structuredClone(r);delete old.inputTimeReview;for(const q of old.questions)delete q.ruleAssessment.inputTimeReview;assert(!qimenMarkdown(old).includes('起局时间精度核对'));
 const record=await sealQimenRecord({id:'minute-precision',report:report('1997-08-23T10:19'),feedback:{actual:''}});assert.equal((await verifyQimenRecord(record)).status,'valid');assert(!JSON.stringify(await buildResultMaskedPacket([record])).includes('GY-QM-INPUT-TIME-REVIEW'));
 record.report.inputTimeReview.precision='second';assert.equal((await verifyQimenRecord(record)).status,'invalid');
});
