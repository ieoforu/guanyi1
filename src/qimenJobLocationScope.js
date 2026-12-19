// Snapshot only the void/door checks used by the job issuance gate.
// Other stem restrictions remain in the separately saved integration.
export function jobLocationScope(study){
 const groups=new Map();
 for(const role of study.roles){
  if(!groups.has(role.palace)){
   const p=study.patterns?.palaces?.find(p=>p.number===role.palace);
   const v=study.timing?.roleVoid?.groups?.find(g=>g.palace===role.palace);
   const facts=[],missing=[];
   if(!p||typeof p.pressure!=='boolean')missing.push('缺少该宫门迫核对');
   else if(p.pressure)facts.push({kind:'door-pressure',label:`${p.door}门克${role.palaceName}宫，记录为门迫`,sourcePages:[130]});
   if(!v||!Array.isArray(v.voidBranches))missing.push('缺少该宫旬空核对');
   else if(v.voidBranches.length)facts.push({kind:'void-overlap',label:'宫中'+v.voidBranches.join('、')+'支与本时旬空重叠',coverage:v.coverage,sourcePages:[147,148]});
   groups.set(role.palace,{palace:role.palace,palaceName:role.palaceName,roles:[],facts,missing});
  }
  groups.get(role.palace).roles.push({id:role.id,label:role.label});
 }
 const saved=[...groups.values()];
 return {version:'GY-QM-JOB-LOCATION-SCOPE-0.1',groups:saved,hasPending:!saved.length||saved.some(g=>g.facts.length||g.missing.length),sourceId:'SQ-2011',
  boundary:'只保存本版求职倾向门槛所核对的相关角色旬空与门迫；标记存在或资料缺失不等于落选，也未给出解除时间。它们与支持条件的采用关系仍待核定，不用用户截止日期补作应期。'};
}
