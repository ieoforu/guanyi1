import {validateFeixingReference} from './ziweiFeixingReference.js';
export const FEIXING_MIGRATION_SOURCE=Object.freeze({id:'ZHANG-EXTERIOR-2019',title:'张世贤网站 · 斗数一得5：迁移与父母',url:'https://www.transtar-csft-liang.url.tw/hot_118555.html',date:'2019-07-18',reviewed:'2026-11-29',
 identity:'张世贤网站〈梁若瑜老师的心得〉栏目所载正文；尚未与梁若瑜出版著作逐页核对。',locator:'正文五〈迁移与父母〉，甲化禄、乙化忌各十一项；不采用页面开头混入的斗数一得1摘要'});
// Brief directions only. Star-class qualifications and event assertions in the
// original passage are not implemented by a direct edge lookup.
const angles={
 禄:{命宫:'外部机会与自我展开',兄弟:'外部联系与周转资源',夫妻:'外部交往与伴侣相处',子女:'往来出行与晚辈互动',财帛:'外部机缘与收入来源',疾厄:'出游兴趣与日常体验',交友:'远方联系与人脉往来',官禄:'外部资源与工作开展',田宅:'外部支持与异地居住',福德:'外部环境与内在舒展',父母:'长辈互动与学习交流'},
 忌:{命宫:'对外行动与独自承担',兄弟:'外部资源与周转约束',夫妻:'外部条件与关系顾虑',子女:'出行奔波与晚辈往来',财帛:'对外求财与收入约束',疾厄:'出游意愿与日常安排',交友:'对外交往与人际范围',官禄:'外部工作条件与进展约束',田宅:'异地居住与家庭支持约束',福德:'外部压力与出游意愿',父母:'长辈沟通与学习适应'},
};
const additional='原文另有桃花曜、偏财曜、寿曜及多忌等附加条件；本节未核齐这些分类与组合，不据此补出结果。';
export const FEIXING_MIGRATION_RULES=Object.freeze(Object.fromEntries(Object.entries(angles).map(([kind,rows])=>[kind,Object.freeze(Object.entries(rows).map(([to,angle],i)=>Object.freeze({id:`ZHANG-EXTERIOR-${kind}-${to}`,from:'迁移',kind,to,angle,status:'reviewed',source:FEIXING_MIGRATION_SOURCE,locator:`五〈迁移与父母〉${kind==='禄'?'甲':'乙'}第${i+1}项（${to==='官禄'?'事业':to}）`,additional})))])));
export function readFeixingMigration(graph,kind){
 const source=FEIXING_MIGRATION_SOURCE;
 if(!['禄','忌'].includes(kind))return {status:'held',reason:'本节只核对本命迁移宫干禄、忌。',source,rules:[]};
 const rules=FEIXING_MIGRATION_RULES[kind],ref=validateFeixingReference(graph);
 if(ref.status!=='ready')return {status:'held',reason:ref.reason,source,rules};
 const edge=ref.edges.find(e=>e.from==='迁移'&&e.kind===kind),rule=rules.find(r=>r.to===edge.to);
 return {status:rule?'ready':'partial',reason:rule?'':'原文十一项未单列迁移自化；保留实际飞化位置，不从总括句补作自化规则。',source,rules,rule,edge,natal:ref.natal,basis:graph.basis,
  exits:{self:edge.self,opposite:(edge.fromBranchIndex+6)%12===edge.toBranchIndex,external:['迁移','父母'].includes(edge.to)},additional,
  boundary:'这里只整理本命迁移宫干的直接传统阅读方向，不把迁移宫等同签证、交换、搬迁或定居等具体事件，也不判断财富、健康、智力或他人内心。流年四化、生年四化与本命宫干不是同一来源，未互相代入；因果或强弱断语未转成计算结论。'};
}
