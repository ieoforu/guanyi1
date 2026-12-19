// SQ-2011 p.203 supplies the compound. pp.122–126 supply the registered
// auspicious compositions. Matching here does not resolve overall outcomes.
const eligiblePrefixes=['DUN-TIAN','DUN-DI','DUN-REN','QI-PALACE-','QI-LU-','SANZHA-','QI-LING-','HUANYI-','QI-HE-','MEN-'];
// Pattern groups merge identical facts, not the permitted uses of each name.
// Project only adopted aliases into the compound; keep the full chart intact.
function adoptedAliases(group){
 const indices=group.ruleIds.flatMap((id,i)=>eligiblePrefixes.some(prefix=>id.startsWith(prefix))?[i]:[]);
 return {...group,ruleIds:indices.map(i=>group.ruleIds[i]),names:indices.map(i=>group.names[i]),sourceRefs:indices.map(i=>group.sourceRefs[i]).filter(Boolean)};
}
export function registeredSubjectAuspicious(study,r){
 const p=study.patterns.palaces.find(p=>p.number===r.palace),h=p.stemConditions.find(h=>h.stem===r.positionStem);
 const isJia=r.realStem==='甲',mainReady=!!h&&!h.hosted;
 const dragonPairs=p.pairs.filter(pair=>pair.key==='戊丙'&&pair.heaven.key===h?.key);
 // The source explicitly names 甲子戊 here; do not generalize this exception
 // to all six Jia identities, to a hosted subject, or to other named patterns.
 const jiaDragonReady=isJia&&r.identityGz==='甲子'&&r.positionStem==='戊'&&mainReady&&dragonPairs.length>0;
 const proofs=jiaDragonReady?[{kind:'jia-zi-dragon',pairIds:dragonPairs.map(p=>p.id),
  facts:['本主体为甲子，按甲子所遁戊定位','主本青龙返首专节明确天盘甲子戊加地盘丙奇，并列就职用途；只核这一条主体对应'],
  sourceRefs:[{sectionId:'SQ-JIA-SUBJECT',sourceId:'SQ-2011',printedPages:[110,122,123],pdfPages:[128,140,141]}]}]:[];
 const subjectReason=h?.hosted?'主体为随禽寄干，分类适用仍待原例核定':isJia?'本甲主体与该代仪格局的对应未核齐':'主体位置不能对应';
 const eligible=p.groups.map(adoptedAliases).filter(g=>g.ruleIds.length&&(!g.facts.some(f=>f.startsWith('heaven:'))||g.facts.includes(h?.key)));
 const palaceApplicable=g=>!!h&&g.ruleIds.some(id=>id.startsWith('MEN-'))&&!g.facts.some(f=>f.startsWith('heaven:'));
 const palaceGroups=eligible.filter(palaceApplicable);
 if(palaceGroups.length&&(isJia||h?.hosted))proofs.push({kind:'palace-only',groupIds:palaceGroups.map(g=>g.id),
  facts:['本宫'+palaceGroups.flatMap(g=>g.names).join('、')+'只核门与宫的组成，不以天盘干身份作为条件','按已核角色位置检查门宫关系，不将定位仪改名为真实甲，也不扩大干叠类格局的主体适用'],
  sourceRefs:[{sectionId:'SQ-JIA-SUBJECT',sourceId:'SQ-2011',printedPages:[126],pdfPages:[144]}]});
 const identityReady=(mainReady&&!isJia)||proofs.length>0;
 const subjectProof=proofs.length?{kind:'pattern-specific',roleId:r.id,realStem:r.realStem,identityGz:r.identityGz,positionStem:r.positionStem,heavenKey:h?.key,proofs,
  facts:proofs.flatMap(p=>p.facts),sourceRefs:proofs.flatMap(p=>p.sourceRefs),
  boundary:'这里只说明已列格局各自的主体依赖；不扩展到其他甲或寄干主体格局，忌项和综合条件仍需分别核对。'}:null;
 const matches=[],blocked=[];
 for(const g of eligible){
  const reasons=[...g.exceptions,...(g.pending?['作者待验解释不能补足此项']:[]),...(!palaceApplicable(g)&&(!mainReady||isJia)?[subjectReason]:[])];
  if(reasons.length)blocked.push({names:g.names,reasons});
  else matches.push({id:g.id,names:g.names,facts:g.factText,sourceRefs:g.sourceRefs});
 }
 for(const pair of p.pairs.filter(pair=>['戊丙','丙戊'].includes(pair.key)&&pair.heaven.key===h?.key)){
  const subjectApplicable=mainReady&&(!isJia||(jiaDragonReady&&pair.key==='戊丙'));
  const realJiaStates=study.states?.identities?.find(i=>i.roleId===r.id)?.real.branchStates;
  const jiaTombPending=isJia&&subjectApplicable&&(!realJiaStates||realJiaStates.some(s=>s.state==='墓'));
  const reasons=[...pair.exceptions,...(!subjectApplicable?[subjectReason]:[]),...(jiaTombPending?[realJiaStates?'真实甲在'+realJiaStates.filter(s=>s.state==='墓').map(s=>s.branch).join('、')+'为墓；本格忌墓采用真实甲或定位仪的口径未核齐，不能只据仪干无墓补足此格':'缺少真实甲的落宫十二状态，尚不能完成本格忌墓核对']:[])];
  if(reasons.length)blocked.push({names:[pair.name],reasons,sourceRefs:[...pair.sourceRefs,...(subjectProof?.sourceRefs||[]),...(jiaTombPending?[{sectionId:'SQ-STEM',sourceId:'SQ-2011',printedPages:[96,97],pdfPages:[114,115]}]:[])]});
  else matches.push({id:pair.id,names:[pair.name],facts:[pair.heaven.text,pair.earth.text],sourceRefs:[...pair.sourceRefs,...(subjectProof?subjectProof.sourceRefs:[])]});
 }
 return {identityReady,h,matches,blocked,subjectProof};
}

