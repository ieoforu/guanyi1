import {matchesZiweiQuestionEvent} from './ziweiQuestionEventMatch.js';
import {ZIWEI_BUSINESS_STAGES,businessStageRows} from './ziweiBusinessQuestion.js';
import {reviewZiweiOutcomeCriterion} from './ziweiOutcomeCriterion.js';
import {ZIWEI_FAMILY_STAGES,familyStageRows} from './ziweiFamilyQuestion.js';
import {studyStageRows,studyStagesCorrespond,studyStageUnspecified,reviewStudyOutcomeCriterion} from './ziweiStudyQuestion.js';
import {ziweiSalaryStageRows} from './ziweiSalaryQuestion.js';
import {moveStageRows} from './ziweiMoveQuestion.js';
import {homeStageRows} from './ziweiHomeQuestion.js';
import {reviewZiweiCriterionIntent,ziweiPlanMetricAllowed} from './ziweiCriterionIntent.js';
const stages={
 marry:[['engagement','订婚',/订婚/],['registration','婚姻登记',/领证|登记结婚|结婚登记|婚姻登记/],['wedding','婚礼',/婚礼|办酒|宴席/]],
};
function stageRows(text,id){
 if(id==='home')return homeStageRows(text);
 if(id==='move')return moveStageRows(text,id);
 if(id==='salary-payment')return ziweiSalaryStageRows(text,id);
 if(id==='exam')return studyStageRows(text,id);
 if(Object.hasOwn(ZIWEI_FAMILY_STAGES,id))return familyStageRows(text,id);
 if(Object.hasOwn(ZIWEI_BUSINESS_STAGES,id))return businessStageRows(text,id);
 const rows=(stages[id]||[]).filter(([, ,test])=>test.test(text)).map(([key,label])=>({key,label}));
 return rows;
}
export {stageRows as ziweiQuestionStageRows};
export function splitCriterion(text){
 const positive=[],excluded=[];
 for(const clause of text.split(/[，,；;。\n]/).map(s=>s.trim()).filter(Boolean)){
  let m=/不是(.+?)而是(.+)/.exec(clause);
  if(m){excluded.push(m[1]);positive.push(m[2]);continue;}
  m=/(.*?)(?:不包括|不包含|不含|排除)(.+)/.exec(clause);
  if(m){if(m[1])positive.push(m[1]);excluded.push(m[2]);continue;}
  m=/(.*?)(?:不算|不计为|不能作为|不等于)(.*)/.exec(clause);
  if(m){excluded.push(m[1]||m[2]);continue;}
  positive.push(clause);
 }
 return {positive:positive.join('，'),excluded:excluded.join('，')};
}
export function reviewZiweiCriterion({question='',events=[],criterion='',definitions=[],enabled=false}={}){
 const boundary='这里只核对问题与发生标准的文字对应及阶段，不表示事件会发生；未能识别的表述保留待核，不自动改写原内容。';
 if(!enabled||!criterion.trim()||!events.length)return {status:'not-applicable',rows:[],issues:[],boundary};
 const parts=splitCriterion(criterion),positiveIds=definitions.filter(e=>matchesZiweiQuestionEvent(e,parts.positive)).map(e=>e.id),excludedIds=definitions.filter(e=>matchesZiweiQuestionEvent(e,parts.excluded)).map(e=>e.id);
 const rows=events.map(e=>{
  const definition=definitions.find(x=>x.id===e.id),clauses=text=>text.split(/[，,；;。\n]/).map(s=>s.trim()).filter(Boolean);
  const ownQuestion=definition?clauses(question).filter(s=>matchesZiweiQuestionEvent(definition,s)).join('，'):question;
  const scoped=e.id==='salary-payment'||e.id==='move';
  const ownStage=s=>stageRows(s,e.id).length&&(!scoped||!definitions.some(d=>d.id!==e.id&&matchesZiweiQuestionEvent(d,s)));
  const ownCriterion=definition?clauses(parts.positive).filter(s=>matchesZiweiQuestionEvent(definition,s)||ownStage(s)).join('，'):parts.positive;
  const ownExcluded=definition?clauses(parts.excluded).filter(s=>matchesZiweiQuestionEvent(definition,s)||ownStage(s)).join('，'):parts.excluded;
  const q=stageRows(scoped?ownQuestion:question,e.id),c=stageRows(scoped?ownCriterion:parts.positive,e.id),x=stageRows(scoped?ownExcluded:parts.excluded,e.id);
  const base={id:e.id,label:e.label,questionStages:q.map(s=>s.label),criterionStages:c.map(s=>s.label)};
  const completion=e.id==='exam'?reviewStudyOutcomeCriterion(ownQuestion||(events.length===1?question:''),ownCriterion||(events.length===1?parts.positive:'')):reviewZiweiOutcomeCriterion(e.id,ownQuestion,ownCriterion||(events.length===1?parts.positive:''));
  if(completion)return {...base,...completion};
  const ownQ=ownQuestion||(events.length===1?question:''),ownC=ownCriterion||(events.length===1?parts.positive:''),intentStages=stageRows(ownQ,e.id);
  for(const stage of intentStages.length?intentStages:[null]){
   const ownContext=text=>definition&&matchesZiweiQuestionEvent(definition,text)||!definitions.some(d=>d.id!==e.id&&matchesZiweiQuestionEvent(d,text));
   const belongs=text=>stage?ownContext(text)&&stageRows(text,e.id).some(s=>e.id==='exam'?studyStagesCorrespond(stage.key,s.key):s.key===stage.key):definition?matchesZiweiQuestionEvent(definition,text):Boolean(text.trim());
   const isOtherRequested=text=>definitions.some(d=>d.id!==e.id&&events.some(v=>v.id===d.id)&&matchesZiweiQuestionEvent(d,text))||stage&&stageRows(text,e.id).some(s=>intentStages.some(t=>t.key===s.key)&&s.key!==stage.key);
   const intent=reviewZiweiCriterionIntent(parts.positive,{belongs,isOtherRequested,targetLabel:stage?.label||e.label,allowPlanMetric:ziweiPlanMetricAllowed(e.id,stage?.key)});if(intent)return {...base,...intent};
  }
  const included=positiveIds.includes(e.id)||c.length>0,excluded=excludedIds.includes(e.id)||x.length>0;
  if(!included&&excluded)return {...base,status:'excluded',reason:`发生标准排除了“${e.label}”的相关结果，但问题仍在询问它，请分别定义。`};
  if(!included)return {...base,status:positiveIds.length?'missing-definition':'unclassified',reason:positiveIds.length?`发生标准尚未对应“${e.label}”，请核对是否沿用了其他问题的标准。`:''};
  if(e.id==='move'&&q.length&&!c.length)return {...base,status:'stage-unspecified',reason:'迁移标准尚未明确所问阶段，请区分申请递交、许可获批、签证领取、出发抵达、外派安排、实际迁居与长期居住；宽泛的安排顺利不能替代。'};
  if(Object.hasOwn(ZIWEI_FAMILY_STAGES,e.id)&&q.length&&!c.length)return {...base,status:'stage-unspecified',reason:'家庭事件的标准尚未明确具体完成阶段，请区分联系、约定、安排与实际执行或收到；宽泛关系改善或获得支持不能替代。'};
  if(e.id==='exam'&&studyStageUnspecified(q,c))return {...base,status:'stage-unspecified',reason:'学业发生标准的阶段尚未细分，请明确拟录取还是正式录取、进入复试还是复试结果；宽泛录取或复试不能替代所问的具体完成阶段。'};
  const loanUnspecified=e.id==='home'&&q.some(s=>s.key.startsWith('loan-'))&&c.some(s=>s.key==='loan')&&!c.some(s=>s.key.startsWith('loan-'));
  if(loanUnspecified)return {...base,status:'stage-unspecified',reason:'发生标准中的贷款环节尚未细分，请明确是审批通过还是实际放款，不能用笼统贷款安排代替具体完成条件。'};
  const profitUnspecified=e.id==='business-performance'&&q.some(s=>['gross-profit','net-profit'].includes(s.key))&&c.some(s=>s.key==='profit-unspecified');
  const capitalUnspecified=e.id==='partnership'&&q.some(s=>s.key==='capital')&&c.some(s=>s.key==='capital-unspecified');
  if(profitUnspecified||capitalUnspecified)return {...base,status:'stage-unspecified',reason:profitUnspecified?'经营盈亏的标准尚未细分，请明确毛利润还是净利润，以及采用的期间和口径。':'出资标准尚未细分，请明确约定出资的实际缴付条件，不能只写合伙或出资安排。'};
  const uncovered=q.filter(a=>!c.some(b=>e.id==='exam'?studyStagesCorrespond(a.key,b.key):a.key===b.key||(e.id==='home'&&a.key==='loan'&&b.key.startsWith('loan-'))));
  if(q.length&&c.length&&uncovered.length===q.length)return {...base,status:'stage-mismatch',reason:`“${e.label}”所问阶段为${q.map(s=>s.label).join('、')}，标准写的是${c.map(s=>s.label).join('、')}，不能互相替代。`};
  if(q.length&&c.length&&uncovered.length)return {...base,status:'partial-stage',reason:`“${e.label}”的发生标准尚未分别说明${uncovered.map(s=>s.label).join('、')}，请核对各阶段的完成条件。`};
  return {...base,status:'corresponding',reason:''};
 });
 const issues=rows.map(r=>r.reason).filter(Boolean);
 return {status:issues.length?'needs-review':rows.some(r=>r.status==='unclassified')?'unclassified':'corresponding',rows,issues,boundary};
}
