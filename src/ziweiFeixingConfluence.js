import {traceFeixingJi} from './ziweiFeixing.js';
import {validateFeixingReference} from './ziweiFeixingReference.js';
import {analyzeFeixingRoles} from './ziweiFeixingRoles.js';
export const FEIXING_CONFLUENCE_SOURCE={title:'张世贤 · 忌的串连纲要与停止条件',url:'https://www.transtar-csft-liang.url.tw/hot_195757.html',locator:'正文纲要第七、八项；技巧第7项路径重叠不重复',identity:'仅核网页教学的来源身份与自化停止出口，未完成梁若瑜出版体系的回溯、强度或事件取舍。'};
// Provenance audit of the selected direct paths. This is not a strength model
// and does not implement the author's complete chasing/backtracking decisions.
export function inspectFeixingConfluence(graph,roles){
 const held=reason=>({status:'held',reason,origins:[],junctions:[],opposites:[],segments:[],excluded:[]});
 if(graph?.status!=='ready'||!roles?.body||!Array.isArray(roles.rows))return held(roles?.reason||'请先选定有效体宫与用宫。');
 if(roles.status!=='ready')return held('体用路径资料不完整，暂不汇总来源，避免把缺失资料当作无关系。');
 const originMap=new Map(),excluded=[],warnings=[];
 const add=(edge,label)=>{
  if(!originMap.has(edge.id)){
   const t=edge.fromBranchIndex===null?traceFeixingJi(graph,edge.toBranchIndex):traceFeixingJi(graph,edge.fromBranchIndex);
   originMap.set(edge.id,{id:edge.id,edge,labels:[],steps:edge.fromBranchIndex===null?[{edge},...t.steps]:t.steps,status:t.status,stop:t.reason});
  }
  const o=originMap.get(edge.id);if(!o.labels.includes(label))o.labels.push(label);
 };
 const ji=graph.edges.filter(e=>e.kind==='忌');
 add(ji.find(e=>e.fromBranchIndex===roles.body.index),'体宫'+roles.body.name);
 for(const row of roles.rows){
  const edge=ji.find(e=>e.fromBranchIndex===row.index);
  if(row.hasContact)add(edge,'用宫'+row.name);
  else excluded.push({edge,label:'用宫'+row.name,reason:'在已核直接路径内未见体部联系，未纳入本次合流；完整追忌仍需另核。'});
 }
 const baseBranches=new Set([...originMap.values()].flatMap(o=>o.steps.map(s=>s.edge.toBranchIndex)));
 const birthRefs=(graph.natal||[]).filter(e=>e.kind==='忌'),lifeRefs=ji.filter(e=>e.from==='命宫');
 if(birthRefs.length!==1)warnings.push('生年忌来源缺失或重复，本次不自动纳入该来源。');
 if(lifeRefs.length!==1)warnings.push('命宫忌来源缺失或重复，本次不自动纳入该参考身份。');
 for(const edge of [...(birthRefs.length===1?birthRefs:[]),...(lifeRefs.length===1?lifeRefs:[])]){
  if(originMap.has(edge.id)){add(edge,edge.fromBranchIndex===null?'生年忌来源':'命宫忌来源');continue;}
  const t=edge.fromBranchIndex===null?traceFeixingJi(graph,edge.toBranchIndex):traceFeixingJi(graph,edge.fromBranchIndex);
  const visits=[edge.toBranchIndex,...t.steps.map(s=>s.edge.toBranchIndex)];
  const label=edge.fromBranchIndex===null?'生年忌来源':'命宫忌来源';
  if(t.status==='ready'&&visits.some(b=>baseBranches.has(b)||baseBranches.has((b+6)%12)))add(edge,label);
  else excluded.push({edge,label,reason:t.status==='ready'?'本次直接路径未见体部联系，保留为其他来源。':'来源后续路径资料不足，暂不合流。'});
 }
 const origins=[...originMap.values()];
 if(origins.some(o=>o.status!=='ready'))return held('来源后续路径不完整，暂不生成合流结果。');
 const nodes=new Map(),segments=new Map();
 for(const o of origins){
  for(const {edge} of o.steps){
   if(!nodes.has(edge.toBranchIndex))nodes.set(edge.toBranchIndex,{branchIndex:edge.toBranchIndex,name:edge.to,branch:edge.toBranch,originIds:new Set()});
   nodes.get(edge.toBranchIndex).originIds.add(o.id);
   if(!segments.has(edge.id))segments.set(edge.id,{edge,originIds:new Set()});
   segments.get(edge.id).originIds.add(o.id);
  }
 }
 const idsToLabels=ids=>[...ids].map(id=>({id,labels:originMap.get(id).labels}));
 const junctions=[...nodes.values()].filter(n=>n.originIds.size>1).map(n=>({...n,originIds:[...n.originIds],origins:idsToLabels(n.originIds)}));
 const opposites=[];
 for(const n of nodes.values()){
  const q=nodes.get((n.branchIndex+6)%12);if(!q||n.branchIndex>q.branchIndex)continue;
  const shared=[...n.originIds].filter(id=>q.originIds.has(id));
  const independent=[...n.originIds].some(a=>[...q.originIds].some(b=>a!==b));
  opposites.push({left:{name:n.name,branch:n.branch,origins:idsToLabels(n.originIds)},right:{name:q.name,branch:q.branch,origins:idsToLabels(q.originIds)},shared:idsToLabels(shared),independent});
 }
 return {status:warnings.length?'partial':'ready',origins,junctions,opposites,segments:[...segments.values()].map(s=>({...s,originIds:[...s.originIds],origins:idsToLabels(s.originIds)})),excluded,warnings,
  boundary:'这是观易对当前直接路径的来源复查。每个宫干来源及生年来源仅登记一次，转忌路段不自动变成新来源；同一来源到达对宫两侧也不自动视为两个来源。尚未实现完整追忌、回溯及事件取舍，不以来源数量作强弱、吉凶或概率评分。'};
}

