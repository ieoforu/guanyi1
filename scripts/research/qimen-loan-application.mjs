// Research only: SQ203 general relations and KW247/251 teaching examples.
// This module is deliberately absent from the production method registry.
import {compareQimenElements} from '../../src/qimenStates.js';
const sq={sourceId:'SQ-2011',printedPages:[203],pdfPages:[221]};
const kw=pages=>({sourceId:'KW-2004',printedPages:pages,pdfPages:pages.map(p=>p+34)});
const clauses=[
 {id:'LOAN-LENDER-GENERATES',kind:'generates',direction:'support',meaning:'资方观察宫生申请方观察宫，通则列为借贷支持。'},
 {id:'LOAN-BORROWER-CONTROLS',kind:'controlled-by',direction:'support',meaning:'申请方观察宫克资方观察宫，通则另列为借贷支持。'},
 {id:'LOAN-LENDER-CONTROLS',kind:'controls',direction:'constraint',meaning:'资方观察宫克申请方观察宫，通则列为借贷不遂。'},
 {id:'LOAN-BORROWER-GENERATES',kind:'generated-by',direction:'constraint',meaning:'申请方观察宫生资方观察宫，通则列为借贷不遂。'}
];
export function loanApplicationProtocol(){return {
 id:'GY-QM-LOAN-APPLICATION-RESEARCH-1',adopted:false,sourceRefs:[structuredClone(sq),kw([246,247,248,250,251,252])],
 scope:'借入财物或申请贷款的首组值符/值使取法；不是放贷、已有欠款追讨或经营收益。',
 roles:'值符现落宫观察财物主或银行，值使门现落宫观察申请方；不使用天乙或固定伤门替换申请人。',
 clauses:clauses.map(c=>({...c,source:structuredClone(sq)})),
 unresolved:[
  '首组通则未明确同宫及异宫比和判词；KW251的同宫支持只保留为该例解释，不补成SQ通则。',
  'SQ203的支持关系与空亡不成条款可同时对应；不能把支持一项直接变成无条件批准。',
  '一宫含两支时，空亡重叠与全宫覆盖分别保存；KW247的坎一全覆盖、艮八部分重叠并存，不足以单独证明任一部分重叠如何决定结果。',
  '实例还合参门、星、格局、年命及另一套日时干或实际方向取法；尚未锁定这些条件与首组关系的统一采用顺序。',
  '批准、借到实物、实际资金到账、批准金额及到账金额尚须分别定义，原文借贷词语不能自动替换所有阶段。'
 ],
 nextRequirements:['核定具体目标和成功标准。','核定支持与空亡及其他制约的优先级与例外。','固定同宫、部分空亡和寄宫的采用条件。','锁定规则后另取未参与定义的案例核验，真实结果仍须独立核实。'],
 forbidden:['不从位置关系确认资方意愿、资金状况或申请人信用。','不推算批准金额、实际到账或日期。','不将两种取法或同一关系的正反描述计为独立支持。'],
 outcome:null,accuracy:null
};}
export function inspectLoanApplication(chart){
 const roles=[['lender','资方',chart.chief?.star,chart.chief?.starTarget],['borrower','申请方',chart.chief?.door,chart.chief?.doorTarget]].map(([id,label,symbol,palace])=>{
  const cell=chart.cells?.[palace];if(!cell||palace===5||!symbol)throw new Error('借贷申请研究缺少唯一角色位置。');
  if(id==='lender'&&cell.star!==symbol&&cell.companion!==symbol||id==='borrower'&&cell.door!==symbol)throw new Error('借贷申请研究的角色身份与盘面不一致。');
  const branches=[...cell.branches],voidBranches=[...cell.voidBranches];
  if(!branches.length||new Set(branches).size!==branches.length||new Set(voidBranches).size!==voidBranches.length||voidBranches.some(b=>!branches.includes(b)))throw new Error('角色旬空支缺失、重复或超出宫支。');
  return {id,label,symbol,palace,palaceName:cell.name,element:cell.element,branches,voidBranches,
   voidCoverage:voidBranches.length===0?'none':voidBranches.length===branches.length?'full':'partial',
   door:cell.door,star:cell.star,companion:cell.companion||null,source:structuredClone(sq)};
 });
 const [lender,borrower]=roles;
 const kind=lender.palace===borrower.palace?'same-palace':compareQimenElements(lender.element,borrower.element);
 const checks=clauses.map(c=>({...c,met:kind===c.kind,source:structuredClone(sq)}));
 const voids={roleIds:roles.filter(r=>r.voidBranches.length).map(r=>r.id),anyOverlap:roles.some(r=>r.voidBranches.length),
  anyFullCoverage:roles.some(r=>r.voidCoverage==='full'),partialRoleIds:roles.filter(r=>r.voidCoverage==='partial').map(r=>r.id),
  source:structuredClone(sq),adopted:false,meaning:'只记录支的重叠和覆盖；空亡条款与其他支持、制约怎样采用仍待核。'};
 return {protocolId:'GY-QM-LOAN-APPLICATION-RESEARCH-1',adopted:false,roles,
  relation:{from:'lender',to:'borrower',kind},checks,voids,
  samePalaceExample:{met:kind==='same-palace',source:kw([251]),adopted:false,meaning:'配套书实例以同宫解释贷款可成；未扩展为首组通则的普遍判词。'},
  coexistence:{relationSupport:checks.some(c=>c.met&&c.direction==='support'),relationConstraint:checks.some(c=>c.met&&c.direction==='constraint'),voidOverlap:voids.anyOverlap,
   combinedDecision:null},outcome:null,accuracy:null};
}
