// This records the coexistence and scope of conditions. It does not invent
// a precedence rule between SQ-2011 p.190 and the adverse chapters.
export const jobRoleLabel=id=>({self:'求职本人（日干观察点）',natal:'本人年命观察点',work:'文职工作及单位'})[id]||'其他观察点';
export function buildJobIntegration(study,compounds){
 const paths=compounds.map(c=>({roleId:c.roleId,complete:c.met===true,sharedWith:c.sharedWith||null,compoundId:c.id}));
 const active=paths.filter(p=>!p.sharedWith),complete=active.filter(p=>p.complete);
 const byFact=new Map();
 for(const role of study.roles){
  const palace=study.adverse?.palaces.find(p=>p.number===role.palace);
  for(const g of palace?.groups||[]){
   if(role.positionStem&&g.heaven.stem!==role.positionStem)continue;
   const key=palace.number+':'+g.pairId;
   if(!byFact.has(key))byFact.set(key,{id:key,palace:palace.number,palaceName:palace.name,roleIds:[],names:[...g.names],facts:[...g.facts],
    rules:g.names.map(name=>{
     // The exception explicitly names 悖格. Other names sharing the same
     // pair keep their own interpretation, even if the group has exceptions.
     const exception=name==='悖格'?g.exceptions.filter(x=>x.includes('三吉门')&&x.includes('不可一概论凶')):[];
     return {name,status:exception.length?'exception-qualified':'retained-context',exceptions:[...exception],
      meaning:exception.length?'本条不能一概作为凶论；例外仅限悖格，不取消同组其他名称或事实。':name==='飞干格'?'原文列为制约；未核到可由求职支持路径直接覆盖本条的统一优先级，仍保留。':'保留本条事实与适用范围，不由同组其他格局的例外改为有利。'};
    }),sourceRefs:g.sourceRefs.map(s=>({sectionId:s.sourceId,sourceId:'SQ-2011',printedPages:[...s.printedPages],pdfPages:[...s.pdfPages]}))});
   byFact.get(key).roleIds.push(role.id);
  }
 }
 const conditions=[...byFact.values()].map(g=>({...g,roleIds:[...new Set(g.roleIds)]}));
 const qualifiedCautions=[];
 const locationCautions=compounds.filter(c=>!c.sharedWith&&c.cautions.length).map(c=>{
  const role=study.roles.find(r=>r.id===c.roleId),palace=study.adverse?.palaces.find(p=>p.number===role.palace);
  const qualified=new Set((palace?.groups||[]).filter(g=>g.heaven.stem===role.positionStem&&g.names.length===1&&g.names[0]==='悖格'&&g.exceptions.some(x=>x.includes('三吉门')&&x.includes('不可一概论凶')))
   .map(g=>g.names.join(' / ')+'：'+g.facts.join('；')+(g.exceptions.length?'；原书例外：'+g.exceptions.join('；'):'')));
  const facts=c.cautions.filter(text=>!qualified.has(text));
  const notes=c.cautions.filter(text=>qualified.has(text));
  if(notes.length)qualifiedCautions.push({roleId:c.roleId,facts:notes});
  return {roleId:c.roleId,facts};
 }).filter(c=>c.facts.length);
 const unresolvedConditions=conditions.filter(g=>g.rules.some(r=>r.status!=='exception-qualified'));
 const globalConditions=(study.adverse?.global||[]).map(g=>({name:g.name,facts:[...g.facts],note:g.note,source:structuredClone(g.source)}));
 const hasConstraints=unresolvedConditions.length>0||locationCautions.length>0||globalConditions.length>0;
 const differs=complete.length>0&&active.some(p=>!p.complete);
 const status=differs?'paths-differ':complete.length?(hasConstraints?'support-with-constraints':'support-path-complete'):'support-incomplete';
 const summary={
  'paths-differ':'日干与年命的支持组成不一致；两个观察点仍属同一人，不能任选有利路径或按数量投票。',
  'support-with-constraints':'支持路径组成已对应，同时存在制约或例外待综合；未认定支持覆盖制约，也未因制约将事件判为失败。',
  'support-path-complete':'已登记支持路径组成对应；未发现本栏已实现的制约不等于全部制约不存在，仍未确认录用。',
  'support-incomplete':'已登记支持路径尚未完整对应；这不是不利判式成立的证明，仍须分别核对其他路径与制约。'
 }[status];
 return {version:'GY-QM-JOB-INTEGRATION-0.2',status,summary,paths,conditions,locationCautions,qualifiedCautions,globalConditions,
  hasConstraints,
  priorityStatus:'支持与制约的最终采用优先级尚未核定',outcome:null,
  sourceRefs:[{sectionId:'SQ-JOB-INTEGRATION',sourceId:'SQ-2011',printedPages:[129,132,146,190],pdfPages:[147,150,164,208]}],
  boundary:'同一干叠共用一个事实记录，例外按具体格名限定；多个角色、别名和支持条件不构成独立票数。例外不是事件成功的证明，未登记例外也不是例外必不存在。此处只整理同时存在的依据，不生成概率、最终成败或应期。'};
}
