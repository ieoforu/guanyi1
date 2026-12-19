// KW-2004 pp.48–49 supplies state groups, SQ-2011 p.146 the main/auxiliary
// distinction. The concordance gate below is our explicit formalization,
// not a quotation or an independently validated outcome rule.
const groups={长生:'strong',沐浴:'strong',冠带:'strong',临官:'strong',帝旺:'strong',衰:'weak',病:'weak',死:'weak',墓:'weak',绝:'weak',胎:'neutral',养:'neutral'};
const labels={strong:'旺相组',weak:'休囚组',neutral:'中平组',mixed:'跨组'};
const monthGroups={旺:'strong',相:'strong',休:'weak',囚:'weak',死:'weak'};
const sourceRefs=[{sectionId:'KW-LIFE-GROUPS',sourceId:'KW-2004',printedPages:[48,49],pdfPages:[82,83]},
 {sectionId:'SQ-STATE-PRIORITY',sourceId:'SQ-2011',printedPages:[146],pdfPages:[164]}];
export function classifyStemLife(state){if(!Object.hasOwn(groups,state))throw new Error('十二状态分组无此状态。');return groups[state];}
export function assessStemVigor({real,position=null,hosted=false}){
 if(!real?.branchStates?.length||!Object.hasOwn(monthGroups,real.monthState))throw new Error('缺少真实干落宫状态或月令季态，不能合成旺相条件。');
 const branchGroups=real.branchStates.map(b=>({...b,group:classifyStemLife(b.state),label:labels[classifyStemLife(b.state)]}));
 const distinct=new Set(branchGroups.map(b=>b.group)),palaceGroup=distinct.size===1?branchGroups[0].group:'mixed',monthGroup=monthGroups[real.monthState];
 let met=null,reason;
 if(position)reason='真实甲与定位仪的采用仍待核；逐支分组只作描述，不借仪干状态替代真实甲。';
 else if(hosted)reason='主体为随禽寄干；分组已列，分类采用范围尚未核齐。';
 else if(palaceGroup==='mixed')reason='同宫两支跨组，未选择较有利的一支，也未用平均分合成。';
 else if(palaceGroup==='neutral')reason='落宫为中平组，不把胎养自动归为旺相或休囚；本项综合采用待核。';
 else if(palaceGroup!==monthGroup)reason='落宫分组与月令方向不一致；月令对主状态的具体调整仍待核，没有任选有利的一项。';
 else {met=palaceGroup==='strong';reason=met?'落宫各支同属旺相组，月令亦为旺相；按本版同向采用门槛，本项支持条件已对应。':'落宫各支同属休囚组，月令亦非旺相；按本版同向采用门槛，本项旺相支持条件未满足，不等于求职失败。';}
 const primary={kind:'palace-life-states',priority:'primary',group:palaceGroup,
  status:{strong:'support',weak:'constraint',neutral:'neutral',mixed:'mixed'}[palaceGroup],
  scope:'只描述真实干逐支十二状态的分组，不代替主体适用核定、综合旺衰或事件结果。',
  sourceRefs:structuredClone(sourceRefs)};
 const auxiliary={kind:'ordinary-month-phase',priority:'auxiliary',group:monthGroup,status:monthGroup==='strong'?'support':'constraint',
  scope:'普通五行季态，只作辅助依据；不是月支十二状态，也不是九星专用旺衰。',
  sourceRefs:structuredClone(sourceRefs.filter(s=>s.sourceId==='SQ-2011'))};
 const synthesis={policyId:'GY-STEM-CONCORDANCE-1',origin:'project-formalization',
  relationship:palaceGroup==='neutral'||palaceGroup==='mixed'?'not-comparable':palaceGroup===monthGroup?'aligned':'opposed',
  identityAdopted:!position&&!hosted,met,
  boundary:'原文给出主次，未给出两项必须同向的完整算法。同向门槛是项目试验策略，不是原文必要条件；不能将未通过它解释为原书判凶。'};
 return {version:'GY-QM-STEM-VIGOR-0.2',met,branchGroups,palaceGroup,monthGroup,primary,auxiliary,synthesis,reason,sourceRefs:structuredClone(sourceRefs),
  adoption:'十二状态分组来自KW-2004正文49页；落宫为主、月令为辅来自SQ-2011正文146页。月令采用普通五行季态，月支十二状态另列描述，不互相改名。同向采用门槛是本项目明确登记的形式化规则，尚非独立预测效果验证。',
  boundary:'不改变逐支十二状态、不折算分值、不解除三奇墓或其他格局忌项；未采用旧版墓库区分，也不将这一项代替完整求职判断。'};
}
