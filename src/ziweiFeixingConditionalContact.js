import {reviewFeixingJiContinuation,FEIXING_JI_CONTINUATION_SOURCES} from './ziweiFeixingJiContinuation.js';
import {traceFeixingJi,FEIXING_SOURCES} from './ziweiFeixing.js';
export const FEIXING_CONDITIONAL_CONTACT_SOURCE=Object.freeze({title:'张世贤 · 用不离体的有限位置条件',url:'https://www.transtar-csft-liang.url.tw/hot_234680.html',locator:'正文2017-05-29第五项、技巧1—2及6：入体、冲体、体用实际串连和重叠路段；八项停止条件',identity:'先据《斗数一得》第四篇核初转/再转，再查本节有限位置；此执行顺序为观易的阅读组织，不宣称完整作者回溯、最大化或综合取舍。'});
const boundary='只使用初转、再转条件允许的实际路段核本次体用位置；停止以后的图上后段单列，不参与本节入体、冲体或两路串连核对。同宫/对宫入边须有各自到达前缀，共用运输边不变成新增来源；不沿对宫跳跃、不合并强度、不泛化壬年回溯例，不评分或推出事件应期。这里未见联系不排除完整追忌或其他论事规则。';
const uniqueEdges=xs=>[...new Map(xs.map(e=>[e.id,e])).values()];
function pathView(graph,p){
 const edges=uniqueEdges([p.initial,...p.steps.filter(s=>s.transported).map(s=>s.transport)]),raw=traceFeixingJi(graph,p.index).steps.map(s=>s.edge),active=new Set(edges.map(e=>e.id));
 return {index:p.index,name:p.name,label:p.label,initial:p.initial,edges,rawEdges:raw,unadopted:raw.filter(e=>!active.has(e.id)),stop:p.stop,reason:p.reason,gates:p.steps,
  arrivals:edges.flatMap((e,i)=>e.self?[]:[{edge:e,prefix:edges.slice(0,i+1).map(e=>e.id)}])};
}
function contacts(body,use,bodyIndex){
 const rows=[],add=(type,u,b=null)=>rows.push({id:type+':'+u.edge.id+(b?':'+b.edge.id:''),type,useEntry:u.edge,bodyEntry:b?.edge||null,usePrefix:[...u.prefix],bodyPrefix:b?[...b.prefix]:[],landing:u.edge.toBranchIndex});
 for(const u of use.arrivals){
  if(u.edge.toBranchIndex===bodyIndex)add('enters-body',u);
  if(u.edge.toBranchIndex===(bodyIndex+6)%12)add('opposes-body',u);
  for(const b of body.arrivals){
   if(u.edge.id===b.edge.id||u.prefix.some(id=>b.prefix.includes(id)))continue;
   if(u.edge.toBranchIndex===b.edge.toBranchIndex)add('same-landing',u,b);
   if(u.edge.toBranchIndex===(b.edge.toBranchIndex+6)%12)add('opposite-landings',u,b);
  }
 }
 return [...new Map(rows.map(r=>[r.id,r])).values()];
}
const rawView=p=>({...p,arrivals:p.rawEdges.flatMap((e,i)=>e.self?[]:[{edge:e,prefix:p.rawEdges.slice(0,i+1).map(e=>e.id)}])});
const labels={'enters-body':'实际到达体宫','opposes-body':'实际到达体宫对面','same-landing':'两路在同宫承接','opposite-landings':'两路到达相对两侧'};
export function conditionalContactText(c,adopted=true){
 const title=adopted?labels[c.type]:({'enters-body':'图上可到体宫','opposes-body':'图上可到体宫对面','same-landing':'图上两路同宫位置','opposite-landings':'图上两路相对位置'}[c.type]);
 return `${title}：用宫经${c.useEntry.from}${c.useEntry.star}忌到${c.useEntry.to}（${c.useEntry.toBranch}）${c.bodyEntry?`；体宫路径经${c.bodyEntry.from}${c.bodyEntry.star}忌到${c.bodyEntry.to}（${c.bodyEntry.toBranch}）`:''}。`;
}
export function reviewFeixingConditionalContact(graph,roles){
 const source=FEIXING_CONDITIONAL_CONTACT_SOURCE,sources=[...FEIXING_JI_CONTINUATION_SOURCES,source],r=reviewFeixingJiContinuation(graph,roles),held=reason=>({status:'held',reason,source,sources,rows:[],paths:[],checkedEdges:[],boundary});
 if(r.status==='held')return held(r.reason);
 const paths=r.paths.map(p=>pathView(graph,p)),body=paths.find(p=>p.index===r.body.index),rows=paths.filter(p=>p.index!==r.body.index).map(p=>{
  const matches=contacts(body,p,r.body.index),known=new Set(matches.map(m=>m.id)),unadoptedMatches=contacts(rawView(body),rawView(p),r.body.index).filter(m=>!known.has(m.id));
  const shared=body.edges.filter(e=>p.edges.some(x=>x.id===e.id)),state=matches.length?'met':r.status==='partial'?'held':shared.length?'shared-only':'not-seen';
  return {index:p.index,name:p.name,path:p,matches,unadoptedMatches,sharedEdges:shared,state,reason:matches.length?'在条件允许的实际路段内核到所列体用位置，仍不等于完整合并或事件结论。':r.status==='partial'?'已核路段未列出本节联系，生年参考不足，完整范围待核。':shared.length?'已核路径共用同一物理边；不把共用后段单独当作两路新增相迫。':'在本节条件允许的路段内未列出归体位置；未采用后段不补入，完整追忌仍另核。'};
 });
 const checkedEdges=uniqueEdges([...r.checkedEdges,...paths.flatMap(p=>p.rawEdges)]).sort((a,b)=>a.id.localeCompare(b.id));
 return {status:r.status,source,sources,body:r.body,bodyPath:body,paths,rows,scope:r.scope,checkedEdges,reason:'先查各起点的继续与停止条件，再核实际路段中的体用位置；图上后段另列，不能绕过停止点。',boundary};
}
const contactFact=c=>({id:c.id,type:c.type,useEntryId:c.useEntry.id,bodyEntryId:c.bodyEntry?.id||null,usePrefix:c.usePrefix,bodyPrefix:c.bodyPrefix,landing:c.landing});
export function appendFeixingConditionalContactSynthesis(graph,roles,prefix,label,{evidence,roleScope,push},selectionSource){
 const r=reviewFeixingConditionalContact(graph,roles),source=r.source,id=prefix+':ji-conditional-contact',refs=[],add=(key,text,fact,src,role)=>{if(!evidence.has(key))evidence.set(key,{id:key,text,fact,source:src,roles:[]});const e=evidence.get(key);if(!e.roles.includes(role))e.roles.push(role);roleScope.record(key,role);refs.push(key);};
 if(r.status==='held'){push({id,title:label+'在继续条件下的体用位置',status:'held',source,refs:[],text:r.reason,coverageKind:'method-common',qualification:boundary});return;}
 add(id+':selection',`体宫${r.body.name}；用宫${r.rows.map(p=>p.name).join('、')}。`,{scope:'feixing-conditional-contact-selection',bodyIndex:r.scope.bodyIndex,useIndices:r.scope.useIndices},selectionSource||source,label+'条件路径的体用选宫');
 add(id+':scope',r.reason,{scope:'feixing-conditional-contact-scope',...r.scope},r.sources[0],label+'相关宫位、生年完整性与继续条件范围');
 for(const e of r.checkedEdges)add('feixing:'+e.id,`${e.from}${e.stem}干 → ${e.star}化${e.kind} → ${e.to}（${e.toBranch}）`,{scope:e.from==='生年'?'natal-year-reference':'natal-palace-reference',...e},FEIXING_SOURCES[0],label+'实际关系与未采用图上后段的原位检查');
 for(const p of r.paths)for(const [i,s] of p.gates.entries())add(id+':gate:'+p.index+':'+i,`${p.label}在${s.name}：${s.text}`,{scope:'feixing-conditional-contact-gate',startId:p.initial.id,index:s.index,gate:s.gate,transportId:s.transport.id,transported:s.transported,state:s.state,donors:s.donors.map(d=>({id:d.edge.id,reused:d.reused})),outsideIds:s.outside.map(e=>e.id),usedTransportIds:s.usedTransport.map(e=>e.id)},['self','repeated','reused-donors'].includes(s.state)?r.sources[1]:r.sources[0],label+'每步允许、停止或待核的条件');
 for(const row of r.rows)add(id+':use:'+row.index,row.reason,{scope:'feixing-conditional-contact-result',useIndex:row.index,bodyIndex:r.body.index,state:row.state,activeEdgeIds:row.path.edges.map(e=>e.id),unadoptedEdgeIds:row.path.unadopted.map(e=>e.id),bodyActiveEdgeIds:r.bodyPath.edges.map(e=>e.id),bodyUnadoptedEdgeIds:r.bodyPath.unadopted.map(e=>e.id),matches:row.matches.map(contactFact),unadoptedMatches:row.unadoptedMatches.map(contactFact),sharedEdgeIds:row.sharedEdges.map(e=>e.id)},source,label+'实际归属位置及未采用后段的区别');
 push({id,title:label+'在继续条件下的体用位置',status:r.status==='ready'?'ready':'held',source,coverageKind:'method-common',text:r.reason,refs:[...new Set(refs)],condition:{scope:r.scope,rows:r.rows.map(row=>({index:row.index,state:row.state,activeEdgeIds:row.path.edges.map(e=>e.id),bodyActiveEdgeIds:r.bodyPath.edges.map(e=>e.id),matches:row.matches.map(contactFact),unadoptedMatches:row.unadoptedMatches.map(contactFact)}))},checks:r.rows.flatMap(row=>[{id:'use:'+row.index,text:`用宫${row.name}：${row.reason} 本起点停止原因：${row.path.reason}`},...row.matches.map(c=>({id:'use:'+row.index+':'+c.id,text:conditionalContactText(c)})),...row.unadoptedMatches.map(c=>({id:'unused:'+row.index+':'+c.id,text:'仅在未采用图上后段出现，不参与本节归属：'+conditionalContactText(c,false)}))]),qualification:boundary});
}
