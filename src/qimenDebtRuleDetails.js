import {debtVigorBasis} from './qimenDebtVigorBasis.js';
// Explanatory decomposition of the six saved clauses, never a new forecast.
export function debtRuleDetails(study){
 const rel=(from,to,kind,label)=>{
  const r=study.relations.find(r=>r.from===from&&r.to===to);
  return {kind:'palace-relation',predicateId:`${from}:${kind}:${to}`,label,met:r?r.kind===kind:null,fact:r?.text||'关系资料未保存'};
 };
 const basis=debtVigorBasis(study);
 const vigor=(states,label)=>({kind:'star-state',predicateId:'star-month:'+states.join(','),label,met:basis?states.includes(basis.selected.state):null,
  fact:basis?`${basis.star}九星专用月令${basis.selected.state}`:'取用星状态未保存',origin:'project-interpretation'});
 const definitions=[
  {id:'DEBT-BOTH-GENERATE',label:'两方同生债权方的支持组合',targets:['recovery','amount'],parts:[rel('collector','creditor','generates','讨债方宫生债权方宫'),rel('debtor','creditor','generates','欠债方宫生债权方宫')]},
  {id:'DEBT-BOTH-CONTROL',label:'两方同克债权方的限制组合',targets:['recovery','amount'],parts:[rel('collector','creditor','controls','讨债方宫克债权方宫'),rel('debtor','creditor','controls','欠债方宫克债权方宫')]},
  {id:'DEBT-RECOVER',label:'生债权方并克欠债方的回收支持组合',targets:['recovery'],parts:[rel('collector','creditor','generates','讨债方宫生债权方宫'),rel('collector','debtor','controls','讨债方宫克欠债方宫')]},
  {id:'DEBT-BLOCKED',label:'生欠债方并克债权方的回收限制组合',targets:['recovery'],parts:[rel('collector','debtor','generates','讨债方宫生欠债方宫'),rel('collector','creditor','controls','讨债方宫克债权方宫')]},
  {id:'DEBT-STRONG-CONTROL',label:'天乙旺相且克讨债方的回收限制组合',targets:['recovery'],parts:[vigor(['旺','相'],'天乙按本版采用口径为旺或相'),rel('collector','debtor','controlled-by','欠债方宫克讨债方宫')]},
  {id:'DEBT-WEAK-GENERATE',label:'天乙休囚且生讨债方的全额限制组合',targets:['amount'],parts:[vigor(['休','囚'],'天乙按本版采用口径为休或囚'),rel('collector','debtor','generated-by','欠债方宫生讨债方宫')]}
 ];
 return {version:'GY-QM-DEBT-RULE-DETAILS-0.2',items:definitions.map(d=>({...d,
  met:d.parts.some(p=>p.met===false)?false:d.parts.every(p=>p.met===true)?true:null,
  source:{id:'SQ-DEBT',sourceId:'SQ-2011',printedPages:[204],pdfPages:[222]}})),
  boundary:'逐条前提只核该判式的组成。未齐不反判另一种结果，组成对应也不覆盖其他条件；同一事实不计重复票数，旺衰口径的解释依赖另见采用依据。'};
}
export function debtRuleDetailLines(details){
 if(!details)return [];
 const status=met=>met===true?'已对应':met===false?'未对应':'资料待核';
 return ['各条判式需要的前提',details.version,...details.items.flatMap(d=>[
  `${d.label}：${status(d.met)}；用于${d.targets.map(t=>t==='amount'?'全额目标':'实际回收目标').join('、')}。`,
  ...d.parts.map(p=>`${p.label}：${status(p.met)}；${p.fact}。`),
  `[${d.source.id} ${d.source.sourceId} 正文204页 / PDF222页]`
 ]),details.boundary];
}
