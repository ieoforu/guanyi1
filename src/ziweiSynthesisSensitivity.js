import {buildTopicReading} from './ziweiTopicReading.js';
import {professionalPeriods} from './ziweiProfessionalChart.js';
import {PROFESSIONAL_TOPICS} from './ziweiTopicCatalog.js';
import {analyzeZiweiLayers} from './ziweiDynamics.js';
import {synthesizeZiweiTopic} from './ziweiTopicSynthesis.js';
import {parseZiweiWallTime} from './ziweiTime.js';
import {identifyZiweiMethod} from './ziweiMethodViews.js';
import {evidenceForZiweiFinding} from './ziweiEvidenceRoles.js';
import {groupZiweiArgumentSensitivity} from './ziweiArgumentSensitivity.js';
import {ZIWEI_BRANCHES,ZIWEI_PALACE_NAMES} from './ziweiBase.js';
import {ziweiSourceIdentity,ziweiKnownSourceDifference,ziweiSourceRequirements,ziweiSourceCitationIssues,ziweiSourceSafeUrl} from './ziweiSourceIdentity.js';
import {ziweiEvidenceHasFactAndRoles,ziweiPendingRequirements} from './ziweiFindingReferences.js';
import {isZiweiProductOrganization} from './ziweiReadingAttribution.js';
import {snapshotZiweiComparisonCandidate} from './ziweiCandidateSnapshot.js';
// Compare structured facts, not the display order or generic reading prose.
const canonical=value=>Array.isArray(value)?value.map(canonical).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])])):value;
const locatableSource=source=>!!(ziweiSourceSafeUrl(source)&&typeof source?.title==='string'&&source.title.trim());
function nativeReviewKey(e){
 const f=e.fact;
 if(typeof f.name!=='string'||!f.name||!Number.isInteger(f.branchIndex)||f.branchIndex<0||f.branchIndex>11||!ZIWEI_PALACE_NAMES.includes(f.palace))return null;
 if(typeof f.ganzhi!=='string'||!(/^[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]$/u).test(f.ganzhi)||f.ganzhi[1]!==ZIWEI_BRANCHES[f.branchIndex])return null;
 if(typeof f.brightness!=='string'||typeof f.mutagen!=='string'||!['','禄','权','科','忌'].includes(f.mutagen)||e.id!==`wang:star:${f.branchIndex}:${f.name}`)return null;
 return JSON.stringify([f.scope,f.name]);
}
// A comparison key does not replace a physical fact's identity. Across birth
// candidates the same natal origin/kind may occupy a different branch.
function knownEvidenceKey(e){
 const f=e?.fact;
 if(!ziweiEvidenceHasFactAndRoles(e)||['status','state','positionStatus'].some(k=>f[k]==='held')||!locatableSource(e.source)||ziweiPendingRequirements([f]).length)return null;
 if(f.scope==='natal-palace-reference'&&typeof f.from==='string'&&['禄','权','科','忌'].includes(f.kind))return JSON.stringify([f.scope,f.from,f.kind]);
 if(f.scope==='natal-year-reference'&&f.from==='生年'&&['禄','权','科','忌'].includes(f.kind))return JSON.stringify([f.scope,f.kind]);
 if(f.scope==='natal'&&typeof f.star==='string'&&f.star)return JSON.stringify([f.scope,f.star]);
 // An incomplete reading may still have verified native stars. Match the
 // same named star across candidates, retaining its branch-specific fact ID.
 // The reference route is a separate fact; never match stars by borrowed site.
 if(f.scope==='natal-source-review')return nativeReviewKey(e);
 if(f.scope==='natal-role-palace-reference'&&typeof f.name==='string'&&f.name)return JSON.stringify([f.scope,f.name]);
 // Unqualified coverage, absence and missing-reference metadata may contain
 // unknown subconditions. Only an explicitly ready conditional fact is used.
 return f.status==='ready'?'id:'+e.id:null;
}
function knownEvidenceMap(value){
 const groups=new Map();
 for(const e of value.evidence){const key=knownEvidenceKey(e);if(!key)continue;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(e);}
 // An ambiguous counterpart is unknown, never whichever row appeared first.
 return new Map([...groups].filter(([,es])=>es.length===1).map(([key,[e]])=>[key,e]));
}
export function compareSynthesizedReadings(records){
 const keys=[...new Set(['anchor','balance','layer:origin','layer:decadal','layer:yearly','layer:monthly',...records.flatMap(r=>(r.result?.findings||[]).map(f=>f.id))])];
 return keys.map(id=>{
  const findingSources=records.flatMap(r=>{const f=r.result?.findings?.find(f=>f.id===id);return f?[...(f.source?[f.source]:[]),...evidenceForZiweiFinding(r.result,f).filter(Boolean).map(e=>e.source)]:[];});
  const sourceRequirements=ziweiSourceRequirements(findingSources);
  const title=records.flatMap(r=>r.result?.findings||[]).find(f=>f.id===id)?.title||({'layer:decadal':'阶段（童限／大限）','layer:yearly':'流年','layer:monthly':'流月'}[id]||id);
  const values=records.map(r=>{
   const f=r.result?.findings?.find(f=>f.id===id),base={candidateId:r.id,label:r.label};
   if(!f){
    if(id.startsWith('interaction:')&&r.interactionsComplete)return {...base,available:true,state:'not-present',text:'已完整核对的层次中未见这组结构。',evidence:[],fact:{state:'not-present'}};
    return {...base,available:false,state:'held',text:r.reason||r.periodError||'本项所需资料不足，暂缓比较。',evidence:[]};
   }
   const evidence=evidenceForZiweiFinding(r.result,f);
   const sourceChecks=[...new Set([...(f.referenceBindingIssues||[]).filter(c=>f.refs.includes(c.referenceId)).map(c=>c.reason),...(f.source?ziweiSourceCitationIssues(f.source,sourceRequirements):[]),...evidence.flatMap(e=>ziweiSourceCitationIssues(e?.source,sourceRequirements))])];
   const completeFacts=evidence.every(ziweiEvidenceHasFactAndRoles),unresolvedFacts=evidence.some(e=>e?.fact&&['status','state','positionStatus'].some(k=>e.fact[k]==='held')),pending=ziweiPendingRequirements([f.condition,...evidence.filter(Boolean).map(e=>e.fact)]);
   const referenceChecks=[...(!['ready','held','not-started'].includes(f.status)?['本条状态尚未明确，不能认定所列条件齐备。']:[]),...(!completeFacts?['部分引用缺少完整的结构化事实或本条引用角色，暂缓整项比较。']:[]),...(unresolvedFacts?['部分引用事实明确待核，其他已知原位分别保留。']:[])];
   const available=['ready','not-started'].includes(f.status)&&completeFacts&&!unresolvedFacts&&!sourceChecks.length&&!pending.length;
   const productOrganization=isZiweiProductOrganization(f);
   return {...base,available,productOrganization,state:f.status,text:f.text,evidence:evidence.filter(Boolean),qualification:f.qualification,checks:f.checks||[],
    source:f.source||null,sourceChecks,referenceChecks,pending,fact:available?canonical({state:f.status,...(productOrganization?{attribution:'product-organization'}:{}),condition:f.condition||null,evidence:evidence.map(e=>({fact:e.fact,roles:e.roles,source:ziweiSourceIdentity(e.source).id}))}):null};
  });
  const known=values.filter(v=>v.available),knownMaps=values.map(knownEvidenceMap),knownDifferences=[];
  const signature=e=>JSON.stringify(canonical({fact:e.fact,roles:e.roles}));
  for(let a=0;a<values.length;a++)for(let b=a+1;b<values.length;b++){
   if(values[a].available&&values[b].available||!values[a].candidateId||!values[b].candidateId||values[a].candidateId===values[b].candidateId)continue;
   for(const [key,left] of knownMaps[a]){const right=knownMaps[b].get(key);if(!right||(signature(left)===signature(right)&&!ziweiKnownSourceDifference(left.source,right.source)))continue;
    const pack=(v,e)=>({candidateId:v.candidateId,label:v.label,evidenceId:e.id,text:e.text,roles:[...e.roles],source:e.source,fact:e.fact});
    knownDifferences.push({key,left:pack(values[a],left),right:pack(values[b],right)});
   }
  }
  for(const v of values)v.knownDifferenceIds=[...new Set(knownDifferences.flatMap(d=>[d.left,d.right].filter(e=>e.candidateId===v.candidateId).map(e=>e.evidenceId)))];
  const sourceDifferences=[];
  for(let a=0;a<values.length;a++)for(let b=a+1;b<values.length;b++)if(locatableSource(values[a].source)&&locatableSource(values[b].source)&&ziweiKnownSourceDifference(values[a].source,values[b].source))sourceDifferences.push({left:values[a].label,right:values[b].label,leftSource:values[a].source,rightSource:values[b].source});
  const different=new Set(known.map(v=>JSON.stringify(v.fact))).size>1||knownDifferences.length>0||sourceDifferences.length>0;
  const methodId=identifyZiweiMethod(id),methodName=methodId==='wang-reference'?'指定王氏文献':methodId==='zhang-reference'?'张世贤课件':'共同盘面';
  return {id,title,methodId,methodName,values,hasProductOrganization:values.some(v=>v.productOrganization),knownDifferences,sourceDifferences,hasDifferences:different,status:known.length!==values.length?'held':different?'different':'same'};
 });
}
export async function compareZiweiSynthesis(packet,topicId,date,timeIndex=0,{shouldCancel=()=>Boolean(false),onProgress=(_value)=>{},yieldControl=()=>new Promise(r=>setTimeout(r,0))}={}){
 parseZiweiWallTime(date+'T12:00');
 if(!Number.isInteger(timeIndex)||timeIndex<0||timeIndex>12)throw new Error('请选择有效查询时辰。');
 if(!PROFESSIONAL_TOPICS.some(t=>t.id===topicId))throw new Error('请选择有效主题。');
 const submitted=packet?.candidates;
 if(!Array.isArray(submitted)||submitted.length<2||submitted.some(c=>typeof c?.id!=='string'||!c.id.trim())||new Set(submitted.map(c=>c.id)).size!==submitted.length)throw new Error('需要两份以上标识独立的候选盘。');
 if(shouldCancel())return {status:'cancelled',rows:[]};
 // Keep this request's identities, adopted frames and display labels together
 // before its first yield. No later editor changes enter only some readings.
 const cs=submitted.map(c=>({...snapshotZiweiComparisonCandidate(c),comparisonLabel:structuredClone(c.comparisonLabel)}));
 const records=[];
 await yieldControl();
 for(let i=0;i<cs.length;i++){
  if(shouldCancel())return {status:'cancelled',rows:[]};
  const c=cs[i],record={id:c.id,label:c.comparisonLabel||`候选${i+1} · ${c.time?.calculationTime||''} · ${c.time?.policyLabel||''}`,periodError:''};
  let periods;
  try{periods=professionalPeriods(c,date,timeIndex);}catch(e){record.periodError=e.message;}
  try{
   const layers=analyzeZiweiLayers(c,topicId,periods,{date,timeIndex});
   record.result=synthesizeZiweiTopic(buildTopicReading(c,topicId,periods,{date,timeIndex}),layers,cs.length);
   record.interactionsComplete=Boolean(periods)&&layers.scopes.every(s=>s.status!=='held');
   record.reason=record.result.reason||'';
  }catch(e){record.reason=e.message;record.interactionsComplete=false;}
  records.push(record);onProgress({done:i+1,total:cs.length});await yieldControl();
 }
 if(shouldCancel())return {status:'cancelled',rows:[]};
 const rows=compareSynthesizedReadings(records);
 return {status:'ready',topicId,date,timeIndex,rows,argumentSteps:groupZiweiArgumentSensitivity(rows,topicId),
  boundary:'逐候选独立计算同一主题与查询时辰，比较结构化条件、原位依据和层次身份。待核项只核双方已有明确对应的事实，星曜原位与参照路径分别对照；缺失不作差异，已核差异不解除整项待核。原始事实身份保留，不以对照键新增来源。已核范围的未见结构、明确尚未进入与资料不足分别保留；相同错误不计一致。解释文字相似不代表依据相同，依据相同也不证明事件成立；不以多数、分数或概率选择出生时间。'};
}
