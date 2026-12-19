import {evidenceForZiweiFinding} from './ziweiEvidenceRoles.js';
import {identifyZiweiMethod} from './ziweiMethodViews.js';
import {ziweiSourceRequirements,ziweiSourceCitationIssues,ziweiSourceSafeUrl} from './ziweiSourceIdentity.js';

export function ziweiEvidenceHasFactAndRoles(e){
 const fact=e?.fact;
 return !!(fact&&typeof fact==='object'&&!Array.isArray(fact)&&Object.keys(fact).length&&Array.isArray(e.roles)&&e.roles.length&&e.roles.every(r=>typeof r==='string'&&r.trim()));
}

// Requirements come only from citations actually used in this method view.
// A missing content identity is never borrowed from another citation or method.
export function ziweiMethodReferenceRequirements(result,methodId){
 const byId=new Map(result.evidence.map(e=>[e.id,e])),sources=[];
 for(const f of result.findings.filter(f=>identifyZiweiMethod(f.id)===methodId)){
  if(f.source)sources.push(f.source);
  for(const id of f.refs||[]){const source=Object.hasOwn(f.referenceSources||{},id)?f.referenceSources[id]:byId.get(id)?.source;if(source)sources.push(source);}
 }
 return ziweiSourceRequirements(sources);
}
export function reviewZiweiFindingReferences(result,f,requirements=ziweiMethodReferenceRequirements(result,identifyZiweiMethod(f.id))){
 const resolved=evidenceForZiweiFinding(result,f),missingRefs=[],sourceChecks=(f.referenceBindingIssues||[]).filter(c=>f.refs.includes(c.referenceId)).map(c=>({via:'evidence',referenceId:c.referenceId,title:'本条所在阅读的依据',issues:[c.reason]}));
 const check=(source,via,referenceId)=>{
  const issues=ziweiSourceCitationIssues(source,requirements);
  if(issues.length)sourceChecks.push({via,referenceId,title:typeof source?.title==='string'?source.title:'出处待核',issues});
 };
 if(f.source)check(f.source,'finding',null);
 const evidence=resolved.filter((e,index)=>{
  const validFact=ziweiEvidenceHasFactAndRoles(e);
  check(e?.source,'evidence',f.refs[index]);
  const validCitation=typeof e?.source?.title==='string'&&e.source.title.trim()&&ziweiSourceSafeUrl(e.source);
  if(!validFact||!validCitation)missingRefs.push(f.refs[index]);
  return validFact&&validCitation;
 });
 // Keep identifiable positions when only a fingerprint/version is incomplete.
 const unresolvedFacts=evidence.some(e=>['status','state','positionStatus'].some(k=>e.fact[k]==='held'));
 const referenceStatus=missingRefs.length||sourceChecks.length||unresolvedFacts||f.status==='held'?'held':f.status==='not-started'?'not-started':f.status!=='ready'?'held':!f.refs.length?'unreferenced':'ready';
 const pending=ziweiPendingRequirements([f.condition,...evidence.map(e=>e.fact)]);
 return {referenceStatus,evidence,missingRefs,sourceChecks,unresolvedFacts,pending};
}

export function ziweiPendingRequirements(values){
 const found=new Map(),seen=new WeakSet();
 const visit=x=>{if(!x||typeof x!=='object'||seen.has(x))return;seen.add(x);
  if(Array.isArray(x.requirements))for(const r of x.requirements)if(r?.status==='held'&&typeof r.text==='string'&&r.text.trim())found.set(r.id+'|'+r.text,{id:r.id||r.text,text:r.text,status:'held'});
  for(const value of Object.values(x))visit(value);
 };
 for(const value of values)visit(value);
 return [...found.values()];
}
