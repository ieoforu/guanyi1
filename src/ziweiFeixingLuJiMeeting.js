import {buildFeixingGraph,FEIXING_SOURCES} from './ziweiFeixing.js';
import {validateFeixingReference} from './ziweiFeixingReference.js';
import {FEIXING_SELF_PALACES,FEIXING_DYNAMIC_BODY_SOURCE} from './ziweiFeixingDynamicBody.js';
import {createZiweiRoleScope} from './ziweiEvidenceRoles.js';
export const FEIXING_LU_JI_SOURCE=Object.freeze({title:'张世贤 · 名词解释：同曜禄忌交会',url:'https://www.transtar-csft-liang.url.tw/hot_117577.html',locator:'正文名词解释第32项：不同宫的天干、同宫同曜及我/他宫；第28项：禄转忌只作运输',identity:'仅核网页的直接宫干位置条件，不等同梁若瑜出版体系的综合取舍或实际得失判法。'});
const boundary='这里只核不同宫位直接发出的禄、忌在同宫同曜的联系，保留两条原始边；不以同宫异曜或对宫替代。生年不按不同宫干并入，禄转忌运输不新增忌来源。本命我/他宫分类另据P133，不随主题体用改名；自化出口另列。原文的得失与重复事态仍需完整论事取舍，不相加成强度、金额、吉凶或事件概率，也不确定发生时间。';
export function reviewFeixingLuJiMeeting(graph,{palaces}={}){
 const held=reason=>({status:'held',reason,source:FEIXING_LU_JI_SOURCE,matches:[],samePalaceOtherStars:[],checkedEdges:[],boundary});
 const ref=validateFeixingReference(graph);if(ref.status!=='ready')return held(ref.reason);
 const all=[...ref.origins.values()].map(p=>p.name),selected=palaces===undefined?all:palaces;
 if(!Array.isArray(selected)||!selected.length||new Set(selected).size!==selected.length||selected.some(n=>!all.includes(n)))return held('观察宫位缺失、重复或不属于当前本命图，暂不检查交会。');
 const lu=ref.edges.filter(e=>e.kind==='禄'),ji=ref.edges.filter(e=>e.kind==='忌'),matches=[],samePalaceOtherStars=[];
 const group=name=>({name,group:FEIXING_SELF_PALACES.includes(name)?'self':'other',label:FEIXING_SELF_PALACES.includes(name)?'本命我宫':'本命他宫'});
 for(const a of lu)for(const b of ji){
  if(a.fromBranchIndex===b.fromBranchIndex||a.toBranchIndex!==b.toBranchIndex||![a.from,b.from,a.to].some(n=>selected.includes(n)))continue;
  const row={id:`${a.id}|${b.id}`,lu:a,ji:b,landing:a.to,star:a.star,groups:{luFrom:group(a.from),jiFrom:group(b.from),landing:group(a.to)},selfExits:[a,b].filter(e=>e.self).map(e=>e.id)};
  if(a.star===b.star)matches.push(row);else samePalaceOtherStars.push(row);
 }
 return {status:'ready',source:FEIXING_LU_JI_SOURCE,classificationSource:FEIXING_DYNAMIC_BODY_SOURCE,matches,samePalaceOtherStars,checkedEdges:[...lu,...ji],selected:[...selected],natalScope:'not-applied',transportScope:'not-applied',boundary};
}
export function buildFeixingLuJiMeetingSynthesis(candidate,topic){
 const graph=buildFeixingGraph(candidate),r=reviewFeixingLuJiMeeting(graph,{palaces:topic?.palaces}),evidence=new Map(),roleScope=createZiweiRoleScope(),refs=[];
 const add=(id,text,fact,source,role)=>{if(!evidence.has(id))evidence.set(id,{id,text,fact,source,roles:[]});const e=evidence.get(id);if(!e.roles.includes(role))e.roles.push(role);roleScope.record(id,role);refs.push(id);};
 for(const e of r.checkedEdges)add('feixing:'+e.id,`${e.from}${e.stem}干 → ${e.star}化${e.kind} → ${e.to}（${e.toBranch}）`,{scope:'natal-palace-reference',...e},FEIXING_SOURCES[0],'同曜禄忌的直接宫干检查范围');
 for(const m of r.matches){
  add('feixing:lu-ji:'+m.id,`${m.lu.from}禄与${m.ji.from}忌在${m.landing}的${m.star}交会；两条直接边分别保留。`,{scope:'feixing-lu-ji-meeting',status:'ready',luId:m.lu.id,jiId:m.ji.id,star:m.star,landing:m.landing,branchIndex:m.lu.toBranchIndex,selfExits:m.selfExits},r.source,'不同宫干同宫同曜的位置条件');
  for(const [role,p] of Object.entries(m.groups))add('feixing:lu-ji:group:'+p.name,`${p.name}：${p.label}`,{scope:'feixing-natal-palace-group',status:'ready',name:p.name,group:p.group},r.classificationSource,{'luFrom':'化禄来源的本命我他分类','jiFrom':'化忌来源的本命我他分类',landing:'共同落点的本命我他分类'}[role]);
 }
 const finding=roleScope.finish({id:'source:feixing:relation:lu-ji',title:'禄忌交会：同宫同曜与来源身份',status:r.status==='ready'?'ready':'held',coverageKind:'method-common',source:FEIXING_LU_JI_SOURCE,refs:[...new Set(refs)],text:r.status==='ready'?r.matches.length?'已列出与本题入口有关的直接同曜禄忌位置，来源、落点及本命我他分类分别核对。':'当前直接宫干检查未列出与本题入口有关的同宫同曜禄忌，不据此排除完整盘面的其他联系。':r.reason,condition:{selected:r.selected||[],matches:r.matches.map(m=>({id:m.id,luId:m.lu.id,jiId:m.ji.id,star:m.star,landing:m.landing,groups:m.groups,selfExits:m.selfExits})),scope:'direct-palace-edges-only'},qualification:boundary+' 按本题入口保留相关来源或落点是观易的展示筛选，不是新增作者选宫与成败规则。'});
 return {findings:[finding],evidence:[...evidence.values()]};
}
