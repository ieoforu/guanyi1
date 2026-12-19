import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {MODERN_STUDY} from '../src/data/qimenModernStudy.js';
import {qimenMarkdown} from '../src/qimenExport.js';
import {sealQimenRecord,verifyQimenRecord} from '../src/qimenAudit.js';
import {buildResultMaskedPacket} from '../src/qimenValidation.js';
const form={asker:'方法分类合成核验',purpose:'界面测试',category:'求职',methodCase:'civil-job-self',questions:'何时取得这份工作？',success:'取得所问文职工作',deadline:'2027-12-31'};
const report=extra=>makeQimenReport(castQimen('2024-12-24T22:00'),{...form,...extra});
test('成功、失败和破获找寻分类保留独立前提，不因已有试验倾向自动选法或配日期',()=>{
 const r=report({questions:'能否取得这份工作？\n何时取得这份工作？'}),t=r.modernStudy.timing,m=t.methodScope;
 assert.equal(r.questions[0].ruleAssessment.issued,true);
 assert.deepEqual(m.classes.map(c=>c.id),['success','failure','capture-search-block']);assert(m.classes.every(c=>c.adopted===false));assert.equal(m.selectedClass,null);assert.equal(m.selectedMethod,null);assert.equal(t.computedDate,null);assert.equal(m.computedDate,null);
 assert.match(m.classes[0].prerequisite,/试验倾向/);assert.match(m.classes[1].prerequisite,/顺利路径未齐/);assert.match(m.classes[2].prerequisite,/不因出现/);
 assert(t.gates.some(g=>g.id==='TIMING-METHOD-CLASS'));assert(t.order.some(s=>s.includes('其内部')));assert(!t.order.includes('原书原则先值符、后值使；先定支、后配干'));
});
test('两书来源与页码分别保存，版次差异不冒称已经统一修订',()=>{
 const m=report().modernStudy.timing.methodScope,kw=m.sourceRefs.find(s=>s.sourceId==='KW-2004');
 assert.deepEqual(kw.printedPages,[98,99,100,101,102]);assert.deepEqual(kw.pdfPages,[132,133,134,135,136]);
 assert(MODERN_STUDY.sections.some(s=>s.id===kw.id));assert(MODERN_STUDY.compatibility.some(s=>s.id==='MC-TIMING-METHOD-SCOPE'));
 assert.match(m.editionNote,/180—181.*不是当前.*147—148/);assert.match(m.editionNote,/未据印次先后/);
});
test('仅适用的逐题时间研读保存独立范围快照，旧档不补新字段，导出与封存同源',async()=>{
 const r=report(),q=r.questions[0],scope=q.reasoning.timing.methodScope,before=JSON.stringify(r);
 assert(scope);assert.notEqual(scope,r.modernStudy.timing.methodScope);assert(qimenMarkdown(r).includes(scope.title));assert(qimenMarkdown(r).includes('[KW-TIMING-CLASSIFICATION KW-2004 正文98、99、100、101、102页 / PDF132、133、134、135、136页]'));assert.equal(JSON.stringify(r),before);
 const bad=report({questions:'何时收到书面录用通知？'}).questions[0];assert(bad.reasoning.scopeIssues.length);assert(!bad.reasoning.timing.methodScope);
 const old=structuredClone(r);delete old.modernStudy.timing.methodScope;delete old.questions[0].reasoning.timing.methodScope;const saved=JSON.stringify(old);assert(!qimenMarkdown(old).includes('GY-QM-TIMING-METHOD-SCOPE-0.1'));assert.equal(JSON.stringify(old),saved);
 const record=await sealQimenRecord({id:'timing-class',report:r,feedback:{actual:''}});assert.equal((await verifyQimenRecord(record)).status,'valid');assert(!JSON.stringify(await buildResultMaskedPacket([record])).includes('GY-QM-TIMING-METHOD-SCOPE'));
 record.report.modernStudy.timing.methodScope.selectedClass='success';assert.equal((await verifyQimenRecord(record)).status,'invalid');
});
