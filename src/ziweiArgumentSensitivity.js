import {ziweiArgumentFindingStep} from './ziweiEventArgument.js';

const specs=[
 {id:'background',title:'全盘背景与命福两组',required:['source:wang:reading:context','source:wang:reading:paired','source:wang:reading:paired-contrast']},
 {id:'theme',title:'本题主宫与主题条件',required:['anchor','balance','layer:origin']},
 {id:'time',title:'运限层次与跨层联系',required:['layer:decadal','layer:yearly','layer:monthly']},
];
const candidateIds=row=>{
 const values=row.values;if(!Array.isArray(values)||values.length<2||values.some(v=>typeof v.candidateId!=='string'||!v.candidateId)||new Set(values.map(v=>v.candidateId)).size!==values.length)return null;
 return JSON.stringify(values.map(v=>v.candidateId).sort());
};
function hasPending(value,seen=new WeakSet()){
 if(!value||typeof value!=='object'||seen.has(value))return false;
 seen.add(value);
 if(['status','state','positionStatus'].some(key=>value[key]==='held'))return true;
 return Object.values(value).some(child=>hasPending(child,seen));
}
export function groupZiweiArgumentSensitivity(rows=[],topicId){
 return specs.map(spec=>{
  const items=rows.filter(row=>ziweiArgumentFindingStep(row.id,topicId)===spec.id),missing=spec.required.filter(id=>!items.some(row=>row.id===id));
  const identities=items.map(candidateIds),identityValid=items.length>0&&new Set(items.map(row=>row.id)).size===items.length&&identities.every(Boolean)&&new Set(identities).size===1;
  const incomplete=missing.length>0||!identityValid||items.some(row=>!['same','different'].includes(row.status)||row.values.some(v=>!v.available||!v.fact||hasPending(v.fact)));
  const hasDifferences=identityValid&&items.some(row=>row.hasDifferences||row.status==='different');
  return {id:spec.id,title:spec.title,rowIds:items.map(row=>row.id),missing,identityValid,hasDifferences,status:incomplete?'held':hasDifferences?'different':'same',
   summary:!identityValid?'本步缺少完整、独立且一致的一组候选身份，暂缓整步比较。':missing.length?'本步部分基础条目缺失，已列事实继续分别核对。':incomplete?hasDifferences?'本步仍有待核项；已知依据确有差异，不能概括成整步一致。':'本步仍有待核项，未列出差异不表示整步一致。':hasDifferences?'本步所列条件或依据会随候选改变，展开查看各自原位与适用条件。':'本步所列条件与依据相合；这里只核对已列范围。',
   boundary:'按观易论证步骤整理已有候选对照，未新增作者规则。相同尚未进入、相同缺资料与已核一致分别保留；不以多数或结果是否有利选择出生时间。'};
 });
}
