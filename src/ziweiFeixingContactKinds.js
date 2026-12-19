import {validateFeixingReference} from './ziweiFeixingReference.js';
import {analyzeFeixingRoles} from './ziweiFeixingRoles.js';
import {reviewFeixingConfluence} from './ziweiFeixingConfluence.js';
import {traceFeixingJi} from './ziweiFeixing.js';
export const FEIXING_CONTACT_SOURCE=Object.freeze({title:'张世贤 · 忌的串连：四类位置条件',url:'https://www.transtar-csft-liang.url.tw/hot_195757.html',locator:'正文纲要四1—4、七八；技巧5—10，特别是直接对宫与起点坐忌的区别',identity:'核对该网页的有限串连位置条件；未执行完整追忌、回溯最大化、忌数强弱或事件取舍。'});
export const FEIXING_SELF_EXIT_SOURCE=Object.freeze({title:'张世贤 · 凶化串连逻辑纲要',url:'https://www.transtar-csft-liang.url.tw/hot_234680.html',locator:'正文2017-05-29：第四项模式2、第七项1及第八项3；到达自化忌出口，列明后停止',identity:'网页转载日期2019-07-18；按正文补充自化出口位置模式，不采用页头另一篇名词解释摘要，也不核为梁若瑜出版著作全文。'});
export const FEIXING_OPPOSITE_SOURCE=Object.freeze({title:'张世贤 · 对宫坐忌与起始边的区别',url:'https://www.transtar-csft-liang.url.tw/hot_234680.html',locator:'正文2017-05-29：第四项3、第七项2、技巧5、8—9；两侧实际坐忌与单独直入对宫分开',identity:'网页转载日期2019-07-18；仅核当前直接路径两侧的原始来源及入边，不合并计算忌数，也不据此选择后续回溯路线。'});
const specs=[
 {id:'same-palace',title:'不同来源同宫承接',locator:'纲要四1：同宫相迫，非必同星曜'},
 {id:'opposite-sides',title:'对宫两侧各有到达记录',locator:'2017-05-29纲要四3、七2、技巧5及8—9：逐来源保留两侧已有到达，不把起始出发宫当作坐忌',source:FEIXING_OPPOSITE_SOURCE},
 {id:'use-opposes-body',title:'用宫路径到达体宫对面',locator:'纲要四3：用宫化忌或转忌冲体宫'},
 {id:'body-self-exit',title:'冲体同时见体宫自化忌出口',locator:'纲要四4、七1：体自化忌为出口，不新增来源'},
 {id:'arrival-self-exit',title:'路径到达同宫自化忌出口',locator:'2017-05-29纲要四2、七1、八3：到达宫自化，列出口后停止',source:FEIXING_SELF_EXIT_SOURCE},
];
const uniqueEdges=edges=>[...new Map(edges.filter(Boolean).map(e=>[e.id,e])).values()];
const unique=values=>[...new Set(values)];
const uniquePairs=pairs=>[...new Map(pairs.map(p=>{const sorted=[...p].sort();return [JSON.stringify(sorted),sorted];})).values()];
const branchPair=(a,b)=>[a,b].sort((x,y)=>x-y).join(':');
export function feixingContactMatchChecks(match,origins){
 const checks=[{id:match.id,text:match.text}],c=match.condition;
 if(!c.originArrivals)return checks;
 const label=id=>origins.find(o=>o.id===id)?.labels.join('／')||id;
 const route=id=>{const e=match.edges.find(e=>e.id===id);return `${e.from}${e.stem}干${e.star}忌→${e.to}（${e.toBranch}）`;};
 for(const r of c.originArrivals){const parts=['left','right'].map((key,i)=>`${c.sides[i].name}侧：${r[key].length?r[key].map(a=>a.prefix.map(route).join('；')).join('／'):'本来源未到达此侧'}`);checks.push({id:match.id+':origin:'+r.originId,text:`${label(r.originId)}；${parts.join('。')}。${r.left.length&&r.right.length?'同一原始来源先后到达两侧，身份只保留一份。':''}`});}
 for(const [a,b] of c.independentPairs)checks.push({id:match.id+':pair:'+a+':'+b,text:`尚未共用路段的两侧入边：「${label(a)}」与「${label(b)}」；只核本次到达前缀，不表示整体路径永不合流。`});
 if(c.sharedEdgeIds.length)checks.push({id:match.id+':shared',text:'两侧到达前缀共用的实际边：'+c.sharedEdgeIds.map(route).join('；')+'；同一物理边不登记为新增来源。'});
 return checks;
}
export function reviewFeixingContactKinds(graph,roles){
 const source=FEIXING_CONTACT_SOURCE,held=reason=>({status:'held',reason,source,kinds:[],origins:[],initialOpposites:[]}),ref=validateFeixingReference(graph);
 if(ref.status!=='ready')return held(ref.reason);
 if(roles?.status!=='ready'||!roles.body||!Array.isArray(roles.rows))return held('体用选择或路径资料不完整，暂缓串连位置条件。');
 const safe={...graph,natal:ref.natal.rows},fresh=analyzeFeixingRoles(safe,roles.body.index,roles.rows.map(r=>r.index));
 if(fresh.status!=='ready')return held(fresh.reason||'无法按当前图重新核对体用。');
 const audit=reviewFeixingConfluence(graph,fresh);
 if(audit.status==='held')return held(audit.reason);
 const origins=audit.origins,originMap=new Map(origins.map(o=>[o.id,o])),nodes=new Map();
 const edgeById=new Map([...ref.edges,...ref.natal.rows].map(e=>[e.id,e]));
 for(const o of origins)for(const [i,s] of o.steps.entries()){
  const e=s.edge;if(e.self)continue;
  if(!nodes.has(e.toBranchIndex))nodes.set(e.toBranchIndex,{index:e.toBranchIndex,name:e.to,branch:e.toBranch,arrivals:[]});
  nodes.get(e.toBranchIndex).arrivals.push({originId:o.id,edge:e,prefix:o.steps.slice(0,i+1).map(s=>s.edge.id)});
 }
 const independent=(a,b)=>a.originId!==b.originId&&a.edge.id!==b.edge.id&&!a.prefix.some(id=>b.prefix.includes(id));
 const make=(id,text,edges,originIds,condition={})=>({id,text,edges:uniqueEdges(edges),originIds:unique(originIds),condition});
 const same=[];
 for(const n of nodes.values()){
  const pairs=[];
  for(let i=0;i<n.arrivals.length;i++)for(let j=i+1;j<n.arrivals.length;j++)if(independent(n.arrivals[i],n.arrivals[j]))pairs.push([n.arrivals[i],n.arrivals[j]]);
  if(!pairs.length)continue;
  const arrivals=pairs.flat(),ids=unique(arrivals.map(a=>a.originId));
  same.push(make(`same:${n.index}`,`${n.name}（${n.branch}）有不同来源经不同入边承接；同星与异星均按各自原位保留。`,arrivals.flatMap(a=>a.prefix.map(id=>edgeById.get(id))),ids,{branchIndex:n.index,entryIds:unique(arrivals.map(a=>a.edge.id)),pairs:uniquePairs(pairs.map(([a,b])=>[a.originId,b.originId]))}));
 }
 const opposite=[];
 for(const left of nodes.values()){
  const right=nodes.get((left.index+6)%12);if(!right||left.index>right.index)continue;
  const distinct=left.arrivals.flatMap(a=>right.arrivals.filter(b=>independent(a,b)).map(b=>[a.originId,b.originId]));
  const ids=unique([...left.arrivals,...right.arrivals].map(a=>a.originId)),shared=unique(left.arrivals.map(a=>a.originId)).filter(id=>right.arrivals.some(a=>a.originId===id));
  const pack=a=>({entryId:a.edge.id,prefix:[...a.prefix]}),sideRows=ids.slice().sort().map(originId=>({originId,left:left.arrivals.filter(a=>a.originId===originId).map(pack),right:right.arrivals.filter(a=>a.originId===originId).map(pack)}));
  const leftPaths=new Set(left.arrivals.flatMap(a=>a.prefix)),rightPaths=new Set(right.arrivals.flatMap(a=>a.prefix));
  opposite.push(make(`opposite:${branchPair(left.index,right.index)}`,`${left.name}（${left.branch}）与${right.name}（${right.branch}）两侧均有实际到达记录。${distinct.length?'可见尚未共路的不同来源到达两侧。':'这些到达不构成两路新增独立来源；保留共有来源的先后转运。'}`,[...left.arrivals,...right.arrivals].flatMap(a=>a.prefix.map(id=>edgeById.get(id))),ids,{left:left.index,right:right.index,sharedOriginIds:shared,independentPairs:uniquePairs(distinct),leftEntryIds:unique(left.arrivals.map(a=>a.edge.id)),rightEntryIds:unique(right.arrivals.map(a=>a.edge.id)),sides:[{index:left.index,name:left.name,branch:left.branch},{index:right.index,name:right.name,branch:right.branch}],originArrivals:sideRows,sharedEdgeIds:[...leftPaths].filter(id=>rightPaths.has(id)).sort()}));
 }
 const bodyEdge=ref.edges.find(e=>e.kind==='忌'&&e.fromBranchIndex===fresh.body.index),opposes=[],withSelf=[];
 for(const row of fresh.rows){
  const origin=ref.edges.find(e=>e.kind==='忌'&&e.fromBranchIndex===row.index);
  if(origin.self||!originMap.has(origin.id))continue;
  for(const [i,s] of row.path.steps.entries())if(!s.edge.self&&s.edge.toBranchIndex===(fresh.body.index+6)%12){
   const edges=row.path.steps.slice(0,i+1).map(s=>s.edge),condition={bodyIndex:fresh.body.index,useIndex:row.index,landing:s.edge.toBranchIndex,entryId:s.edge.id};
   const arrival=`${row.name}路径第${i+1}步：${s.edge.from}经${s.edge.star}化忌到${s.edge.to}（${s.edge.toBranch}）`;
   opposes.push(make(`use:${row.index}:${s.edge.id}`,`${arrival}，处于体宫${fresh.body.name}对面。`,edges,[origin.id],condition));
   if(bodyEdge.self)withSelf.push(make(`self:${row.index}:${s.edge.id}`,`${arrival}，同时体宫${fresh.body.name}有自化忌出口；出口只列位置，不增加一个来源。`,[...edges,bodyEdge],[origin.id],{...condition,selfExitId:bodyEdge.id}));
  }
 }
 const initialOpposites=[];
 for(const o of origins){
  const e=o.edge;if(e.fromBranchIndex===null||e.self||e.toBranchIndex!==(e.fromBranchIndex+6)%12)continue;
  // The departure palace is not automatically a seated-Ji location. Only
  // explicit starting/birth/life entries establish this limited start check.
  const seats=uniqueEdges([...origins.filter(other=>other.id!==o.id).map(o=>o.edge),...ref.natal.rows.filter(e=>e.kind==='忌'),...ref.edges.filter(e=>e.from==='命宫'&&e.kind==='忌'&&!e.self)]).filter(s=>s.toBranchIndex===e.fromBranchIndex);
  initialOpposites.push({edge:e,seats,state:seats.length?'seated':ref.natal.status==='ready'?'not-supported-alone':'held',text:seats.length?`${e.from}起点另有明确的入忌记录，起点坐忌与本条直入对宫分别保留。`:ref.natal.status==='ready'?`${e.from}直接飞入对宫；单看这条起始边，不把出发宫自动当作已有坐忌，也不单独当成两头见忌。`:`${e.from}直接飞入对宫，但生年资料不足，起点坐忌的完整核对待补；不自动认定两头条件成立或不成立。`});
 }
 const exits=new Map();
 for(const o of origins)for(const [i,s] of o.steps.entries()){
  const exit=s.edge,entry=o.steps[i-1]?.edge;
  if(!exit.self||!entry||entry.self||entry.toBranchIndex!==exit.fromBranchIndex)continue;
  if(!exits.has(exit.id))exits.set(exit.id,{exit,arrivals:[]});
  exits.get(exit.id).arrivals.push({originId:o.id,entryId:entry.id,edges:o.steps.slice(0,i+1).map(s=>s.edge)});
 }
 const reachedSelf=[...exits.values()].map(({exit,arrivals})=>make(`arrival-self:${exit.id}`,`${exit.from}（${exit.fromBranch}）承接已纳入体用联系的到达路径，又见${exit.star}自化忌出口；列明入边与出口后停止，出口不新增来源。`,arrivals.flatMap(a=>a.edges),arrivals.map(a=>a.originId),{branchIndex:exit.fromBranchIndex,selfExitId:exit.id,entryIds:unique(arrivals.map(a=>a.entryId)),paths:arrivals.map(a=>({originId:a.originId,entryId:a.entryId,edgeIds:a.edges.map(e=>e.id)}))}));
 const groups=[same,opposite,opposes,withSelf,reachedSelf];
 const packPath=(role,originId,path)=>({role,originId,edgeIds:path.steps.map(s=>s.edge.id)});
 const usePaths=fresh.rows.map(r=>packPath('用宫'+r.name,ref.edges.find(e=>e.kind==='忌'&&e.fromBranchIndex===r.index).id,r.path));
 const selectedPaths=[packPath('体宫'+fresh.body.name,bodyEdge.id,fresh.bodyTrace),...usePaths];
 const auxiliary=[];
 for(const e of [...ref.natal.rows.filter(e=>e.kind==='忌'),...ref.edges.filter(e=>e.kind==='忌'&&e.from==='命宫')]){
  if(selectedPaths.some(p=>p.originId===e.id))continue;
  const path=traceFeixingJi(safe,e.fromBranchIndex===null?e.toBranchIndex:e.fromBranchIndex);
  auxiliary.push({role:e.from==='生年'?'生年忌核对':'命宫忌核对',originId:e.id,edgeIds:unique([...(e.fromBranchIndex===null?[e.id]:[]),...path.steps.map(s=>s.edge.id)])});
 }
 const kinds=specs.map((s,i)=>{const fullPaths=i<2||i===4;return {...s,source:s.source||source,matches:groups[i],state:groups[i].length?'met':fullPaths&&ref.natal.status!=='ready'?'held':'not-seen',
  coverage:{bodyIndex:fresh.body.index,useIndices:fresh.rows.map(r=>r.index),paths:fullPaths?[...selectedPaths,...auxiliary]:usePaths,...(fullPaths?{natalStatus:ref.natal.status,includedOriginIds:origins.map(o=>o.id)}:i===3?{bodySelfExit:bodyEdge.self}: {})},
  checkedEdges:uniqueEdges([...(fullPaths?[...selectedPaths,...auxiliary]:usePaths).flatMap(p=>p.edgeIds.map(id=>edgeById.get(id))),...(i===3?[bodyEdge]:[])]),
  explanation:groups[i].length?'已列明的位置条件可核对，来源和共用路段不相加成强弱。':fullPaths&&ref.natal.status!=='ready'?'已核宫干范围未列出此项，生年来源不足，完整条件仍待核。':'当前所选体用的已核直接路径未列出此项；不据此排除完整追忌中的其他联系。'};});
 return {status:kinds.some(k=>k.state==='held')||ref.natal.status!=='ready'?'partial':'ready',source,body:fresh.body,uses:fresh.rows.map(r=>({index:r.index,name:r.name,branch:r.branch})),kinds,origins,initialOpposites,
  sources:[source,FEIXING_OPPOSITE_SOURCE,FEIXING_SELF_EXIT_SOURCE],boundary:'这里只执行未按再转门槛裁剪的图上直接路径位置核对；条件允许路段的体用归属另列，不以本清单代替。另据2017纲要补充到达宫自化出口，不是完整追忌或回溯。相迫仅列尚未共路的入边，避免把已合流的共同后段再包装成新增相迫；这是观易的展示去重方式。对宫两侧可由同一来源先后到达，仍不新增来源；单独起始边直入对宫不自动表示两头已坐忌。自化出口不增加来源，单有自化而无到达记录不当作同宫承接；未纳入体用联系的用宫路径不借本项自动纳入。不计算忌数强弱、吉凶分数、事件结果或应期。'};
}