// Production entry point. The generic inspector above also supports explicitly
// schematic graph tests; real chart references must pass the full table check.
export function reviewFeixingConfluence(graph,roles){
 const held=reason=>({status:'held',reason,source:FEIXING_CONFLUENCE_SOURCE,origins:[],junctions:[],opposites:[],segments:[],excluded:[],selfExits:[]});
 const ref=validateFeixingReference(graph);
 if(ref.status!=='ready')return held(ref.reason);
 if(roles?.status!=='ready'||!roles.body||!Array.isArray(roles.rows))return held('体用资料不完整，暂不生成来源合流。');
 const safeGraph={...graph,natal:ref.natal.rows};
 // Recompute paths from the selected indices so a previous chart's cached
 // labels/contact flags cannot determine this chart's included origins.
 const fresh=analyzeFeixingRoles(safeGraph,roles.body.index,roles.rows.map(r=>r.index));
 if(fresh.status!=='ready')return held(fresh.reason||'当前体用关系无法完整重算。');
 const base=inspectFeixingConfluence(safeGraph,fresh);
 if(base.status==='held')return held(base.reason);
 const origins=base.origins.filter(o=>!o.edge.self),originMap=new Map(origins.map(o=>[o.id,o]));
 const labels=ids=>[...ids].map(id=>({id,labels:originMap.get(id).labels}));
 const exits=new Map(),nodes=new Map(),segments=new Map();
 for(const o of base.origins)for(const {edge} of o.steps)if(edge.self){
  if(!exits.has(edge.id))exits.set(edge.id,{edge,originIds:new Set(),labels:[]});
  const x=exits.get(edge.id);
  if(originMap.has(o.id))x.originIds.add(o.id);
  if(edge.id===o.id)x.labels.push(...o.labels);
 }
 for(const o of origins)for(const {edge} of o.steps){
  if(!nodes.has(edge.toBranchIndex))nodes.set(edge.toBranchIndex,{branchIndex:edge.toBranchIndex,name:edge.to,branch:edge.toBranch,originIds:new Set()});
  nodes.get(edge.toBranchIndex).originIds.add(o.id);
  if(!segments.has(edge.id))segments.set(edge.id,{edge,originIds:new Set()});
  segments.get(edge.id).originIds.add(o.id);
 }
 const junctions=[...nodes.values()].filter(n=>n.originIds.size>1).map(n=>({...n,originIds:[...n.originIds],origins:labels(n.originIds)})),opposites=[];
 for(const n of nodes.values()){
  const q=nodes.get((n.branchIndex+6)%12);if(!q||n.branchIndex>q.branchIndex)continue;
  opposites.push({left:{name:n.name,branch:n.branch,origins:labels(n.originIds)},right:{name:q.name,branch:q.branch,origins:labels(q.originIds)},shared:labels([...n.originIds].filter(id=>q.originIds.has(id))),independent:[...n.originIds].some(a=>[...q.originIds].some(b=>a!==b))});
 }
 const warnings=base.warnings.filter(w=>!w.startsWith('生年'));
 if(ref.natal.status!=='ready')warnings.push(ref.natal.reason);
 return {...base,status:warnings.length?'partial':'ready',source:FEIXING_CONFLUENCE_SOURCE,origins,junctions,opposites,warnings,
  segments:[...segments.values()].map(s=>({...s,originIds:[...s.originIds],origins:labels(s.originIds)})),
  selfExits:[...exits.values()].map(x=>({...x,labels:[...new Set(x.labels)],originIds:[...x.originIds],origins:labels(x.originIds)})),
  boundary:'当前完整关系已按网页十干表重新校验，体用路径按当前图重算。自化忌只列停止出口，不新增独立汇入来源；转运及重叠路段不重复生成来源。生年资料不足保留待核，不等同于没有生年联系。这仍是直接路径来源复查，完整追忌、回溯和事件取舍未由此完成，不计算强弱、吉凶分数或概率。'};
}
