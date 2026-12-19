import {validateFeixingReference} from './ziweiFeixingReference.js';
const identity='张世贤网站的梁氏飞星课件；不是梁若瑜出版著作的逐页校勘。';
export const FEIXING_CAREER_KE_JI_SOURCES=Object.freeze({
 科:Object.freeze({id:'ZHANG-CAREER-KE-2019',title:'张世贤 · 11-3事业化科入12宫',url:'https://www.transtar-csft-liang.url.tw/hot_124300.html',date:'2019-07-18',reviewed:'2026-11-29',identity,locator:'正文事业科十二落宫、自化、生年科及不能单独转忌段'}),
 忌:Object.freeze({id:'ZHANG-CAREER-JI-2019',title:'张世贤 · 11-4事业化忌入12宫',url:'https://www.transtar-csft-liang.url.tw/hot_163604.html',date:'2019-07-18',reviewed:'2026-11-29',identity,locator:'正文事业忌十二落宫、自化及生年忌小节；未采用忌数分级'}),
});
const angles={
 科:{命宫:'工作条理与内在平稳',兄弟:'工作节奏与资源积累',夫妻:'工作呈现与关系对待',子女:'工作中的教导与沟通',财帛:'报酬安排与日常记账',疾厄:'工作节奏与日常行动',迁移:'职业呈现与公众口碑',交友:'工作交往与形象呈现',官禄:'工作表达与细致呈现',田宅:'工作与居住安排的细节',福德:'工作兴趣与审美体验',父母:'工作文书与持续学习'},
 忌:{命宫:'工作挂心与责任边界',兄弟:'工作的守成与亲力投入',夫妻:'工作与关系之间的负担安排',子女:'工作与协作、家庭分工',财帛:'工作投入与报酬约束',疾厄:'工作负荷与体力安排',迁移:'对外工作表达与资源条件',交友:'合作职责与利益边界',官禄:'工作的持续性与变化',田宅:'工作与家庭支持负担',福德:'工作兴趣与烦扰',父母:'工作表达与长辈支持'},
};
export const FEIXING_CAREER_KE_JI_RULES=Object.freeze(Object.fromEntries(Object.entries(angles).map(([kind,rows])=>[kind,Object.freeze(Object.entries(rows).map(([to,angle])=>Object.freeze({id:`ZHANG-CAREER-${kind}-${to}`,from:'官禄',kind,to,angle,status:'reviewed',source:FEIXING_CAREER_KE_JI_SOURCES[kind],locator:to==='官禄'?`事业自化${kind}`:`事业化${kind}入${to}`})))])));
export function readFeixingCareerKeJi(graph,kind){
 if(!['科','忌'].includes(kind))return {status:'held',reason:'本节只核对事业宫干科或忌。',rules:[]};
 const source=FEIXING_CAREER_KE_JI_SOURCES[kind],rules=FEIXING_CAREER_KE_JI_RULES[kind],ref=validateFeixingReference(graph);
 if(ref.status!=='ready')return {status:'held',reason:ref.reason,source,rules};
 const edge=ref.edges.find(e=>e.from==='官禄'&&e.kind===kind),born=ref.natal.rows.find(e=>e.kind===kind),valid=ref.natal.status==='ready';
 return {status:'ready',source,rules,edge,rule:rules.find(r=>r.to===edge.to),basis:graph.basis,
  exits:{self:edge.self,opposite:(edge.fromBranchIndex+6)%12===edge.toBranchIndex,external:['迁移','父母'].includes(edge.to)},
  birth:{status:ref.natal.status,edge:born,matches:valid?born.to==='官禄':null,reason:ref.natal.reason,angle:kind==='科'?'工作表现的条理与细致':'工作的责任与投入'},
  transferBoundary:kind==='科'?'化科课件不允许科单独转忌；禄或忌带科的完整条件尚未核齐，不生成独立科转忌路径。':'本节只核对官禄宫干忌的直接联系；完整追忌、汇合取舍和应期仍需另核，不采用忌数分级。',
  boundary:'仅提供本命单项课件的传统观察角度。没有据此指定职业、判断收入或晋升、诊断健康或推断他人内心；未把流年四化代入本命宫干条件。'};
}
