import {validateFeixingReference} from './ziweiFeixingReference.js';
import {traceFeixingLu} from './ziweiFeixingLu.js';
export const FEIXING_CAREER_LU_SOURCE=Object.freeze({id:'ZHANG-CAREER-LU-2019',title:'张世贤 · 11-1事业化禄入12宫',url:'https://www.transtar-csft-liang.url.tw/hot_162461.html',date:'2019-07-18',reviewed:'2026-11-28',identity:'张世贤网站的梁氏飞星课件；不是梁若瑜出版著作的逐页校勘。',locator:'正文生年禄、事业禄的十二个落宫及自化小节'});
// Brief reading directions, not the article's profession, income or event claims.
const angles={命宫:'工作与自身感受',兄弟:'工作与同辈、资源',夫妻:'工作与关系、对外表达',子女:'工作与教养、协作',财帛:'工作与报酬安排',疾厄:'工作与日常行动',迁移:'工作与外部往来',交友:'工作与人际支持',官禄:'工作表现的持续与变化',田宅:'工作与家庭生活',福德:'工作与兴趣、满足感',父母:'工作与长辈、学习及表达'};
export const FEIXING_CAREER_LU_RULES=Object.freeze(Object.entries(angles).map(([to,angle])=>Object.freeze({id:`ZHANG-CAREER-LU-${to}`,from:'官禄',kind:'禄',to,angle,source:FEIXING_CAREER_LU_SOURCE,locator:to==='官禄'?'事业宫自化禄':`事业宫化禄入${to}宫`.replace('命宫宫','命宫')})));
export function readFeixingCareerLu(graph){
 const base={source:FEIXING_CAREER_LU_SOURCE,rules:FEIXING_CAREER_LU_RULES},ref=validateFeixingReference(graph);
 if(ref.status!=='ready')return {...base,status:'held',reason:ref.reason};
 const edge=ref.edges.find(e=>e.from==='官禄'&&e.kind==='禄'),born=ref.natal.rows.find(e=>e.kind==='禄');
 return {...base,status:'ready',edge,rule:FEIXING_CAREER_LU_RULES.find(r=>r.to===edge.to),
  exits:{self:edge.self,opposite:(edge.fromBranchIndex+6)%12===edge.toBranchIndex,external:['迁移','父母'].includes(edge.to)},
  birth:{status:ref.natal.status,edge:born,matches:Boolean(born&&born.to==='官禄'),reason:ref.natal.reason},
  trace:traceFeixingLu(graph,'官禄'),basis:graph.basis,
  boundary:'仅核对本命官禄宫干禄的一项联系及有限转运。没有据此指定职业、确认收入或晋升、推断他人关系，也没有完成事件与年月应期判断。'};
}
