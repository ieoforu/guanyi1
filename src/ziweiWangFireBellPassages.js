import {ZIWEI_BRANCHES,ZIWEI_PALACE_NAMES} from './ziweiBase.js';
import {WANG_CAREER_LECTURE_SOURCE} from './ziweiWangCareerLecture.js';

const source=(id,title,locator)=>Object.freeze({...WANG_CAREER_LECTURE_SOURCE,id,title,locator,identity:'本节只核同一份网页转录各段的上下文与采用范围；印本版次及书影未核。不同宫位或段落的条件不相互代替，不据此选定完整格局、强弱或事件结果。'});
export const WANG_FIRE_BELL_PASSAGE_SOURCES=Object.freeze({
 general:source('WANG-LECTURE-FIRE-BELL-GENERAL-761380840','《中州派紫微斗数初级讲义》网页转录 · 贪狼基本性质（转录标页81—82）','转录标页81—82贪狼基本性质中的火铃、羊陀及化忌段；标页未与印本对应'),
 life:source('WANG-LECTURE-FIRE-BELL-LIFE-761380840','《中州派紫微斗数初级讲义》网页转录 · 命宫贪狼（转录标页129—130）','转录标页129—130贪狼子午、寅申分宫段；标页未与印本对应'),
 career:source('WANG-LECTURE-FIRE-BELL-CAREER-761380840','《中州派紫微斗数初级讲义》网页转录 · 官禄贪狼（转录标页193—194）','转录标页193—194事业宫第9项贪狼，火／铃原位同度与排除前提段；标页未与印本对应'),
});

// This is an explicit scope decision for the career reader, not a new rule
// for which passage is universally stronger or how to predict an outcome.
export function reviewWangCareerFireBellPassages(origin,branches=[]){
 const valid=origin&&ZIWEI_PALACE_NAMES.includes(origin.name)&&Number.isInteger(origin.branchIndex)&&ZIWEI_BRANCHES[origin.branchIndex]===origin.branch&&typeof origin.ganzhi==='string'&&/^[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]$/u.test(origin.ganzhi)&&origin.ganzhi[1]===origin.branch;
 if(!valid)return {status:'held',reason:'贪狼的当前唯一原位未核，暂不判各段的位置采用范围。',rows:[],sourceRuleComplete:false};
 const actualOrigin={name:origin.name,branch:origin.branch,branchIndex:origin.branchIndex,ganzhi:origin.ganzhi},career=origin.name==='官禄',life=origin.name==='命宫',group=['子','午'].includes(origin.branch)?'zi-wu':['寅','申'].includes(origin.branch)?'yin-shen':'other',bell=Array.isArray(branches)?branches.find(b=>b?.id==='bell'):null,crossScopeExample=career&&group==='yin-shen'?(typeof bell?.pairMatched==='boolean'?bell.pairMatched:null):false;
 const rows=[
  {id:'general',title:'基本性质段：只保留背景',source:WANG_FIRE_BELL_PASSAGE_SOURCES.general,status:'ready',adopted:false,scope:'general-nature',text:'一般星性段提及火铃、羊陀与化忌，也有宫度比较；这里仅作出处背景，不用概括段替代事业段的同度及排除前提，不据其比较给本盘评分。'},
  {id:'life',title:'命宫分宫段：不直接移入官禄',source:WANG_FIRE_BELL_PASSAGE_SOURCES.life,status:'ready',adopted:false,scope:'life-palace',positionMatches:life&&group!=='other',branchGroup:group,text:(life?'当前贪狼原在命宫'+origin.branch+'，可以辨认这份资料的命宫位置上下文，但本项仍是事业问题的范围复查，未运行完整命宫格局判断。':'当前贪狼原在'+origin.name+origin.branch+'；即使地支相同，也不能把命宫子午或寅申分宫条文直接当成该宫的专属条件。')+' 命宫子午的比较与寅申对铃的限制各有上下文，未移作官禄取舍。'},
  {id:'career',title:'事业段：本题实际采用的入口',source:WANG_FIRE_BELL_PASSAGE_SOURCES.career,status:'ready',adopted:career,scope:'career-palace',positionMatches:career,text:career?'本题贪狼原位坐官禄，采用事业段明确列出的火／铃原位同度入口，继续分别核对排除前提。命宫分宫段不代替本段，完整条件未核时仍不判格局成立。':'本题贪狼原位不坐官禄，事业段这一入口不套入；不借其他段落或地支相同补出官禄入口，也不据此否定事业。'},
 ];
 return {status:'ready',actualOrigin,adoption:career?'career-passage-only':'career-entry-not-met',crossScopeExample,rows,sourceRuleComplete:false,
  summary:crossScopeExample?'当前官禄寅申的铃同度只按事业段核入口；命宫寅申段的限制不直接移入。两段继续分开，未据入口选定完整格局。':'同一转录的基本性质、命宫分宫与事业段分别保留；本题只按事业段的实际位置入口继续核对。',
  boundary:'这是观易把已核段落按题目和宫位分开的采用说明，不是作者新取舍公式。不同上下文的比较不转成通用排名，不以看起来有利的段落解除待核，也不迁移源文财富、职业、品行、健康或发生年月的推断。'};
}
