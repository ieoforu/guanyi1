import {validateFeixingReference} from './ziweiFeixingReference.js';
export const FEIXING_CAREER_SOURCE=Object.freeze({id:'ZHANG-CAREER-POWER-2019',title:'张世贤 · 11-2事业化权入12宫',url:'https://www.transtar-csft-liang.url.tw/hot_125101.html',date:'2019-07-18',reviewed:'2026-11-28',
 identity:'张世贤网站的梁氏飞星课件；不是梁若瑜出版著作的逐页校勘。',locator:'正文十二个落宫小节、生年权入事业及化权不能单独转忌段'});
const readings={命宫:'专业实践与自我信心相联系。',兄弟:'工作拓展与资源积累相联系。',夫妻:'职业能力向外呈现，兼看变化速度。',子女:'专业能力可从协作或教导理解。',财帛:'技能运用与报酬安排相联系。',疾厄:'工作推进与行动消耗相联系。',迁移:'职业能力在外部环境中呈现。',交友:'工作能力用于协作与支持他人。',官禄:'留意工作表现的变化和持续性。',田宅:null,福德:'工作企图与竞争心态一并观察。',父母:'专业表达与持续学习相联系。'};
const kinds=['禄','权','科','忌'],palaceNames=Object.keys(readings);
export const FEIXING_CAREER_RULES=Object.freeze(palaceNames.map(to=>Object.freeze({id:`ZHANG-CAREER-POWER-${to}`,from:'官禄',kind:'权',to,
 source:FEIXING_CAREER_SOURCE,locator:to==='官禄'?'事业自化权':`事业权入${to==='命宫'?'命':to}`,
 status:to==='田宅'?'held':'reviewed',reading:readings[to],
 issue:to==='田宅'?'该节标题及编号条目指田宅，导语却写财帛；正文存在不一致，暂不生成此项解释。':''})));

export function readFeixingCareerPower(graph){
 const held=reason=>({status:'held',reason,source:FEIXING_CAREER_SOURCE,rules:FEIXING_CAREER_RULES,coFacts:[]});
 const reference=validateFeixingReference(graph);
 if(reference.status!=='ready')return held(reference.reason);
 const {edges}=reference;
 const edge=edges.find(e=>e.from==='官禄'&&e.kind==='权'),rule=FEIXING_CAREER_RULES.find(r=>r.to===edge.to);
 const rawNatal=reference.natal.rows,natalValid=reference.natal.status==='ready';
 const birthPower=natalValid?rawNatal.find(e=>e.kind==='权'):null;
 const coFacts=[...edges,...(natalValid?rawNatal:[])].filter(e=>e.id!==edge.id&&e.star===edge.star).map(e=>({...e,scope:e.fromBranchIndex===null?'birth':'palace'}));
 return {status:rule.status==='held'?'source-held':'ready',reason:rule.issue,source:FEIXING_CAREER_SOURCE,rules:FEIXING_CAREER_RULES,rule,edge,
  exits:{self:edge.fromBranchIndex===edge.toBranchIndex,opposite:(edge.fromBranchIndex+6)%12===edge.toBranchIndex,external:['迁移','父母'].includes(edge.to)},
  birth:{status:natalValid?'ready':'held',edge:birthPower,matches:natalValid&&birthPower.to==='官禄',reason:natalValid?'':'生年四化资料不足或不一致，暂不套用生年权入事业条件。'},
  coFacts,careerFlights:edges.filter(e=>e.from==='官禄'),basis:graph.basis,
  scope:'仅本命宫干化权的课件条件对照；生年权另列。没有把流年化权代入本命宫干规则。',
  transferBoundary:'本课件不允许化权单独转忌；禄或忌带权的完整条件未在此核齐，当前不生成权的转忌路径。',
  boundary:'以下为该课件的一项传统观察角度，不代表已核定完整作者体系。单条联系不能确认能力、收入、晋升、创业结果或发生年份。'};
}
