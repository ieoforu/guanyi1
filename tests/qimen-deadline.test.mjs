import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {isQimenGregorianDate,validateQimenDeadline} from '../src/qimenDeadline.js';
import {qimenMarkdown} from '../src/qimenExport.js';
import {sealQimenRecord,verifyQimenRecord} from '../src/qimenAudit.js';
const info={asker:'期限输入合成核验',purpose:'界面测试',category:'回款',methodCase:'debt-collection',questions:'这笔借款能否追回？',success:'这笔借款至少部分实际收回',deadline:'2026-12-31'};

test('核心入口拒绝无效、非字符串及早于起局日的截止日期，不在无效期限上生成规则倾向',()=>{
 const chart=castQimen('2026-08-03T14:00'),before=JSON.stringify(chart);assert.equal(makeQimenReport(chart,info).questions[0].ruleAssessment.issued,true);
 for(const deadline of ['2026-02-30','2026-11-31','2025-02-29','1900-02-29','2026-13-01','2026-00-01','2026-08-00','0000-01-01','not-a-date','2026-8-03','2026-08-03T12:00',' 2026-08-03','2026-08-03 ',null,20260803,{},[],undefined]){
  assert.throws(()=>makeQimenReport(chart,{...info,deadline}),/有效的判断截止日期/,JSON.stringify(deadline));
 }
 for(const deadline of ['2026-01-01','2026-08-02'])assert.throws(()=>makeQimenReport(chart,{...info,deadline}),/不能早于起局日期/);
 assert.equal(JSON.stringify(chart),before);assert.equal(info.deadline,'2026-12-31');
});

test('真实闰日和北京时间当日截止保留，子初干支换日不把截止日推迟一天',()=>{
 for(const date of ['2000-02-29','2024-02-29','2400-02-29','9999-12-31'])assert(isQimenGregorianDate(date));
 for(const date of ['1900-02-29','2100-02-29','2400-02-30'])assert(!isQimenGregorianDate(date));
 for(const input of ['2000-02-29T12:00','2026-08-03T23:59','2099-12-31T23:59']){
  const chart=castQimen(input),deadline=input.slice(0,10),r=makeQimenReport(chart,{...info,deadline});assert.equal(r.caseInfo.deadline,deadline);
 }
 assert.throws(()=>validateQimenDeadline('2026-08-03','bad-date'),/起局日期无效/);
});

test('跨主机时区运行的起局日期、当日截止与较早截止拒绝结果一致',()=>{
 const script=`import {castQimen,makeQimenReport} from './src/qimen.js'; const chart=castQimen('2026-08-03T23:59'),form=${JSON.stringify(info)};const report=makeQimenReport(chart,{...form,deadline:'2026-08-03'});let rejected=false;try{makeQimenReport(chart,{...form,deadline:'2026-08-02'});}catch{rejected=true;}console.log(JSON.stringify({zone:Intl.DateTimeFormat().resolvedOptions().timeZone,data:[chart.input,chart.dayGz,chart.hourGz,report.caseInfo.deadline,rejected]}));`;
 const runs=['Asia/Shanghai','America/New_York','Pacific/Kiritimati'].map(TZ=>{
  const child=spawnSync(process.execPath,['--input-type=module','-e',script],{cwd:new URL('../',import.meta.url),env:{...process.env,TZ},encoding:'utf8'});assert.equal(child.status,0,child.stderr);return JSON.parse(child.stdout);
 });
 assert.equal(new Set(runs.map(r=>r.zone)).size,3);assert(runs.every(r=>r.data.at(-1)));assert.deepEqual(runs[0].data,runs[1].data);assert.deepEqual(runs[0].data,runs[2].data);
});

test('历史快照中的原期限只保留用于核查，不由新增报告入口校验改写或重算',async()=>{
 const r=makeQimenReport(castQimen('2026-08-03T14:00'),info);r.reportVersion='GY-QM-REPORT-0.2.57';r.caseInfo.deadline='2026-02-30';
 const record=await sealQimenRecord({id:'legacy-deadline-inspection',report:r,feedback:{actual:''}}),before=JSON.stringify(record);
 assert.equal((await verifyQimenRecord(record)).status,'valid');assert(qimenMarkdown(record.report).includes('期限：2026-02-30'));assert.equal(JSON.stringify(record),before);
 assert.throws(()=>makeQimenReport(record.report.chart,record.report.caseInfo),/有效的判断截止日期/);
});
