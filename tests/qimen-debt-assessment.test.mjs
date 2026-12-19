import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {assessQimenRule} from '../src/qimenRuleAssessment.js';
import {qimenMarkdown} from '../src/qimenExport.js';
import {sealQimenRecord,verifyQimenRecord,appendQimenFeedback} from '../src/qimenAudit.js';
import {reviewReadiness,buildResultMaskedPacket} from '../src/qimenValidation.js';
import {emptyQuestionResults} from '../src/qimenQuestionResults.js';
import {reviewRuleAssessments} from '../src/qimenRuleAssessmentReview.js';
import external from './fixtures/qimen/external-0.2.1.json' with {type:'json'};
const form={asker:'借贷倾向合成测试',purpose:'前瞻观察',category:'回款',methodCase:'debt-collection',deadline:'2026-12-31',success:'这笔借款至少有一部分实际收回',questions:'这笔借款能否追回？'};
const report=(date='2026-08-03T14:00',extra={})=>makeQimenReport(castQimen(date),{...form,...extra});
test('完整回收组合可给待验证正向倾向，同宫双方身份不合并、不扩大为全额或日期',()=>{
 const r=report(),q=r.questions[0],f=q.ruleAssessment.forecast;assert.equal(q.ruleAssessment.issued,true);assert.equal(f.methodCase,'debt-collection');assert.equal(f.outcome,'达成');assert.equal(f.actualOutcome,null);assert.equal(f.confidence,null);assert.equal(f.timing.status,'未判断');assert.equal(f.ruleClauses[0].id,'DEBT-BOTH-GENERATE');assert.equal(q.status,'待验证预测');assert.match(q.plainAnswer.answer,/实际回收.*不判断能否全额/);assert.equal(q.plainAnswer.outcome,null);
 const roles=r.modernStudy.roles;assert.equal(roles.find(r=>r.id==='debtor').palace,roles.find(r=>r.id==='collector').palace);assert.equal(new Set(roles.map(r=>r.id)).size,3);assert.match(f.assumptions.join(''),/不构成多份独立支持/);
});
test('追讨受阻与专用九星相的完整条件可给待验证反向倾向，不认定真实资金或意愿',()=>{
 for(const [date,id]of [['2026-01-11T12:00','DEBT-BLOCKED'],['2026-01-31T08:00','DEBT-STRONG-CONTROL']]){const q=report(date).questions[0],f=q.ruleAssessment.forecast;assert.equal(q.ruleAssessment.issued,true);assert.equal(f.outcome,'不达成');assert.equal(f.ruleClauses[0].id,id);assert.match(q.plainAnswer.answer,/倾向难以追回.*待验证/);assert.match(q.plainAnswer.explanation,/不据盘面认定对方资金、真实意愿或法律后果/);assert.equal(f.actualOutcome,null);assert.equal(f.confidence,null);if(id==='DEBT-STRONG-CONTROL')assert(f.ruleClauses[0].facts.some(s=>s.includes('九星月令相')));}
});
test('全额限制不代回收失败；制约、旬空与干位条件不因有局部支持就被忽略',()=>{
 const weak=report('2026-01-01T20:00').questions[0];assert.equal(weak.ruleAssessment.issued,false);assert.equal(weak.ruleAssessment.forecast,null);assert(weak.ruleAssessment.gates.some(g=>g.id==='DEBT-PATH-INCOMPLETE'));
 const q=report('2026-01-01T02:00').questions[0];assert(q.reasoning.debt.recovery.support.length);assert.equal(q.ruleAssessment.issued,false);assert(q.ruleAssessment.gates.some(g=>['CONSTRAINTS-PRESENT','RELEVANT-LOCATION-PENDING'].includes(g.id)));
});
test('金额日期、非借贷环节、动机、尚未出借、已知结果和模糊成功标准不扩大采用',()=>{
 for(const questions of ['这笔借款能否全额追回？','月底能否追回借款？','何时追回借款？','对方是否愿意偿还借款？','起诉后能否追回借款？','这笔工程款能否收回？','这笔借款为什么收不回？','这笔借款该怎么追回？','这笔借款能否不归还？']){const q=report(undefined,{questions}).questions[0];assert.equal(q.ruleAssessment.issued,false,questions);}
 for(const success of ['追回借款','年底前有一部分借款实际收回'])assert.equal(report(undefined,{success}).questions[0].ruleAssessment.issued,false,success);
 for(const [situation,id]of [['准备借出这笔款项','DEBT-NOT-ESTABLISHED'],['已经收回这笔借款','KNOWN-RESULT']])assert(report(undefined,{situation}).questions[0].ruleAssessment.gates.some(g=>g.id===id));
 assert.equal(report(undefined,{questions:'这笔借款能否至少追回一部分？'}).questions[0].ruleAssessment.issued,true);
 const reason=report(undefined,{questions:'这笔借款该怎么追回？'}).questions[0];assert.equal(reason.plainAnswer.observations.length,0);assert.match(reason.plainAnswer.explanation,/处理方法或行动选择/);
});
test('合成注入相反条件、制约或门迫时暂缓，不以条目数量或支持方向选结果',()=>{
 const r=report(),original=JSON.stringify(r),other=report('2026-01-11T12:00');
 for(const mutate of [q=>q.reasoning.debt.recovery.constraints.push(structuredClone(other.questions[0].reasoning.debt.recovery.constraints[0])),q=>q.reasoning.debt.globalConditions.push({name:'合成测试制约',facts:[],note:'TEST_ONLY'})]){const copy=structuredClone(r),q=copy.questions[0];mutate(q);const a=assessQimenRule({question:q.question,aspects:q.aspects,study:copy.modernStudy,reasoning:q.reasoning,caseInfo:copy.caseInfo});assert.equal(a.issued,false);assert.equal(a.forecast,null);}
 const copy=structuredClone(r),q=copy.questions[0];copy.modernStudy.patterns.palaces.find(p=>p.number===copy.modernStudy.roles[0].palace).pressure=true;assert(assessQimenRule({question:q.question,aspects:q.aspects,study:copy.modernStudy,reasoning:q.reasoning,caseInfo:copy.caseInfo}).gates.some(g=>g.id==='RELEVANT-LOCATION-PENDING'));assert.equal(JSON.stringify(r),original);
});
test('1080日期盘的严格输出覆盖正反分支，不改盘、不把局部快象或弱态金额限制登记为结果',()=>{
 const counts={达成:0,不达成:0};for(const f of external.fixtures){const c=castQimen(f.input),before=JSON.stringify(c),r=makeQimenReport(c,form),q=r.questions[0],a=q.ruleAssessment;assert.equal(JSON.stringify(c),before);if(!a.issued){assert.equal(a.forecast,null);continue;}counts[a.forecast.outcome]++;assert(q.reasoning.debt.roleConstraints.length===0&&q.reasoning.debt.globalConditions.length===0);assert(r.modernStudy.timing.roleVoid.groups.every(g=>!g.voidBranches.length));assert(a.forecast.ruleClauses.every(c=>!['DEBT-FAST','DEBT-WEAK-GENERATE'].includes(c.id)));assert.equal(a.forecast.confidence,null);assert.equal(a.forecast.timing.status,'未判断');}
 assert.deepEqual(counts,{达成:1,不达成:3}); // Rule coverage, not prediction accuracy.
});
test('正反倾向均保存封存并可导出，盲测包不携带原判断、路径或有无预测的状态',async()=>{
 for(const date of ['2026-08-03T14:00','2026-01-11T12:00']){const r=report(date),record=await sealQimenRecord({id:date,report:r,feedback:{actual:''}});assert.equal(reviewReadiness(record).predictionCount,1);assert.match(qimenMarkdown(r,record),/SQ-DEBT 正文204页/);const masked=await buildResultMaskedPacket([record]);assert.doesNotMatch(JSON.stringify(masked),/GY-QM-RULE-ASSESSMENT|ruleClauses|有待验证预测|倾向难以追回这笔借款/);const old=structuredClone(r);delete old.questions[0].ruleAssessment;assert.doesNotMatch(qimenMarkdown(old),/GY-QM-RULE-ASSESSMENT/);record.report.questions[0].ruleAssessment.forecast.outcome='改写';assert.equal((await verifyQimenRecord(record)).status,'invalid');}
 const tested=await sealQimenRecord({id:'test-only',report:report(undefined,{purpose:'界面测试'}),feedback:{actual:''}});assert.equal(reviewReadiness(tested).predictionCount,0);assert.equal((await buildResultMaskedPacket([tested])).cases.length,0);
});
test('反向倾向遇到合成实际回收时显示记录值不同，原判断不改写且不自动计算命中',async()=>{
 const r=report('2026-01-11T12:00');r.createdAt='2026-01-11T05:00:00Z';const record=await sealQimenRecord({id:'negative-review',report:r,feedback:{result:'未到期',timing:'未核实',actual:''}},{at:r.createdAt}),qr=emptyQuestionResults(r);Object.assign(qr.answers[0],{outcome:'达成',occurredOn:'2026-01-14',observedOn:'2026-01-15',timing:'期限内',evidence:'仅为程序合成回访，不是真实借贷事件。'});const next=await appendQimenFeedback(record,{result:'按期全部达成',timing:'期限内',actualDate:'2026-01-14',actual:'合成测试',questionResults:qr},'2026-01-15T05:00:00Z'),v=reviewRuleAssessments(next);assert.equal(v.answers[0].prediction,'不达成');assert.equal(v.answers[0].actual,'达成');assert.equal(v.answers[0].comparison,'recorded-different');assert.equal(v.answers[0].validatedHit,null);assert.equal(v.accuracy,null);assert.deepEqual(next.report,record.report);assert.equal((await verifyQimenRecord(next)).status,'valid');
});
