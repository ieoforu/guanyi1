import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {sealQimenRecord,verifyQimenRecord,appendQimenFeedback} from '../src/qimenAudit.js';
import {qimenMarkdown} from '../src/qimenExport.js';
const at='2026-11-13T15:00:00.000Z';
function sample(){return {id:'case-audit-test',parentId:null,report:makeQimenReport(castQimen('2026-11-13T12:00'),{asker:'测试',category:'回款',questions:'能否全额到账？\n什么时候到账？',deadline:'2026-12-31',success:'期限内全部实际到账'}),feedback:{result:'未到期',timing:'未核实',actual:'',actualDate:''}};}
const fb={result:'部分达成',timing:'期限内',actual:'测试数据：部分到账',actualDate:'2026-11-20'};

test('追加操作在异步核验前固定本次回访，输入框后续变化不改写本次提交',async()=>{
 const record=await sealQimenRecord(sample(),{at}),draft={...fb};const pending=appendQimenFeedback(record,draft,at);draft.actual='提交后的新输入';const next=await pending;assert.equal(next.feedback.actual,fb.actual);assert.equal(next.events[1].payload.feedback.actual,fb.actual);
});
test('封存保留原问题与版本快照，逐次回访只追加历史',async()=>{
 const r=await sealQimenRecord(sample(),{at});const original=JSON.stringify(r.report);assert.equal((await verifyQimenRecord(r)).status,'valid');
 const second=await appendQimenFeedback(r,fb,'2026-11-20T10:00:00Z');const third=await appendQimenFeedback(second,{...fb,actual:'测试数据：第二次回访'},'2026-11-21T10:00:00Z');
 assert.equal(r.events.length,1);assert.equal(third.events.length,3);assert.equal(JSON.stringify(third.report),original);assert.equal(third.events[1].payload.feedback.actual,fb.actual);assert.equal((await verifyQimenRecord(third)).status,'valid');
});
test('问题、规则、盘面、关联编号、回访投影与事件链改动均能被检查发现',async()=>{
 const original=await appendQimenFeedback(await sealQimenRecord(sample(),{at}),fb);
 for(const mutate of [r=>r.report.caseInfo.success='改了条件',r=>r.report.profile='new-profile',r=>r.report.chart.ju=8,r=>r.parentId='other',r=>r.feedback.actual='修改了结果',r=>r.events[1].payload.feedback.actual='修改了历史',r=>r.events.reverse()]){const r=structuredClone(original);mutate(r);assert.equal((await verifyQimenRecord(r)).status,'invalid');}
});
test('旧版不能被追认为历史已封存，首次追加时记录为当下导入',async()=>{
 const old=sample();old.report.profile='GY-SJ-ZP-CB-0.1';assert.equal((await verifyQimenRecord(old)).status,'legacy');const next=await appendQimenFeedback(old,fb,at);assert.equal(next.events[0].type,'legacy-import');assert.equal(next.seal.sealedAt,at);assert.equal(next.report.createdAt,old.report.createdAt);assert.equal(next.seal.legacy,true);assert.equal((await verifyQimenRecord(next)).status,'valid');
});
test('旧版身份和封存时间不能只改摘要外的元数据来伪装',async()=>{
 const old=await sealQimenRecord(sample(),{legacy:true,at});const changed=structuredClone(old);changed.seal.legacy=false;assert.equal((await verifyQimenRecord(changed)).status,'invalid');const changedTime=structuredClone(old);changedTime.seal.sealedAt='2020-01-01T00:00:00Z';assert.equal((await verifyQimenRecord(changedTime)).status,'invalid');
});
test('历史报告导出使用创建时版本及来源快照，不能套用当前新版标题',()=>{
 const old=sample();old.report.profile='GY-SJ-ZP-CB-0.1';delete old.report.profileSnapshot;delete old.report.sourcesSnapshot;const text=qimenMarkdown(old.report,old);assert.match(text,/规则：GY-SJ-ZP-CB-0.1 历史规则版本/);assert.match(text,/旧版报告未保存来源快照/);assert.doesNotMatch(text,/规则：GY-SJ-ZP-CB-0.2/);
});
