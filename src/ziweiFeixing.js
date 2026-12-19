import {reviewFeixingFrame} from './ziweiFeixingFrame.js';
export const FEIXING_SOURCES=[
 {title:'张世贤 · 独门心法班02：名词解释',url:'https://www.transtar-csft-liang.url.tw/hot_117577.html',locator:'天干四化口诀；名词解释第3—7、28—31项',identity:'张世贤网站的梁氏飞星教学网页；不是梁若瑜本人出版著作的逐页校勘。'},
 {title:'张世贤 · 转忌与追忌串连示例',url:'https://www.transtar-csft-liang.url.tw/hot_195757.html',locator:'凶化逻辑串连纲要第七、八项；路径重叠与停止条件',identity:'网页教学实例；具体体用、追忌合并及事件判断另需完整审核。'},
];
// Independently entered from the cited teaching table, not from the active
// chart's configurable table. A reference calculation does not certify a school.
export const FEIXING_REFERENCE_TABLE=Object.freeze(Object.fromEntries(Object.entries({
 甲:['廉贞','破军','武曲','太阳'],乙:['天机','天梁','紫微','太阴'],丙:['天同','天机','文昌','廉贞'],丁:['太阴','天同','天机','巨门'],
 戊:['贪狼','太阴','右弼','天机'],己:['武曲','贪狼','天梁','文曲'],庚:['太阳','武曲','太阴','天同'],辛:['巨门','太阳','文曲','文昌'],
 壬:['天梁','紫微','左辅','武曲'],癸:['破军','巨门','太阴','贪狼'],
}).map(([s,stars])=>[s,Object.freeze(stars)])));
const kinds=['禄','权','科','忌'];
const required=[...new Set(Object.values(FEIXING_REFERENCE_TABLE).flat())];
export function buildFeixingGraph(candidate){
 const ps=candidate?.chart?.palaces,held=reason=>({status:'held',reason,edges:[],sources:FEIXING_SOURCES});
 if(!Array.isArray(ps)||ps.length!==12||ps.some(p=>!p||!Number.isInteger(p.branchIndex)||p.branchIndex<0||p.branchIndex>11||!FEIXING_REFERENCE_TABLE[p.heavenlyStem]||!Array.isArray(p.majorStars)||!Array.isArray(p.supportStars))||new Set(ps.map(p=>p.branchIndex)).size!==12)return held('十二宫、宫干或星曜资料不足，暂不生成路径。');
 const yearStem=candidate.chart.rawDates?.chineseDate?.yearly?.[0],frame=reviewFeixingFrame(ps.map(p=>({name:p.name,branch:p.branch,branchIndex:p.branchIndex,stem:p.heavenlyStem})),yearStem);
 if(frame.status!=='ready')return {...held(frame.reason),frame};
 const all=ps.flatMap(p=>[...p.majorStars,...p.supportStars].map(s=>({name:s.name,palace:p})));
 if(required.some(name=>all.filter(s=>s.name===name).length!==1))return held('四化涉及的星曜存在缺失或重复，暂不补猜飞化落点。');
 const project=(p,star,kind,stem)=>{
  const target=all.find(s=>s.name===star).palace;
  return {id:`${p?.branchIndex??'birth'}:${kind}`,kind,star,stem,from:p?.name||'生年',fromBranch:p?.branch||null,fromBranchIndex:p?.branchIndex??null,
   to:target.name,toBranch:target.branch,toBranchIndex:target.branchIndex,self:p?.branchIndex===target.branchIndex};
 };
 const edges=ps.flatMap(p=>FEIXING_REFERENCE_TABLE[p.heavenlyStem].map((star,i)=>project(p,star,kinds[i],p.heavenlyStem)));
 const natal=frame.year.status==='ready'?FEIXING_REFERENCE_TABLE[yearStem].map((star,i)=>project(null,star,kinds[i],yearStem)):[];
 const differences=ps.flatMap(p=>FEIXING_REFERENCE_TABLE[p.heavenlyStem].flatMap((star,i)=>candidate.options?.config?.mutagens?.[p.heavenlyStem]?.[i]===star?[]:[{palace:p.name,stem:p.heavenlyStem,kind:kinds[i],reference:star,current:candidate.options?.config?.mutagens?.[p.heavenlyStem]?.[i]||'未提供'}]));
 return {status:'ready',edges,natal,yearStem,frame,sources:FEIXING_SOURCES,differences,
  basis:'沿用当前候选的本命宫位与星曜位置，另按张世贤网页十干表计算四化；未验证梁氏完整安星与运限口径。',
  boundary:'本节只核对直接飞化与连续转忌路径。会入来源分别列出，未将它们自动合并成完整追忌结构，也未计算忌数、吉凶或事件结果。'};
}
export function traceFeixingJi(graph,branchIndex){
 if(graph?.status!=='ready'||!Number.isInteger(branchIndex)||branchIndex<0||branchIndex>11)return {status:'held',reason:graph?.reason||'请选择有效的起始宫位。',steps:[]};
 const seen=new Set(),steps=[];let current=branchIndex;
 while(steps.length<12){
  const hits=graph.edges.filter(e=>e.kind==='忌'&&e.fromBranchIndex===current);
  if(hits.length!==1)return {status:'held',reason:'该宫的化忌去向缺失或重复，路径停止。',steps};
  const edge=hits[0];
  if(seen.has(edge.id))return {status:'ready',stop:'repeated',reason:'路径回到已经查看的宫干化忌，停止重复展开。',steps};
  seen.add(edge.id);
  const incoming=graph.edges.filter(e=>e.kind==='忌'&&e.toBranchIndex===edge.toBranchIndex&&e.id!==edge.id);
  const natal=graph.natal.filter(e=>e.kind==='忌'&&e.toBranchIndex===edge.toBranchIndex);
  const life=graph.edges.filter(e=>e.kind==='忌'&&e.from==='命宫'&&e.toBranchIndex===edge.toBranchIndex&&e.id!==edge.id);
  steps.push({edge,incoming,natal,life,opposite:graph.edges.filter(e=>e.kind==='忌'&&e.toBranchIndex===(edge.toBranchIndex+6)%12)});
  if(edge.self)return {status:'ready',stop:'self',reason:'遇本宫自化忌，列出本步后停止；不循环复制这一关系。',steps};
  current=edge.toBranchIndex;
 }
 return {status:'ready',stop:'bounded',reason:'已检查十二宫，停止重复展开。',steps};
}
