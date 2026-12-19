// Read-only inventory of saved declarations. No recalculation, hit rate,
// inferred outcomes, or retrospective promotion of a record's purpose.
import {verifyQimenRecord,canonicalJson,digest} from './qimenAudit.js';
import {reviewQimenDeadline} from './qimenDeadline.js';
import {reviewProspectiveChronology} from './qimenProspectiveChronology.js';
import {reviewFirstSealChronology} from './qimenFirstSealChronology.js';

export async function buildValidationInventory(records){
 const snapshot=JSON.parse(JSON.stringify(records));
 const result={schema:'GY-QM-VALIDATION-INVENTORY-4',records:snapshot.length,
  firstSealChronology:{localTimeGatePassedRecords:0,withIssuesRecords:0,endedDeadlineRecords:0,beforeGenerationRecords:0,unknownSealTimeRecords:0},
  registrationChronology:{localTimeGatePassedRecords:0,withIssuesRecords:0,unknownGenerationRecords:0,endedDeadlineRecords:0,futureChartRecords:0},
  deadlineReview:{validOrderRecords:0,invalidDeadlineRecords:0,invalidChartDateRecords:0,beforeChartRecords:0},
  dispositions:{invalid:0,legacy:0,tests:0,nonProspective:0,prospectiveDeclared:0},
  prospectiveQuestions:0,issuedQuestions:0,unissuedQuestions:0,unknownAssessmentQuestions:0,recordsWithIndependentReadings:0,
  independentReadingEntries:0,linkedRecords:0,cohorts:[],accuracy:null,validatedSampleCount:null};
 const ids=new Set(),groups=new Map();
 for(const record of snapshot){
  if(ids.has(record.id))throw new Error('清单含重复档案编号，不能按两份样本统计。');ids.add(record.id);
  const audit=await verifyQimenRecord(record);
  if(audit.status==='invalid'){result.dispositions.invalid++;continue;}
  if(audit.status==='legacy'||audit.legacy){result.dispositions.legacy++;continue;}
  const report=record.report,purpose=report.caseInfo.purpose;
  if(purpose==='界面测试'){result.dispositions.tests++;continue;}
  if(purpose!=='前瞻观察'){result.dispositions.nonProspective++;continue;}
  result.dispositions.prospectiveDeclared++;
  const deadlineReview=reviewQimenDeadline(report.caseInfo.deadline,typeof report.chart?.input==='string'?report.chart.input.slice(0,10):undefined);
  const dateCount={'valid-order':'validOrderRecords','invalid-deadline':'invalidDeadlineRecords','invalid-chart-date':'invalidChartDateRecords','before-chart':'beforeChartRecords'};
  result.deadlineReview[dateCount[deadlineReview.status]]++;
  const registrationReview=reviewProspectiveChronology({createdAt:report.createdAt,chartInput:report.chart?.input,deadline:report.caseInfo.deadline});
  const chronology=result.registrationChronology;chronology[registrationReview.localTimeGatePassed?'localTimeGatePassedRecords':'withIssuesRecords']++;
  if(registrationReview.generatedBeijingDay===null)chronology.unknownGenerationRecords++;
  if(registrationReview.deadlineRelation==='ended')chronology.endedDeadlineRecords++;
  if(['future-minute','future-second'].includes(registrationReview.chartRelation))chronology.futureChartRecords++;
  const firstSealReview=reviewFirstSealChronology(record),sealCounts=result.firstSealChronology;
  sealCounts[firstSealReview.localTimeGatePassed?'localTimeGatePassedRecords':'withIssuesRecords']++;
  if(firstSealReview.deadlineRelationAtSeal==='ended')sealCounts.endedDeadlineRecords++;
  if(firstSealReview.elapsedMs!==null&&firstSealReview.elapsedMs<0)sealCounts.beforeGenerationRecords++;
  if(firstSealReview.sealedBeijingDay===null)sealCounts.unknownSealTimeRecords++;
  if(record.parentId)result.linkedRecords++;
  if(record.readings?.length){result.recordsWithIndependentReadings++;result.independentReadingEntries+=record.readings.length;}
  for(const q of report.questions){
   const f=q.ruleAssessment?.forecast;
   const assessmentStatus=typeof q.ruleAssessment?.issued!=='boolean'||q.ruleAssessment.issued&&!f?'unknown':q.ruleAssessment.issued?'issued':'unissued';
   const issued=assessmentStatus==='issued';
   const binding={profile:report.profile,reportVersion:report.reportVersion??null,
    methodCase:report.caseInfo.methodCase??null,assessmentVersion:q.ruleAssessment?.version??null,
    questionReadingVersion:q.reasoning?.version??null,
    target:f?.target??(f?.ruleId==='SQ-JOB-SMOOTH-ASSESSMENT'?'job-acquisition':null),
    criterion:Object.hasOwn(q,'successCriterion')?q.successCriterion:null};
   const key=canonicalJson(binding);
   if(!groups.has(key))groups.set(key,{id:await digest(binding),binding,recordIds:[],questions:[],issued:0,unissued:0,unknown:0,
    declaredPredictionQuestions:0,feedbackRecorded:0,feedbackMissing:0,linkedRecordIds:[],missingBindingFields:Object.entries(binding).filter(([,v])=>v===null||v==='').map(([k])=>k)});
   const group=groups.get(key);
   if(!group.recordIds.includes(record.id))group.recordIds.push(record.id);
   if(record.parentId&&!group.linkedRecordIds.includes(record.id))group.linkedRecordIds.push(record.id);
   const actual=record.feedback?.questionResults?.answers?.find(a=>a.index===q.index&&a.question===q.question);
   const recorded=!!actual&&actual.outcome!=='未记录';
   const declared=issued&&f.registeredAsPrediction===true;
   group.questions.push({recordId:record.id,index:q.index,question:q.question,assessmentStatus,issued:assessmentStatus==='unknown'?null:issued,declaredAsPrediction:declared,
    criterionSource:q.criterionSource??null,deadlineReview:{...deadlineReview},registrationReview:structuredClone(registrationReview),firstSealReview:structuredClone(firstSealReview),gateIds:(q.ruleAssessment?.gates||[]).map(g=>g.id),
    actualStatus:recorded?actual.outcome:'未记录',actualEvidencePresent:recorded&&!!actual.evidence?.trim()});
   group[assessmentStatus]++;group[recorded?'feedbackRecorded':'feedbackMissing']++;
   if(declared)group.declaredPredictionQuestions++;
   result.prospectiveQuestions++;result[assessmentStatus==='unknown'?'unknownAssessmentQuestions':issued?'issuedQuestions':'unissuedQuestions']++;
  }
 }
 result.cohorts=[...groups.values()].sort((a,b)=>a.id.localeCompare(b.id));
 result.reviewRequirements=[
  '前瞻用途和登记预测只是本地声明；真实提交先后、结果未知及凭证仍需独立核实。',
  '保存的截止日及其与起局日的顺序另列检查；异常记录保留在前瞻声明分母中，不计作已验证样本，也不因封存一致认定期限有效。原始日期不改写，不从现行排盘补算旧字段。',
  '按原报告生成时点另核期限是否已结束、起局是否仍在未来；旧记录缺生成时点不借封存或当前时间补齐。时序异常计数可重叠，不相加当作独立记录数；通过本地时序也不证明真实事前或结果未知。',
  '首次封存与生成、起局和期限另列核查；生成时未过期不能覆盖封存时已过期。封存摘要有效不代表事前保存；异常声明仍保留，不将本地核查通过数当作已验证样本数。',
  '各分组按保存字段严格区分，不计算组内或跨组准确率；缺失目标或逐题标准不从现行程序补算。',
  '原报告未给出倾向的问题保留在总数中；不能只挑给出倾向或已回访的题目衡量覆盖。缺判定字段另列无法核定，不当作拒答。',
  '档案、题目和独立解读条数不是独立现实事件数；关联更正、重复求问和共同参与人仍须另核。',
  '记录了回访不等于结果已经核实；部分达成、尚未发生或无法核实不自动改为成功或失败。',
  '同一成功标准文字不证明现实事件同质，同一组也未自动满足可合并评价的条件。'
 ];
 return result;
}
