import {validateFeixingReference} from './ziweiFeixingReference.js';
import {reviewFeixingContactKinds} from './ziweiFeixingContactKinds.js';
import {FEIXING_SOURCES} from './ziweiFeixing.js';
export const FEIXING_TRANSFER_SOURCES=Object.freeze([
 Object.freeze({...FEIXING_SOURCES[0],title:'张世贤 · 名词解释第31项：同宫追忌',locator:'正文第30—31项：落点直接来忌不限定同星曜；转忌是运输，不新增来源'}),
 Object.freeze({title:'张世贤 · 凶化纲要的承接与停止',url:'https://www.transtar-csft-liang.url.tw/hot_234680.html',locator:'正文2017-05-29第五六项、第七项1、第八项、技巧6：同宫追忌、已坐生年命忌、重叠与自化停止',identity:'网页转载2019-07-18；仅核当前直接路径中的同宫承接及下一条运输，不包含对宫合并、完整回溯、忌数或事件取舍。'}),
]);
const unique=xs=>[...new Set(xs)],uniqueEdges=xs=>[...new Map(xs.filter(Boolean).map(e=>[e.id,e])).values()];
const boundary='本节仅推进当前体用已纳入直接联系中、尚未共路的同宫承接。入边星曜不必相同；原始来源身份保留，共用下一条运输边只列一次，运输宫不因此新增来源。已走过该边的来源不再重复推进，自化出口仅保留到达身份后停止。未纳入的用宫不借本项自动加入；生年不足保留待核。对宫合并、完整追忌回溯、强弱、事件及应期仍须另核，不评分。';
export function reviewFeixingSourceTransfer(graph,roles){
 const source=FEIXING_TRANSFER_SOURCES[1],held=reason=>({status:'held',reason,source,sources:FEIXING_TRANSFER_SOURCES,transfers:[],checkedEdges:[],origins:[],boundary}),ref=validateFeixingReference(graph);
 if(ref.status!=='ready')return held(ref.reason);
 const contacts=reviewFeixingContactKinds(graph,roles);
 if(contacts.status==='held')return held(contacts.reason);
 const same=contacts.kinds.find(k=>k.id==='same-palace'),origins=new Map(contacts.origins.map(o=>[o.id,o])),byId=new Map([...ref.edges,...ref.natal.rows].map(e=>[e.id,e]));
 const transfers=same.matches.map(m=>{
  const index=m.condition.branchIndex,carrier=ref.edges.find(e=>e.kind==='忌'&&e.fromBranchIndex===index),originIds=[...m.originIds].sort();
  const arrivals=originIds.map(id=>{
   const o=origins.get(id),at=o.steps.findIndex(s=>!s.edge.self&&s.edge.toBranchIndex===index),prefix=o.steps.slice(0,at+1).map(s=>s.edge.id),entry=o.steps[at].edge;
   return {originId:id,labels:[...o.labels],initial:o.edge,entry,prefix,alreadyTransported:prefix.includes(carrier.id)};
  });
  const freshOriginIds=arrivals.filter(a=>!a.alreadyTransported).map(a=>a.originId),repeatedOriginIds=arrivals.filter(a=>a.alreadyTransported).map(a=>a.originId),stop=carrier.self?'self':freshOriginIds.length?'continue':'reused';
  const edgeIds=unique([...arrivals.flatMap(a=>a.prefix),carrier.id]);
  const text=`${carrier.from}（${carrier.fromBranch}）有尚未共路的同宫入边；${carrier.self?`${carrier.star}自化忌为出口，保留到达身份后停止。`:freshOriginIds.length?`由本宫${carrier.stem}干${carrier.star}化忌到${carrier.to}（${carrier.toBranch}）作共同运输，保留尚未走过该边的原始来源。`:'相关来源已经查看过这条运输边，不重复推进。'}${repeatedOriginIds.length?' 已走过此边的来源另列，不延长成新路径。':''}`;
  return {id:'same-transfer:'+index,index,name:carrier.from,branch:carrier.fromBranch,carrier,originIds,arrivals,freshOriginIds,repeatedOriginIds,outgoingOriginIds:carrier.self?[]:freshOriginIds,exitOriginIds:carrier.self?freshOriginIds:[],stop,edges:edgeIds.map(id=>byId.get(id)),text};
 }).sort((a,b)=>a.index-b.index);
 const complete=ref.natal.status==='ready',reason=transfers.length?`在${transfers.map(t=>t.name).join('、')}核到同宫承接；下一条运输、已走过的来源与出口分别列出。${complete?'':ref.natal.reason}`:complete?'当前体用已纳入的直接路径未列出尚未共路的同宫承接；不据此排除完整追忌中的其他联系。':'已核直接路径未列出此项，但生年来源不足；完整承接范围继续待核。';
 return {status:complete?'ready':'partial',state:transfers.length?'met':complete?'not-seen':'held',reason,source,sources:FEIXING_TRANSFER_SOURCES,body:contacts.body,uses:[...contacts.uses].sort((a,b)=>a.index-b.index),scope:{bodyIndex:contacts.body.index,useIndices:contacts.uses.map(p=>p.index).sort((a,b)=>a-b),paths:[...same.coverage.paths].sort((a,b)=>a.originId.localeCompare(b.originId)||a.role.localeCompare(b.role)),natalStatus:ref.natal.status,includedOriginIds:contacts.origins.map(o=>o.id).sort()},origins:contacts.origins.map(o=>({id:o.id,edge:o.edge,labels:o.labels})).sort((a,b)=>a.id.localeCompare(b.id)),transfers,checkedEdges:uniqueEdges([...same.checkedEdges,...transfers.flatMap(t=>t.edges)]).sort((a,b)=>a.id.localeCompare(b.id)),boundary};
}
export function appendFeixingTransferSynthesis(graph,roles,prefix,label,{evidence,roleScope,push},selectionSource){
 const r=reviewFeixingSourceTransfer(graph,roles),source=r.source,id=prefix+':ji-source-transfer',base={id,title:label+'同宫承接后的来源与运输',source,coverageKind:'method-common',qualification:boundary};
 const refs=[],add=(id,text,fact,role,src)=>{if(!evidence.has(id))evidence.set(id,{id,text,fact,source:src,roles:[]});const e=evidence.get(id);if(!e.roles.includes(role))e.roles.push(role);roleScope.record(id,role);refs.push(id);};
 if(r.status==='held'){push({...base,status:'held',text:r.reason,refs:[]});return;}
 const scopeId='feixing:ji-transfer:'+prefix+':scope';
 add(scopeId+':selection',`当前体宫${r.body.name}；用宫${r.uses.map(p=>p.name).join('、')}。`,{scope:'feixing-ji-transfer-selection',bodyIndex:r.scope.bodyIndex,useIndices:r.scope.useIndices},label+'同宫承接所用的体用选宫',selectionSource||source);
 add(scopeId,'只核本次体用直接联系已纳入的原始来源；保留实际路径与生年待核状态。',{scope:'feixing-ji-transfer-scope',selectionId:scopeId+':selection',...r.scope},label+'同宫承接的实际检查范围与来源身份',source);
 for(const e of r.checkedEdges)add('feixing:'+e.id,`${e.from}${e.stem}干 → ${e.star}化${e.kind} → ${e.to}（${e.toBranch}）`,{scope:e.from==='生年'?'natal-year-reference':'natal-palace-reference',...e},label+'同宫承接的原始边及检查范围',FEIXING_SOURCES[0]);
 for(const t of r.transfers)add('feixing:ji-transfer:'+prefix+':'+t.index,t.text,{scope:'feixing-ji-source-transfer',index:t.index,carrierId:t.carrier.id,originIds:t.originIds,arrivals:t.arrivals.map(a=>({originId:a.originId,entryId:a.entry.id,prefix:a.prefix,alreadyTransported:a.alreadyTransported})),freshOriginIds:t.freshOriginIds,repeatedOriginIds:t.repeatedOriginIds,outgoingOriginIds:t.outgoingOriginIds,exitOriginIds:t.exitOriginIds,stop:t.stop},label+'同宫原始来源与共同运输',source);
 push({...base,status:r.status==='ready'?'ready':'held',text:r.reason,refs:unique(refs),condition:{state:r.state,scope:r.scope,transfers:r.transfers.map(t=>({index:t.index,carrierId:t.carrier.id,originIds:t.originIds,arrivals:t.arrivals.map(a=>({originId:a.originId,entryId:a.entry.id,prefix:a.prefix,alreadyTransported:a.alreadyTransported})),outgoingOriginIds:t.outgoingOriginIds,exitOriginIds:t.exitOriginIds,repeatedOriginIds:t.repeatedOriginIds,stop:t.stop}))},checks:r.transfers.flatMap(t=>[{id:t.id,text:t.text},...t.arrivals.map(a=>({id:t.id+':'+a.originId,text:`${a.labels.join('／')}：原始${a.initial.from}${a.initial.star}忌；本次经${a.entry.from}${a.entry.star}忌到${t.name}。${a.alreadyTransported?'已走过本条运输边，不重复推进。':t.carrier.self?'到达身份保留在自化出口，停止。':'原始身份由共同运输边保留，不新增运输宫来源。'}`}))])});
}


