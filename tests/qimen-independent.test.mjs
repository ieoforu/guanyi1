import {reactive} from './solid-harness.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';

import {castQimen,makeQimenReport} from '../src/qimen.js';
import {sealQimenRecord,verifyQimenRecord,appendQimenFeedback} from '../src/qimenAudit.js';
import {buildResultMaskedPacket,prepareQimenImport,reviewReadiness} from '../src/qimenValidation.js';
import {prepareIndependentImport} from '../src/qimenIndependent.js';
import {qimenMarkdown} from '../src/qimenExport.js';
async function setup(){
 const record=await sealQimenRecord({id:'independent-a',report:makeQimenReport(castQimen('2026-01-02T12:00'),{asker:'测试角色',category:'回款',methodCase:'debt-collection',purpose:'研习记录',questions:'能否追回？\n何时到账？',deadline:'2026-12-31',success:'全部到账'}),feedback:{result:'未到期',actual:'',timing:'未核实'}});
 const packet=await buildResultMaskedPacket([record]),r=packet.cases[0].independentReading;
 Object.assign(r,{id:'reader-a-1',reader:'测试解读人',method:'固定体系条件研读',writtenAt:new Date().toISOString(),resultUnknown:true});
 for(const a of r.answers){a.reason='仅作流程测试，不代表实际判断';a.sources=['SQ-DEBT'];a.timing.reason='尚未采用应期方法';a.baseline.reason='无现实信息，基线不判断';}
 return {record,packet};
}
test('绑定原问题逐题导入，原报告不变，独立解读进入事件链和导出',async()=>{
 const {record,packet}=await setup(),before=JSON.stringify(record),next=await prepareIndependentImport(JSON.stringify(packet),[record]);
 assert.equal(next.added,1);assert.equal(JSON.stringify(record),before);const r=next.records[0];assert.equal(r.readings.length,1);assert.equal(r.events.at(-1).type,'independent-reading');assert.equal(r.readings[0].afterFeedback,false);assert.equal(r.seal.reportDigest,record.seal.reportDigest);assert.equal((await verifyQimenRecord(r)).status,'valid');assert.match(qimenMarkdown(r.report,r),/追加独立解读/);assert.equal(reviewReadiness(r).predictionCount,0);
 assert.equal((await prepareQimenImport(JSON.stringify({schema:3,records:[r]}))).added,1);
});
test('整批校验：盘面改写、原问题变更、缺基线、非法日期均不提交',async()=>{
 const {record,packet}=await setup(),before=JSON.stringify(record);
 for(const change of [p=>p.cases[0].chart.ju=99,p=>p.cases[0].independentReading.answers.reverse(),p=>p.cases[0].independentReading.answers[0].baseline.reason='',p=>p.cases[0].independentReading.writtenAt='2026-02-30T12:00:00Z',p=>Object.assign(p.cases[0].independentReading.answers[0].timing,{status:'给出窗口',from:'2026-02-30',to:'2026-03-03'})]){const p=structuredClone(packet);change(p);await assert.rejects(prepareIndependentImport(JSON.stringify(p),[record]));assert.equal(JSON.stringify(record),before);}
 const bad=structuredClone(packet.cases[0]);bad.independentReading.id='bad';bad.independentReading.answers=[];const p={...packet,cases:[packet.cases[0],bad]};await assert.rejects(prepareIndependentImport(JSON.stringify(p),[record]));assert.equal(JSON.stringify(record),before);
});
test('同编号相同跳过，不同拒绝；解读投影篡改与事件删除可被发现',async()=>{
 const {record,packet}=await setup(),a=(await prepareIndependentImport(JSON.stringify(packet),[record])).records[0];
 assert.equal((await prepareIndependentImport(JSON.stringify(packet),[a])).duplicates,1);
 packet.cases[0].independentReading.answers[0].reason='新内容';await assert.rejects(prepareIndependentImport(JSON.stringify(packet),[a]),/禁止覆盖/);
 const edited=structuredClone(a);edited.readings[0].answers[0].reason='更改';assert.equal((await verifyQimenRecord(edited)).status,'invalid');const removed=structuredClone(a);removed.events.pop();assert.equal((await verifyQimenRecord(removed)).status,'invalid');
});
test('反馈前后解读分别标记，重新遮蔽不泄露原解读或回访，不自动计命中',async()=>{
 const {record,packet}=await setup();let r=(await prepareIndependentImport(JSON.stringify(packet),[record])).records[0];
 r=await appendQimenFeedback(r,{result:'部分达成',timing:'期限内',actual:'FEEDBACK_SECRET',actualDate:'2026-03-01'});
 packet.cases[0].independentReading.id='reader-after';packet.cases[0].independentReading.resultUnknown=false;r=(await prepareIndependentImport(JSON.stringify(packet),[r])).records[0];assert.equal(r.readings[1].afterFeedback,true);assert.equal((await verifyQimenRecord(r)).status,'valid');
 const masked=await buildResultMaskedPacket([r]);assert.doesNotMatch(JSON.stringify(masked),/FEEDBACK_SECRET|测试解读人|仅作流程测试|reader-after/);assert.equal(masked.cases[0].independentReading.reader,'');assert.equal(reviewReadiness(r).predictionCount,0);
});
test('Solid代理在异步核验前固定快照，导入中变更源档案不改写本次解读',async()=>{
 const {record,packet}=await setup(),records=reactive([record]);const pending=prepareIndependentImport(JSON.stringify(packet),records);records[0].report.caseInfo.success='后续编辑';const result=await pending;assert.equal(result.records[0].report.caseInfo.success,'全部到账');assert.equal((await verifyQimenRecord(result.records[0])).status,'valid');
});
