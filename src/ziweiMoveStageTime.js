import {bindZiweiQuestionEventTimes} from './ziweiQuestionEventTime.js';
import {matchesZiweiQuestionEvent} from './ziweiQuestionEventMatch.js';
import {moveStageRows,ZIWEI_MOVE_EVENT} from './ziweiMoveQuestion.js';
import {reviewZiweiCriterionIntent} from './ziweiCriterionIntent.js';
import {splitCriterion} from './ziweiCriterionReview.js';
// Product phase/date correspondence only; never a chart-derived event date.
export function bindZiweiMoveStageTimes({question='',criterion='',events=[],definitions=[],referenceDate=''}={}){
 if(!events.some(e=>e.id==='move'))return [];
 const own=s=>matchesZiweiQuestionEvent(ZIWEI_MOVE_EVENT,s),clauses=String(question).split(/[，,。；;！？?\n]/).filter(own),phases=[...new Map(clauses.flatMap(s=>moveStageRows(s)).map(p=>[p.key,p])).values()];
 if(phases.length<2)return [];
 const phaseDefinitions=phases.map(p=>({id:'move:'+p.key,label:p.label,test:{test:s=>own(s)&&moveStageRows(s).some(t=>t.key===p.key)}}));
 return bindZiweiQuestionEventTimes({question,criterion,events:phaseDefinitions,definitions:[...phaseDefinitions,...definitions],referenceDate}).map((r,index)=>{
  const phase=phases[index],criterionStages=moveStageRows(r.criterionClauses.join('，')),reasons=[...r.reasons],shared=/^(?:共同期限|统一期限|所有事件的期限|两件事的期限)[：:]/;
  const qClauses=r.questionClauses.filter(s=>!shared.test(s)),cClauses=r.criterionClauses.filter(s=>!shared.test(s));
  let definition={status:'corresponding',questionStages:[phase.label],criterionStages:criterionStages.filter(s=>s.key===phase.key).map(s=>s.label),reason:''};
  if(!qClauses.length)reasons.push('本阶段的问题分句尚未明确，不能借其他阶段的日期。');
  if(!cClauses.length)definition={...definition,status:'missing-definition',reason:'本阶段尚无明确对应的正向发生标准，不能借另一阶段的完成条件。'};
  else if(!criterionStages.some(s=>s.key===phase.key))definition={...definition,status:'stage-mismatch',criterionStages:criterionStages.map(s=>s.label),reason:'本阶段的发生标准尚未对应，请按阶段分别填写。'};
  if(definition.status==='corresponding'){const intent=reviewZiweiCriterionIntent(splitCriterion(criterion).positive,{belongs:s=>moveStageRows(s).some(t=>t.key===phase.key)&&!definitions.some(d=>d.id!=='move'&&matchesZiweiQuestionEvent(d,s)),isOtherRequested:s=>phaseDefinitions.some((d,i)=>i!==index&&matchesZiweiQuestionEvent(d,s))||definitions.some(d=>d.id!=='move'&&events.some(e=>e.id===d.id)&&matchesZiweiQuestionEvent(d,s)),targetLabel:phase.label});if(intent)definition={...definition,...intent};}
  for(const clause of [...qClauses,...cClauses])if(definitions.some(e=>e.id!=='move'&&matchesZiweiQuestionEvent(e,clause)))reasons.push('本阶段与其他类别事件处在同一句中，时间对应仍待核，请按事件和阶段分句。');
  const timeBindingStatus=reasons.length?'held':'bound';
  if(definition.reason)reasons.push(definition.reason);
  return {...r,timeBindingStatus,key:phase.key,parentEventId:'move',definition,status:reasons.length?'held':'bound',reasons:[...new Set(reasons)],boundary:'本项只按明确的迁移阶段分句或明说的共同期限关联日期与正向标准；获批、领取与实际出行不借期限或完成条件，排除条款不生成正向日期。对应不表示许可获准或事件会发生。'};
 });
}
