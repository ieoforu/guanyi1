import {PROFESSIONAL_TOPICS} from './ziweiTopicCatalog.js';
import {reviewZiweiCurrentNatalFrame} from './ziweiCurrentNatalFrame.js';
import {ZIWEI_QUERY_HOURS} from './ziweiQueryNavigation.js';
// Navigation identity only; this does not validate an interpretation or chart.
export function resolveZiweiTopicPalaceNavigation(candidate,topicId,request){
 const held=()=>({status:'held',reason:'主题宫位入口已变化，请从当前主题重新选择。'});
 const topic=PROFESSIONAL_TOPICS.find(t=>t.id===topicId),branch=request?.branchIndex;
 if(!candidate||request?.candidate!==candidate||request?.topicId!==topicId||!topic||!Number.isInteger(branch)||branch<0||branch>11||!Array.isArray(candidate.chart?.palaces))return held();
 if(reviewZiweiCurrentNatalFrame(candidate).status!=='ready')return held();
 const matches=candidate.chart.palaces.filter(p=>p?.branchIndex===branch);
 if(matches.length!==1||!topic.palaces.includes(matches[0].name))return held();
 return {status:'ready',candidate,topicId,topicName:topic.name,branchIndex:branch,palaceName:matches[0].name};
}

const layerNames={decadal:'大限',yearly:'流年',monthly:'流月'};
export const ziweiLayerPalaceKey=request=>Object.hasOwn(layerNames,request?.layerKey)&&typeof request.layerPalace==='string'?request.layerKey+':'+request.layerPalace:null;
export function ziweiLayerPalaceState(candidate,periods,key){
 try{return JSON.stringify([candidate.options,periods?.solarDate,periods?.lunarDate,periods?.age,periods?.[key]]);}catch{return null;}
}
export function loadZiweiLayerPalaceNavigation(){return import('./ziweiLayerPalaceNavigation.js');}
// An accepted click records the reviewed query/frame, never an interpretation.
// Return checks also reject in-place edits, without importing the heavy reader
// into the initial board bundle.
export function resolveZiweiLayerPalaceReturn(candidate,topicId,request,query,periods){
 const key=ziweiLayerPalaceKey(request),topic=PROFESSIONAL_TOPICS.find(t=>t.id===topicId),p=periods?.[request?.layerKey];
 if(!key||!Object.isFrozen(request)||request.navigationKind!=='layer-palace'||request.candidate!==candidate||request.topicId!==topicId||!topic?.palaces.includes(request.layerPalace)||request.date!==query?.date||request.timeIndex!==query?.timeIndex||!Number.isInteger(query?.timeIndex)||query.timeIndex<0||query.timeIndex>12||!p||p.name==='童限'||request.state!==ziweiLayerPalaceState(candidate,periods,request.layerKey))return null;
 if(reviewZiweiCurrentNatalFrame(candidate).status!=='ready')return null;
 const hits=candidate.chart.palaces.filter(p=>p.branchIndex===request.branchIndex),palace=hits[0];
 if(hits.length!==1||palace.name!==request.palaceName||palace.ganzhi!==request.ganzhi||(p.palaceNames?.[palace.index]==='仆役'?'交友':p.palaceNames?.[palace.index])!==request.layerPalace)return null;
 return {status:'ready',navigationKind:'layer-palace',candidate,topicId,topicName:topic.name,branchIndex:palace.branchIndex,palaceName:palace.name,returnKey:key,returnLabel:'返回时间层次 · '+layerNames[request.layerKey]+request.layerPalace};
}
export function buildZiweiLayerPalaceContext(candidate,topicId,source,query,periods){
 const r=source?.request;if(!resolveZiweiLayerPalaceReturn(candidate,topicId,r,query,periods))return null;
 return {layerName:layerNames[r.layerKey],layerPalace:r.layerPalace,layerGanzhi:r.layerGanzhi,palaceName:r.palaceName,ganzhi:r.ganzhi,date:r.date,hour:ZIWEI_QUERY_HOURS[r.timeIndex]+'时',effectiveDate:r.effectiveDate};
}

const migrationFrames={origin:'本命迁移',decadal:'大限迁移',yearly:'流年迁移'},migrationSources={origin:'本命生年',decadal:'大限',yearly:'流年'};
export function ziweiMigrationOriginKey(request){
 return request&&Object.hasOwn(migrationFrames,request.frame)&&Object.hasOwn(migrationSources,request.sourceScope)&&['禄','权','科','忌'].includes(request.kind)&&['adopted','reference'].includes(request.table)?[request.frame,request.sourceScope,request.kind,request.table].join(':'):null;
}
// The heavy source review is loaded only for an explicit source-origin click.
export function loadZiweiMigrationNavigation(){return import('./ziweiMigrationNavigation.js');}
export function resolveZiweiMigrationOriginReturn(candidate,topicId,request,query){
 const key=ziweiMigrationOriginKey(request),branch=request?.branchIndex;
 if(!key||request.navigationKind!=='migration-origin'||topicId!=='move'||request.topicId!==topicId||request.candidate!==candidate||request.date!==query?.date||request.timeIndex!==query?.timeIndex||!Number.isInteger(branch)||branch<0||branch>11||typeof request.star!=='string'||!Array.isArray(candidate?.chart?.palaces))return null;
 if(reviewZiweiCurrentNatalFrame(candidate).status!=='ready')return null;
 const palaces=candidate.chart.palaces,origins=palaces.filter(p=>p?.branchIndex===branch),stars=palaces.flatMap(p=>[...(p.majorStars||[]),...(p.supportStars||[])].map(s=>({star:s,palace:p}))).filter(x=>x.star.name===request.star);
 if(origins.length!==1||stars.length!==1||stars[0].palace!==origins[0]||origins[0].name!==request.palaceName||origins[0].ganzhi!==request.ganzhi||stars[0].star.branchIndex!==branch||stars[0].star.branch!==origins[0].branch||stars[0].star.palace!==request.palaceName)return null;
 return {status:'ready',navigationKind:'migration-origin',candidate,topicId,topicName:'迁移与海外',branchIndex:branch,palaceName:request.palaceName,returnKey:key,returnLabel:'返回迁移对照 · '+migrationFrames[request.frame]+'／'+migrationSources[request.sourceScope]+request.kind+'／'+(request.table==='adopted'?'当前采用表':'本篇同干表参照')};
}

export function buildZiweiMigrationOriginContext(candidate,topicId,source,query){
 const request=source?.request;
 if(source?.navigationKind!=='migration-origin'||!Object.isFrozen(request)||!resolveZiweiMigrationOriginReturn(candidate,topicId,request,query)||!request.transformationSource?.title||!request.transformationSource?.url)return null;
 const palace=candidate.chart.palaces.find(p=>p.branchIndex===request.branchIndex),main=palace.majorStars.find(s=>s.name===request.star),star=main||palace.supportStars.find(s=>s.name===request.star);
 const natalMutagen=['禄','权','科','忌'].includes(star.mutagen)?star.mutagen:null,natalStatus=natalMutagen?'listed':star.mutagen==null||star.mutagen===''?'unlisted':'held';
 return {star:request.star,category:main?'主星':'辅星',palaceName:palace.name,ganzhi:palace.ganzhi,frameLabel:migrationFrames[request.frame],sourceScopeLabel:migrationSources[request.sourceScope],kind:request.kind,tableLabel:request.table==='adopted'?'当前采用表':'本篇同干表参照',transformationGanzhi:request.transformationGanzhi||'',transformationSource:request.transformationSource,date:request.date,natalMutagen,natalStatus};
}

