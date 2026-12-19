// This gate admits formal use only after the source and rule have been reviewed.
// The research calculator deliberately remains outside formal interpretation.
export function reviewZiweiRule(rule,{method,scope,facts={}}={},sources=[]){
  if(!rule||typeof rule!=='object')return {state:'unknown-rule',formalEligible:false,missing:[],failed:[]};
  if(rule.method!==method)return {state:'method-mismatch',formalEligible:false,missing:[],failed:[]};
  if(rule.scope!==scope)return {state:'scope-mismatch',formalEligible:false,missing:[],failed:[]};
  if(rule.status==='disabled')return {state:'disabled',formalEligible:false,missing:[],failed:[]};
  const required=Array.isArray(rule.requiredFacts)?rule.requiredFacts:[];
  const missing=required.filter(k=>facts[k]!==true&&facts[k]!==false);
  const failed=required.filter(k=>facts[k]===false);
  // An explicit false must never be treated as missing, or as a passed condition.
  if(failed.length)return {state:'condition-failed',formalEligible:false,missing,failed};
  if(missing.length)return {state:'needs-information',formalEligible:false,missing,failed};
  const source=sources.find(s=>s.id===rule.sourceId);
  const identityComplete=Boolean(rule.id&&rule.version&&rule.nature&&rule.locator&&rule.original&&rule.explanation&&rule.definitions&&rule.interpretationBoundary&&rule.conflicts&&Array.isArray(rule.exceptions)&&required.length);
  const sourceComplete=Boolean(source?.identity&&source?.locator&&source?.url&&['primary-transcription','primary-facsimile'].includes(source.evidenceKind)&&source.bibliographyVerified===true&&source.transcriptionReviewed===true&&source.facsimileReviewed===true);
  const ruleReviewed=['transcription','facsimile','conditions','exceptions','methodCompatibility'].every(k=>rule.review?.[k]===true);
  const approved=rule.status==='approved'&&identityComplete&&sourceComplete&&ruleReviewed;
  return {state:approved?'eligible':'pending-review',formalEligible:approved,missing,failed};
}
