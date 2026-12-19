import {analyzeZiweiLayers} from './ziweiDynamics.js';
import {ziweiLayerPalaceState,resolveZiweiLayerPalaceReturn} from './ziweiTopicPalaceNavigation.js';
import {withZiweiCalculationScope} from './ziweiCalculationScope.js';
export function resolveZiweiLayerPalaceNavigation(candidate,topicId,request,periods,query){
 return withZiweiCalculationScope(()=>{
  const held=()=>({status:'held',reason:'本层主题宫位入口已变化，请从当前时间层次重新选择。'});
  if(request?.navigationKind!=='layer-palace'||request.candidate!==candidate||request.topicId!==topicId||request.date!==query?.date||request.timeIndex!==query?.timeIndex||!['decadal','yearly','monthly'].includes(request.layerKey))return held();
  try{
   const analysis=analyzeZiweiLayers(candidate,topicId,periods,query),layer=analysis.scopes.find(l=>l.key===request.layerKey);
   if(layer?.status!=='ready')return held();
   const hits=layer.themePalaces.filter(p=>p.layerName===request.layerPalace&&p.natalName===request.palaceName&&p.ganzhi===request.ganzhi),palaces=candidate.chart.palaces.filter(p=>p.branchIndex===request.branchIndex),palace=palaces[0];
   if(hits.length!==1||palaces.length!==1||palace.name!==hits[0].natalName||palace.branch!==hits[0].branch||palace.ganzhi!==hits[0].ganzhi)return held();
   const state=ziweiLayerPalaceState(candidate,periods,layer.key);if(!state)return held();
   const canonical=Object.freeze({navigationKind:'layer-palace',candidate,topicId,date:query.date,timeIndex:query.timeIndex,layerKey:layer.key,layerPalace:hits[0].layerName,layerGanzhi:layer.ganzhi,effectiveDate:layer.effectiveDate,branchIndex:palace.branchIndex,palaceName:palace.name,ganzhi:palace.ganzhi,state});
   const target=resolveZiweiLayerPalaceReturn(candidate,topicId,canonical,query,periods);
   return target?{...target,request:canonical}:held();
  }catch{return held();}
 });
}
