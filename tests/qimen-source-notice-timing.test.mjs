import test from 'node:test';
import assert from 'node:assert/strict';
import {readdir,readFile} from 'node:fs/promises';
import {auditSourceNoticeTiming} from '../scripts/research/qimen-source-notice-timing.mjs';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {MODERN_CASES,MODERN_BOOK_EXAMPLE_AUDIT} from '../src/data/qimenModernStudy.js';
test('通知原例两个问时分列，指定盘字段对应不伪称日期定局通过',()=>{
 const a=auditSourceNoticeTiming();assert.deepEqual(a.questionTimeClaims.map(c=>c.date),['1997-08-23','1997-08-24']);assert.equal(a.questionTimeClaims[1].minute,null);assert.equal(a.dateConflict.resolved,false);assert.equal(a.dateConflict.preferredByProgram,null);
 assert.equal(a.sourcePlate.selectedFieldsMatch,true);assert.equal(a.sourcePlate.expected.chiefStar,'天柱');assert.equal(a.sourcePlate.expected.chiefHost,2);assert.equal(a.sourcePlate.rawChiefTarget,'5宫寄2宫');
 assert.equal(a.civilTimeReconstruction.calendarMatch,false);assert.equal(a.civilTimeReconstruction.actual.ju,2);assert.equal(a.sourcePlate.expected.ju,1);assert.equal(a.civilTimeReconstruction.nextTerm,'处暑');assert.equal(a.civilTimeReconstruction.nextTermAt,'1997-08-23 10:19:11');assert(a.civilTimeReconstruction.mismatchKeys.includes('earthDing'));
 assert.deepEqual(a.civilTimeReconstruction.pillars,['丁丑','戊申','丁酉','癸卯']);assert.deepEqual(a.dateConflict.introComparisonPillars,['丁丑','戊申','戊戌','乙卯']);
});
test('地盘丁、两空支及月级取法不偷换对象或精确到日，发出收到各自比较',()=>{
 const a=auditSourceNoticeTiming(),o=a.noticeObject;
 assert.equal(o.sourceAdoptedLayer,'earth');assert.deepEqual(o.sourcePlateSlots.map(s=>[s.layer,s.palace]),[['heaven',3],['earth',4]]);assert.deepEqual(o.sourceAdoptedVoidBranches,['辰','巳']);assert.deepEqual(o.oppositeBranchesForBothRecordedVoids,['戌','亥']);assert.equal(o.otherBranchSelectionReason,null);
 assert.equal(a.timingPhrases.unit,'month');assert.equal(a.timingPhrases.exactDayPredicted,null);assert.equal(a.timingPhrases.selectedCalendar,null);assert.equal(a.timingPhrases.computedWindow,null);
 assert.equal(a.calendarComparisons.lunarNinthMonth.from,'1997-10-02');assert.equal(a.calendarComparisons.jieqiXuMonth.from,'1997-10-08 14:05:10');assert.equal(a.calendarComparisons.equivalent,false);
 assert.deepEqual(a.observations.map(o=>[o.event,o.sourceDate,o.insideLunarNinthMonth,o.insideJieqiXuMonthByUnambiguousDate]),[['证书发出','1997-10-07',true,false],['通知书收到','1997-10-09',true,true]]);
 assert(a.observations.every(o=>!o.independentlyVerified&&o.validatedHit===null));assert(a.actionChange.reported);assert.equal(a.accuracy,null);assert.equal(a.independentCases,0);
});
test('研究审计可复算且快照独立，不新增通知方法或将书载结果带入生产解读',async()=>{
 const a=auditSourceNoticeTiming();a.sourcePlate.expected.earthDing.push(9);assert.deepEqual(auditSourceNoticeTiming().sourcePlate.expected.earthDing,[4]);assert.equal(a.productionMethodAdded,false);assert.equal(a.forecastAdded,false);
 assert(MODERN_BOOK_EXAMPLE_AUDIT.some(c=>c.id==='SQ2011-NOTICE-04'));assert(!MODERN_CASES.some(c=>c.id==='notice-timing'));
 const r=makeQimenReport(castQimen('2024-12-24T22:00'),{asker:'研究隔离合成核验',purpose:'界面测试',category:'求职',methodCase:'civil-job-self',questions:'何时收到书面录用通知？',success:'收到所问工作正式通知',deadline:'2027-12-31'});
 assert.equal(r.questions[0].ruleAssessment.issued,false);assert.equal(r.questions[0].ruleAssessment.forecast,null);assert(!JSON.stringify(r).includes('SOURCE-NOTICE-TIMING-AUDIT'));
 for(const name of (await readdir(new URL('../src/',import.meta.url))).filter(n=>/\.(js|vue)$/.test(n)))assert.doesNotMatch(await readFile(new URL('../src/'+name,import.meta.url),'utf8'),/scripts\/research\/qimen-source-notice/);
});
