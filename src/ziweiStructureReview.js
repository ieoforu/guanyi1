import {identifyZiweiMethod} from './ziweiMethodViews.js';
import {reviewZiweiFindingReferences,ziweiMethodReferenceRequirements} from './ziweiFindingReferences.js';
import {isZiweiProductOrganization} from './ziweiReadingAttribution.js';

// Presentation only. A producer's readable position, reference integrity and
// declared necessary premises are separate dimensions, not a completion score
// or a replacement for that producer's original status and interpretation.
export function reviewZiweiStructureReadings(result){
 if(!Array.isArray(result?.findings)||!Array.isArray(result?.evidence))return [];
 const requirements=new Map();
 return result.findings.map(f=>{
  const methodId=identifyZiweiMethod(f.id);
  if(!requirements.has(methodId))requirements.set(methodId,ziweiMethodReferenceRequirements(result,methodId));
  const review=reviewZiweiFindingReferences(result,f,requirements.get(methodId));
  const referenceIssues=!!(review.missingRefs.length||review.sourceChecks.length||review.unresolvedFacts),referenceState=referenceIssues?'held':!f.refs.length?'unreferenced':review.evidence.length===f.refs.length?'ready':'held',badges=[];
  if(isZiweiProductOrganization(f))badges.push({kind:'product-organization',label:'观易衔接整理 · 非作者规则'});
  if(f.status==='not-started')badges.push({kind:'not-started',label:'原条目尚未进入'});
  else if(f.status==='held')badges.push({kind:'reading-held',label:'原条目待核'});
  else if(f.status!=='ready')badges.push({kind:'reading-unknown',label:'原条目状态未明'});
  if(referenceState==='ready')badges.push({kind:'references-ready',label:'已列引用可核对'});
  else if(referenceState==='held')badges.push({kind:'references-held',label:'部分引用或事实待核'});
  if(!f.refs.length&&f.status!=='not-started')badges.push({kind:'unreferenced',label:'本条未列独立事实引用'});
  if(review.pending.length)badges.push({kind:'premises-held',label:'必要前提仍待核'});
  return {findingId:f.id,methodId,readingStatus:f.status,...review,referenceState,premiseState:review.pending.length?'held':'not-listed',badges};
 });
}
