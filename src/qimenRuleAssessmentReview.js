import {compareRecordedOutcome} from './qimenReadingComparison.js';
import {qimenBeijingDay} from './qimenTime.js';
export function reviewRuleAssessments(record){
 const actuals=record.feedback?.questionResults?.answers||[],createdDay=qimenBeijingDay(record.report.createdAt);
 return {version:'GY-QM-RULE-ASSESSMENT-REVIEW-0.3',answers:record.report.questions.filter(q=>q.ruleAssessment?.issued).map(q=>{
  const f=q.ruleAssessment.forecast,a=actuals.find(a=>a.index===q.index&&a.question===q.question),gates=[];
  if(createdDay===null)gates.push('缺少有效的原报告生成时点，不能核对事件与原判断的先后；不借今天补齐。');
  if(record.report.caseInfo.purpose==='界面测试')gates.push('本条为界面测试，排除于真实预测效果验证。');
  else if(!f.registeredAsPrediction||record.report.caseInfo.purpose!=='前瞻观察')gates.push('本条未按前瞻观察声明登记，不能追认为事前预测。');
  if(!record.seal||record.seal.legacy)gates.push('原始封存时间或更早历史未获得认证。');
  if(['不达成','尚未发生'].includes(a?.outcome)&&(!f.timing||f.timing.status==='未判断'))gates.push('原倾向未给出发生期限。回访截止日期不是预测期限，截止时尚未发生不能证明最终不达成；若已终局，须另核现实凭证，不能仅凭日期计为命中或失误。');
  const knownDay=a?.outcome==='不达成'?a.observedOn:a?.occurredOn;
  if(knownDay&&createdDay){if(knownDay<createdDay)gates.push('按当前回访日期，事件或最终结果早于原报告创建，不作为事前预测命中。');else if(knownDay===createdDay)gates.push('事件或核实结果与报告创建同日，只有日期还不能确定先后。');}
  if(a?.outcome==='不达成'&&a.observedOn<=record.report.caseInfo.deadline)gates.push('不达成的核实日期未晚于原期限，是否已有提前终局须另核，不能仅因尚未发生计作失败。');
  if(record.events?.[0]?.payload.feedback?.actual?.trim())gates.push('初次封存时已有实际结果说明，事前知情情况须另核。');
  return {index:q.index,question:q.question,prediction:f.outcome,actual:a?.outcome||'未记录',comparison:compareRecordedOutcome(f.outcome,a?.outcome),occurredOn:a?.occurredOn||'',evidence:a?.evidence||'',gates,validatedHit:null};
 }),accuracy:null,boundary:'本视图只对照原报告保存的待验证倾向与当前逐题结果。未给出应期，日期不参与命中判断；未预先登记的现实信息基线与行动改变须另作独立核验，不回填为事前信息。本地封存、结果凭证及人员独立性仍须审核，当前不计算准确率。'};
}
