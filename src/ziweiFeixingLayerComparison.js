import {buildFeixingDecadeSynthesis,FEIXING_DECADE_SOURCES} from './ziweiFeixingDecade.js';
import {buildFeixingDynamicBodySynthesis,FEIXING_DYNAMIC_BODY_SOURCE} from './ziweiFeixingDynamicBody.js';
import {FEIXING_YEAR_SOURCES} from './ziweiFeixingYear.js';
import {evidenceForZiweiFinding} from './ziweiEvidenceRoles.js';
import {ziweiSourceIdentity,ziweiSourceRequirements,ziweiSourceIssues,ziweiKnownSourceDifference} from './ziweiSourceIdentity.js';
const canonical=v=>Array.isArray(v)?v.map(canonical).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
export function buildFeixingLayerComparisonReading(candidate,topic,periods,query){
 const parts=[buildFeixingDecadeSynthesis(candidate,topic,periods,query),buildFeixingDynamicBodySynthesis(candidate,topic,periods,query)];
 return {findings:parts.flatMap(p=>p.findings),evidence:[...new Map(parts.flatMap(p=>p.evidence).map(e=>[e.id,e])).values()]};
}
export function compareFeixingLayerReadings(records=[]){
 const specs=[['decadal-frame','大限宫序与起运前提'],['decadal-flights','大限原位宫干及软件对照'],['decadal-body','大限本命取舍与例外'],['yearly-body','流年本命取舍与例外']];
 const facets=specs.map(([key,displayTitle])=>{
  const sources=records.flatMap(r=>{const f=r.result?.findings?.find(f=>f.id==='source:feixing:timing:'+key);return f?[...(f.source?[f.source]:[]),...evidenceForZiweiFinding(r.result,f).filter(Boolean).map(e=>e.source)]:[];}),requirements=ziweiSourceRequirements(sources);
  const values=records.map((r,i)=>{
   const f=r.result?.findings?.find(f=>f.id==='source:feixing:timing:'+key),evidence=f?evidenceForZiweiFinding(r.result,f):[];
   const sourceChecks=[...new Set([...(f?.source?ziweiSourceIssues(f.source,requirements):[]),...evidence.flatMap(e=>ziweiSourceIssues(e?.source,requirements))])];
   const available=['ready','not-started'].includes(f?.status)&&Boolean(f.condition)&&evidence.length>0&&evidence.every(e=>e?.fact)&&!sourceChecks.length;
   return {candidateId:r.candidateId,label:r.label||`候选${i+1}`,available,state:f?.status||'held',text:f?.text||r.reason||'本项依据不足。',source:f?.source||null,sourceChecks,checks:[...(f?.checks||[]),...sourceChecks.map((text,j)=>({id:'source-version:'+j,text}))],qualification:f?.qualification||'',fact:available?canonical({state:f.status,condition:f.condition,evidence:evidence.map(e=>({fact:e.fact,roles:e.roles,source:e.source.url,sourceIdentity:ziweiSourceIdentity(e.source).id}))}):null};
  });
  const known=values.filter(v=>v.available),sourceDifference=values.some((v,i)=>values.slice(i+1).some(w=>ziweiKnownSourceDifference(v.source,w.source))),hasDifferences=new Set(known.map(v=>JSON.stringify(v.fact))).size>1||sourceDifference,complete=values.length>=2&&values.every(v=>typeof v.candidateId==='string'&&v.candidateId.length>0)&&new Set(values.map(v=>v.candidateId)).size===values.length&&known.length===values.length;
  return {key,displayTitle,checkTitle:'逐项原位、宫干与条文条件',status:complete?(hasDifferences?'different':'same'):'held',hasDifferences,values};
 });
 return {displayTitle:'飞星大限与跨层取舍',ariaLabel:'飞星大限与跨层取舍候选核对',status:facets.some(f=>f.status==='held')?'held':facets.some(f=>f.status==='different')?'different':'same',hasDifferences:facets.some(f=>f.hasDifferences),facets,sources:[FEIXING_DYNAMIC_BODY_SOURCE,...FEIXING_DECADE_SOURCES,FEIXING_YEAR_SOURCES[0]].filter((s,i,all)=>all.findIndex(x=>x.url===s.url)===i),boundary:'四项按各候选独立核对；已核差异、尚未进入与资料不足分别保留。相同未进入仍比较已知起运门槛。软件对照待核不遮住可核对的原位与条文；本命来路不因动态改名改变。财务范围沿本次主题入口，不以差异、人数或相同条文推定事件、应期或概率。'};
}
