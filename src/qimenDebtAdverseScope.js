// SQ-2011 p.132 qualifies 悖格 only, never every alias sharing its pair.
export function debtAdverseScope(study){
 const groups=new Map();
 for(const role of study.roles){
  const palace=study.adverse?.palaces.find(p=>p.number===role.palace);
  for(const g of palace?.groups||[]){
   const key=`${palace.number}:${g.pairId}`;
   if(!groups.has(key))groups.set(key,{id:key,palace:palace.number,roleIds:[],rules:g.names.map(name=>{
    const exceptions=name==='悖格'?g.exceptions.filter(e=>e.includes('三吉门')&&e.includes('不可一概论凶')):[];
    return {name,status:exceptions.length?'exception-qualified':'retained-context',exceptions};
   }),sourceRefs:structuredClone(g.sourceRefs||[])});
   groups.get(key).roleIds.push(role.id);
  }
 }
 const facts=[...groups.values()];
 return {version:'GY-QM-DEBT-ADVERSE-SCOPE-0.1',groups:facts,
  hasUnresolved:!study.adverse||facts.some(g=>!g.rules.length||g.rules.some(r=>r.status!=='exception-qualified')),
  boundary:'只将有明确适用例外的悖格移出普通制约；同组其他格局、位置忌项和全盘条件仍分别核对。不推断真实还款意愿或到账。'};
}
