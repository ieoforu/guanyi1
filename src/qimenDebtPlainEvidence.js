// Translate saved, matched premises. This module never decides an outcome.
const definitions={
 'DEBT-RECOVER':{
  predicates:['collector:generates:creditor','collector:controls:debtor'],
  title:'两项关系共同组成回收支持',
  steps:['讨债方的位置对债权方的位置形成支持关系','讨债方的位置对欠债方的位置形成制约关系'],
  meaning:'教材将这组搭配列为回收支持；它没有同时给出能收回多少或何时到账。'},
 'DEBT-BOTH-GENERATE':{
  predicates:['collector:generates:creditor','debtor:generates:creditor'],
  title:'两项关系共同组成回收支持',
  steps:['讨债方的位置对债权方的位置形成支持关系','欠债方的位置也对债权方的位置形成支持关系'],
  meaning:'教材将这组搭配联系到本息回收。'},
 'DEBT-BOTH-CONTROL':{
  predicates:['collector:controls:creditor','debtor:controls:creditor'],
  title:'两项关系共同组成追讨制约',
  steps:['讨债方的位置对债权方的位置形成制约关系','欠债方的位置也对债权方的位置形成制约关系'],
  meaning:'教材将这组搭配列为回收受阻；两项同时对应才是这一完整组合。'},
 'DEBT-BLOCKED':{
  predicates:['collector:generates:debtor','collector:controls:creditor'],
  title:'追讨与双方的位置关系组成一组阻力',
  steps:['讨债方的位置对欠债方的位置形成支持关系','讨债方的位置对债权方的位置形成制约关系'],
  meaning:'教材将这组搭配列为追讨受阻；单独出现其中一项不能代替整组条件。'},
 'DEBT-STRONG-CONTROL':{
  predicates:['star-month:旺,相','collector:controlled-by:debtor'],
  title:'状态与位置关系同时形成追讨阻力',
  steps:['欠债方观察点的传统状态落在本条采用的较强一组','欠债方的位置对讨债方的位置形成制约关系'],
  meaning:'教材将这两项同时对应的组合列为追讨受阻。这里的强弱采用本版登记的解释口径，仍需独立核对。'},
 'DEBT-WEAK-GENERATE':{
  predicates:['star-month:休,囚','collector:generated-by:debtor'],
  title:'这组条件限制足额偿还',
  steps:['欠债方观察点的传统状态落在本条采用的较弱一组','欠债方的位置对讨债方的位置形成支持关系'],
  meaning:'教材用这一组合限制本息足额偿还；即使出现还款，也不能直接判断已经还齐。这里的强弱采用本版登记的解释口径，仍需独立核对。'}
};
export function debtPlainEvidence(observation,details){
 if(observation.evidenceIds?.length!==1)return null;
 const id=observation.evidenceIds[0],definition=definitions[id];
 const matches=details?.items?.filter(d=>d.id===id)||[];
 if(!definition||matches.length!==1)return null;
 const d=matches[0],target=d.targets?.length===1?d.targets[0]:null;
 const allowed=['DEBT-BOTH-GENERATE','DEBT-BOTH-CONTROL'].includes(id)?['recovery','amount']:id==='DEBT-WEAK-GENERATE'?['amount']:['recovery'];
 if(!allowed.includes(target)||d.met!==true||d.parts?.length!==2||
  !d.parts.every((p,i)=>p.met===true&&p.predicateId===definition.predicates[i]))return null;
 const targetText=target==='amount'?'本题核对全部借款能否实际收回，部分回收不能算全额达成；这组条件不计算具体金额。':'本题只核对是否出现实际回收，不据这一组条件确认全额到账。';
 const boundary='这里的支持、制约和强弱均指传统盘面条件，不能据此确认当事人的真实态度、偿还能力或实际付款行为。';
 return {...observation,title:definition.title,
  text:`本题已同时对应两项传统条件：第一，${definition.steps[0]}；第二，${definition.steps[1]}。${definition.meaning} ${targetText} ${boundary}`,
  basis:{version:'GY-QM-DEBT-PLAIN-EVIDENCE-0.1',ruleId:id,target,parts:structuredClone(d.parts),source:structuredClone(d.source)}};
}
