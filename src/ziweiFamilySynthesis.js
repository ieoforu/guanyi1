import {buildFeixingGraph} from './ziweiFeixing.js';
import {FEIXING_ROLE_PROFILES} from './ziweiFeixingProfiles.js';
import {appendFeixingProfileSynthesis} from './ziweiFeixingProfileSynthesis.js';
import {createZiweiRoleScope} from './ziweiEvidenceRoles.js';
export const ZIWEI_FAMILY_SOURCE_BOUNDARY='本主题的这组条文只覆盖家道背景及所列体用、搭桥和有限串连位置，不代表已核定完整家庭与亲子判法。不从单人盘认定父母或子女性格、亲属品行、实际照护责任、生育健康、家庭事件结果或发生时间；现实支持、共同生活、照护和亲子沟通须按各自问题核实，不评分。';
export function buildZiweiFamilySynthesis(candidate){
 const graph=buildFeixingGraph(candidate),profile=FEIXING_ROLE_PROFILES.find(p=>p.id==='family-background'),evidence=new Map(),findings=[],roleScope=createZiweiRoleScope(),push=f=>findings.push(roleScope.finish(f));
 const id='feixing:family:reading-scope',source=profile.source;
 evidence.set(id,{id,text:'家道背景采用田宅为体，命宫、福德、迁移为用；论禄搭桥限疾厄、夫妻、兄弟、父母。',source,roles:['家道课件的有限范围'],fact:{scope:'feixing-family-reading-scope',profileId:profile.id,body:profile.body,uses:[...profile.uses],bridges:[...profile.bridges],excludes:['parental-personality','family-event-result','care-obligation','reproductive-health']}});
 roleScope.record(id,'家道课件的有限范围');
 push({id:'source:family:scope',title:'家道背景与亲子、照护问题分开',status:'ready',coverageKind:'topic-specific',source,refs:[id],text:ZIWEI_FAMILY_SOURCE_BOUNDARY,condition:{profileId:profile.id,scope:'family-background-only'},qualification:'此范围说明不是新增的传统断语，也不从家道路径推断任何亲属的实际经历。'});
 appendFeixingProfileSynthesis(graph,profile.id,'source:family',{evidence,roleScope,push});
 return {findings:findings.map(f=>({...f,coverageKind:['source:family:scope','source:family:roles','source:family:profile-lu'].includes(f.id)?'topic-specific':'method-common',qualification:f.qualification+' '+ZIWEI_FAMILY_SOURCE_BOUNDARY})),evidence:[...evidence.values()],basis:graph.basis||graph.reason};
}
