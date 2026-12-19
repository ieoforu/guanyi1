// Keep one physical fact in the registry, but bind each use to its own finding.
export function createZiweiRoleScope(){
 let roles=new Map(),sources=new Map();
 return {
  record(id,role,source){if(arguments.length>=3)sources.set(id,source??null);if(!role)return;if(!roles.has(id))roles.set(id,new Set());roles.get(id).add(role);},
  finish(finding){
   const referenceRoles=Object.fromEntries(finding.refs.map(id=>[id,Object.hasOwn(finding,'referenceRoles')?(Array.isArray(finding.referenceRoles?.[id])?[...finding.referenceRoles[id]]:[]):[...(roles.get(id)||[])]]));
   const referenceSources=Object.fromEntries(finding.refs.filter(id=>Object.hasOwn(finding.referenceSources||{},id)||sources.has(id)).map(id=>[id,Object.hasOwn(finding.referenceSources||{},id)?finding.referenceSources[id]:sources.get(id)]));
   const hasSourceBindings=Object.hasOwn(finding,'referenceSources')||sources.size>0;
   roles=new Map();sources=new Map();return {...finding,referenceRoles,...(hasSourceBindings?{referenceSources}:{})};
  },
 };
}
export function evidenceForZiweiFinding(result,finding){
 return finding.refs.map(id=>{
  if((finding.referenceBindingIssues||[]).some(issue=>issue.referenceId===id))return undefined;
  const e=result.evidence.find(e=>e.id===id);if(!e)return undefined;
  const declaredRoles=Object.hasOwn(finding,'referenceRoles')?finding.referenceRoles?.[id]:e.roles;
  return {...e,source:Object.hasOwn(finding.referenceSources||{},id)?finding.referenceSources[id]:e.source,roles:Array.isArray(declaredRoles)?[...declaredRoles]:[]};
 });
}
