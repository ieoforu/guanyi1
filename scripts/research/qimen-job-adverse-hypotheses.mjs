// Offline research only. No production module may import this file.
// These are deliberately incomplete proxies, NOT a transcription of SQ p.190.
const ref=(sourceId,pages,offset)=>({sourceId,printedPages:pages,pdfPages:pages.map(p=>p+offset)});
const conjunction=values=>values.includes(false)?false:values.every(v=>v===true)?true:null;
const starStates=['旺','相','休','囚','废'];

export function jobAdverseHypothesisProtocol(){
 return {
  id:'GY-QM-JOB-ADVERSE-HYPOTHESES-1',status:'research-only',adopted:false,authorEndorsed:false,
  sourceRefs:[ref('SQ-2011',[146,190],18),ref('KW-2004',[48,49],34)],
  sourceScope:'SQ190给出负向独立前提，SQ146给出状态主辅，KW48—49给出十二状态分组；没有一处据此核定下列组合就是“不得天时地利”的充分或必要定义。',
  commonChoices:[
   '仅研究本人日干或另列年命的非甲、可见天盘主干；甲、寄干和共用路径不借别人的身份补算。',
   '假设以本人主干所随九星的专用月令休、囚、废作为天时偏弱代理；将它映射为本条天时是项目假设。',
   '两种候选均保留门、神、格局和其他制约未纳入的问题；它们是部分指标，不能代替完整自身前提。',
   '工作宫冲克读取既存分项；二八对冲待核继续保留，不另择冲法。'
  ],
  candidates:[
   {id:'H1-CONCORDANT',label:'星月偏弱＋干宫与干月同弱',terrainChoice:'既存项目旺衰同向门槛明确为false，才将地利代理记为true；待核不取反。'},
   {id:'H2-PRIMARY',label:'星月偏弱＋干宫逐支全弱',terrainChoice:'仅以主要十二状态逐支全属弱组作为地利代理；月令辅助状态保留但不作硬门槛，跨组及胎养待核。'}
  ],
  adoptionRequirements:[
   '核实把星月状态与日干宫状态映射为本条“天时地利”的明确依据及适用范围。',
   '核实干月与干宫相反时的处理，以及门、神、格局和已知例外是否构成附加条件。',
   '先锁定定义、样本范围、失败条件及版本，再以未参与定义的独立资料核对；不按已有结果挑选有利模型。',
   '只有通过完整规则审查与独立验证，才能另行决定是否接入正式综合判断；本脚本不能执行该决定。'
  ],
  forbiddenInferences:['代理条件为true不等于自身负向前提成立。','候选与冲克同时对应不等于求职失败。','候选为false不等于录用，也不证明其他不利路径不存在。'],
  accuracy:null,actualOutcome:null
 };
}

// Consume saved facts only: never recast charts, infer missing old fields, or
// mutate a report. Deliberately no outcome/forecast field on a candidate.
export function compareJobAdverseHypotheses(study,roleId='self'){
 if(!['self','natal'].includes(roleId))throw new Error('研究只接受本人日干或年命角色。');
 const role=study.roles?.find(r=>r.id===roleId);
 const compound=study.reading?.compounds?.find(c=>c.roleId===roleId);
 const path=study.reading?.synthesis?.paths?.find(p=>p.roleId===roleId);
 const state=study.states?.palaces?.find(p=>p.number===role?.palace);
 const pattern=study.patterns?.palaces?.find(p=>p.number===role?.palace);
 const stem=pattern?.stemConditions?.find(s=>s.stem===role?.positionStem);
 const visible=state?.stems?.find(s=>s.stem===role?.positionStem&&!s.hosted);
 const vigor=compound?.stateBasis?.vigor;
 const reasons=[];
 if(!role||!compound||!path||!state)reasons.push('缺少已保存的角色、复合条件、路径或宫位状态。');
 if(path?.sharedWith)reasons.push('与其他路径共用主体，不新增独立比较。');
 if(role?.realStem==='甲'||role?.realStem!==role?.positionStem||compound?.stateBasis?.position)reasons.push('真实甲与定位仪的分类采用未核。');
 if(!stem||stem.hosted||!visible)reasons.push('主体不是已对应的可见天盘主干。');
 if(vigor?.synthesis?.identityAdopted!==true)reasons.push('未保存本主体旺衰身份采用。');
 if(!starStates.includes(state?.star?.monthState))reasons.push('缺少九星专用月令状态。');
 if(!vigor||![true,false,null].includes(vigor.met)||!['strong','weak','neutral','mixed'].includes(vigor.palaceGroup))reasons.push('缺少已保存的旺衰采用或逐支分组。');
 const eligible=reasons.length===0;
 const adverse=path?.routes?.find(r=>r.id==='adverse');
 const conflict=adverse?.parts?.find(p=>p.id==='work-opposes-self')?.met;
 const conflictMet=[true,false,null].includes(conflict)?conflict:null;
 const celestial=eligible?['休','囚','废'].includes(state.star.monthState):null;
 const concordant=eligible?(vigor.met===null?null:vigor.met===false):null;
 const primary=eligible?(vigor.palaceGroup==='weak'?true:vigor.palaceGroup==='strong'?false:null):null;
 const candidates=[['H1-CONCORDANT',concordant],['H2-PRIMARY',primary]].map(([id,terrain])=>{
  const ownProxy=eligible?conjunction([celestial,terrain]):null;
  return {id,celestialProxy:celestial,terrainProxy:terrain,ownProxy,
   proxyAndConflict:eligible?conjunction([ownProxy,conflictMet]):null,adopted:false};
 });
 return {protocolId:'GY-QM-JOB-ADVERSE-HYPOTHESES-1',status:'research-only',roleId,eligible,reasons,
  facts:{palace:role?.palace??null,realStem:role?.realStem??null,positionStem:role?.positionStem??null,
   star:state?.star?structuredClone(state.star):null,vigor:vigor?structuredClone(vigor):null,conflict:conflictMet,
   productionOwnPremise:adverse?.parts?.find(p=>p.id==='own-unfavourable')?.met??null},
  candidates,adopted:false,authorEndorsed:false,accuracy:null,actualOutcome:null};
}
