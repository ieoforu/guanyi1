import {buildFeixingGraph} from './ziweiFeixing.js';
import {FEIXING_ROLE_PROFILES} from './ziweiFeixingProfiles.js';
import {appendFeixingProfileSynthesis} from './ziweiFeixingProfileSynthesis.js';
import {createZiweiRoleScope} from './ziweiEvidenceRoles.js';
export const ZIWEI_MONEY_SOURCE_BOUNDARY='这里只复核后天财产的体用、论禄搭桥与有限路径，不代表已核定完整财务判法。不从路径认定收入金额、净资产、经营盈亏、款项到账或发生时间，不提供投资、借贷或买卖指令；实际收入、资产、负债、现金流与交易条件须分别核实，不评分。';
export function buildZiweiMoneySynthesis(candidate){
 const graph=buildFeixingGraph(candidate),profile=FEIXING_ROLE_PROFILES.find(p=>p.id==='earned-wealth'),source=profile.source,evidence=new Map(),findings=[],roleScope=createZiweiRoleScope(),push=f=>findings.push(roleScope.finish(f));
 const scopeId='feixing:money:reading-scope';
 evidence.set(scopeId,{id:scopeId,text:'后天财产承接家道体用和四个论禄搭桥，论禄另加财帛、官禄、交友；原文另要求研究性格条件。',source,roles:['后天财产课件的有限范围'],fact:{scope:'feixing-money-reading-scope',profileId:profile.id,body:profile.body,uses:[...profile.uses],bridges:[...profile.bridges],additionalRequirement:'temperament-method-unverified'}});
 roleScope.record(scopeId,'后天财产课件的有限范围');
 push({id:'source:money:scope',title:'后天财产与收入、盈亏、回款分开',status:'ready',source,refs:[scopeId],text:ZIWEI_MONEY_SOURCE_BOUNDARY,condition:{profileId:profile.id,scope:'earned-wealth-only'},qualification:'这是对来源适用范围的说明，不是新的财务或投资断语。'});
 appendFeixingProfileSynthesis(graph,profile.id,'source:money',{evidence,roleScope,push});
 const requirement={id:'temperament-method',status:'held',text:'原文要求同时研究性格条件，可执行的组合、制约与取舍规则尚未逐条核定；不以单星说明或软件性格文案补齐。'},conditionId='feixing:money:temperament-condition',refs=[conditionId];
 evidence.set(conditionId,{id:conditionId,text:requirement.text,source,roles:['后天财产的待核附加前提'],fact:{scope:'feixing-earned-wealth-condition',status:'held',requirements:[requirement]}});
 roleScope.record(conditionId,'后天财产的待核附加前提');
 for(const e of evidence.values())if(e.fact.scope==='natal-role-palace-reference'&&['命宫','疾厄','福德'].includes(e.fact.name)){refs.push(e.id);const role='待核性格条件的原位入口';if(!e.roles.includes(role))e.roles.push(role);roleScope.record(e.id,role);}
 push({id:'source:money:temperament',title:'原文附加的性格条件仍待核',status:'held',source,refs,text:requirement.text,condition:{profileId:profile.id,requirements:[requirement]},qualification:'命宫、疾厄、福德只列原位入口，不对个人性格作优劣评价，不以路径可读视为本前提已经满足。'});
 return {findings:findings.map(f=>({...f,coverageKind:['source:money:scope','source:money:roles','source:money:profile-lu','source:money:temperament'].includes(f.id)?'topic-specific':'method-common',qualification:f.qualification+' '+ZIWEI_MONEY_SOURCE_BOUNDARY})),evidence:[...evidence.values()],basis:graph.basis||graph.reason};
}
