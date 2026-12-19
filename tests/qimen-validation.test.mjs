import test from 'node:test';
import assert from 'node:assert/strict';
import {reactive} from 'vue';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {sealQimenRecord,appendQimenFeedback} from '../src/qimenAudit.js';
import {prepareQimenImport,buildResultMaskedPacket,reviewReadiness} from '../src/qimenValidation.js';
async function sample(id='validation-a',purpose='前瞻观察'){return sealQimenRecord({id,report:makeQimenReport(castQimen('2026-11-13T12:00'),{asker:'独立研读角色',purpose,category:'合作',questions:'能否在期限前验收？',deadline:'2026-12-31',success:'双方书面签署验收单',situation:'已进入验收阶段'}),feedback:{result:'未到期',actual:'',actualDate:'',timing:'未核实'}});}
const archive=records=>JSON.stringify({schema:2,records});
test('导入核验所有记录，完全重复跳过，冲突或篡改整批拒绝',async()=>{
 const a=await sample(),b=await sample('validation-b');const existing=JSON.stringify([a]);
 const r=await prepareQimenImport(archive([a,b]),[a]);assert.equal(r.added,1);assert.equal(r.duplicates,1);assert.equal(r.records.length,2);assert.equal(JSON.stringify([a]),existing);
 const reordered=Object.fromEntries(Object.entries(a).reverse());assert.equal((await prepareQimenImport(archive([reordered]),[a])).duplicates,1);
 const changed=structuredClone(b);changed.report.caseInfo.success='改写';await assert.rejects(prepareQimenImport(archive([a,changed]),[a]),/未通过/);
 const sameId=await sample(a.id,'回顾研读');await assert.rejects(prepareQimenImport(archive([sameId]),[a]),/不同内容/);assert.equal(JSON.stringify([a]),existing);
});
test('未知版本和残缺九宫不被合入；旧版只标未封存，不补造历史',async()=>{
 const a=await sample();await assert.rejects(prepareQimenImport(JSON.stringify({schema:99,records:[a]})),/版本/);
 const broken=structuredClone(a);delete broken.report.chart.cells[5];await assert.rejects(prepareQimenImport(archive([broken])),/九宫/);
 const old=structuredClone(a);delete old.seal;delete old.events;const result=await prepareQimenImport(archive([old]));assert.equal(result.legacy,1);assert.equal(result.records[0].seal,undefined);
});
test('结果遮蔽包不带回访、事件链或原报告结论，测试例排除',async()=>{
 const a=await appendQimenFeedback(await sample(),{result:'按期全部达成',actual:'ONLY_IN_RESULT:验收单-7788',actualDate:'2026-12-01',timing:'期限内'});
 const original=JSON.stringify(a),packet=await buildResultMaskedPacket([a,await sample('test','界面测试')]),serialized=JSON.stringify(packet);
 assert.equal(packet.excludedTests,1);assert.equal(packet.cases.length,1);assert.equal(packet.cases[0].question.questions[0],a.report.questions[0].question);assert.doesNotMatch(serialized,/ONLY_IN_RESULT|验收单-7788|reportDigest|无法据本版已核规则判定/);assert.equal(JSON.stringify(a),original);
});
test('前瞻声明、已回访和程序一致均不能自行构成预测命中',async()=>{
 const a=await sample();assert.equal(reviewReadiness(a).predictionCount,0);assert.match(reviewReadiness(a).state,/不能计命中/);
 assert.match(reviewReadiness(await sample('test','界面测试')).state,/不纳入/);assert.match(reviewReadiness(await sample('past','回顾研读')).state,/非前瞻/);
});
test('浏览器Vue响应式档案可导出，异步过程中输入变化不回写本次快照',async()=>{
 const records=reactive([await sample()]);const pending=buildResultMaskedPacket(records);records[0].report.caseInfo.success='导出后修改';const packet=await pending;assert.equal(packet.cases[0].question.success,'双方书面签署验收单');assert.equal(packet.cases[0].chart.cells[1].number,1);
});
