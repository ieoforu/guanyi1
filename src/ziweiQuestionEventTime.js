import {readZiweiQuestionTime} from './ziweiQuestionTime.js';
import {matchesZiweiQuestionEvent} from './ziweiQuestionEventMatch.js';
import {splitCriterion} from './ziweiCriterionReview.js';
// Bind explicit clauses to events. Relative calendar months use the explicit
// question reference date; no event date or prediction is inferred.
export function bindZiweiQuestionEventTimes({question='',criterion='',events=[],definitions=[],referenceDate=''}={}){
 if(events.length<2)return [];
 const rows=events.map(e=>({id:e.id,label:e.label,questionClauses:[],criterionClauses:[],reasons:[]}));
 for(const [kind,input] of [['question',question],['criterion',splitCriterion(criterion).positive]]){
  const clauses=String(input).normalize('NFKC').replace(/(?:并且|而且|以及|并|和|及)(?:在|于)?(?=\s*(?:\d{4}年|今年|明年|后年|本月|这个月|这月|[上下](?:个)?月))/g,'，').split(/[，,。；;！？?\n]/).map(s=>s.trim()).filter(Boolean),shared=[];
  for(const clause of clauses){
   const ids=definitions.filter(e=>matchesZiweiQuestionEvent(e,clause)).map(e=>e.id),own=rows.filter(e=>ids.includes(e.id));
   const t=readZiweiQuestionTime(clause,'',referenceDate),source=t.sources[0],w=source.window;
   if(!ids.length){if(w.windows.length||w.unresolved){if(/^(?:共同期限|统一期限|所有事件的期限|两件事的期限)[：:]/.test(clause))shared.push(clause);else for(const r of rows)r.reasons.push('有时间文字尚未明确对应哪项事件，请按事件分别填写或标明共同期限。');}continue;}
   if(!own.length)continue;
   if(own.length>1&&w.windows.length>1){for(const r of own)r.reasons.push('同一句中的多项事件与多个时间范围尚未一一对应，请分句写明。');continue;}
   for(const r of own)r[kind+'Clauses'].push(clause);
  }
  for(const r of rows)r[kind+'Clauses'].push(...shared);
 }
 return rows.map(r=>{
  const time=readZiweiQuestionTime(r.questionClauses.join('，'),r.criterionClauses.join('，'),referenceDate),reasons=[...r.reasons];
  if(time.state==='missing')reasons.push('这项事件没有明确可对应的年份或公历期限，不能借用另一事件的日期。');
  if(time.sources.some(s=>s.window.unresolved))reasons.push('这项事件的部分时间文字仍未明确，不能用其他事件的完整年月补齐。');
  reasons.push(...time.issues);
  return {...r,time,status:reasons.length?'held':'bound',reasons:[...new Set(reasons)],boundary:'只按明确事件分句或明说的共同期限关联时间；未明确的对应保留待核，不据此推断事件会发生。'};
 });
}
