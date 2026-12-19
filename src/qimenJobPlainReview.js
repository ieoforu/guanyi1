// Translate the saved three-route assessment; never evaluate another model.
import {jobDecisionPlain} from './qimenJobDecisionPlain.js';
const definitions={
 identity:['本人的观察位置能否用于这条规则','已核对本人的观察位置与规则所需身份。','这项身份对应尚未成立。','身份对应仍需核定，不能借其他人的位置补齐。'],
 vigor:['本人的传统状态是否支持顺利求职','本版采用的主要和辅助状态条件已对应。','本版采用的状态支持条件未满足；这不是对现实能力的评价。','状态怎样合成仍待核，不能任选有利的一项。'],
 door:['位置上的门类是否属于本条支持范围','本条要求的门类支持已对应。','本条要求的门类支持未对应，其他路径仍须另查。','这一类辅助条件缺少已保存的核对结果。'],
 pattern:['完整的有利组合是否对应本人','已登记且适用于本人身份的有利组合已对应。','这一条组合条件未满足。','未找到可直接采用的完整组合，或身份、例外仍待核；不等于所有有利组合都不存在。'],
 spirit:['第二类辅助条件是否对应','本条登记的辅助符号支持已对应。','本条登记的辅助符号支持未对应；不表示现实中无人帮助。','这一类辅助条件缺少已保存的核对结果。'],
 relation:['工作观察点是否支持本人观察点','本条要求的位置支持关系已对应；不证明招聘方已决定录用。','本条要求的位置支持关系未对应；不证明招聘方会拒绝。','这项位置关系的采用仍待核定。'],
 'self-controls-work':['是否对应需要主动争取的那类位置关系','本条的位置前提已对应，仍不能省略现实中的主动争取。','这条路径的位置前提未对应，不能采用本条解释结果。','这条路径的位置前提仍待核定。'],
 effort:['现实中的努力是否满足原文条件','本报告保存的条件核对为已对应；仍不保证录用。','本报告保存的现实条件核对未满足。','原文要求经过努力，但没有可计算的充分程度；自述已努力不能自动补齐。'],
 'own-unfavourable':['本人条件不利这一独立前提是否成立','本报告保存的这一独立前提已对应。','本报告保存的这一独立前提未满足。','这一前提的完整定义尚未核定；不能用顺利路径未齐或单个不利符号代替。'],
 'work-opposes-self':['是否同时受到工作观察点的冲突或制约','本条登记的位置冲突或制约已对应；单独这一项不能判断落选。','本条登记的位置冲突或制约未对应；不等于其他不利条件不存在。','这项位置关系或具体采用范围仍待核定。']
};
const routeIds={smooth:['identity','vigor','door','pattern','spirit','relation'],effort:['self-controls-work','effort'],adverse:['own-unfavourable','work-opposes-self']};
const routeTitles={smooth:'顺利取得工作的路径',effort:'经过主动争取的路径',adverse:'条件不利并受制约的路径'};
const status=met=>met===true?'条件已对应':met===false?'本条条件未满足':'尚待核定';
const valid=met=>[true,false,null].includes(met);
export function jobPlainReview(reasoning,assessment=null){
 const paths=reasoning?.synthesis?.paths,source=reasoning?.synthesis?.source;
 if(!paths?.length||!source||new Set(paths.map(p=>p.roleId)).size!==paths.length)return null;
 const reviews=[];
 for(const path of paths){
  if(!['self','natal'].includes(path.roleId))return null;
  const title=path.roleId==='self'?'本人主要观察方式':'出生年观察方式';
  if(path.sharedWith){
   if(path.roleId!=='natal'||path.sharedWith!=='self'||path.routes?.length)return null;
   reviews.push({roleId:path.roleId,title,sharedWith:'self',note:'与本人主要观察方式共用同一位置，不再列作一份独立支持。',routes:[]});continue;
  }
  if(path.routes?.length!==3||new Set(path.routes.map(r=>r.id)).size!==3)return null;
  const routes=[];
  for(const routeId of Object.keys(routeIds)){
   const route=path.routes.find(r=>r.id===routeId),ids=routeIds[routeId];
   if(!route||!valid(route.met)||route.parts?.length!==ids.length||new Set(route.parts.map(p=>p.id)).size!==ids.length||!ids.every(id=>route.parts.some(p=>p.id===id&&valid(p.met))))return null;
   const items=ids.map(id=>{
    const part=route.parts.find(p=>p.id===id),def=definitions[id];
    return {id,label:def[0],met:part.met,status:status(part.met),explanation:def[part.met===true?1:part.met===false?2:3],facts:structuredClone(part.facts||[])};
   });
   const meaning=route.met===true?'本条组成已对应，仍须核对其他路径、制约和适用范围；不等于已经录用。':route.met===false?'本条至少一项条件未满足，只说明这条路径未成立，不能反向当作其他路径的结论。':'本条仍有关键前提待核，当前不能采用整条路径作结果判断。';
   routes.push({id:routeId,title:routeTitles[routeId],met:route.met,status:status(route.met),meaning,items});
  }
  reviews.push({roleId:path.roleId,title,routes});
 }
 const decision=jobDecisionPlain(reasoning,assessment);
 return {version:'GY-QM-JOB-PLAIN-REVIEW-0.2',title:'逐项看判断条件',paths:reviews,source:structuredClone(source),...(decision?{decision}:{}),
  guide:'三条路径分别核对，不能按对应项数计票。门类和辅助符号属于传统盘面分类，不表示招聘方的态度或现实帮助；其他制约仍须结合本题其余依据。',
  boundary:'这里只翻译本题已保存的条件，不新增成败、概率或日期；没有对应不等于落选，尚待核定也不等于条件不成立。',outcome:null};
}
