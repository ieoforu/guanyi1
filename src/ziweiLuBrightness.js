import {ZIWEI_BRANCHES} from './ziweiBase.js';
import {LU_WANG_GROUND_SOURCE} from './ziweiLuGround.js';
export const LU_MAJOR_BRIGHTNESS_SOURCE=Object.freeze({...LU_WANG_GROUND_SOURCE,reviewedPages:[1,4,92,93],printedPages:[167,168,169],locator:'PDF第92—93页，印刷167—169页；第一表〈紫微天府群星庙陷表〉在169页',distinction:'此表位于陆氏正文；不能仅因全书有王氏补注，就将每格认定为王亭之独立采用的表。'});
export const LU_MAJOR_BRIGHTNESS_NAMES=Object.freeze(['紫微','天机','太阳','武曲','天同','廉贞','天府','太阴','贪狼','巨门','天相','天梁','七杀','破军']);
// Read the facsimile right-to-left by column, then 子 through 亥 by row.
// Keep 閑 and 地 as printed. 地 is legible, but its meaning is not resolved.
export const LU_MAJOR_BRIGHTNESS_ROWS=Object.freeze([
 '平庙陷旺旺平庙庙旺旺庙庙旺庙',
 '庙陷陷庙陷旺庙庙庙旺庙旺庙旺',
 '庙旺旺旺閑庙庙閑平庙庙庙庙陷',
 '旺旺庙陷庙閑平陷地庙陷庙陷旺',
 '陷庙旺庙平旺庙閑庙平旺旺旺旺',
 '旺平旺平庙陷平陷陷平平陷平閑',
 '庙庙庙旺陷平旺陷旺旺旺庙旺庙',
 '庙陷平庙陷庙庙平庙陷閑旺旺庙',
 '旺閑閑平旺庙平平平庙庙陷庙陷',
 '平旺閑旺平平陷旺平庙陷地閑陷',
 '閑庙陷庙平旺庙旺庙旺閑旺庙旺',
 '旺平陷平庙陷旺庙陷旺平陷平平',
].map(row=>Object.freeze([...row])));
export function lookupLuMajorBrightness(star,branch){
 const column=LU_MAJOR_BRIGHTNESS_NAMES.indexOf(star),row=ZIWEI_BRANCHES.indexOf(branch);
 if(column<0||row<0)throw new Error('本表只核十四主星在十二地支的原位。');
 const original=LU_MAJOR_BRIGHTNESS_ROWS[row][column];
 return {star,branch,original,label:original==='閑'?'闲':original,status:original==='地'?'held':'reviewed',note:original==='地'?'原表印作“地”，字形可辨；本表的标记含义未另核，不改填成“得”或其他等级。':original==='閑'?'原字“閑”，显示为“闲”；未与软件的平、不、利或得建立等价关系。':null};
}
export function reviewLuMajorBrightness(candidate){
 const source=LU_MAJOR_BRIGHTNESS_SOURCE,held=reason=>({status:'held',reason,source,rows:[]}),ps=candidate?.chart?.palaces;
 if(!Array.isArray(ps)||ps.length!==12||new Set(ps.map(p=>p?.branch)).size!==12||ps.some(p=>!p||p.branch!==ZIWEI_BRANCHES[p.branchIndex]||!Number.isInteger(p.branchIndex)||p.branchIndex<0||p.branchIndex>11||!Array.isArray(p.majorStars)))return held('本命十二宫或主星资料不足，暂缓状态对照。');
 const stars=ps.flatMap(p=>p.majorStars.map(s=>({star:s,palace:p})));
 if(stars.length!==14||new Set(stars.map(r=>r.star?.name)).size!==14||stars.some(({star:s,palace:p})=>!s||!LU_MAJOR_BRIGHTNESS_NAMES.includes(s.name)||s.branch!==p.branch||s.branchIndex!==p.branchIndex))return held('十四主星缺失、重复或原位不对应，暂缓状态对照。');
 const rows=LU_MAJOR_BRIGHTNESS_NAMES.map(name=>{
  const {star,palace}=stars.find(r=>r.star.name===name),reference=lookupLuMajorBrightness(name,palace.branch),current=star.brightness||null;
  return {name,palace:palace.name,branch:palace.branch,ganzhi:palace.ganzhi,current,reference,status:!current||reference.status==='held'?'held':current===reference.label?'same-label':'different-label'};
 });
 return {status:'ready',source,rows,appliedToChart:false,
  basis:'以当前候选本命主星的实际地支查原表；不改主星位置、不改当前软件表，不因切换运限宫名重新评定主星状态。',
  boundary:'仅核当前十四主星原位。字面相同不证明两套体系等价，标记不同不判哪套错误；不将庙旺折算成分数，不以单格状态判断事件、品格或现实结果。辅杂曜及原表特殊标记的完整定义未由本节完成。'};
}
