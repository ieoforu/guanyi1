import {ziweiQuestionPeriodTargets} from './ziweiQuestionPeriodReading.js';
// A selector must not use one representative birth candidate to hide dates
// available to another. Each reader still clips its own range independently.
export function ziweiQuestionPeriodComparisonTargets(packet,interpretation,topicId,date){
 const candidates=packet?.candidates;if(!Array.isArray(candidates)||!candidates.length)return [];
 const map=new Map();
 for(const [i,c]of candidates.entries())for(const t of ziweiQuestionPeriodTargets(c,interpretation,topicId,date)){
  if(!map.has(t.id))map.set(t.id,{id:t.id,label:t.label,candidates:[]});
  map.get(t.id).candidates.push({candidateId:c.id,label:c.comparisonLabel||`候选${i+1}`,status:t.status,reason:t.reason,ranges:t.ranges,years:t.years});
 }
 return [...map.values()].map(t=>{
  const ready=t.candidates.filter(c=>c.status==='ready'),ranges=[...new Map(ready.flatMap(c=>c.ranges).map(r=>[JSON.stringify([r.from,r.to]),{from:r.from,to:r.to}])).values()].sort((a,b)=>a.from.localeCompare(b.from)||a.to.localeCompare(b.to));
  return {...t,status:ready.length?'ready':'held',reason:ready.length?'':[...new Set(t.candidates.map(c=>c.reason).filter(Boolean))].join('；')||'本项期限与发生标准仍待核。',ranges,years:[...new Set(ready.flatMap(c=>c.years))].sort((a,b)=>a-b)};
 });
}

// Preserve explicit choices while their target/year remains in the union.
// An unavailable target retains its identity and explanation, but no year is
// invented for it. A missing target falls back to an actually available one.
// The single-candidate reader initially prefers the browsed year (then the
// first available year); the comparison retains its existing all-years default.
export function selectZiweiPeriodComparisonTarget(targets,id='',year=null,{defaultYear=null,preferAll=true}={}){
 const target=targets.find(t=>t.id===id)||targets.find(t=>t.status==='ready')||targets[0],years=target?.status==='ready'?target.years||[]:[];
 const fallback=years.includes(Number(defaultYear))?Number(defaultYear):preferAll&&years.length>1?'all':years[0]??null;
 return {id:target?.id||'',year:year==='all'&&years.length>1?'all':years.includes(Number(year))?Number(year):fallback};
}
