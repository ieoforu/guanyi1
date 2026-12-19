const recoverySupport=['DEBT-RECOVER','DEBT-BOTH-GENERATE'];
const recoveryConstraints=['DEBT-BLOCKED','DEBT-BOTH-CONTROL','DEBT-STRONG-CONTROL'];
const amountSupport=['DEBT-BOTH-GENERATE'],amountConstraints=['DEBT-BOTH-CONTROL','DEBT-WEAK-GENERATE'];
const state=(support,constraints)=>support.length?(constraints.length?'support-and-constraints':'support-present'):constraints.length?'constraints-present':'unmatched';
export function buildDebtIntegration(study,items,checks){
 const select=ids=>items.filter(e=>ids.includes(e.id)).map(e=>({id:e.id,title:e.title,facts:[...e.facts],meaning:e.meaning,source:structuredClone(e.source)}));
 const scope=(supports,constraints)=>{const support=select(supports),constraint=select(constraints);return {status:state(support,constraint),support,constraints:constraint,outcome:null};};
 const locations=new Map();
 for(const r of study.roles){if(!locations.has(r.palace))locations.set(r.palace,{palace:r.palace,palaceName:r.palaceName,roles:[]});locations.get(r.palace).roles.push({id:r.id,label:r.label});}
 const adverseScope=debtAdverseScope(study);
 return {version:'GY-QM-DEBT-INTEGRATION-0.4',adverseScope,vigorBasis:debtVigorBasis(study),ruleDetails:debtRuleDetails(study),recovery:scope(recoverySupport,recoveryConstraints),amount:scope(amountSupport,amountConstraints),
  checks:[...study.conditions,...checks.filter(c=>['DEBT-STRONG-CONTROL','DEBT-WEAK-GENERATE'].includes(c.id))].map(c=>({id:c.id,label:c.label,met:c.met,...(c.facts?{facts:[...c.facts]}:{})})),
  locations:[...locations.values()],roleConstraints:items.filter(e=>e.id.startsWith('ROLE-ADVERSE-')).map(e=>({id:e.id,title:e.title,facts:[...e.facts],meaning:e.meaning})),
  globalConditions:(study.adverse?.global||[]).map(g=>({name:g.name,facts:[...g.facts],note:g.note})),
  unresolved:['回收、全额和日期分别核对，回收支持不自动成为全部本息到账的判断。','支持与制约并存时，完整旺衰、格局及例外的最终采用优先级仍未核齐。','未对应条目不等于有利、无阻力或只能部分回收；本栏没有据符号认定实际资金、主观动机或法律后果。'],
  source:{id:'SQ-DEBT-INTEGRATION',sourceId:'SQ-2011',printedPages:[204,225,226,227],pdfPages:[222,243,244,245]},
  boundary:'每条复合条件保留自身前提和事实；同宫不合并债权方、欠债方与讨债方身份，别名及重复关系不计票。此处是分类依据汇总，不生成实际到账、金额、日期或预测命中率。'};
}
export function debtQuestionScope(integration,{amount=false}={}){
 const result=structuredClone(integration);if(!amount)delete result.amount;
 if(result.ruleDetails){const target=amount?'amount':'recovery';result.ruleDetails.items=result.ruleDetails.items.filter(d=>d.targets.includes(target)).map(d=>({...d,targets:[target]}));}
 return result;
}
import {debtAdverseScope} from './qimenDebtAdverseScope.js';
import {debtVigorBasis} from './qimenDebtVigorBasis.js';
import {debtRuleDetails} from './qimenDebtRuleDetails.js';
