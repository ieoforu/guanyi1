import {parseQimenQuestions} from './data/qimenProtocols.js';
export function normaliseQuestionCriteria(criteria,questions){
 if(criteria===undefined)return [];
 if(!Array.isArray(criteria)||criteria.length>8)throw new Error('逐题成功标准格式无效，一次最多八题。');
 const seen=new Set(),result=[];
 for(const row of criteria){
  if(!row||!Number.isInteger(row.index)||row.index<1||row.index>questions.length||row.question!==questions[row.index-1]||typeof row.success!=='string'||row.success.length>240||seen.has(row.index))throw new Error('逐题成功标准须对应原题原序；题目或顺序变化后请重新核对。');
  seen.add(row.index);if(row.success.trim())result.push({index:row.index,question:row.question,success:row.success.trim()});
 }
 return result.sort((a,b)=>a.index-b.index);
}
export function resolveQuestionCriterion(caseInfo,question,index){
 const row=caseInfo.questionCriteria?.find(r=>r.index===index&&r.question===question);
 return {success:row?.success||caseInfo.success,source:row?'question':'shared'};
}
export function validateSavedQuestionCriteria(report){
 // Missing fields are historical data, never an invitation to backfill.
 if(report.caseInfo.questionCriteria===undefined&&!report.questions.some(q=>Object.hasOwn(q,'successCriterion')||Object.hasOwn(q,'criterionSource')))return true;
 const rows=normaliseQuestionCriteria(report.caseInfo.questionCriteria,report.questions.map(q=>q.question));
 const info={...report.caseInfo,questionCriteria:rows};
 for(const [i,q]of report.questions.entries()){
  const expected=resolveQuestionCriterion(info,q.question,i+1);
  if(q.index!==i+1||q.successCriterion!==expected.success||q.criterionSource!==expected.source)throw new Error('原报告逐题成功标准与保存的原题或共用标准不对应。');
 }
 return true;
}
export function questionCriterionFields(report){
 if(!report.questions.some(q=>Object.hasOwn(q,'successCriterion')))return {};
 return {successCriteria:report.questions.map(q=>({index:q.index,question:q.question,success:q.successCriterion,source:q.criterionSource}))};
}
export function qimenEventFingerprint(info){
 // Criteria changes are corrections of an event, not a new unrelated event.
 return JSON.stringify([info.asker.trim(),(info.subject||'').trim(),info.category||'其他',info.questions.trim(),info.deadline]);
}
export function questionCriteriaChanged(a,b){
 return (a.success||'').trim()!==(b.success||'').trim()||JSON.stringify(normaliseQuestionCriteria(a.questionCriteria,parseQimenQuestions(a.questions)))!==JSON.stringify(normaliseQuestionCriteria(b.questionCriteria,parseQimenQuestions(b.questions)));
}
