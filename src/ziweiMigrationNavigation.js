import {buildWangMigrationLayersSynthesis} from './ziweiWangMigrationLayers.js';
import {reviewZiweiStructureReadings} from './ziweiStructureReview.js';
import {buildZiweiMigrationMatrixView} from './ziweiMigrationMatrixView.js';
import {resolveZiweiMigrationOriginReturn} from './ziweiTopicPalaceNavigation.js';
// Rebuild the selected source entry for the current candidate and query before
// allowing a new origin jump. Returning later uses the canonical request only.
export function resolveZiweiMigrationOriginNavigation(candidate,topicId,request,periods,query){
 const held=()=>({status:'held',reason:'这条星曜原位入口已变化，请从当前迁移对照重新选择。'});
 const target=resolveZiweiMigrationOriginReturn(candidate,topicId,request,query);
 if(!target)return held();
 try{
  const result=buildWangMigrationLayersSynthesis(candidate,periods,query),finding=result.findings.find(f=>f.id==='source:wang:migration:'+request.frame);
  const review=reviewZiweiStructureReadings(result).find(r=>r.findingId===finding?.id),model=buildZiweiMigrationMatrixView(finding,review);
  const value=model?.groups.find(g=>g.key===request.sourceScope)?.rows.find(r=>r.kind===request.kind)?.values.find(v=>v.table===request.table);
  if(value?.status!=='ready'||value.star!==request.star||value.origin?.branchIndex!==request.branchIndex||value.origin.name!==request.palaceName||value.origin.ganzhi!==request.ganzhi)return held();
  const transformationSource=Object.freeze({...value.source,...(value.source?.pages?{pages:Object.freeze([...value.source.pages])}:{})});
  const canonical=Object.freeze({navigationKind:'migration-origin',candidate,topicId:'move',date:query.date,timeIndex:query.timeIndex,frame:request.frame,sourceScope:request.sourceScope,kind:request.kind,table:request.table,star:value.star,branchIndex:value.origin.branchIndex,palaceName:value.origin.name,ganzhi:value.origin.ganzhi,transformationGanzhi:value.ganzhi,transformationSource});
  return {...target,request:canonical};
 }catch{return held();}
}
