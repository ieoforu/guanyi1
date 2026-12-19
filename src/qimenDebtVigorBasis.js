// The debt clause names 旺相/休囚 without repeating a table. Selection follows
// SQ-2011's general star priority; keep that interpretation distinct from text.
export function debtVigorBasis(study){
 const r=study.roles.find(r=>r.id==='debtor'),p=study.states?.palaces.find(p=>p.number===r?.palace);
 const star=[p?.star,p?.companion].find(s=>s?.name===r?.symbol);
 if(!star)return null;
 return {version:'GY-QM-DEBT-VIGOR-BASIS-0.1',roleId:r.id,star:star.name,palace:r.palace,
  selected:{scheme:'star-month',state:star.monthState},
  alternatives:{starPalace:star.palaceState,ordinaryStarMonth:star.elementMonthState,palaceMonth:p.elementMonthState},
  origin:'project-interpretation',
  sourceRefs:[{id:'SQ-DEBT',sourceId:'SQ-2011',printedPages:[204],pdfPages:[222]},{id:'SQ-STAR',sourceId:'SQ-2011',printedPages:[106,107,146],pdfPages:[124,125,164]}],
  reasoning:'天乙按实际取用星身份核对；本项目结合九星旺衰以月令为主要参考的通则，采用该星的九星专用月令状态。追款专条只写旺相、休囚，没有逐字指定此表。',
  boundary:'本字段公开解释选择，不宣称原文已给出唯一完整算法。其他表仅供对照，不任选有利状态；废不改成休囚，星与宫的状态不互换。采用此口径也不能认定现实偿还能力或意愿。'};
}
export function debtVigorLines(basis){
 if(!basis)return [];
 return ['天乙旺衰采用依据',basis.version,`${basis.star}在${basis.palace}宫；本版采用九星专用月令${basis.selected.state}。`,
  basis.reasoning,`另列对照：九星落宫${basis.alternatives.starPalace}；星普通五行月令${basis.alternatives.ordinaryStarMonth}；宫普通五行月令${basis.alternatives.palaceMonth}。`,
  ...basis.sourceRefs.map(s=>`[${s.id} ${s.sourceId} 正文${s.printedPages.join('、')}页 / PDF${s.pdfPages.join('、')}页]`),basis.boundary];
}
