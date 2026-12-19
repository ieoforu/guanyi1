import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {qimenMarkdown} from '../src/qimenExport.js';
import {sealQimenRecord,verifyQimenRecord,appendQimenFeedback} from '../src/qimenAudit.js';
import {reviewReadiness,buildResultMaskedPacket} from '../src/qimenValidation.js';
import {emptyQuestionResults} from '../src/qimenQuestionResults.js';
import {reviewRuleAssessments} from '../src/qimenRuleAssessmentReview.js';
import external from './fixtures/qimen/external-0.2.1.json' with {type:'json'};
const form={asker:'待验证倾向测试',category:'求职',methodCase:'civil-job-self',purpose:'前瞻观察',deadline:'2026-12-31',success:'取得所问的这份文职工作',questions:'能否取得这份工作？'};
const report=(date='2024-12-24T22:00',extra={})=>makeQimenReport(castQimen(date),{...form,...extra});
test('完整支持且无已登记制约时给清楚的待验证正向倾向，实际结果、准确率与日期不补造',()=>{
 const r=report(),q=r.questions[0],a=q.ruleAssessment,f=a.forecast;assert.equal(a.issued,true);assert.equal(q.status,'待验证预测');assert.equal(f.outcome,'达成');assert.equal(f.actualOutcome,null);assert.equal(f.confidence,null);assert.equal(f.validation,'尚未验证');assert.equal(f.timing.status,'未判断');assert.equal(f.registeredAsPrediction,true);assert.equal(q.plainAnswer.outcome,null);assert.match(q.plainAnswer.answer,/倾向能取得.*待验证/);assert.match(q.plainAnswer.explanation,/支持条件已完整对应/);assert.match(q.plainAnswer.timing,/不是算出的应期/);assert(f.supportPaths.every(p=>p.parts.length===6&&p.parts.every(x=>x.met===true)));
 assert(f.sourceRefs.some(s=>s.sourceId==='KW-2004'));assert.match(f.assumptions.join(''),/形式化门槛/);
});
test('单条支持不齐、有制约或观察路径不一致不推正向，也不反推不达成',()=>{
 for(const [date,extra,gate]of [['2026-01-05T04:00',{},'SUPPORT-INCOMPLETE'],['2026-01-15T16:00',{},'CONSTRAINTS-PRESENT'],['2026-01-15T16:00',{natalGz:'甲寅'},'SUPPORT-INCOMPLETE']]){const q=report(date,extra).questions[0];assert.equal(q.ruleAssessment.issued,false);assert.equal(q.ruleAssessment.forecast,null);assert(q.ruleAssessment.gates.some(g=>g.id===gate));assert.equal(q.status,'未形成可验证预测');}
});
test('日期、书面通知、金额、适合程度及不明确的成功标准不借总体求职倾向代答',()=>{
 for(const questions of ['月底能否取得这份工作？','今年能否取得这份工作？','何时取得这份工作？','能否拿到书面录用？','拿到3.5万元月薪岗位是否成功？','这份工作适合我吗？']){const q=report(undefined,{questions}).questions[0];assert.equal(q.ruleAssessment.issued,false,questions);}
 for(const success of ['年底前取得这份工作','收到正式书面录用通知','只是看看','是否合适'])assert.equal(report(undefined,{success}).questions[0].ruleAssessment.issued,false,success);
 for(const situation of ['已经收到该岗位录用通知。','已经落选。']){const q=report(undefined,{situation}).questions[0];assert(q.ruleAssessment.gates.some(g=>g.id==='KNOWN-RESULT'));}
});
test('研习和测试可见规则倾向但不冒充真实前瞻预测，另一分类不套求职规则',async()=>{
 for(const purpose of ['研习记录','界面测试','回顾研读']){const r=report(undefined,{purpose}),record=await sealQimenRecord({id:purpose,report:r,feedback:{actual:''}});assert.equal(r.questions[0].ruleAssessment.issued,true);assert.equal(r.questions[0].ruleAssessment.forecast.registeredAsPrediction,false);assert.equal(reviewReadiness(record).predictionCount,0);assert.notEqual(r.questions[0].status,'待验证预测');}
 const r=report(undefined,{category:'合作',methodCase:'joint-business',questions:'合伙经营能否获利？'});assert.equal(r.questions[0].ruleAssessment.issued,false);assert(r.questions[0].ruleAssessment.gates.some(g=>g.id==='METHOD-NOT-REGISTERED'));
});
test('1080日期盘只在完整且无已知制约的组成下形成倾向，不改变基盘或自动生成不利预测',()=>{
 let issued=0;for(const f of external.fixtures){const c=castQimen(f.input),before=JSON.stringify(c),r=makeQimenReport(c,form),q=r.questions[0];assert.equal(JSON.stringify(c),before);if(q.ruleAssessment.issued){issued++;const i=q.reasoning.synthesis.integration;assert.equal(i.status,'support-path-complete');assert.equal(i.conditions.length+i.locationCautions.length+i.globalConditions.length,0);assert.equal(q.ruleAssessment.forecast.outcome,'达成');}else assert.equal(q.ruleAssessment.forecast,null);}
 assert.equal(issued,0); // The sole complete-support date in this fixture set still has role voids.
 const pending=report('2026-07-25T08:00').questions[0];assert(pending.ruleAssessment.gates.some(g=>g.id==='RELEVANT-LOCATION-PENDING'));assert.match(pending.plainAnswer.answer,/位置条件/);
});
test('原始倾向与适用前提封存导出，遮蔽包无原判断，旧档不补新倾向',async()=>{
 const r=report(),original=JSON.stringify(r),record=await sealQimenRecord({id:'rule-assessment',report:r,feedback:{actual:''}});assert.equal(reviewReadiness(record).predictionCount,1);assert.match(reviewReadiness(record).state,/待验证预测/);const md=qimenMarkdown(r,record);assert.match(md,/GY-QM-RULE-ASSESSMENT-0.8/);assert.match(md,/SQ-JOB 正文190页/);const packet=await buildResultMaskedPacket([record]);assert.doesNotMatch(JSON.stringify(packet),/GY-QM-RULE-ASSESSMENT|supportPaths|倾向能取得所问的这份文职工作|有待验证预测|没有封存预测/);assert.equal(JSON.stringify(r),original);
 const noPrediction=structuredClone(r);delete noPrediction.questions[0].ruleAssessment;noPrediction.questions[0].status='未形成可验证预测';const other=await sealQimenRecord({id:'no-prediction',report:noPrediction,feedback:{actual:''}}),otherPacket=await buildResultMaskedPacket([other]);assert.equal(packet.cases[0].readiness,otherPacket.cases[0].readiness);
 const old=structuredClone(r);delete old.questions[0].ruleAssessment;assert.doesNotMatch(qimenMarkdown(old),/GY-QM-RULE-ASSESSMENT/);
 record.report.questions[0].ruleAssessment.forecast.outcome='不达成';assert.equal((await verifyQimenRecord(record)).status,'invalid');
});
test('日干年命共用同一身份事实不成为两份支持，未提供年命不捏造第二路径',()=>{
 const normal=report(),same=report(undefined,{natalGz:castQimen('2024-12-24T22:00').dayGz});assert.equal(normal.questions[0].ruleAssessment.forecast.supportPaths.length,1);assert.equal(same.questions[0].ruleAssessment.issued,true);assert.equal(same.questions[0].ruleAssessment.forecast.supportPaths.length,1);
});
test('原报告倾向逐题对照当前回访，更正不改原判断；数值一致也不认定预测命中',async()=>{
 const r=report();r.createdAt='2026-07-25T01:00:00Z';const initial=await sealQimenRecord({id:'original-prediction',report:r,feedback:{result:'未到期',timing:'未核实',actual:''}},{at:r.createdAt}),before=JSON.stringify(initial),qr=emptyQuestionResults(r);Object.assign(qr.answers[0],{outcome:'达成',observedOn:'2026-07-27',occurredOn:'2026-07-26',timing:'期限内',evidence:'仅为程序核验的合成结果。'});
 const feedback={result:'按期全部达成',timing:'期限内',actualDate:'2026-07-26',actual:'合成流程，非真实求职事件。',questionResults:qr};const next=await appendQimenFeedback(initial,feedback,'2026-07-27T03:00:00Z'),view=reviewRuleAssessments(next);assert.equal(view.answers[0].comparison,'recorded-same');assert.equal(view.answers[0].validatedHit,null);assert.equal(view.accuracy,null);assert.equal(JSON.stringify(initial),before);assert.deepEqual(next.report,initial.report);assert.equal((await verifyQimenRecord(next)).status,'valid');assert.match(qimenMarkdown(r,next),/当前原报告倾向与逐题结果核对/);
 const known=structuredClone(next);known.report.createdAt='2026-07-28T01:00:00Z';assert(reviewRuleAssessments(known).answers[0].gates.some(g=>g.includes('早于原报告创建')));
 const corrected=structuredClone(feedback);Object.assign(corrected.questionResults.answers[0],{outcome:'不达成',occurredOn:'',timing:'未核实'});const third=await appendQimenFeedback(next,corrected,'2026-07-28T03:00:00Z'),review=reviewRuleAssessments(third);assert.equal(review.answers[0].comparison,'recorded-different');assert(review.answers[0].gates.some(g=>g.includes('提前终局')));assert.deepEqual(third.report,next.report);assert.equal(third.events[1].payload.feedback.questionResults.answers[0].outcome,'达成');assert.equal((await verifyQimenRecord(third)).status,'valid');
 const old=structuredClone(next);delete old.report.questions[0].ruleAssessment;assert.equal(reviewRuleAssessments(old).answers.length,0);
});
