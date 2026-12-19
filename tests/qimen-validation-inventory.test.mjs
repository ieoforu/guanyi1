import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {sealQimenRecord,appendQimenFeedback} from '../src/qimenAudit.js';
import {buildValidationInventory} from '../src/qimenValidationInventory.js';
const form={asker:'验证清单合成测试',purpose:'前瞻观察',category:'求职',methodCase:'civil-job-self',questions:'能否取得这份工作？\n能否收到书面录用？',success:'取得所问文职工作',deadline:'2027-12-31'};
async function sample(id,extra={},change=()=>{}){
 const report=makeQimenReport(castQimen('2024-12-24T22:00'),{...form,...extra});change(report);
 return sealQimenRecord({id,report,feedback:{result:'未到期',timing:'未核实',actual:''}});
}

test('测试、回顾、无封存及失效档案分别排除，前瞻声明保留未给出判断的分母',async()=>{
 const valid=await sample('declared'),tested=await sample('tested',{purpose:'界面测试'}),retrospective=await sample('review',{purpose:'回顾研读'});
 const old=await sample('old');delete old.seal;
 const bad=await sample('bad');bad.report.caseInfo.asker='篡改';
 const late=await sealQimenRecord({id:'legacy-sealed',report:structuredClone(valid.report),feedback:valid.feedback},{legacy:true});
 const r=await buildValidationInventory([valid,tested,retrospective,old,bad,late]);
 assert.deepEqual(r.dispositions,{invalid:1,legacy:2,tests:1,nonProspective:1,prospectiveDeclared:1});
 assert.equal(r.prospectiveQuestions,2);assert.equal(r.issuedQuestions,1);assert.equal(r.unissuedQuestions,1);
 assert.equal(r.cohorts.reduce((n,c)=>n+c.questions.length,0),2);
 assert.equal(r.cohorts.reduce((n,c)=>n+c.declaredPredictionQuestions,0),1);
 assert.equal(r.accuracy,null);assert.equal(r.validatedSampleCount,null);
});

test('保存版本、目标及逐题标准严格区分；旧档没有逐题标准不借共用字段补造',async()=>{
 const base=await sample('base'),version=await sample('other-version',{},r=>{r.reportVersion+='-synthetic';});
 const criterion=await sample('other-criterion',{success:'取得所问的文职工作'});
 const missing=await sample('missing-criterion',{},r=>{for(const q of r.questions){delete q.successCriterion;delete q.criterionSource;}});
 const records=[base,version,criterion,missing],before=JSON.stringify(records),r=await buildValidationInventory(records);
 assert.equal(r.cohorts.length,8);assert.equal(r.prospectiveQuestions,8);
 assert.equal(new Set(r.cohorts.map(c=>c.id)).size,8);
 const oldGroups=r.cohorts.filter(c=>c.recordIds.includes(missing.id));
 assert(oldGroups.every(c=>c.binding.criterion===null&&c.missingBindingFields.includes('criterion')));
 assert(r.cohorts.some(c=>c.binding.target==='job-acquisition'));
 assert(r.cohorts.some(c=>c.unissued===1&&c.binding.target===null&&c.missingBindingFields.includes('target')));
 assert.equal(JSON.stringify(records),before);
});

test('回访只按原题绑定记录，不借整件反馈补齐；异步清单固定快照且重复编号拒绝',async()=>{
 let record=await sample('feedback');record=await appendQimenFeedback(record,{result:'按期全部达成',timing:'期限内',actual:'仅为整件事项合成反馈，不是真实事件',actualDate:'2026-11-20'});
 const pending=buildValidationInventory([record]);record.report.caseInfo.purpose='界面测试';
 const r=await pending;assert.equal(r.dispositions.prospectiveDeclared,1);assert(r.cohorts.every(c=>c.feedbackRecorded===0&&c.feedbackMissing===1));
 const original=await sample('same-id');await assert.rejects(buildValidationInventory([original,original]),/重复档案编号/);
});

test('旧档未保存判定字段不追认预测也不计作拒答，分母三种状态可核对',async()=>{
 const record=await sample('old-assessment',{},r=>{for(const q of r.questions)delete q.ruleAssessment;});
 const r=await buildValidationInventory([record]);
 assert.equal(r.unknownAssessmentQuestions,2);assert.equal(r.unissuedQuestions,0);assert.equal(r.issuedQuestions,0);
 assert.equal(r.prospectiveQuestions,r.issuedQuestions+r.unissuedQuestions+r.unknownAssessmentQuestions);
 assert(r.cohorts.every(c=>c.questions.every(q=>q.assessmentStatus==='unknown'&&q.issued===null)));
 assert.equal(r.cohorts.reduce((n,c)=>n+c.declaredPredictionQuestions,0),0);
});

test('历史期限异常另列语义核查，摘要一致不等于日期有效，保留前瞻声明分母及原始判定',async()=>{
 const records=[await sample('date-valid'),await sample('date-invalid',{},r=>{r.caseInfo.deadline='2026-02-30';}),await sample('date-before',{},r=>{r.caseInfo.deadline='2024-12-23';}),await sample('date-unknown',{},r=>{delete r.chart.input;})];
 const before=JSON.stringify(records),inventory=await buildValidationInventory(records);
 assert.equal(inventory.schema,'GY-QM-VALIDATION-INVENTORY-4');
 assert.deepEqual(inventory.deadlineReview,{validOrderRecords:1,invalidDeadlineRecords:1,invalidChartDateRecords:1,beforeChartRecords:1});
 assert.equal(inventory.dispositions.prospectiveDeclared,4);assert.equal(inventory.prospectiveQuestions,8);assert.equal(inventory.issuedQuestions,4);assert.equal(inventory.validatedSampleCount,null);
 const entries=inventory.cohorts.flatMap(c=>c.questions),statuses={'date-valid':'valid-order','date-invalid':'invalid-deadline','date-before':'before-chart','date-unknown':'invalid-chart-date'};
 for(const q of entries){assert.equal(q.deadlineReview.status,statuses[q.recordId]);if(q.recordId==='date-unknown')assert.equal(q.deadlineReview.chartDate,null);}
 assert.equal(entries.find(q=>q.recordId==='date-invalid').deadlineReview.deadline,'2026-02-30');assert.equal(JSON.stringify(records),before);
});
