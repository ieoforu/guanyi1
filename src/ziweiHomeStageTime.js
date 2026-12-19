import {bindZiweiQuestionEventTimes} from './ziweiQuestionEventTime.js';
import {matchesZiweiQuestionEvent} from './ziweiQuestionEventMatch.js';
import {homeStageRows,ZIWEI_HOME_EVENT} from './ziweiHomeQuestion.js';
import {reviewZiweiCriterionIntent} from './ziweiCriterionIntent.js';
import {splitCriterion} from './ziweiCriterionReview.js';
// Dates and definitions stay attached to explicit home-phase clauses.
// A bare or ambiguous phase can be listed as held, never filled from a sibling.
export function bindZiweiHomeStageTimes({question='',criterion='',events=[],definitions=[],referenceDate=''}={}){
 if(!events.some(e=>e.id==='home'))return [];
 const own=s=>matchesZiweiQuestionEvent(ZIWEI_HOME_EVENT,s),other=s=>definitions.some(e=>e.id!=='home'&&matchesZiweiQuestionEvent(e,s));
 const clauses=String(question).split(/[，,。；;！？?\n]/).filter(s=>own(s)||!other(s)),phases=[...new Map(clauses.flatMap(s=>homeStageRows(s)).map(p=>[p.key,p])).values()];
 if(phases.length<2)return [];
 const phaseDefinitions=phases.map(p=>({id:'home:'+p.key,label:p.label,test:{test:s=>own(s)&&homeStageRows(s).some(t=>t.key===p.key)}}));
 return bindZiweiQuestionEventTimes({question,criterion,events:phaseDefinitions,definitions:[...phaseDefinitions,...definitions],referenceDate}).map((r,index)=>{
  const phase=phases[index],criterionStages=homeStageRows(r.criterionClauses.join('，')),reasons=[...r.reasons],shared=/^(?:共同期限|统一期限|所有事件的期限|两件事的期限)[：:]/;
  const qClauses=r.questionClauses.filter(s=>!shared.test(s)),cClauses=r.criterionClauses.filter(s=>!shared.test(s));
  let definition={status:'corresponding',questionStages:[phase.label],criterionStages:criterionStages.filter(s=>s.key===phase.key).map(s=>s.label),reason:''};
  if(phase.key==='loan'&&phases.some(p=>p.key.startsWith('loan-')))reasons.push('笼统贷款与审批或放款阶段同时出现，需先明确是否指同一阶段。');
  if(!qClauses.length)reasons.push('本阶段的问题分句或房产指代尚未明确，不能借其他阶段的日期。');
  if(!cClauses.length)definition={...definition,status:'missing-definition',reason:'本阶段尚无明确对应的正向发生标准，不能借另一阶段的完成条件。'};
  else if(!criterionStages.some(s=>s.key===phase.key))definition={...definition,status:'stage-mismatch',criterionStages:criterionStages.map(s=>s.label),reason:'本阶段的发生标准尚未对应，请按阶段分别填写。'};
  if(definition.status==='corresponding'){const intent=reviewZiweiCriterionIntent(splitCriterion(criterion).positive,{belongs:s=>(own(s)||!other(s))&&homeStageRows(s).some(t=>t.key===phase.key),isOtherRequested:s=>phaseDefinitions.some((d,i)=>i!==index&&matchesZiweiQuestionEvent(d,s))||definitions.some(d=>d.id!=='home'&&events.some(e=>e.id===d.id)&&matchesZiweiQuestionEvent(d,s)),targetLabel:phase.label});if(intent)definition={...definition,...intent};}
  for(const clause of [...qClauses,...cClauses])if(other(clause))reasons.push('本阶段与其他类别事件处在同一句中，时间对应仍待核，请按事件和阶段分句。');
  const timeBindingStatus=reasons.length?'held':'bound';
  if(definition.reason)reasons.push(definition.reason);
  return {...r,timeBindingStatus,key:phase.key,parentEventId:'home',definition,status:reasons.length?'held':'bound',reasons:[...new Set(reasons)],boundary:'本项只按明确的房产阶段分句或明说的共同期限关联日期与正向标准。签约、审批、放款、登记、领取权证、交付与入住不借期限或完成条件；排除条款不生成正向日期。对应不表示事件会发生。'};
 });
}