export function assessPartnerCompound(study){
 const r=study.roles.find(r=>r.id==='partner'),relation=study.relations.find(r=>r.from==='partner'&&r.to==='self');
 const {identityReady,h,matches,blocked,subjectProof}=registeredSubjectAuspicious(study,r);
 const parts=[
  {id:'relation',label:'合伙方宫生我方宫',met:relation.kind==='generates',facts:[relation.text]},
  {id:'identity',label:'时干主体与本条吉格身份对应',met:identityReady?true:null,facts:[`${r.symbol}在${r.palaceName}宫`,...(subjectProof?subjectProof.facts:[r.realStem==='甲'?'真实甲与代仪格局的主体对应未核齐':h?.hosted?'时干为随禽寄干，主体适用仍待原例核定':'时干为可见天盘主干'])],...(subjectProof?{sourceRefs:subjectProof.sourceRefs}:{})},
  {id:'pattern',label:'本版已核范围内有符合主体的吉格组成',met:matches.length?true:null,facts:matches.length?matches.map(g=>g.names.join(' / ')):['已登记范围内没有可直接采用的匹配；不等于所有吉格均不存在']}
 ];
 const met=parts.some(p=>p.met===false)?false:parts.every(p=>p.met===true)?true:null;
 return {id:'PARTNER-GOOD-PATTERN',label:'时干乘奇门吉格后生我方宫',met,parts,matches,blocked,...(subjectProof?{subjectProof}:{}),facts:parts.flatMap(p=>p.facts),source:{id:'SQ-PARTNER',sourceId:'SQ-2011',printedPage:203,pdfPage:221},
  boundary:'这里只核本节复合条件的组成。未登记、待验、军事专用或主体未核的组合不补入；仍须综合其他制约，不由此确认签约、履约、回款或净利润。'};
}
