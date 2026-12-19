import {validateFeixingReference} from './ziweiFeixingReference.js';
const identity='张世贤网站田宅宫四化课件；不是梁若瑜出版著作的逐页校勘。田宅在此包括家庭、居住与资产等传统入口，不限于买房。';
export const FEIXING_HOME_SOURCES=Object.freeze({
 禄:Object.freeze({id:'ZHANG-HOME-LU-2019',title:'张世贤 · 08-1田宅化禄入12宫',url:'https://www.transtar-csft-liang.url.tw/hot_149963.html',date:'2019-07-18',reviewed:'2026-11-29',identity,locator:'正文第一单元田宅禄十二落宫与自化；入交友项后半源宫混写，暂缓该条释象'}),
 科:Object.freeze({id:'ZHANG-HOME-KE-2019',title:'张世贤 · 08-3田宅化科入12宫',url:'https://www.transtar-csft-liang.url.tw/hot_119122.html',date:'2019-07-18',reviewed:'2026-11-29',identity,locator:'正文田宅科十二落宫、自化及家庭、财产、居住三方面；科不能独立转忌段'}),
});
const angles={
 禄:{命宫:'家庭支持与居住满足',兄弟:'家庭资源与同辈往来',夫妻:'共同居住与伴侣安排',子女:'家庭支持与居住变动',财帛:'家庭资源与日常开支',疾厄:'居住舒适与日常生活',迁移:'居住变动与对外往来',交友:null,官禄:'家庭支持与工作空间',田宅:'家庭事务的经营与持续投入',福德:'家庭体验与内在安顿',父母:'长辈居住与家庭文书往来'},
 科:{命宫:'家庭文化与简朴生活',兄弟:'家庭开支的计划与条理',夫妻:'共同生活中的协商',子女:'家庭文化与教育方式',财帛:'日常用度与记录条理',疾厄:'生活环境的安静与舒适',迁移:'家庭对外呈现与居住氛围',交友:'邻里之间的礼貌往来',官禄:'家庭支持与工作文书条理',田宅:'家庭文化与生活方式的呈现',福德:'居住氛围与精神寄托',父母:'居住文化与对外呈现'},
};
const conflict='原文此项标题及前段为田宅化禄入交友，后段改写为兄弟宫禄出，源宫不一致；保留实际落点，暂缓该条释象，不自行订正原文。';
export const FEIXING_HOME_RULES=Object.freeze(Object.fromEntries(Object.entries(angles).map(([kind,list])=>[kind,Object.freeze(Object.entries(list).map(([to,angle])=>Object.freeze({id:`ZHANG-HOME-${kind}-${to}`,from:'田宅',kind,to,angle,status:angle?'reviewed':'pending',reason:angle?'':conflict,source:FEIXING_HOME_SOURCES[kind],locator:to==='田宅'?`田宅自化${kind}出`:`田宅化${kind}入${to==='命宫'?'命宫':to==='官禄'?'事业宫':to+'宫'}`})))])));
export function readFeixingHome(graph,kind){
 if(!['禄','科'].includes(kind))return {status:'held',reason:'本节只核对本命田宅宫干禄、科。',rules:[]};
 const source=FEIXING_HOME_SOURCES[kind],rules=FEIXING_HOME_RULES[kind],ref=validateFeixingReference(graph);
 if(ref.status!=='ready')return {status:'held',reason:ref.reason,source,rules};
 const edge=ref.edges.find(e=>e.from==='田宅'&&e.kind===kind),rule=rules.find(r=>r.to===edge.to);
 return {status:rule.status==='reviewed'?'ready':'partial',reason:rule.reason,source,rules,edge,rule,natal:ref.natal,basis:graph.basis,
  exits:{self:edge.self,opposite:(edge.fromBranchIndex+6)%12===edge.toBranchIndex,external:['迁移','父母'].includes(edge.to)},
  transferBoundary:kind==='科'?'化科不能独立转忌；禄或忌带科的完整组合未核齐，不生成科的独立转运路径。':'一般禄转忌另列出处。偏财星、禄权相会或他宫忌入等附加条件未在本条执行，也不累加忌数。',
  boundary:'本项仅核对本命田宅宫干的单条传统方向，不代表现实家境、产权、房价、贷款审批或投资收益；签约、贷款、登记、交付与入住需各自定义，位置联系不能替代完成事实。生年、其他宫干与查询年月各有身份，不互相代入。'};
}
