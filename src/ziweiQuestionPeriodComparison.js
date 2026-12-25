import {buildZiweiQuestionPeriodReading} from './ziweiQuestionPeriodReading.js';
import {ziweiSourceIdentity,ziweiSourceRequirements,ziweiSourceIssues,ziweiKnownSourceDifference} from './ziweiSourceIdentity.js';
import {snapshotZiweiComparisonCandidate} from './ziweiCandidateSnapshot.js';
const DAY=86400000,ms=d=>Date.parse(d+'T00:00:00Z'),ymd=t=>new Date(t).toISOString().slice(0,10);
const labels={origin:'本命生年四化',decadal:'阶段（童限／大限）',yearly:'流年',monthly:'流月'};
const sourceLabels={'software':'软件的流月定位','wang-reference':'王氏资料的流月定位','zhang-reference':'张氏网页的流月定位'};
const canonical=x=>Array.isArray(x)?x.map(canonical).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
function value(record,start,end,key){
 const matches=record.result?.segments?.filter(s=>s.start<=start&&s.end>=end)||[],segment=matches.length===1?matches[0]:null;
 const scopes=segment?.scopes?.filter(s=>s.key===key)||[],s=scopes.length===1?scopes[0]:null;
 const base={candidateId:record.id,label:record.label,age:segment?.age??null};
 if(key==='decadal'&&s?.status==='not-started')return {...base,status:'not-started',reason:s.reason,scope:s,signature:JSON.stringify(['not-started',base.age])};
 if(s?.status!=='ready'||!Array.isArray(s.rows)||s.rows.length!==4||!['禄','权','科','忌'].every(k=>s.rows.filter(r=>r?.kind===k).length===1)||s.rows.some(r=>typeof r.star!=='string'||!Number.isInteger(r.branchIndex)||r.branchIndex<0||r.branchIndex>11))return {...base,status:'held',reason:s?.reason||record.reason||segment?.reason||'本候选在此段没有完整的本层资料。',scope:s||null,signature:null};
 const fact={status:s.status,name:s.name,ganzhi:s.ganzhi||null,landing:s.landing||null,themePalaces:s.themePalaces||[],rows:s.rows.map(r=>({star:r.star,kind:r.kind,palace:r.palace,branchIndex:r.branchIndex,layerPalace:r.layerPalace||null,natalRelevant:r.natalRelevant,layerRelevant:r.layerRelevant}))};
 if(key==='decadal')fact.age=base.age;
 return {...base,status:'ready',reason:'',scope:s,signature:JSON.stringify(canonical(fact))};
}
function monthValue(record,start,end,id){
 const segments=record.result?.segments?.filter(s=>s.start<=start&&s.end>=end)||[],segment=segments.length===1?segments[0]:null,found=(Array.isArray(segment?.sourceMonth?.values)?segment.sourceMonth.values:[]).filter(v=>v?.id===id),v=found.length===1?found[0]:null;
 const base={candidateId:record.id,label:record.label,age:segment?.age??null,monthSource:v||null};
 if(v?.status!=='ready'||!v.position||!Number.isInteger(v.position.branchIndex)||v.position.branchIndex<0||v.position.branchIndex>11||typeof v.position.name!=='string'||!v.position.name||typeof v.position.ganzhi!=='string'||!v.position.ganzhi||typeof v.source?.url!=='string'||!/^https?:\/\//.test(v.source.url))return {...base,status:'held',reason:v?.status==='held'?v.text:record.reason||segment?.reason||'本候选在此段尚无这一来源的完整流月原位与出处。',signature:null};
 const positionSignature=JSON.stringify(canonical({position:v.position,rule:v.rule}));
 return {...base,status:'ready',reason:'',positionSignature,signature:JSON.stringify(canonical({source:ziweiSourceIdentity(v.source).id,position:v.position,rule:v.rule}))};
}
// Joint boundaries preserve every candidate's actual month/age/year changes.
// Compare the same interval, not mismatched candidate-specific segment numbers.
export function compareZiweiQuestionPeriodRecords(records){
 if(!Array.isArray(records)||records.length<2||records.some(r=>!r?.id)||new Set(records.map(r=>r.id)).size!==records.length)throw new Error('需要两份以上标识独立的候选核对结果。');
 const includeSourceMonths=records.some(r=>r.result?.includeSourceMonths===true);
 const cuts=[...new Set(records.flatMap(r=>(r.result?.segments||[]).flatMap(s=>[ms(s.start),ms(s.end)+DAY])))].sort((a,b)=>a-b),segments=[];
 for(let i=0;i<cuts.length-1;i++){
  const start=ymd(cuts[i]),end=ymd(cuts[i+1]-DAY);
  if(!records.some(r=>r.result?.segments?.some(s=>s.start<=start&&s.end>=end)))continue;
  const facets=Object.entries(labels).map(([key,label])=>{
   const values=records.map(r=>value(r,start,end,key)),known=values.filter(v=>v.status!=='held'),hasDifferences=new Set(known.map(v=>v.signature)).size>1;
   return {key,label,values,hasDifferences,status:known.length<records.length?'held':hasDifferences?'different':'same'};
  });
  if(includeSourceMonths)for(const [id,label]of Object.entries(sourceLabels)){
   const raw=records.map(r=>monthValue(r,start,end,id)),requirements=ziweiSourceRequirements(raw.map(v=>v.monthSource?.source));
   const values=raw.map(v=>{if(!v.monthSource)return v;const sourceChecks=ziweiSourceIssues(v.monthSource.source,requirements);return sourceChecks.length?{...v,status:'held',reason:[v.reason,...sourceChecks].filter(Boolean).join('；'),sourceChecks,signature:null}:{...v,sourceChecks};});
   const known=values.filter(v=>v.status==='ready'),sourceDifferences=[];
   for(let a=0;a<values.length;a++)for(let b=a+1;b<values.length;b++)if(ziweiKnownSourceDifference(values[a].monthSource?.source,values[b].monthSource?.source))sourceDifferences.push({left:values[a].candidateId,right:values[b].candidateId});
   const hasDifferences=new Set(values.map(v=>v.positionSignature).filter(Boolean)).size>1||new Set(known.map(v=>v.signature)).size>1||sourceDifferences.length>0;
   facets.push({key:'source-month:'+id,label,values,sourceDifferences,hasDifferences,status:known.length<records.length?'held':hasDifferences?'different':'same'});
  }
  const hasDifferences=facets.some(f=>f.hasDifferences),held=facets.some(f=>f.status==='held');
  segments.push({id:start,start,end,facets,hasDifferences,status:held?'held':hasDifferences?'different':'same'});
 }
 return {status:segments.length?'ready':'held',segments,reason:segments.length?'':'各候选均未形成可用日期段，不能把相同报错当作一致。'};
}
export async function buildZiweiQuestionPeriodComparison(packet,interpretation,topicId,targetId,year,timeIndex,date,{includeSourceMonths=false,shouldCancel=()=>Boolean(false),onProgress=(_value)=>{},yieldControl=()=>new Promise(r=>setTimeout(r,0))}={}){
 const submitted=packet?.candidates;
 if(!Array.isArray(submitted)||submitted.length<2||submitted.some(c=>!c?.id)||new Set(submitted.map(c=>c.id)).size!==submitted.length)throw new Error('需要两份以上标识独立的出生候选。');
 if(typeof includeSourceMonths!=='boolean')throw new Error('请明确是否比较各来源的流月定位。');
 const cancelled=()=>({status:'cancelled',segments:[]}),records=[];
 if(shouldCancel())return cancelled();
 // Snapshot the entire group now, including labels and interpretation. A
 // later reorder/edit must not enter only the remaining candidates or days.
 const cs=submitted.map(c=>({...snapshotZiweiComparisonCandidate(c),comparisonLabel:structuredClone(c.comparisonLabel)}));
 interpretation=structuredClone(interpretation);
 // Only domain/readiness failures belong to an individual candidate. Keep
 // failures from host callbacks outside that per-candidate fallback.
 let controlFailure=null;
 const guard=fn=>(...args)=>{try{return fn(...args);}catch(error){controlFailure={error};throw error;}};
 const isCancelled=guard(shouldCancel),report=guard(onProgress);
 const cooperate=async()=>{try{await yieldControl();}catch(error){controlFailure={error};throw error;}};
 for(const [i,c]of cs.entries()){
  if(isCancelled())return cancelled();
  const record={id:c.id,label:c.comparisonLabel||`候选${i+1} · ${c.time?.calculationTime||c.options?.dateStr||''} · ${c.time?.policyLabel||''}`,reason:'',result:null};
  try{
   const r=await buildZiweiQuestionPeriodReading(c,interpretation,topicId,targetId,year,timeIndex,date,{includeSourceMonths,shouldCancel:isCancelled,yieldControl:cooperate,onProgress:p=>report({...p,candidate:i+1,candidates:cs.length})});
   if(r.status==='cancelled'||isCancelled())return cancelled();record.result=r;
  }catch(e){if(controlFailure)throw controlFailure.error;record.reason=e.message;}
  records.push(record);await cooperate();
 }
 if(isCancelled())return cancelled();
 return {...compareZiweiQuestionPeriodRecords(records),year,years:[...new Set(records.flatMap(r=>r.result?.years||[]))].sort((a,b)=>a-b),coverage:year==='all'?'target-ranges':'selected-year',rangeLimited:records.some(r=>r.result?.rangeLimited),timeIndex,targetId,topicId,includeSourceMonths,candidates:records.map(r=>({id:r.id,label:r.label,reason:r.reason})),
  boundary:(includeSourceMonths?'另逐候选、逐日核三种流月定位，同一来源只与其他候选的同一来源比较。来源状态也参与共同分段；王氏或张氏缺项不由软件结果补齐。各项相同或不同不合成事件判断，跨体系合读暂缓。':'')+'每份候选在同一'+(typeof targetId==='string'&&targetId.startsWith('move:')?'迁移阶段':'事件或学业阶段')+'、'+(year==='all'?'本项全部可计算范围':'所选公历年')+'及固定查询时辰下独立逐日计算，再取各候选变化边界的并集。每份候选按自身出生日期及排盘界限裁切；日期空档不补成已核，跨年按实际层次变化保留边界。软件部分比较本命四化、阶段、流年、流月及其主题宫名联系，未比较完整作者事件推断，也不包含流日流时。尚未进入与资料不足分开；部分已知差异保留，整项待核仍不算一致。不累计浏览记录，不以多数、一致段数或差异段数确定出生时刻、事件概率或发生窗口。'};
}
