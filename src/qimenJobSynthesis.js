// SQ-2011 p.190: three distinct clauses. A failed support conjunction is
// never proof of the adverse clause's separate premise.
import {buildJobIntegration} from './qimenJobIntegration.js';
const conjunction=parts=>parts.some(p=>p.met===false)?false:parts.every(p=>p.met===true)?true:null;
const source={id:'SQ-JOB',sourceId:'SQ-2011',printedPage:190,pdfPage:208};
export function buildJobSynthesis(study,compounds){
 const paths=compounds.filter(c=>['JOB-DAY-SUPPORT','JOB-NATAL-SUPPORT'].includes(c.id)).map(c=>{
  const role=study.roles.find(r=>r.id===c.roleId),relation=study.relations.find(r=>r.from==='work'&&r.to===c.roleId);
  if(c.sharedWith)return {roleId:c.roleId,label:role.label,sharedWith:'self',sharedNote:c.sharedNote,routes:[]};
  const smooth={id:'smooth',label:'自身条件与工作宫相生的顺利路径',met:c.met,
   parts:c.parts.map(p=>({id:p.id,label:p.label,met:p.met,facts:[...p.facts]})),
   note:'细项见复合条件；组成未齐只说明这条路径未满足，不能反推出本人不得天时地利。'};
  const effortParts=[{id:'self-controls-work',label:'本人观察宫克文职工作宫',met:relation.kind==='controlled-by',facts:[relation.text]},
   {id:'effort',label:'原文要求的“经过努力”',met:null,conditionKind:'real-world-condition',facts:['原文提供附条件的求得路径；条件并非不存在。盘面不能证明努力是否充分，输入自述也不能自行证明努力足以带来录用。']}];
  const conditionalReading=relation.kind==='controlled-by'?{
   kind:'conditional-source-reading',roleId:c.roleId,source:structuredClone(source),
   premise:'本人观察宫克工作宫这一盘面前提已对应',
   condition:'仍以现实中的主动争取为条件；原文没有给出努力充分程度的可计算标准',
   meaning:'传统条文将此联系到经过努力求得工作的可能路径，不是已经录用或无条件成功。',
   conditionFulfilled:null,eventOutcome:null,
   boundary:'其他制约和不同观察路径仍须综合；不能把用户说已经努力自动转换为本条件已充分满足，也不从此条推导具体行动必然有效。'}:null;
  const opposition=relation.opposition;
  // An absent historical opposition field is unknown, never recomputed.
  const conflictMet=relation.kind==='controls'||opposition?.adopted===true?true:opposition?.adopted===false?false:null;
  const adverseParts=[{id:'own-unfavourable',label:'本人不得天时地利',met:null,
   facts:['这是原文不利判式的独立前提，不能用顺利路径未齐、没有登记吉格或单个凶格代替。']},
   {id:'work-opposes-self',label:'受文职工作宫冲克',met:conflictMet,
   facts:[relation.text,...(opposition?.facts||['本报告未保存宫位对冲核对，不补算历史字段。']),
    relation.kind==='controls'?'本局已对应工作宫克本人观察宫这一分支。':conflictMet===true?'工作宫克本人宫未对应，但方位对冲分支已对应。':conflictMet===false?'工作宫克本人宫和本条方位对冲均未对应；仅此冲克分项未满足。':'工作宫克本人宫未对应；二八对冲或历史采用字段仍待核，不能把整个冲克条件记为不成立。'],
   ...(opposition?{sourceRefs:structuredClone(opposition.sourceRefs)}:{})}];
  return {roleId:c.roleId,label:role.label,...(opposition?{opposition:structuredClone(opposition)}:{}),cautions:[...c.cautions],routes:[smooth,
   {id:'effort',label:'本人克工作宫、经努力求得的路径',met:conjunction(effortParts),parts:effortParts,...(conditionalReading?{conditionalReading}:{}),note:conditionalReading?conditionalReading.meaning+' '+conditionalReading.condition+'。'+conditionalReading.boundary:'本条盘面前提未对应，不以这条路径解释所问结果。'},
   {id:'adverse',label:'本人条件不利并受工作宫冲克的路径',met:conjunction(adverseParts),parts:adverseParts,note:'两项须同时满足；单独受克不能补齐本人条件不利的前提。'}]};
 });
 return {version:'GY-QM-JOB-SYNTHESIS-0.4',title:'求职三条路径并列核对',paths,source,integration:buildJobIntegration(study,compounds),
  outcome:null,prediction:false,
  summary:'按原文分别核对顺利、经努力与不利路径；本栏保存组成事实，本题是否给出待验证倾向另见逐题报告。',
  boundary:'三条路径不是互为否定的二选一。日干和年命观察同一求职者；保留同宫制约及原书例外，不计票、不抵消、不任选有利路径。具体旺相合成及不同路径的最终优先级仍待核定；不据本表生成录用概率、书面通知或入职日期。'};
}
