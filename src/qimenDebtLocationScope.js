// Saved positional evidence, not a second outcome engine or a weighting scheme.
export function debtLocationScope(study){
 const groups=new Map();
 for(const role of study.roles){
  if(!groups.has(role.palace)){
   const p=study.patterns?.palaces.find(p=>p.number===role.palace);
   const v=study.timing?.roleVoid?.groups.find(g=>g.palace===role.palace);
   const facts=[],missing=[];
   if(!p)missing.push('缺少该宫位置条件');
   else{
    if(p.pressure)facts.push({kind:'door-pressure',label:'门克宫（门迫）',sourcePages:[130]});
    for(const h of p.stemConditions||[]){
     const names=[h.instrumentPunishment?'六仪击刑':null,h.modernQiTomb?'三奇入墓':null,h.qiPalaceControl?'三奇受宫克':null,h.qiEarthControls?.length?'三奇受地盘干克':null].filter(Boolean);
     if(names.length)facts.push({kind:'stem-position',label:h.text+'：'+names.join('、'),stem:h.stem,hosted:h.hosted,isChiefInstrument:h.isChiefInstrument,sourcePages:[129,130]});
    }
   }
   if(!v)missing.push('缺少该宫旬空核对');
   else if(v.voidBranches.length)facts.push({kind:'void-overlap',label:'宫中'+v.voidBranches.join('、')+'支与本时旬空重叠',coverage:v.coverage,sourcePages:[147,148]});
   groups.set(role.palace,{palace:role.palace,palaceName:role.palaceName,roles:[],facts,missing});
  }
  groups.get(role.palace).roles.push({id:role.id,label:role.label});
 }
 return {version:'GY-QM-DEBT-LOCATION-SCOPE-0.1',groups:[...groups.values()],sourceId:'SQ-2011',
  boundary:'只说明相关角色共用的位置事实。非值符和寄干身份分别保留；这些事实尚未构成事件失败或现实人物行为的证明，同宫不重复计票。'};
}

// Render only saved facts. Legacy reports without this snapshot stay unchanged.
export function debtLocationLines(scope){
 if(!scope)return [];
 return ['本题相关角色的位置依据',scope.version,...scope.groups.flatMap(g=>[
  `${g.roles.map(r=>r.label).join('、')} · ${g.palaceName}宫${g.roles.length>1?'（共用位置事实，不重复计数）':''}`,
  ...g.facts.map(f=>`${f.label}${f.kind==='stem-position'?`；${f.hosted?'随禽寄干':'天盘主干'}；${f.isChiefInstrument?'本时旬首仪':'非本时旬首仪'}`:''} [${scope.sourceId} 正文${f.sourcePages.join('、')}页]`),
  ...g.missing.map(s=>'待核资料：'+s),
  ...(!g.facts.length&&!g.missing.length?['本栏未记录位置限制标记；不表示已排除其他条件。']:[])
 ]),scope.boundary];
}
