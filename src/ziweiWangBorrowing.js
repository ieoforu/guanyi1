import {WANG_TIMING_SOURCE} from './ziweiWangTiming.js';
const mod=n=>(n%12+12)%12;
export const WANG_BORROWING_SOURCE={...WANG_TIMING_SOURCE,pages:[116,117,118],identity:'指定网络重排本 PDF 第116—118页：空宫参照对宫的完整星系，三方四正范围中的空宫也逐宫检查。'};
export function reviewWangBorrowing(chart,branchIndex){
 return reviewWangBorrowingPositions(chart,branchIndex,WANG_BORROWING_SOURCE);
}
// Geometry can be reused after a source's borrowing rule is checked separately.
// Its caller must provide that source; this does not identify two editions.
export function reviewWangBorrowingPositions(chart,branchIndex,source){
 const ps=chart?.palaces,held=reason=>({status:'held',reason,source,rows:[],evidence:[]});
 if(!Number.isInteger(branchIndex)||branchIndex<0||branchIndex>11||!Array.isArray(ps)||ps.length!==12||new Set(ps.map(p=>p?.branchIndex)).size!==12||ps.some(p=>!p||!Number.isInteger(p.branchIndex)||p.branchIndex<0||p.branchIndex>11||!Array.isArray(p.majorStars)||!Array.isArray(p.supportStars)||!Array.isArray(p.adjectiveStars)||[...p.majorStars,...p.supportStars,...p.adjectiveStars].some(s=>!s||typeof s.name!=='string'||!s.name)))return held('宫位或已排星曜资料不完整，暂不生成空宫参照。');
 const members=p=>[['main',p.majorStars],['support',p.supportStars],['other',p.adjectiveStars]].flatMap(([group,ss])=>ss.map(s=>({name:s.name,group,brightness:s.brightness||null,mutagen:s.mutagen||null,sourceBranch:p.branch,sourceBranchIndex:p.branchIndex,sourcePalace:p.name})));
 const rows=[0,4,8,6].map((offset,i)=>{
  const target=ps.find(p=>p.branchIndex===mod(branchIndex+offset)),opposite=ps.find(p=>p.branchIndex===mod(target.branchIndex+6));
  const empty=target.majorStars.length===0,available=opposite.majorStars.length>0;
  return {relation:['本宫','三合','三合','对宫'][i],target:{name:target.name,branch:target.branch,branchIndex:target.branchIndex,ganzhi:target.ganzhi},empty,
   own:members(target),reference:empty?{name:opposite.name,branch:opposite.branch,branchIndex:opposite.branchIndex,ganzhi:opposite.ganzhi}:null,
   borrowed:empty&&available?members(opposite):[],status:empty&&!available?'held':'ready'};
 });
 // The same original star can be reached both directly and by reference.
 // Merge evidence by its physical position, retaining every observation route.
 const evidence=new Map();
 for(const row of rows)for(const [route,ss] of [['own',row.own],['opposite-reference',row.borrowed]])for(const s of ss){
  const key=s.sourceBranchIndex+':'+s.group+':'+s.name;
  if(!evidence.has(key))evidence.set(key,{...s,routes:[]});
  evidence.get(key).routes.push({kind:route,targetPalace:row.target.name,targetBranch:row.target.branch});
 }
 return {status:'ready',rows,evidence:[...evidence.values()],source,
  boundary:'这里只列本命已排星曜及参照路径；星曜不移动、不复制到原盘，不据参照次数增加强弱或评分。本命四化随原星显示，未把运限四化混入。软件的星曜清单也不等同于原书完整安星范围。'};
}
