import {traceFeixingJi,FEIXING_SOURCES} from './ziweiFeixing.js';
export function analyzeFeixingRoles(graph,bodyIndex,useIndices){
 const held=reason=>({status:'held',reason,rows:[],sources:FEIXING_SOURCES});
 if(graph?.status!=='ready')return held(graph?.reason||'请先生成有效飞化关系。');
 const ji=graph.edges.filter(e=>e.kind==='忌');
 const valid=i=>Number.isInteger(i)&&i>=0&&i<12&&ji.filter(e=>e.fromBranchIndex===i).length===1;
 if(!valid(bodyIndex)||!Array.isArray(useIndices)||!useIndices.length||useIndices.some(i=>!valid(i)||i===bodyIndex)||new Set(useIndices).size!==useIndices.length)return held('请选择一座体宫及至少一座不同的用宫，宫位不能重复。');
 const body=ji.find(e=>e.fromBranchIndex===bodyIndex),bodyTrace=traceFeixingJi(graph,bodyIndex);
 const rows=useIndices.map(index=>{
  const start=ji.find(e=>e.fromBranchIndex===index),path=traceFeixingJi(graph,index);
  const into=path.steps.filter(s=>s.edge.toBranchIndex===bodyIndex).map(s=>s.edge);
  const opposite=path.steps.filter(s=>s.edge.toBranchIndex===(bodyIndex+6)%12).map(s=>s.edge);
  const sharedEdges=path.steps.map(s=>s.edge).filter(e=>bodyTrace.steps.some(b=>b.edge.id===e.id));
  const sharedIds=new Set(sharedEdges.map(e=>e.id));
  const meetings=[],opposed=[],seen=new Set();
  for(const u of path.steps)for(const b of bodyTrace.steps){
   // A common suffix is one edge, not two independent incoming sources.
   if(u.edge.id===b.edge.id)continue;
   if(sharedIds.has(u.edge.id)&&sharedIds.has(b.edge.id))continue;
   const same=u.edge.toBranchIndex===b.edge.toBranchIndex;
   const facing=u.edge.toBranchIndex===(b.edge.toBranchIndex+6)%12;
   if(!same&&!facing)continue;
   const key=(same?'same:':'opposite:')+[u.edge.id,b.edge.id].sort().join('|');
   if(seen.has(key))continue;seen.add(key);
   (same?meetings:opposed).push({use:u.edge,body:b.edge});
  }
  const complete=path.status==='ready'&&bodyTrace.status==='ready';
  return {index,name:start.from,branch:start.fromBranch,path,into,opposite,meetings,opposed,sharedEdges,
   status:complete?'ready':'held',hasContact:complete?Boolean(into.length||opposite.length||meetings.length||opposed.length||sharedEdges.length):null};
 });
 return {status:rows.some(r=>r.status==='held')?'partial':'ready',body:{index:bodyIndex,name:body.from,branch:body.fromBranch},bodyTrace,rows,sources:FEIXING_SOURCES,
  boundary:'本节以所选体用分别展开直接转忌路径，核对入体、入体对宫、同宫会入、对宫会入和共用路径。它未执行完整追忌汇合及回溯取舍，不能据未见直接联系排除全部关系；不累加忌数、不评分、不推出成败或时间。'};
}
