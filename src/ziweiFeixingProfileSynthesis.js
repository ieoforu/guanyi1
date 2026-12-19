import {validateFeixingReference} from './ziweiFeixingReference.js';
import {resolveFeixingRoleProfile} from './ziweiFeixingProfiles.js';
import {analyzeFeixingRoles} from './ziweiFeixingRoles.js';
import {reviewFeixingContactKinds,feixingContactMatchChecks} from './ziweiFeixingContactKinds.js';
import {reviewFeixingProfileLu} from './ziweiFeixingProfileLu.js';
import {FEIXING_SOURCES} from './ziweiFeixing.js';
import {appendFeixingTransferSynthesis} from './ziweiFeixingSourceTransfer.js';
import {appendFeixingJiContinuationSynthesis} from './ziweiFeixingJiContinuation.js';
import {appendFeixingConditionalContactSynthesis} from './ziweiFeixingConditionalContact.js';

export function appendFeixingProfileSynthesis(graph,profileId,prefix,{evidence,roleScope,push}){
 const p=resolveFeixingRoleProfile(graph,profileId),ref=validateFeixingReference(graph),source=p.profile?.source;
 const add=(id,text,fact,role,source)=>{if(!evidence.has(id))evidence.set(id,{id,text,fact,source,roles:[]});const e=evidence.get(id);if(!e.roles.includes(role))e.roles.push(role);roleScope.record(id,role);return id;};
 const edge=(e,role)=>add(`feixing:${e.id}`,`${e.from}${e.stem}干 → ${e.star}化${e.kind} → ${e.to}（${e.toBranch}）`,{scope:e.from==='生年'?'natal-year-reference':'natal-palace-reference',...e},role,FEIXING_SOURCES[0]);
 const title=p.profile?.label||'体用';
 if(ref.status!=='ready'||p.status!=='ready'){push({id:prefix+':roles',title:title+'的体用与论禄搭桥',status:'held',text:ref.reason||p.reason,source,refs:[],qualification:'本项所需宫位与来源不足，不补猜选宫。'});return;}
 const lu=reviewFeixingProfileLu(graph,profileId),palaceRefs=[];
 for(const x of lu.palaces)for(const role of x.roles)palaceRefs.push(add(`feixing:palace:${x.branchIndex}`,`${x.name}（${x.stem}${x.branch}）`,{scope:'natal-role-palace-reference',name:x.name,branchIndex:x.branchIndex,branch:x.branch,ganzhi:x.stem+x.branch},title+role,source));
 push({id:prefix+':roles',title:title+'的体用与论禄搭桥',status:'ready',text:p.profile.description,source,refs:[...new Set(palaceRefs)],condition:{profileId,body:p.profile.body,uses:[...p.profile.uses],bridges:[...p.profile.bridges],palaces:lu.palaces},checks:lu.palaces.map(x=>({id:x.name,text:`${x.name}（${x.stem}${x.branch}）：${x.roles.join('／')}。`})),qualification:'搭桥只在论禄范围中使用，不自动并入主用宫的忌路径；同一宫兼具体宫与搭桥角色时，原位事实仍只保留一次。选宫不是格局成败、录取、晋升或财务结果。'});
 const selectedRoles=analyzeFeixingRoles(graph,p.bodyIndex,p.useIndices),contacts=reviewFeixingContactKinds(graph,selectedRoles);
 if(contacts.status!=='held')for(const k of contacts.kinds){const refs=k.checkedEdges.map(e=>edge(e,title+'忌路径检查范围：'+k.title));for(const m of k.matches)for(const e of m.edges)refs.push(edge(e,title+'忌路径位置条件：'+k.title));
  push({id:prefix+':ji-contact:'+k.id,title:title+'图上串连位置：'+k.title,status:k.state==='held'?'held':'ready',text:k.explanation,source:k.source||contacts.source,refs:[...new Set(refs)],condition:{profileId,state:k.state,coverage:k.coverage,matches:k.matches.map(m=>({id:m.id,originIds:m.originIds,edgeIds:m.edges.map(e=>e.id),...m.condition}))},checks:k.matches.flatMap(m=>feixingContactMatchChecks(m,contacts.origins)),qualification:contacts.boundary+' 体用选宫另据《论命要领》，未将论禄搭桥宫自动纳入本项主用宫。'});
 }
 appendFeixingTransferSynthesis(graph,selectedRoles,prefix,title,{evidence,roleScope,push},source);
 appendFeixingJiContinuationSynthesis(graph,selectedRoles,prefix,title,{evidence,roleScope,push},source);
 appendFeixingConditionalContactSynthesis(graph,selectedRoles,prefix,title,{evidence,roleScope,push},source);
 const refs=[];
 const packed=lu.paths.map(x=>{const t=x.trace;refs.push(edge(t.initial,title+x.role+'禄起点'));for(const e of t.initialPowers)refs.push(edge(e,title+'同曜权参照'));for(const e of t.initialOutsidePowers)refs.push(edge(e,title+'范围外权，未纳入'));
  return {from:x.from,role:x.role,initialId:t.initial.id,stop:t.stop,origins:t.origins.map(e=>e.id),steps:t.steps.map(s=>{refs.push(edge(s.edge,title+'禄的运输关系'));for(const d of s.donors)refs.push(edge(d.edge,title+'范围内同曜禄来源'));for(const e of s.powers)refs.push(edge(e,title+'同曜禄带权'));for(const e of s.outsideLu)refs.push(edge(e,title+'范围外同曜禄，未纳入'));for(const e of s.outsidePowers)refs.push(edge(e,title+'范围外权，未纳入'));for(const e of s.excludedLu)refs.push(edge(e,title+'同宫异曜禄，未纳入'));return {id:s.edge.id,donors:s.donors.map(d=>({id:d.edge.id,reused:d.reused,kind:d.kind})),outside:s.outsideLu.map(e=>e.id),excluded:s.excludedLu.map(e=>e.id)};})};});
 push({id:prefix+':profile-lu',title:title+'的主起点禄与搭桥范围',status:lu.status==='ready'?'ready':'held',text:`${lu.paths.filter(p=>p.role!=='生年另核').map(p=>p.role+p.from+'分别展开禄路径').join('；')}。${lu.status==='ready'?'生年禄另列起点核对。':lu.natal.reason}`,source,refs:[...new Set(refs)],condition:{profileId,allowedFrom:lu.allowedFrom,paths:packed,contacts:lu.contacts},checks:[...lu.paths.map(x=>({id:x.from,text:`${x.role}${x.from}：${x.trace.steps.map(s=>s.edge.to).join(' → ')}。${x.trace.reason}`})),...lu.contacts.map(x=>({id:'contact:'+x.from,text:x.entries.length?x.entries.map(e=>e.text).join('；'):`${x.from}：${x.state==='held'?'生年资料待核，保留已知路径':'本范围未列出与体宫主起点的单独同曜承接'}。`}))],qualification:lu.boundary+' 路径公式另据第五六节化禄转忌课件；不是新增的完整综合取舍或应期算法。'});
}

