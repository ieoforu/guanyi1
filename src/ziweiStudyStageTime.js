import {bindZiweiQuestionEventTimes} from './ziweiQuestionEventTime.js';
import {matchesZiweiQuestionEvent} from './ziweiQuestionEventMatch.js';
import {studyStageRows,studyStagesCorrespond,studyStageUnspecified,reviewStudyOutcomeCriterion,ZIWEI_STUDY_EVENT} from './ziweiStudyQuestion.js';
import {reviewZiweiCriterionIntent} from './ziweiCriterionIntent.js';
import {splitCriterion} from './ziweiCriterionReview.js';
// Stages share a topic, not necessarily a deadline or completion criterion.
export function bindZiweiStudyStageTimes({question='',criterion='',events=[],definitions=[],referenceDate=''}={}){
 if(!events.some(e=>e.id==='exam'))return [];
 const clauses=String(question).split(/[，,。；;！？?\n]/).filter(s=>matchesZiweiQuestionEvent(ZIWEI_STUDY_EVENT,s)),phases=[...new Map(clauses.flatMap(s=>studyStageRows(s)).map(p=>[p.key,p])).values()];
 if(phases.length<2)return [];
 const phaseDefinitions=phases.map(p=>({id:'exam:'+p.key,label:p.label,test:{test:clause=>matchesZiweiQuestionEvent(ZIWEI_STUDY_EVENT,clause)&&studyStageRows(clause).some(s=>studyStagesCorrespond(p.key,s.key))}}));
 const bound=bindZiweiQuestionEventTimes({question,criterion,events:phaseDefinitions,definitions:[...phaseDefinitions,...definitions],referenceDate});
 return bound.map((r,index)=>{
  const phase=phases[index],criterionText=r.criterionClauses.join('，'),criterionStages=studyStageRows(criterionText),reasons=[...r.reasons];
  if(phase.key==='admission-unspecified'&&phases.some(p=>['admission','provisional-admission'].includes(p.key))||phase.key==='retest'&&phases.some(p=>['retest-entry','retest-result'].includes(p.key)))reasons.push('宽泛阶段与同类具体阶段同时出现，尚不能确认是同一阶段还是不同阶段，请先细分再关联日期。');
  const qClauses=r.questionClauses.filter(s=>! /^(?:共同期限|统一期限|所有事件的期限|两件事的期限)[：:]/.test(s)),cClauses=r.criterionClauses.filter(s=>! /^(?:共同期限|统一期限|所有事件的期限|两件事的期限)[：:]/.test(s));
  let definition={status:'corresponding',questionStages:[phase.label],criterionStages:criterionStages.filter(s=>studyStagesCorrespond(phase.key,s.key)).map(s=>s.label),reason:''};
  if(!qClauses.length)reasons.push('本阶段的问题分句尚未明确，不能借其他阶段的日期。');
  if(!cClauses.length)definition={...definition,status:'missing-definition',reason:'本阶段尚无明确对应的正向发生标准，不能借另一阶段的完成条件。'};
  else if(studyStageUnspecified([phase],criterionStages))definition={...definition,status:'stage-unspecified',reason:'本阶段的发生标准尚未细分，不能以笼统录取或复试替代。'};
  else if(!criterionStages.some(s=>studyStagesCorrespond(phase.key,s.key)))definition={...definition,status:'stage-mismatch',criterionStages:criterionStages.map(s=>s.label),reason:'本阶段的发生标准尚未对应，请按阶段分别填写。'};
  else {const completion=reviewStudyOutcomeCriterion(r.questionClauses.join('，'),criterionText,{stageKey:phase.key});if(completion)definition={...definition,...completion};}
  if(definition.status==='corresponding'){const intent=reviewZiweiCriterionIntent(splitCriterion(criterion).positive,{belongs:s=>studyStageRows(s).some(t=>studyStagesCorrespond(phase.key,t.key))&&!definitions.some(d=>d.id!=='exam'&&matchesZiweiQuestionEvent(d,s)),isOtherRequested:s=>phaseDefinitions.some((d,i)=>i!==index&&matchesZiweiQuestionEvent(d,s))||definitions.some(d=>d.id!=='exam'&&events.some(e=>e.id===d.id)&&matchesZiweiQuestionEvent(d,s)),targetLabel:phase.label});if(intent)definition={...definition,...intent};}
  for(const clause of [...qClauses,...cClauses])if(definitions.some(e=>e.id!=='exam'&&matchesZiweiQuestionEvent(e,clause)))reasons.push('本阶段与其他类别事件处在同一句中，时间对应仍待核，请按事件和阶段分句。');
  const timeBindingStatus=reasons.length?'held':'bound';
  if(definition.reason)reasons.push(definition.reason);
  return {...r,timeBindingStatus,key:phase.key,parentEventId:'exam',definition,status:reasons.length?'held':'bound',reasons:[...new Set(reasons)],boundary:'本项只按明确的学业阶段分句或明说的共同期限关联日期与正向标准。阶段之间不借期限或完成条件，排除条款不生成正向日期；对应也不表示事件会发生。'};
 });
}
