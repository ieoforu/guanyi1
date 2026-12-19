import {analyzeZiweiLayers} from './ziweiDynamics.js';
import {withZiweiCalculationScope} from './ziweiCalculationScope.js';
import {locateZiweiLayerStar,ziweiLayerStarState,ziweiLayerStarTableLabel,resolveZiweiLayerStarReturn} from './ziweiLayerStarIdentity.js';
export function resolveZiweiLayerStarNavigation(c,topicId,r,periods,q){return withZiweiCalculationScope(()=>{
 const held=()=>({status:'held',reason:'本层四化星曜入口已变化，请从当前时间四化重新选择。'});
 if(r?.navigationKind!=='layer-star'||r.candidate!==c||r.topicId!==topicId||r.date!==q?.date||r.timeIndex!==q?.timeIndex||!['origin','decadal','yearly','monthly'].includes(r.layerKey))return held();
 try{
  const l=analyzeZiweiLayers(c,topicId,periods,q).scopes.find(l=>l.key===r.layerKey);if(l?.status!=='ready')return held();
  const rows=l.rows.filter(row=>row.kind===r.kind&&row.star===r.star&&row.palace===r.palaceName&&row.branchIndex===r.branchIndex),hit=locateZiweiLayerStar(c,r.star);
  if(rows.length!==1||!hit||hit.palace.ganzhi!==r.ganzhi)return held();
  const natal=r.layerKey==='origin',year=c.chart.rawDates.chineseDate.yearly,layerGanzhi=natal?(Array.isArray(year)?year.join(''):year):l.ganzhi,stem=layerGanzhi?.[0],table=c.options.config.mutagens[stem];if(!Array.isArray(table)||table.length!==4)return held();
  const request=Object.freeze({navigationKind:'layer-star',candidate:c,topicId,date:q.date,timeIndex:q.timeIndex,layerKey:l.key,layerGanzhi,kind:rows[0].kind,star:rows[0].star,category:hit.category,branchIndex:hit.palace.branchIndex,palaceName:hit.palace.name,ganzhi:hit.palace.ganzhi,effectiveDate:natal?null:l.effectiveDate,tableLabel:ziweiLayerStarTableLabel(c),tableStem:stem,tableRow:Object.freeze([...table]),state:ziweiLayerStarState(c,periods,l.key)});
  const target=resolveZiweiLayerStarReturn(c,topicId,request,q,periods);return target?{...target,request}:held();
 }catch{return held();}
});}
