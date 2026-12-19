// Bind citations before independent producers share a physical-fact registry.
// A different producer's matching ID cannot repair a missing local reference.
export function bindZiweiReadingSources(reading){
 if(!reading)return {findings:[],evidence:[]};
 const evidence=reading.evidence||[],byId=new Map();
 for(const e of evidence){if(!byId.has(e.id))byId.set(e.id,[]);byId.get(e.id).push(e);}
 const findings=(reading.findings||[]).map(f=>{
  const referenceSources={},issues=[...(f.referenceBindingIssues||[])];
  for(const id of Array.isArray(f.refs)?f.refs:[]){
   const es=byId.get(id)||[];
   if(es.length!==1){referenceSources[id]=null;issues.push({referenceId:id,reason:es.length?'本条所在阅读的依据标识重复，不能借其他阅读的同名依据选择其中一份。':'本条所在阅读缺少这项依据，不能借其他阅读的同名原位补齐引用。'});}
   else referenceSources[id]=Object.hasOwn(f.referenceSources||{},id)?f.referenceSources[id]:es[0].source??null;
  }
  return {...f,referenceSources,...(issues.length?{referenceBindingIssues:issues}:{})};
 });
 return {...reading,findings,evidence};
}
export function combineZiweiReadingSources(readings){
 const bound=readings.filter(Boolean).map(bindZiweiReadingSources);
 return {findings:bound.flatMap(r=>r.findings),evidence:bound.flatMap(r=>r.evidence)};
}
