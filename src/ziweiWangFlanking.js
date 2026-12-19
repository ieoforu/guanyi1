import {WANG_PAIR_SOURCE,WANG_STAR_PAIRS} from './ziweiWangPairs.js';
import {ZIWEI_BRANCHES,ZIWEI_PALACE_NAMES} from './ziweiBase.js';
const mod=n=>(n%12+12)%12;
export const WANG_FLANKING_SOURCE={...WANG_PAIR_SOURCE,pages:[107,108,120,121],identity:'指定网络重排本第107页定义邻宫，第108页定义相夹；第120—121页的对星名录仅用于观易逐对筛查，不表示原文另列十七种夹宫解释。'};
export function reviewWangFlanking(chart,branchIndex){
 const ps=chart?.palaces,source=WANG_FLANKING_SOURCE,boundary='相夹只核两侧邻宫的本命原位，三合、对宫、同侧两星及借星参照均不改算夹宫。对星名录是本次筛查范围，不是全部可夹星曜，更不代表已核吉凶格局、力量或事件结果。';
 const held=reason=>({status:'held',reason,source,sides:[],rows:[],matches:[],boundary});
 if(!Number.isInteger(branchIndex)||branchIndex<0||branchIndex>11||!Array.isArray(ps)||ps.length!==12||new Set(ps.map(p=>p?.branchIndex)).size!==12||new Set(ps.map(p=>p?.name)).size!==12||ps.some(p=>!p||!Number.isInteger(p.branchIndex)||p.branchIndex<0||p.branchIndex>11||p.branch!==ZIWEI_BRANCHES[p.branchIndex]||!ZIWEI_PALACE_NAMES.includes(p.name)))return held('本命十二宫、宫名或地支不足，暂不定位邻宫。');
 let complete=true;const all=[];
 for(const p of ps)for(const group of ['majorStars','supportStars','adjectiveStars']){
  if(!Array.isArray(p[group])){complete=false;continue;}
  for(const s of p[group]){if(!s||typeof s.name!=='string'||!s.name){complete=false;continue;}all.push({name:s.name,palace:p.name,branch:p.branch,branchIndex:p.branchIndex,group});}
 }
 const anchor=ps.find(p=>p.branchIndex===branchIndex),sides=[-1,1].map(offset=>{const p=ps.find(p=>p.branchIndex===mod(branchIndex+offset));return {offset,label:offset===-1?'地支前一宫':'地支后一宫',name:p.name,branch:p.branch,branchIndex:p.branchIndex,ganzhi:p.ganzhi,stars:all.filter(s=>s.branchIndex===p.branchIndex)};});
 const rows=WANG_STAR_PAIRS.map(pair=>{
  const hits=pair.stars.map(name=>all.filter(s=>s.name===name)),members=hits.flat().map(s=>({...s,offset:mod(s.branchIndex-branchIndex)}));
  if(!complete||hits.some(h=>h.length!==1))return {...pair,status:'held',members,reason:'星曜清单不足或成员原位缺失、重复；保留已知位置，暂不判断成夹或未成夹。'};
  const offsets=members.map(s=>s.offset),matched=offsets.includes(1)&&offsets.includes(11);
  return {...pair,status:matched?'matched':'not-matched',members,reason:matched?'两颗星各居一侧邻宫，符合相夹的位置定义。':offsets.every(o=>o===1||o===11)?'两星同在一侧邻宫，未分居两侧。':'至少一颗星不在两侧邻宫，三合、对宫与本宫位置不作夹宫。'};
 });
 return {status:complete&&rows.every(r=>r.status!=='held')?'ready':'partial',complete,anchor:{name:anchor.name,branch:anchor.branch,branchIndex},sides,rows,matches:rows.filter(r=>r.status==='matched'),source,boundary};
}
