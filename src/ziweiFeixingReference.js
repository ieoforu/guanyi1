import {FEIXING_REFERENCE_TABLE} from './ziweiFeixing.js';
import {ZIWEI_BRANCHES,ZIWEI_PALACE_NAMES} from './ziweiBase.js';
import {reviewFeixingFrame} from './ziweiFeixingFrame.js';
const kinds=['禄','权','科','忌'];
export function validateFeixingReference(graph){
 const held=reason=>({status:'held',reason});
 if(graph?.status!=='ready'||!Array.isArray(graph.edges)||graph.edges.length!==48)return held(graph?.reason||'完整宫干四化关系不足，暂不套用课件条件。');
 const edges=graph.edges,validIndex=n=>Number.isInteger(n)&&n>=0&&n<12,origins=new Map(),locations=new Map();
 for(const e of edges){
  if(!e||typeof e!=='object')return held('宫干四化关系中有空缺，暂缓解释。');
  if(!validIndex(e.fromBranchIndex)||!validIndex(e.toBranchIndex)||!kinds.includes(e.kind)||e.id!==`${e.fromBranchIndex}:${e.kind}`||FEIXING_REFERENCE_TABLE[e.stem]?.[kinds.indexOf(e.kind)]!==e.star||e.fromBranch!==ZIWEI_BRANCHES[e.fromBranchIndex]||e.toBranch!==ZIWEI_BRANCHES[e.toBranchIndex]||e.self!==(e.fromBranchIndex===e.toBranchIndex))return held('宫干四化与网页十干表或地支对应不一致，先复查关系资料。');
  const previous=origins.get(e.fromBranchIndex);
  if(previous&&(previous.name!==e.from||previous.stem!==e.stem))return held('同一宫位的宫名或宫干不一致，暂缓解释。');
  origins.set(e.fromBranchIndex,{name:e.from,stem:e.stem});
 }
 if(origins.size!==12||new Set([...origins.values()].map(p=>p.name)).size!==12||[...origins.values()].some(p=>!ZIWEI_PALACE_NAMES.includes(p.name))||new Set(edges.map(e=>e.id)).size!==48)return held('十二宫名或四化关系缺失、重复，暂缓解释。');
 const frame=reviewFeixingFrame([...origins].map(([branchIndex,p])=>({...p,branchIndex,branch:ZIWEI_BRANCHES[branchIndex]})),graph.yearStem);
 if(frame.status!=='ready')return held(frame.reason);
 for(const e of edges){
  if(origins.get(e.toBranchIndex)?.name!==e.to)return held('化入宫名与地支宫位不对应，暂缓解释。');
  if(locations.has(e.star)&&locations.get(e.star)!==e.toBranchIndex)return held('同一承化星出现不同落宫，暂缓解释。');
  locations.set(e.star,e.toBranchIndex);
 }
 const raw=Array.isArray(graph.natal)?graph.natal:[];
 const valid=frame.year.status==='ready'&&raw.length===4&&raw.every(e=>e&&typeof e==='object')&&new Set(raw.map(e=>e.kind)).size===4&&raw.every(e=>kinds.includes(e.kind)&&e.id===`birth:${e.kind}`&&e.from==='生年'&&e.fromBranchIndex===null&&e.fromBranch===null&&e.self===false&&e.stem===graph.yearStem&&FEIXING_REFERENCE_TABLE[e.stem]?.[kinds.indexOf(e.kind)]===e.star&&locations.get(e.star)===e.toBranchIndex&&origins.get(e.toBranchIndex)?.name===e.to&&e.toBranch===ZIWEI_BRANCHES[e.toBranchIndex]);
 return {status:'ready',edges,origins,locations,frame,yearStem:graph.yearStem,basis:graph.basis,natal:{status:valid?'ready':'held',rows:valid?raw:[],reason:valid?'':'生年四化资料不足或不一致，暂不套用生年条件。'+(frame.year.status==='held'?' '+frame.year.reason:'')}};
}
