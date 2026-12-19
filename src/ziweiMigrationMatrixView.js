// Presentation of this finding's already reviewed references only. No chart,
// table lookup, borrowed-star calculation or event interpretation is performed.
const scopes=[['origin','本命生年'],['decadal','大限'],['yearly','流年']],kinds=['禄','权','科','忌'];
const sameOrigin=(a,b)=>!!a&&!!b&&['branchIndex','name','ganzhi'].every(k=>a[k]===b[k]);
export function buildZiweiMigrationMatrixView(finding,review){
 const frame=finding?.condition?.frame;
 if(!['origin','decadal','yearly'].includes(frame)||finding.id!=='source:wang:migration:'+frame||finding.coverageKind!=='product-organization'||finding.condition.framework!=='guanyi-source-separated')return null;
 const evidence=(review?.evidence||[]).filter(e=>finding.refs?.includes(e.id));
 const one=id=>{const hits=evidence.filter(e=>e.id===id);return hits.length===1?hits[0]:null;};
 const frameEvidence=one('wang:migration:frame:'+frame),frameFact=frameEvidence?.fact;
 const frameKnown=frameFact?.scope==='wang-migration-current-frame'&&frameFact.frame===frame;
 const groups=[];
 for(const [scope,label] of scopes){
  const absent=finding.checks?.some(c=>c.id===scope+':not-started');
  const present=kinds.some(kind=>['adopted','reference'].some(table=>finding.refs?.includes(`wang:migration:${table}:${scope}:${kind}`)));
  if(!present&&!absent)continue;
  if(absent){groups.push({key:scope,label,status:'not-started',reason:'本层尚未进入，不以童限资料补入大限四化。',rows:[]});continue;}
  const rows=kinds.map(kind=>{
   const values=['adopted','reference'].map(table=>{
    const identity=one(`wang:migration:${table}:${scope}:${kind}`),route=one(`wang:migration:route:${frame}:${table}:${scope}:${kind}`),f=identity?.fact,r=route?.fact;
    const identified=f?.scope==='wang-migration-transformation-identity'&&f.sourceScope===scope&&f.kind===kind&&f.table===table&&f.status==='ready'&&typeof f.star==='string'&&f.star&&f.origin;
    const matched=identified&&r?.scope==='wang-migration-reading-route'&&r.frame===frame&&r.sourceScope===scope&&r.kind===kind&&r.table===table&&r.star===f.star&&sameOrigin(r.origin,f.origin);
    const routes=matched&&Array.isArray(r.routes)?r.routes:[];
    const routeKnown=frameKnown&&frameFact.status==='ready'&&matched&&r.status==='ready'&&['observed','outside'].includes(r.readingState)&&(r.readingState==='outside'?routes.length===0:routes.length>0)&&routes.every(path=>path?.kind==='direct'?['本宫','三合','对宫'].includes(path.relation)&&sameOrigin(path.target,f.origin):path?.kind==='opposite-reference'&&path.target&&sameOrigin(path.reference,f.origin));
    return {table,label:table==='adopted'?'当前采用表':'本篇同干表参照',status:identified?'ready':'held',star:identified?f.star:null,origin:identified?f.origin:null,stem:identified?f.stem:null,ganzhi:identified?f.ganzhi:null,source:identity?.source||null,routeSource:route?.source||null,readingState:routeKnown?r.readingState:'held',routes:routeKnown?routes:[],reason:identified?'进入本组的完整路径仍待核。':'本项承化身份或唯一原位待核；不从另一份表补入。'};
   });
   const known=values.every(v=>v.status==='ready');
   return {kind,values,status:!known?'held':values[0].star===values[1].star?'same':'different'};
  });
  const identities=rows.flatMap(row=>row.values).filter(v=>v.status==='ready');
  groups.push({key:scope,label,ganzhi:[...new Set(identities.map(v=>v.ganzhi).filter(Boolean))].join('／'),status:rows.some(row=>row.status==='held'||row.values.some(v=>v.readingState==='held'))?'held':'ready',rows});
 }
 return {frame,status:frameKnown&&frameFact.status==='not-started'?'not-started':frameKnown&&frameFact.status==='ready'&&groups.length&&groups.every(g=>g.status!=='held')?'ready':'held',reason:frameKnown?frameFact.status==='not-started'?'本观察层尚未进入。':frameFact.status==='ready'?'':finding.text:'本组框架引用待核，已列原位分别保留。',landing:frameKnown?frameFact.landing:null,groups};
}
