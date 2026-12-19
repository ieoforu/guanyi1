import {PROFESSIONAL_TOPICS} from './ziweiTopicCatalog.js';
import {reviewZiweiCurrentNatalFrame} from './ziweiCurrentNatalFrame.js';
import {reviewZiweiCandidateMutagens} from './ziweiCandidateMutagens.js';
import {ziweiLayerPalaceState} from './ziweiTopicPalaceNavigation.js';
import {ZIWEI_QUERY_HOURS} from './ziweiQueryNavigation.js';
import {ZIWEI_SOFTWARE_TRANSFORMATIONS,ZIWEI_REPRODUCTION_TRANSFORMATIONS} from './data/ziweiTransformations.js';
const labels={origin:'本命生年',decadal:'大限',yearly:'流年',monthly:'流月'},kinds=['禄','权','科','忌'];
export const ziweiLayerStarKey=r=>Object.hasOwn(labels,r?.layerKey)&&kinds.includes(r.kind)?r.layerKey+':'+r.kind:null;
export const loadZiweiLayerStarNavigation=()=>import('./ziweiLayerStarNavigation.js');
export function ziweiLayerStarState(c,p,key){try{return JSON.stringify([ziweiLayerPalaceState(c,p,key),c.chart.rawDates?.chineseDate?.yearly]);}catch{return null;}}
export function ziweiLayerStarTableLabel(candidate){
 const active=candidate?.options?.config?.mutagens,matches=table=>Object.entries(table).every(([k,row])=>JSON.stringify(active?.[k])===JSON.stringify(row));
 return matches(ZIWEI_SOFTWARE_TRANSFORMATIONS)?'iztro 通行四化表':matches(ZIWEI_REPRODUCTION_TRANSFORMATIONS)?'王氏补注采用表（指定扫描页）':'当前配置四化表';
}
export function locateZiweiLayerStar(candidate,name){
 const ps=Array.isArray(candidate?.chart?.palaces)?candidate.chart.palaces:[];
 const hits=ps.flatMap(p=>!p?[]:[['major',p.majorStars],['support',p.supportStars]].flatMap(([category,stars])=>(Array.isArray(stars)?stars:[]).filter(s=>s?.name===name).map(star=>({palace:p,star,category}))));
 if(hits.length!==1)return null;const hit=hits[0],{palace:p,star:s}=hit;
 return s.branchIndex===p.branchIndex&&s.branch===p.branch&&s.palace===p.name?hit:null;
}
export function resolveZiweiLayerStarReturn(c,topicId,r,q,periods){
 const key=ziweiLayerStarKey(r);
 if(!key||!Object.isFrozen(r)||r.navigationKind!=='layer-star'||r.candidate!==c||r.topicId!==topicId||!PROFESSIONAL_TOPICS.some(t=>t.id===topicId)||r.date!==q?.date||r.timeIndex!==q?.timeIndex||!Number.isInteger(q?.timeIndex)||q.timeIndex<0||q.timeIndex>12||r.state!==ziweiLayerStarState(c,periods,r.layerKey))return null;
 if(reviewZiweiCurrentNatalFrame(c).status!=='ready')return null;
 const period=r.layerKey==='origin'?null:periods?.[r.layerKey];if(r.layerKey!=='origin'&&(!period||period.name==='童限'))return null;
 const physical=reviewZiweiCandidateMutagens(c,period),hit=locateZiweiLayerStar(c,r.star);
 if(physical.status!=='ready'||!physical.rows.some(row=>row.kind===r.kind&&row.star===r.star&&row.palace===r.palaceName)||!hit||hit.category!==r.category||hit.palace.branchIndex!==r.branchIndex||hit.palace.ganzhi!==r.ganzhi)return null;
 return {status:'ready',navigationKind:'layer-star',candidate:c,topicId,topicName:PROFESSIONAL_TOPICS.find(t=>t.id===topicId).name,branchIndex:r.branchIndex,palaceName:r.palaceName,returnKey:key,returnLabel:'返回时间四化 · '+labels[r.layerKey]+r.star+'化'+r.kind};
}
export function buildZiweiLayerStarContext(c,topicId,source,q,periods){
 const r=source?.request;if(!resolveZiweiLayerStarReturn(c,topicId,r,q,periods))return null;const {star}=locateZiweiLayerStar(c,r.star),marker=star.mutagen;
 return {star:r.star,category:r.category,categoryLabel:r.category==='major'?'主星':'辅星',layerKey:r.layerKey,layerName:labels[r.layerKey],layerGanzhi:r.layerGanzhi,kind:r.kind,palaceName:r.palaceName,ganzhi:r.ganzhi,date:r.date||null,hour:ZIWEI_QUERY_HOURS[r.timeIndex]+'时',effectiveDate:r.effectiveDate,tableLabel:r.tableLabel,tableStem:r.tableStem,tableRow:r.tableRow,natalStatus:kinds.includes(marker)?'listed':marker==null||marker===''?'unlisted':'held',natalMutagen:kinds.includes(marker)?marker:null};
}
