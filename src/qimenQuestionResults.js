export const QUESTION_RESULT_OUTCOMES=['未记录','达成','部分达成','不达成','尚未发生','无法核实'];
import {isQimenGregorianDate as date} from './qimenDeadline.js';
import {qimenBeijingDay} from './qimenTime.js';
const copy=x=>JSON.parse(JSON.stringify(x));
export function emptyQuestionResults(report){return {schema:'GY-QM-QUESTION-RESULTS-1',answers:report.questions.map(q=>({index:q.index,question:q.question,outcome:'未记录',observedOn:'',occurredOn:'',timing:'未核实',evidence:''}))};}
export function feedbackDraft(record){const draft=copy(record.feedback||{});if(!draft.questionResults)draft.questionResults=emptyQuestionResults(record.report);return draft;}
export function changeQuestionOutcome(answer,outcome){
 if(!QUESTION_RESULT_OUTCOMES.includes(outcome))throw new Error('逐题结果无效。');
 answer.outcome=outcome;
 if(outcome==='未记录'){answer.observedOn='';answer.occurredOn='';answer.timing='未核实';answer.evidence='';}
 else if(!['达成','部分达成'].includes(outcome)){answer.occurredOn='';answer.timing=outcome==='尚未发生'?'尚未发生':'未核实';}
 else if(answer.timing==='尚未发生')answer.timing='未核实';
}
export function validateQuestionResults(results,report,at=new Date().toISOString()){
 if(results===undefined)return true; // Do not backfill or reject old feedback.
 if(results?.schema!=='GY-QM-QUESTION-RESULTS-1'||!Array.isArray(results.answers)||results.answers.length!==report.questions.length)throw new Error('逐题回访版本或问题数量不对应。');
 const today=qimenBeijingDay(at);if(today===null)throw new Error('回访时间无效，请使用带时区的有效时间。');
 for(let i=0;i<report.questions.length;i++){
  const a=results.answers[i],q=report.questions[i];
  if(a?.index!==q.index||a.question!==q.question||!QUESTION_RESULT_OUTCOMES.includes(a.outcome)||!['未核实','期限内','超过期限','尚未发生'].includes(a.timing)||typeof a.evidence!=='string'||a.evidence.length>5000)throw new Error('逐题回访须保留原问题顺序，并填写有效结果与说明。');
  if(a.outcome==='未记录'){if(a.observedOn||a.occurredOn||a.evidence.trim()||a.timing!=='未核实')throw new Error('未记录的问题不能同时带有结果、日期或凭证，请选择实际结果。');continue;}
  if(!date(a.observedOn)||a.observedOn>today||a.observedOn<report.chart.input.slice(0,10)||!a.evidence.trim())throw new Error('请填写有效的核实日期与凭证说明；日期不能早于起局或晚于今天。');
  const happened=['达成','部分达成'].includes(a.outcome);
  if(happened){if(!date(a.occurredOn)||a.occurredOn> a.observedOn||a.occurredOn<report.chart.input.slice(0,10)||a.timing==='尚未发生')throw new Error('已达成或部分达成的问题须填写实际发生日期，且不能晚于核实日期。');}
  else if(a.occurredOn||['期限内','超过期限'].includes(a.timing))throw new Error('未发生、不达成或无法核实的问题不能同时填写发生日期或已发生的时间结果。');
  if(a.outcome==='尚未发生'&&a.timing!=='尚未发生')throw new Error('尚未发生的问题，时间结果也应为尚未发生。');
  if(a.timing==='期限内'&&a.occurredOn>report.caseInfo.deadline||a.timing==='超过期限'&&a.occurredOn<=report.caseInfo.deadline)throw new Error('逐题时间结果与实际发生日期、原期限不一致。');
 }
 return true;
}
