// SQ-2011 p.203 uses two separate questions: whose side the relation favours,
// and whether the profit marker supports the querent. Neither is net profit.
import {analysePartnerQuestion} from './qimenPartnerQuestion.js';
const ref={id:'SQ-PARTNER-SYNTHESIS',sourceId:'SQ-2011',printedPages:[129,132,203],pdfPages:[147,150,221]};
export function buildPartnerSynthesis(study,compounds){
 const relation=study.relations.find(r=>r.from==='partner'&&r.to==='self'),profit=study.relations.find(r=>r.from==='profit'&&r.to==='self');
 const compound=compounds.find(c=>c.id==='PARTNER-GOOD-PATTERN');
 const meaning={
  generates:compound?.met===true?'本条支持我方有利的组成已对应；仍不能据此保证实际收益。':'相生关系已对应，但原文同时要求的主体吉格尚未完整对应，不能只据相生判我方有利。',
  'generated-by':'原文将这一关系列为偏向合伙方；不能反推我方必定亏损，也不是对对方实际获利的确认。',
  controls:'原文将这一关系列为对我方不利；它不自动证明合伙方获利、合作不能成立或最终亏损。',
  'controlled-by':'原文将这一关系列为对合伙方不利；不能反向推成我方必定获利。',
  'same-element':'原文以比和看双方利益较平；实际分配是否公平仍须核对约定与执行。',
  'same-palace':'双方同宫而身份仍分别保留，五行比和；不能据此确认实际分配公平或合作已经成立。'
 };
 const status=relation.kind==='generates'?(compound?.met===true?'support-complete':'support-incomplete'):{'generated-by':'partner-favoured',controls:'self-constrained','controlled-by':'partner-constrained','same-element':'balanced','same-palace':'balanced'}[relation.kind];
 const groups=new Map();
 for(const role of study.roles)for(const g of study.adverse?.palaces.find(p=>p.number===role.palace)?.groups||[]){
  if(role.positionStem&&g.heaven.stem!==role.positionStem)continue;
  const key=role.palace+':'+g.pairId;
  if(!groups.has(key))groups.set(key,{id:key,palace:role.palace,palaceName:role.palaceName,roleIds:[],names:[...g.names],facts:[...g.facts],
   rules:g.names.map(name=>({name,exceptions:name==='悖格'?g.exceptions.filter(s=>s.includes('三吉门')&&s.includes('不可一概论凶')):[]})),sourceRefs:structuredClone(g.sourceRefs)});
  groups.get(key).roleIds.push(role.id);
 }
 const conditions=[...groups.values()].map(g=>({...g,roleIds:[...new Set(g.roleIds)]}));
 return {version:'GY-QM-PARTNER-SYNTHESIS-0.1',method:'day-hour-heaven',
  benefit:{status,relation:structuredClone(relation),meaning:meaning[relation.kind],compoundId:compound?.id||null,compoundComplete:compound?.met===true,outcome:null},
  profit:{status:profit.kind==='generates'?'support':profit.kind==='controls'?'constraint':'unadopted',relation:structuredClone(profit),
   meaning:profit.kind==='generates'?'本节将这一关系列为收益支持；不能由此确认净利润、投资回报比例或实际到账。':profit.kind==='controls'?'本节将这一关系列为收益制约；即使双方关系有支持，也不能省略这一项。':'本节未给本栏这一关系直接对应的收益判词；不能从未匹配反推没有利润或必定亏损。',outcome:null},
  conditions,globalConditions:structuredClone(study.adverse?.global||[]),
  unresolved:['双方利害与经营收益是两个判断，不计票相抵，也不以其中一项替代另一项。','同一干叠共用一个位置事实，悖格例外只限定悖格，不清除同组其他格名。','支持与制约并存的最终采用顺序尚未核齐，不生成最终成败、概率、金额或日期。'],
  source:structuredClone(ref),outcome:null,
  boundary:'本次固定采用天盘日干为我方、天盘时干为合伙方、生门为经营收益观察点。未混入地盘日干及其上乘天盘干的另一组取法；不从双方生克关系认定主观动机、合同履行或实际分配。'};
}
export function partnerQuestionScope(synthesis,question){
 const parsed=analysePartnerQuestion(question);if(parsed.issues.length)return null;
 const focus=parsed.focus,result=structuredClone(synthesis);
 result.focus=focus;if(focus==='profit')delete result.benefit;if(focus==='benefit')delete result.profit;
 const roles=focus==='profit'?['self','profit']:focus==='benefit'?['self','partner']:['self','partner','profit'];
 result.conditions=result.conditions.map(g=>({...g,roleIds:g.roleIds.filter(id=>roles.includes(id))})).filter(g=>g.roleIds.length);return result;
}
