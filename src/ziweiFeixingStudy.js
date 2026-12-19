import {validateFeixingReference} from './ziweiFeixingReference.js';
const identity='张世贤网站父母宫四化课件；尚未与梁若瑜出版著作逐页核对。只采用对本人的有限阅读方向，不借当前单人盘代算父母自身命盘。';
export const FEIXING_STUDY_SOURCES=Object.freeze({
 禄:Object.freeze({id:'ZHANG-PARENT-LU-2019',title:'张世贤 · 14-1父母化禄入12宫',url:'https://www.transtar-csft-liang.url.tw/hot_170112.html',date:'2019-07-18',reviewed:'2026-11-29',identity,locator:'正文第一单元父母宫禄各落点、自化及学习/教育段；不采用头部混入的命科摘要'}),
 科:Object.freeze({id:'ZHANG-PARENT-KE-2019',title:'张世贤 · 14-3父母化科入12宫',url:'https://www.transtar-csft-liang.url.tw/hot_170156.html',date:'2019-07-18',reviewed:'2026-11-29',identity,locator:'正文第三单元父母宫科各落点、自化、生年科坐父母及科不能独立转忌段'}),
});
export const STUDY_RELEVANCE_LABELS=Object.freeze({direct:'原文直接涉及学习或考试',context:'原文涉及教育或文化环境',other:'本条主要涉及其他生活领域'});
// A source's discussion of family or money is not promoted to an exam rule.
const rows={
 禄:[['命宫','学习体验与文书往来','direct'],['疾厄','学习兴趣与长辈亲近','direct'],['福德','学习兴趣与内在调适','direct'],['兄弟','长辈、同辈与资源往来','other'],['夫妻','父母与伴侣之间的支持','other'],['子女','教育表达与师长联系','context'],['财帛','长辈给予的资金支持','other'],['迁移','学习与对外表达','direct'],['交友','学习交流与考试竞争','direct'],['官禄','持续读书与学以致用','direct'],['田宅','家庭文化环境与长辈往来','context'],['父母','表达与学习投入的持续性','direct']],
 科:[['命宫','学习条理与表达节奏','direct'],['兄弟','同辈沟通与资金往来','other'],['夫妻','家庭关系的协商方式','other'],['子女','讲理的教育方式','context'],['财帛','按条件安排日常用钱','other'],['疾厄','按步骤学习与日常节奏','direct'],['迁移','对外表达与长辈支持','other'],['交友','学习竞争中的平稳节奏','direct'],['官禄','工作中的持续进修','direct'],['田宅','家庭教育与文化环境','context'],['福德','内在兴趣与精神层面的学习','context'],['父母','表达节奏与长辈相处','other']],
};
export const FEIXING_STUDY_RULES=Object.freeze(Object.fromEntries(Object.entries(rows).map(([kind,list])=>[kind,Object.freeze(list.map(([to,angle,relevance])=>Object.freeze({id:`ZHANG-PARENT-${kind}-${to}`,from:'父母',kind,to,angle,relevance,relevanceLabel:STUDY_RELEVANCE_LABELS[relevance],status:'reviewed',source:FEIXING_STUDY_SOURCES[kind],locator:to==='父母'?`父母宫自化${kind}出`:`父母宫化${kind}入${to==='官禄'?'事业宫':to==='命宫'?to:to+'宫'}`})))])));
export function readFeixingStudy(graph,kind){
 if(!['禄','科'].includes(kind))return {status:'held',reason:'本节只核对父母宫干禄、科的学习关联。',rules:[]};
 const source=FEIXING_STUDY_SOURCES[kind],rules=FEIXING_STUDY_RULES[kind],ref=validateFeixingReference(graph);
 if(ref.status!=='ready')return {status:'held',reason:ref.reason,source,rules};
 const edge=ref.edges.find(e=>e.from==='父母'&&e.kind===kind),rule=rules.find(r=>r.to===edge.to),born=ref.natal.rows.find(e=>e.kind==='科');
 return {status:'ready',source,rules,edge,rule,basis:graph.basis,
  birthKe:kind==='科'?{status:ref.natal.status,edge:born,matches:ref.natal.status==='ready'?born.to==='父母':null,reason:ref.natal.reason}:null,
  exits:{self:edge.self,opposite:(edge.fromBranchIndex+6)%12===edge.toBranchIndex,external:['迁移','父母'].includes(edge.to)},
  transferBoundary:kind==='科'?'化科不能单独转忌；禄或忌带科的完整组合尚未核齐，不生成独立科转忌路径。':'本项只核父母禄的直接条件，一般禄转忌另列来源；不能以单条联系确认考试结果。',
  boundary:'“父母”在此采用课件的学习、表达等宫位入口，不能等同现实父母的意愿或能力。原文直接涉及学习、教育环境和其他领域的条目分别说明；学习态度不代替初试、复试、资格审核或正式录取结果，也不据此评定智力、学历或考试概率。生年与本命宫干、查询年月各有身份，不互相代入。'};
}
