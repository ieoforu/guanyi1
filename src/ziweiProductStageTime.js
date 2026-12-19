import {bindZiweiQuestionEventTimes} from './ziweiQuestionEventTime.js';
import {matchesZiweiQuestionEvent} from './ziweiQuestionEventMatch.js';
import {ziweiQuestionStageRows,splitCriterion} from './ziweiCriterionReview.js';
import {reviewZiweiOutcomeCriterion} from './ziweiOutcomeCriterion.js';
import {ZIWEI_PRODUCT_STAGE_SUBJECTS} from './ziweiQuestionStageCatalog.js';
import {reviewZiweiCriterionIntent,ziweiPlanMetricAllowed} from './ziweiCriterionIntent.js';
const cashPhases={'salary-payment':['paid','received'],'family-support':['received'],partnership:['capital'],'business-exit':['funds-returned']};
const shared=/^(?:共同期限|统一期限|所有事件的期限|两件事的期限)[：:]/;
// Bind existing observable phases to their own text, dates and criteria. Do
// not interpret a combined date union as a deadline for every phase.
export function bindZiweiProductStageTimes({question='',criterion='',events=[],definitions=[],referenceDate=''}={}){
 return events.filter(e=>Object.hasOwn(ZIWEI_PRODUCT_STAGE_SUBJECTS,e.id)).flatMap(event=>{
  const definition=definitions.find(d=>d.id===event.id);if(!definition)return [];
  const own=text=>matchesZiweiQuestionEvent(definition,text),other=text=>definitions.some(d=>d.id!==event.id&&matchesZiweiQuestionEvent(d,text));
  const phases=[...new Map(String(question).split(/[，,。；;！？?\n]/).filter(s=>own(s)||!other(s)).flatMap(s=>ziweiQuestionStageRows(s,event.id)).map(p=>[p.key,p])).values()];
  if(phases.length<2)return [];
  const phaseDefinitions=phases.map(p=>({id:event.id+':'+p.key,label:p.label,test:{test:s=>own(s)&&ziweiQuestionStageRows(s,event.id).some(row=>row.key===p.key)}}));
  return bindZiweiQuestionEventTimes({question,criterion,events:phaseDefinitions,definitions:[...phaseDefinitions,...definitions],referenceDate}).map((r,index)=>{
   const phase=phases[index],reasons=[...r.reasons],q=r.questionClauses.filter(s=>!shared.test(s)),c=r.criterionClauses.filter(s=>!shared.test(s)),criterionStages=ziweiQuestionStageRows(c.join('，'),event.id);
   let completion={status:'corresponding',questionStages:[phase.label],criterionStages:criterionStages.filter(s=>s.key===phase.key).map(s=>s.label),reason:''};
   if(!q.length)reasons.push('本阶段的问题分句或事件指代尚未明确，不能借其他阶段的日期。');
   if(!c.length)completion={...completion,status:'missing-definition',reason:'本阶段尚无明确对应的正向发生标准，不能借另一阶段的完成条件。'};
   else if(!criterionStages.some(s=>s.key===phase.key))completion={...completion,status:'stage-mismatch',criterionStages:criterionStages.map(s=>s.label),reason:'本阶段的发生标准尚未对应，请按阶段分别填写。'};
   else if(cashPhases[event.id]?.includes(phase.key)){const result=reviewZiweiOutcomeCriterion(event.id,q.join('，'),c.join('，'));if(result)completion={...completion,...result};}
   if(completion.status==='corresponding'){const intent=reviewZiweiCriterionIntent(splitCriterion(criterion).positive,{belongs:s=>(own(s)||!other(s))&&ziweiQuestionStageRows(s,event.id).some(t=>t.key===phase.key),isOtherRequested:s=>phaseDefinitions.some((d,i)=>i!==index&&matchesZiweiQuestionEvent(d,s))||definitions.some(d=>d.id!==event.id&&events.some(e=>e.id===d.id)&&matchesZiweiQuestionEvent(d,s)),targetLabel:phase.label,allowPlanMetric:ziweiPlanMetricAllowed(event.id,phase.key)});if(intent)completion={...completion,...intent};}
   if(phase.key.endsWith('-unspecified'))reasons.push('本阶段的完成口径尚未细分，不能借同类具体阶段补齐。');
   for(const clause of [...q,...c])if(other(clause))reasons.push('本阶段与其他类别事件处在同一句中，时间对应仍待核，请按事件和阶段分句。');
   const timeBindingStatus=reasons.length?'held':'bound';
  if(completion.reason)reasons.push(completion.reason);
   return {...r,timeBindingStatus,key:phase.key,parentEventId:event.id,definition:completion,status:reasons.length?'held':'bound',reasons:[...new Set(reasons)],boundary:'只按明确的'+ZIWEI_PRODUCT_STAGE_SUBJECTS[event.id]+'阶段分句或明说的共同期限关联日期与正向标准；不同阶段不借期限或完成条件，排除条款不生成正向日期。文字对应不表示现实完成或事件会发生。'};
  });
 });
}
