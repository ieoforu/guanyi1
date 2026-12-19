import {validateFeixingReference} from './ziweiFeixingReference.js';
export const FEIXING_LU_SOURCE=Object.freeze({title:'张世贤 · 第5—6节：化禄转忌、追禄、追权',url:'https://www.transtar-csft-liang.url.tw/hot_118673.html',locator:'宫干禄转忌、同星追禄/追权、已坐生年/命/自化禄及停止条件',identity:'张世贤网页教学的有限路径核对，未核定为梁若瑜出版体系全文。'});
const kindOf=e=>e.fromBranchIndex===null?'生年禄':e.self?'自化禄':e.from==='命宫'?'命宫禄':'宫干禄';
export function traceFeixingLu(graph,from,{allowedFrom}={}){
 const base={source:FEIXING_LU_SOURCE,steps:[],origins:[]},reference=validateFeixingReference(graph);
 if(reference.status!=='ready')return {...base,status:'held',reason:reference.reason};
 const names=[...reference.origins.values()].map(p=>p.name);
 if(allowedFrom!==undefined&&(!Array.isArray(allowedFrom)||!allowedFrom.length||new Set(allowedFrom).size!==allowedFrom.length||allowedFrom.some(n=>!names.includes(n))||(from!=='生年'&&!allowedFrom.includes(from))))return {...base,status:'held',reason:'论禄选宫范围无效或遗漏起点，暂不展开范围内路径。'};
 const allowed=e=>!allowedFrom||e.from==='生年'||allowedFrom.includes(e.from);
 const initial=(from==='生年'?reference.natal.rows:reference.edges.filter(e=>e.from===from)).find(e=>e.kind==='禄');
 if(!initial)return {...base,status:'held',reason:from==='生年'?reference.natal.reason||'生年禄未提供。':'请选择存在的本命宫位作为化禄起点。'};
 const natalReady=reference.natal.status==='ready',allLus=[...reference.edges,...reference.natal.rows].filter(e=>e.kind==='禄'),lus=allLus.filter(allowed),allPowers=reference.edges.filter(e=>e.kind==='权'),powers=allPowers.filter(allowed);
 const matching=(rows,e)=>rows.filter(r=>r.star===e.star&&r.toBranchIndex===e.toBranchIndex);
 const origins=new Map([[initial.id,initial]]),seen=new Set(),steps=[];
 const finish=(stop,reason)=>({source:FEIXING_LU_SOURCE,initial,initialPowers:matching(powers,initial),initialOutsidePowers:matching(allPowers.filter(e=>!allowed(e)),initial),scope:allowedFrom?[...allowedFrom]:null,steps,origins:[...origins.values()],stop,
  status:natalReady?'ready':'partial',reason,natalReason:natalReady?'':reference.natal.reason,
  boundary:'忌边在本路径中只作禄的运输关系，不新增忌来源或吉凶结论。同星权仅列宫干来源，并且须有禄才列作追权观察。体用取舍、搭桥宫、回溯汇合和事件应期未由此完成。'});
 let current=initial.toBranchIndex;
 while(steps.length<=12){
  const edge=reference.edges.find(e=>e.kind==='忌'&&e.fromBranchIndex===current);
  if(seen.has(edge.id))return finish('repeated','回到已经核对的转运关系，停止重复展开。');
  seen.add(edge.id);
  const donors=matching(lus,edge).map(e=>({edge:e,kind:kindOf(e),reused:origins.has(e.id)}));
  const fresh=donors.filter(d=>!d.reused);for(const d of fresh)origins.set(d.edge.id,d.edge);
  const hasLu=donors.length>0;
  const outsideLu=matching(allLus.filter(e=>!allowed(e)),edge);
  steps.push({edge,role:'lu-transport',donors,powers:hasLu?matching(powers,edge):[],outsideLu,outsidePowers:matching(allPowers.filter(e=>!allowed(e)),edge),
   excludedLu:lus.filter(e=>e.toBranchIndex===edge.toBranchIndex&&e.star!==edge.star),exits:{self:edge.self,opposite:(edge.fromBranchIndex+6)%12===edge.toBranchIndex}});
  if(edge.self)return finish('self','列出本步同曜禄来源及自化忌出口后停止，不循环复制。');
  if(!hasLu)return finish(!natalReady?'missing-natal':outsideLu.length?'outside-scope':'no-donor',!natalReady?'本落点未见范围内宫干同曜禄，生年资料不足，完整后续暂缓。':outsideLu.length?'同曜禄仅来自本次选宫范围外；列出该事实，但不借它延长本范围路径。':'本落点未见同曜禄来会，停止这条路径。');
  if(!fresh.length)return finish('reused-donors','本落点的同曜禄来源均已查看，停止重复追禄。');
  current=edge.toBranchIndex;
 }
 return finish('bounded','已核对十二宫的转运关系，停止重复展开。');
}
