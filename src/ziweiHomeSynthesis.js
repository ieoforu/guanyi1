import {createZiweiRoleScope} from './ziweiEvidenceRoles.js';
import {buildFeixingGraph,FEIXING_SOURCES} from './ziweiFeixing.js';
import {readFeixingHome} from './ziweiFeixingHome.js';
import {traceFeixingLu} from './ziweiFeixingLu.js';
import {resolveFeixingRoleProfile} from './ziweiFeixingProfiles.js';
import {analyzeFeixingRoles} from './ziweiFeixingRoles.js';
import {reviewFeixingContactKinds,feixingContactMatchChecks} from './ziweiFeixingContactKinds.js';
import {appendFeixingTransferSynthesis} from './ziweiFeixingSourceTransfer.js';
import {appendFeixingJiContinuationSynthesis} from './ziweiFeixingJiContinuation.js';
import {appendFeixingConditionalContactSynthesis} from './ziweiFeixingConditionalContact.js';
export function buildZiweiHomeSynthesis(candidate){
 const graph=buildFeixingGraph(candidate),evidence=new Map(),findings=[],roleScope=createZiweiRoleScope(),push=f=>findings.push(roleScope.finish(f));
 const add=(id,text,fact,role,source=FEIXING_SOURCES[0])=>{
  if(!evidence.has(id))evidence.set(id,{id,text,fact,source,roles:[]});
  const row=evidence.get(id);if(!row.roles.includes(role))row.roles.push(role);roleScope.record(id,role);return id;
 };
 const edgeRef=(e,role)=>add(`feixing:${e.id}`,`${e.from}${e.stem}干 → ${e.star}化${e.kind} → ${e.to}（${e.toBranch}）`,{scope:e.from==='生年'?'natal-year-reference':'natal-palace-reference',...e},role);
 const readings=['禄','科'].map(kind=>readFeixingHome(graph,kind));
 for(const [i,r] of readings.entries()){
  const kind=['禄','科'][i],key=['lu','ke'][i],ready=r.status==='ready';
  push({id:`source:home:${key}`,title:`田宅${kind}联系哪些生活领域`,status:ready?'ready':'held',source:r.source,refs:r.edge?[edgeRef(r.edge,`田宅${kind}直接条件`)]:[],
   text:ready?`${r.rule.angle}。从本命田宅宫干出发，${r.edge.star}化${kind}入${r.edge.to}；这条方向仍需与家庭、居住及资源的实际情况分别核实。`:r.reason,
   condition:r.edge?{sourceId:r.source.id,sourceUrl:r.source.url,ruleId:r.rule.id,reviewStatus:r.rule.status,exits:r.exits}:null,
   checks:r.rules.map(rule=>({id:rule.id,text:`${rule.locator}：${rule.status==='reviewed'?rule.angle+'。':rule.reason}`})),qualification:(r.transferBoundary||'')+' '+(r.boundary||'完整宫干关系不足，不补猜。')});
 }
 const lu=readings[0];
 if(lu.edge){
  const profile=resolveFeixingRoleProfile(graph,'property');
  if(profile.status==='ready'){
   const refs=[],palaces=[];
   const palace=(index,role)=>{const e=graph.edges.find(e=>e.kind==='忌'&&e.fromBranchIndex===index),fact={scope:'natal-role-palace-reference',name:e.from,branchIndex:index,branch:e.fromBranch,ganzhi:e.stem+e.fromBranch};palaces.push({...fact,role});refs.push(add(`feixing:palace:${index}`,`${e.from}（${fact.ganzhi}）`,fact,role));};
   palace(profile.bodyIndex,'置产体宫');for(const i of profile.useIndices)palace(i,'置产用宫');for(const p of profile.optionalPalaces)palace(p.index,'原文另列可参酌宫位');
   push({id:'source:home:roles',title:'置产体用与资金宫位分别核对',status:'ready',source:profile.profile.source,refs,
    text:`按指定序文的置产观察，以田宅为体，并看兄弟、财帛；另列${profile.optionalPalaces.map(p=>p.name).join('、')}。宫位联系不代替实际出资、赠与、继承或借款资料。`,
    condition:{profileId:profile.profile.id,palaces},checks:palaces.map(p=>({id:p.name,text:`${p.role}：${p.name}（${p.ganzhi}）。`})),
    qualification:'这里只复现来源的选宫与本命位置，不表示这些宫位的条件已形成完整置产判断；串联、来源汇集、例外及具体事件阶段仍需分别核对。'});
   const selectedRoles=analyzeFeixingRoles(graph,profile.bodyIndex,profile.useIndices),contacts=reviewFeixingContactKinds(graph,selectedRoles);
   if(contacts.status!=='held')for(const k of contacts.kinds){
    const refs=k.checkedEdges.map(e=>edgeRef(e,`置产串连检查范围：${k.title}`));for(const m of k.matches)for(const e of m.edges)refs.push(edgeRef(e,`置产串连位置核对：${k.title}`));
    push({id:`source:home:ji-contact:${k.id}`,title:`置产图上串连位置：${k.title}`,status:k.state==='held'?'held':'ready',source:k.source||contacts.source,refs:[...new Set(refs)],text:k.explanation,
     condition:{profileId:profile.profile.id,bodyIndex:contacts.body.index,useIndices:contacts.uses.map(p=>p.index),state:k.state,coverage:k.coverage,matches:k.matches.map(m=>({id:m.id,originIds:m.originIds,edgeIds:m.edges.map(e=>e.id),...m.condition}))},
     checks:k.matches.flatMap(m=>feixingContactMatchChecks(m,contacts.origins)),qualification:contacts.boundary+' 本项沿指定置产选宫检查有限位置条件，不表示已完成该作者的置产取舍、应期或结果判断。'});
   }
   appendFeixingTransferSynthesis(graph,selectedRoles,'source:home','置产',{evidence,roleScope,push},profile.profile.source);
 appendFeixingJiContinuationSynthesis(graph,selectedRoles,'source:home','置产',{evidence,roleScope,push},profile.profile.source);
   appendFeixingConditionalContactSynthesis(graph,selectedRoles,'source:home','置产',{evidence,roleScope,push},profile.profile.source);
  }
  const born=lu.natal.status==='ready',rows=lu.natal.rows.filter(e=>['禄','科'].includes(e.kind));
  push({id:'source:home:birth-positions',title:'生年禄科与田宅宫干分别保留',status:born?'ready':'held',source:FEIXING_SOURCES[0],refs:born?rows.map(e=>edgeRef(e,`生年${e.kind}位置，未代入田宅宫干条件`)):[],
   text:born?rows.map(e=>`生年${e.star}化${e.kind}在${e.to}（${e.toBranch}）`).join('；')+'。这些是网页表的生年位置，不套作田宅宫干条件。':lu.natal.reason,
   condition:born?{scope:'birth-positions-only',kinds:rows.map(e=>e.kind)}:null,qualification:'本次没有新增生年禄科入田宅的完整解释规则；生年与宫干来源不因同宫重现而增加事件强度。'});
  const t=traceFeixingLu(graph,'田宅'),refs=[edgeRef(lu.edge,'田宅禄起点')];
  for(const s of t.steps){refs.push(edgeRef(s.edge,'田宅禄的运输关系'));for(const d of s.donors)refs.push(edgeRef(d.edge,'田宅禄路径中的同曜禄来源'));for(const p of s.powers)refs.push(edgeRef(p,'田宅禄来会后的同曜权'));for(const e of s.excludedLu)refs.push(edgeRef(e,'同宫异曜禄，未纳入田宅禄转运'));}
  for(const p of t.initialPowers||[])refs.push(edgeRef(p,'田宅禄起点的同曜权'));
  push({id:'source:home:lu-transport',title:'沿田宅禄查看同曜来源与停止处',status:t.status==='ready'?'ready':'held',source:t.source,refs:[...new Set(refs)],
   text:`已核宫干转运落点：${t.steps.map(s=>s.edge.to).join(' → ')||'待核'}。${t.reason}${t.natalReason?' '+t.natalReason:''}`,
   condition:{sourceUrl:t.source.url,stop:t.stop,steps:t.steps.map(s=>({id:s.edge.id,donors:s.donors.map(d=>({id:d.edge.id,kind:d.kind,reused:d.reused})),excluded:s.excludedLu.map(e=>e.id)})),origins:t.origins.map(e=>e.id)},
   qualification:t.boundary+' 一般运输关系不代替田宅单项释象，不解除源文冲突，也不推出买房、获贷、过户或入住结果；完整来源不足继续待核。'});
 }
 return {findings,evidence:[...evidence.values()],basis:graph.basis||graph.reason};
}

