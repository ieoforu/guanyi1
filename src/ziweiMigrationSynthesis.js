import {createZiweiRoleScope} from './ziweiEvidenceRoles.js';
import {buildFeixingGraph,FEIXING_SOURCES} from './ziweiFeixing.js';
import {readFeixingMigration,FEIXING_MIGRATION_SOURCE} from './ziweiFeixingMigration.js';
import {traceFeixingLu} from './ziweiFeixingLu.js';
export function buildZiweiMigrationSynthesis(candidate){
 const graph=buildFeixingGraph(candidate),evidence=new Map(),findings=[],roleScope=createZiweiRoleScope();
 const push=f=>findings.push(roleScope.finish(f));
 const edgeRef=(e,role)=>{
  const id=`feixing:${e.id}`;
  if(!evidence.has(id))evidence.set(id,{id,text:`${e.from}${e.stem}干 → ${e.star}化${e.kind} → ${e.to}（${e.toBranch}）`,source:FEIXING_SOURCES[0],roles:[],fact:{scope:e.from==='生年'?'natal-year-reference':'natal-palace-reference',...e}});
  const row=evidence.get(id);if(!row.roles.includes(role))row.roles.push(role);roleScope.record(id,role);return id;
 };
 const readings=['禄','忌'].map(kind=>readFeixingMigration(graph,kind));
 for(const [i,r] of readings.entries()){
  const kind=['禄','忌'][i],key=['lu','ji'][i],ready=r.status==='ready';
  push({id:`source:move:${key}`,title:`迁移${kind}联系哪些生活领域`,status:ready?'ready':'held',text:ready?`${r.rule.angle}。从本命迁移宫干出发，${r.edge.star}化${kind}入${r.edge.to}；本项只核这条直接联系。`:r.reason,
   refs:r.edge?[edgeRef(r.edge,`迁移${kind}直接条件`)]:[],source:r.source,
   condition:r.edge?{sourceId:r.source.id,sourceUrl:r.source.url,ruleId:r.rule?.id||null,exits:r.exits}:null,
   checks:r.rules.map(rule=>({id:rule.id,text:`${rule.locator}：${rule.angle}。`})),qualification:(r.additional||'')+' '+(r.boundary||'完整宫干关系不足，不补猜。')});
 }
 const lu=readings[0];
 if(lu.edge){
  const born=lu.natal.status==='ready',rows=lu.natal.rows.filter(e=>['禄','忌'].includes(e.kind));
  push({id:'source:move:birth-positions',title:'生年禄忌位置与迁移宫干分开',status:born?'ready':'held',source:FEIXING_SOURCES[0],refs:born?rows.map(e=>edgeRef(e,`生年${e.kind}位置，未代入迁移宫干条件`)):[],
   text:born?rows.map(e=>`生年${e.star}化${e.kind}在${e.to}（${e.toBranch}）`).join('；')+'。这些是网页十干表的生年位置，不套作迁移宫干的禄、忌条件。':lu.natal.reason,
   condition:born?{scope:'birth-positions-only',kinds:rows.map(e=>e.kind)}:null,
   qualification:'正文迁移宫干条目未在本节转写为生年入迁移的解释规则；不因两种来源同宫而累计事件强度。网页表与软件所选表分别保留。'});
  const t=traceFeixingLu(graph,'迁移'),refs=[edgeRef(lu.edge,'迁移禄起点')];
  for(const s of t.steps){refs.push(edgeRef(s.edge,'迁移禄的运输关系'));for(const d of s.donors)refs.push(edgeRef(d.edge,'迁移禄路径中的同曜禄来源'));for(const p of s.powers)refs.push(edgeRef(p,'迁移禄来会后的同曜权'));for(const e of s.excludedLu)refs.push(edgeRef(e,'同宫异曜禄，未纳入迁移禄转运'));}
  for(const p of t.initialPowers||[])refs.push(edgeRef(p,'迁移禄起点的同曜权'));
  push({id:'source:move:lu-transport',title:'沿迁移禄查看同曜来源与停止处',status:t.status==='ready'?'ready':'held',source:t.source,refs:[...new Set(refs)],
   text:`已核宫干转运落点：${t.steps.map(s=>s.edge.to).join(' → ')||'待核'}。${t.reason}${t.natalReason?' '+t.natalReason:''}`,
   condition:{sourceUrl:t.source.url,stop:t.stop,steps:t.steps.map(s=>({id:s.edge.id,donors:s.donors.map(d=>({id:d.edge.id,kind:d.kind,reused:d.reused})),excluded:s.excludedLu.map(e=>e.id)})),origins:t.origins.map(e=>e.id)},
   qualification:t.boundary+' 这条路径另用已核的一般禄转忌课件；迁移自化若未有专属释象，仍不由路径补成已核。生年来源不全时，完整来源汇集继续待核。'});
 }
 return {findings,evidence:[...evidence.values()],basis:graph.basis||graph.reason,source:FEIXING_MIGRATION_SOURCE};
}
