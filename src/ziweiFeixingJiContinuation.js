import {validateFeixingReference} from './ziweiFeixingReference.js';
import {analyzeFeixingRoles} from './ziweiFeixingRoles.js';
import {FEIXING_SOURCES} from './ziweiFeixing.js';
export const FEIXING_JI_CONTINUATION_SOURCES=Object.freeze([
 Object.freeze({title:'网页所载梁若瑜心得 · 斗数一得第四篇',url:'https://www.transtar-csft-liang.url.tw/hot_118554.html',locator:'正文第四节乙：初次忌转忌以后，再度转忌须核生年忌、命忌或相关宫位直接来忌；非必同星曜',identity:'网页转载2019-07-18；不采用页头混入的第一篇摘要，不等同于出版著作版次已核定。'}),
 Object.freeze({title:'张世贤 · 再度转忌的重复与自化停止',url:'https://www.transtar-csft-liang.url.tw/hot_234680.html',locator:'正文2017-05-29第六项、七1、八及技巧6：本命参考来会、重复与自化出口停止',identity:'与第四篇分别保留来源；不计算忌数或强弱，不据此移植原文事件断语。'}),
]);
const uniqueEdges=edges=>[...new Map(edges.map(e=>[e.id,e])).values()];
const boundary='本项逐个体用起点检查初转及再度转忌。论事相关宫位明确限于当前体宫和所选用宫，生年忌、命宫忌另作原文允许的参考；其他宫干来忌只列范围外，不借它延长。每步保留直接来忌、原始身份及运输边；已用来源不作新来会，已走运输边与自化出口停止。此处逐步执行及去重是观易对两份网页条件的实现，不是完整作者追忌回溯、对宫合并、综合取舍或应期算法，不评分。';
export function reviewFeixingJiContinuation(graph,roles){
 const source=FEIXING_JI_CONTINUATION_SOURCES[0],held=reason=>({status:'held',reason,source,sources:FEIXING_JI_CONTINUATION_SOURCES,paths:[],checkedEdges:[],boundary});
 const ref=validateFeixingReference(graph);if(ref.status!=='ready')return held(ref.reason);
 if(roles?.status!=='ready'||!roles.body||!Array.isArray(roles.rows))return held('请选择完整体宫与用宫，暂不补猜相关宫位。');
 const fresh=analyzeFeixingRoles({...graph,natal:ref.natal.rows},roles.body.index,roles.rows.map(r=>r.index));if(fresh.status!=='ready')return held(fresh.reason);
 const jis=ref.edges.filter(e=>e.kind==='忌'),birth=ref.natal.rows.filter(e=>e.kind==='忌'),life=jis.find(e=>e.from==='命宫');
 const selected=[fresh.body.index,...fresh.rows.map(r=>r.index)].sort((a,b)=>a-b),allowed=new Set(selected),all=[...jis,...birth],checked=[];
 const permitted=e=>e.fromBranchIndex===null||e.id===life.id||allowed.has(e.fromBranchIndex);
 const originLabel=e=>[...(e.fromBranchIndex===fresh.body.index?['体宫'+e.from]:fresh.rows.some(r=>r.index===e.fromBranchIndex)?['用宫'+e.from]:[]),...(e.fromBranchIndex===null?['生年忌参考']:e.id===life.id?['命宫忌参考']:[])].join('／');
 const paths=selected.map(index=>{
  const initial=jis.find(e=>e.fromBranchIndex===index),seen=new Set([initial.id]),origins=new Map(initial.self?[]:[[initial.id,initial]]),steps=[];
  checked.push(initial);let current=initial.toBranchIndex,stop='',reason='';
  while(!stop){
   const transport=jis.find(e=>e.fromBranchIndex===current),first=steps.length===0;
   const incoming=all.filter(e=>e.toBranchIndex===current).sort((a,b)=>a.id.localeCompare(b.id));checked.push(...incoming,transport);
   const donors=incoming.filter(e=>permitted(e)&&!e.self).map(edge=>({edge,label:originLabel(edge),reused:seen.has(edge.id)||origins.has(edge.id)}));
   const usedTransport=incoming.filter(e=>!permitted(e)&&!e.self&&(seen.has(e.id)||origins.has(e.id))),outside=incoming.filter(e=>!permitted(e)&&!e.self&&!seen.has(e.id)&&!origins.has(e.id)),selfExits=incoming.filter(e=>e.self),newDonors=donors.filter(d=>!d.reused);
   for(const d of newDonors)origins.set(d.edge.id,d.edge);
   const repeated=seen.has(transport.id),canContinue=!transport.self&&!repeated&&(first||newDonors.length>0);
   const state=transport.self?'self':repeated?'repeated':canContinue?'continue':ref.natal.status!=='ready'?'missing-natal':donors.length?'reused-donors':outside.length?'outside-scope':'no-donor';
   const text=state==='self'?'本宫自化忌为出口，列已到达身份及直接来会后停止。':state==='repeated'?'下一条运输边已经走过，保留现有身份后停止重复。':first?'这是初次转忌，按第四篇先核到下一宫；本点来忌另列，不作为初转必备条件。':state==='continue'?'本落点有尚未使用的范围内直接来忌，非必同星曜，可以继续转忌。':state==='missing-natal'?'本落点未核到新的范围内宫干来忌，生年资料不足，后续条件待核。':state==='reused-donors'?'本落点所列范围内来源均已使用，不借原来源重复延长。':state==='outside-scope'?'本落点仅见范围外的其他宫干来忌，不借它继续本次体用路径。':'本落点未核到生年忌、命忌或所选相关宫位的新来忌，停止再度转忌。';
   steps.push({index:current,name:transport.from,branch:transport.fromBranch,gate:first?'first-transfer':'renewal',transport,transported:canContinue||transport.self,donors,outside,usedTransport,selfExits,originIds:[...origins.keys()].sort(),state,text});
   if(!canContinue){stop=state;reason=text;break;}
   seen.add(transport.id);current=transport.toBranchIndex;
  }
  return {id:'ji-renewal:'+index,index,name:initial.from,label:index===fresh.body.index?'体宫'+initial.from:'用宫'+initial.from,initial,steps,stop,reason,origins:[...origins.values()].sort((a,b)=>a.id.localeCompare(b.id))};
 });
 return {status:ref.natal.status==='ready'?'ready':'partial',reason:ref.natal.status==='ready'?'各起点按所选相关宫位分别检查；继续、停止与参考不足逐项列出。':ref.natal.reason,source,sources:FEIXING_JI_CONTINUATION_SOURCES,body:fresh.body,uses:fresh.rows.map(r=>({index:r.index,name:r.name,branch:r.branch})).sort((a,b)=>a.index-b.index),scope:{bodyIndex:fresh.body.index,useIndices:fresh.rows.map(r=>r.index).sort((a,b)=>a-b),allowedIndices:selected,natalStatus:ref.natal.status},paths,checkedEdges:uniqueEdges(checked).sort((a,b)=>a.id.localeCompare(b.id)),boundary};
}
const packStep=s=>({index:s.index,gate:s.gate,transportId:s.transport.id,transported:s.transported,state:s.state,originIds:s.originIds,donors:s.donors.map(d=>({id:d.edge.id,reused:d.reused})),outsideIds:s.outside.map(e=>e.id),usedTransportIds:s.usedTransport.map(e=>e.id),selfExitIds:s.selfExits.map(e=>e.id)});
export function appendFeixingJiContinuationSynthesis(graph,roles,prefix,label,{evidence,roleScope,push},selectionSource){
 const r=reviewFeixingJiContinuation(graph,roles),id=prefix+':ji-renewal',refs=[],source=r.source;
 const add=(id,text,fact,role,src)=>{if(!evidence.has(id))evidence.set(id,{id,text,fact,roles:[],source:src});const e=evidence.get(id);if(!e.roles.includes(role))e.roles.push(role);roleScope.record(id,role);refs.push(id);};
 if(r.status!=='held'){
  add(id+':selection',`体宫${r.body.name}；相关用宫${r.uses.map(p=>p.name).join('、')}。`,{scope:'feixing-ji-renewal-selection',bodyIndex:r.scope.bodyIndex,useIndices:r.scope.useIndices},label+'再度转忌所选相关宫位',selectionSource||source);
  add(id+':scope','相关宫位限于当前体用；生年、命忌另核，范围外入边不延长路径。',{scope:'feixing-ji-renewal-scope',...r.scope},label+'再度转忌的执行范围与生年完整性',source);
  for(const e of r.checkedEdges)add('feixing:'+e.id,`${e.from}${e.stem}干 → ${e.star}化忌 → ${e.to}（${e.toBranch}）`,{scope:e.from==='生年'?'natal-year-reference':'natal-palace-reference',...e},label+'再度转忌的实际关系及范围外检查',FEIXING_SOURCES[0]);
  for(const p of r.paths){for(const [i,s] of p.steps.entries())add(id+':'+p.index+':'+i,`${p.label}在${s.name}（${s.branch}）：${s.text}`,{scope:'feixing-ji-renewal-step',startId:p.initial.id,...packStep(s)},label+'初转与后续承接条件',['self','repeated','reused-donors'].includes(s.state)?r.sources[1]:source);
   add(id+':'+p.index+':stop',`${p.label}：${p.reason}`,{scope:'feixing-ji-renewal-stop',startId:p.initial.id,stop:p.stop,originIds:p.origins.map(e=>e.id)},label+'本起点停止位置及原始身份',['self','repeated','reused-donors'].includes(p.stop)?r.sources[1]:source);
  }
 }
 push({id,title:label+'初转与再度转忌的继续条件',source,status:r.status==='ready'?'ready':'held',coverageKind:'method-common',text:r.reason,refs:[...new Set(refs)],condition:r.scope?{scope:r.scope,paths:r.paths.map(p=>({index:p.index,initialId:p.initial.id,steps:p.steps.map(packStep),stop:p.stop,originIds:p.origins.map(e=>e.id)}))}:null,checks:r.paths.flatMap(p=>[{id:p.id,text:`${p.label}：${p.reason}`},...p.steps.map((s,i)=>({id:p.id+':'+i,text:`${s.name}（${s.branch}）：${s.text} 直接来会：${s.donors.map(d=>d.label+(d.reused?'（已使用）':'（新来会）')).join('；')||'未核到'}。${s.outside.length?'另列范围外：'+s.outside.map(e=>e.from).join('、')+'。':''}`}))]),qualification:boundary});
}
