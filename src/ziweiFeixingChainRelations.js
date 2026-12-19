import {buildFeixingGraph,traceFeixingJi,FEIXING_SOURCES} from './ziweiFeixing.js';
import {validateFeixingReference} from './ziweiFeixingReference.js';
import {createZiweiRoleScope} from './ziweiEvidenceRoles.js';
export const FEIXING_CHAIN_SOURCE=Object.freeze({title:'张世贤 · 凶化纲要的两段关系四式',url:'https://www.transtar-csft-liang.url.tw/hot_234680.html',locator:'正文2017-05-29第三项解象四式；第七项1、第八项停止条件',identity:'网页转载2019-07-18；只核原文四式的位置与共用依据，不把特色或优点但书补成无条件断语，也不核为梁若瑜出版体系全文。'});
const boundary='四式共享已列原始宫干边，第二、第四式是同一派生关系的不同读法，不新增A直接飞C的边或独立来源。第三式所附特色或优点但书的细分适用条件仍待核，本节只列B的原位飞化。自化出口停止，不跨出口拼接两段；路径返回起点也不等于作者串连回溯。完整体用取舍、追忌汇合、事件、程度及应期未由此完成，不评分。';
const palace=(name,branchIndex,branch)=>({name,branchIndex,branch});
export function reviewFeixingChainRelations(graph,from){
 const source=FEIXING_CHAIN_SOURCE,held=reason=>({status:'held',reason,source,pairs:[],edges:[],boundary}),ref=validateFeixingReference(graph);
 if(ref.status!=='ready')return held(ref.reason);
 const index=typeof from==='string'?[...ref.origins].find(([,p])=>p.name===from)?.[0]:from;
 if(!Number.isInteger(index)||!ref.origins.has(index))return held('请选择当前图中存在的起始宫位。');
 const path=traceFeixingJi({...graph,natal:ref.natal.rows},index);
 if(path.status!=='ready')return held(path.reason);
 const edges=path.steps.map(s=>s.edge),pairs=[];
 for(let i=0;i<edges.length-1;i++){
  const first=edges[i],second=edges[i+1];
  if(first.self||second.self||first.toBranchIndex!==second.fromBranchIndex)continue;
  const a=palace(first.from,first.fromBranchIndex,first.fromBranch),b=palace(first.to,first.toBranchIndex,first.toBranch),c=palace(second.to,second.toBranchIndex,second.toBranch),id=`feixing:relation:${first.id}|${second.id}`;
  const returnsToStart=a.branchIndex===c.branchIndex,via=`${a.name}经${b.name}${returnsToStart?'回到':'联系到'}${c.name}`;
  pairs.push({id,step:i+1,a,b,c,first,second,edgeIds:[first.id,second.id],returnsToStart,views:[
   {id:'direct-ab',title:'第一式 · A的直接飞化',text:`${a.name}${first.stem}干：${first.star}化忌 → ${b.name}（${b.branch}）。`,basisType:'direct',edgeIds:[first.id],factId:'feixing:'+first.id},
   {id:'follow-to-c',title:'第二式 · 从A经B继续到C',text:via+'；采用上述两条实际宫干边。',basisType:'derived',edgeIds:[first.id,second.id],factId:id},
   {id:'direct-bc',title:'第三式 · B的直接飞化另看',text:`${b.name}${second.stem}干：${second.star}化忌 → ${c.name}（${c.branch}）。`,basisType:'direct',edgeIds:[second.id],factId:'feixing:'+second.id,caveat:'原文附有特色或优点的但书，其具体适用条件未核齐；这里不据此称为优点或确定好坏。'},
   {id:'via-b',title:'第四式 · A联系C，中间是B',text:via+'；与第二式共用同一派生依据，未新增直接飞化。',basisType:'derived',edgeIds:[first.id,second.id],factId:id},
  ]});
 }
 const last=edges.at(-1),terminal=last?.self?{kind:edges.length===1?'self-start':'reached-self',edge:last,entry:edges.at(-2)||null,text:edges.length===1?`${last.from}起点即为本宫自化忌，列此出口后停止；没有第二条跨宫运输边。`:`路径到达${last.from}后见${last.star}自化忌出口，列明入边及出口后停止；不将自化拼成另一条跨宫间接联系。`}:null;
 return {status:'ready',source,pairs,edges,start:{index,name:ref.origins.get(index).name},terminal,stop:path.stop,stopReason:path.reason,boundary};
}
export function buildFeixingChainSynthesis(candidate,topic){
 const graph=buildFeixingGraph(candidate),r=reviewFeixingChainRelations(graph,topic?.palaces?.[0]),source=FEIXING_CHAIN_SOURCE,roles=createZiweiRoleScope(),evidence=[],refs=[],base={id:'source:feixing:relation:chain',title:'把主题起点的两段转忌分成四种关系',source,coverageKind:'method-common',qualification:boundary};
 if(r.status!=='ready')return {findings:[roles.finish({...base,status:'held',text:r.reason,refs:[]})],evidence};
 const add=(id,text,fact,src,role)=>{roles.record(id,role);evidence.push({id,text,fact,source:src,roles:[role]});refs.push(id);};
 for(const e of r.edges)add('feixing:'+e.id,`${e.from}${e.stem}干 → ${e.star}化${e.kind} → ${e.to}（${e.toBranch}）`,{scope:'natal-palace-reference',...e},FEIXING_SOURCES[0],'主题起点连续路径的原始宫干边');
 for(const p of r.pairs)add(p.id,p.views[1].text,{scope:'feixing-chain-pair',a:p.a,b:p.b,c:p.c,edgeIds:p.edgeIds,returnsToStart:p.returnsToStart,views:p.views.map(v=>({id:v.id,basisType:v.basisType,edgeIds:v.edgeIds,factId:v.factId,caveat:v.caveat||null}))},source,'两段转忌的共用关系依据');
 if(r.terminal)add('feixing:relation:terminal:'+r.terminal.edge.id,r.terminal.text,{scope:'feixing-chain-self-stop',kind:r.terminal.kind,entryId:r.terminal.entry?.id||null,exitId:r.terminal.edge.id},source,'自化出口及不再拼接的停止条件');
 const text=r.pairs.length?`${r.start.name}的起始两段：${r.pairs[0].views[1].text}原始第一边、原始第二边与经由联系分开，四种读法不相加成多份证据。`:r.terminal?.text||r.stopReason;
 return {findings:[roles.finish({...base,status:'ready',text,refs,condition:{start:r.start,stop:r.stop,pairs:r.pairs.map(p=>({id:p.id,edgeIds:p.edgeIds,returnsToStart:p.returnsToStart})),terminal:r.terminal?{kind:r.terminal.kind,entryId:r.terminal.entry?.id||null,exitId:r.terminal.edge.id}:null},checks:[...r.pairs.flatMap(p=>p.views.map(v=>({id:p.id+':'+v.id,text:`第${p.step}段 · ${v.title}：${v.text}${v.caveat?' '+v.caveat:''}`}))),...(r.terminal?[{id:'terminal',text:r.terminal.text}]:[]),{id:'stop',text:r.stopReason}]})],evidence};
}
