import {createZiweiRoleScope} from './ziweiEvidenceRoles.js';
import {buildFeixingGraph,FEIXING_SOURCES} from './ziweiFeixing.js';
import {readFeixingStudy,FEIXING_STUDY_SOURCES} from './ziweiFeixingStudy.js';
import {traceFeixingLu} from './ziweiFeixingLu.js';
import {appendFeixingProfileSynthesis} from './ziweiFeixingProfileSynthesis.js';
export function buildZiweiStudySynthesis(candidate){
 const graph=buildFeixingGraph(candidate),evidence=new Map(),findings=[],roleScope=createZiweiRoleScope(),push=f=>findings.push(roleScope.finish(f));
 const edgeRef=(e,role)=>{
  const id=`feixing:${e.id}`;
  if(!evidence.has(id))evidence.set(id,{id,text:`${e.from}${e.stem}干 → ${e.star}化${e.kind} → ${e.to}（${e.toBranch}）`,source:FEIXING_SOURCES[0],roles:[],fact:{scope:e.from==='生年'?'natal-year-reference':'natal-palace-reference',...e}});
  const row=evidence.get(id);if(!row.roles.includes(role))row.roles.push(role);roleScope.record(id,role);return id;
 };
 const readings=['禄','科'].map(kind=>readFeixingStudy(graph,kind));
 for(const [i,r] of readings.entries()){
  const kind=['禄','科'][i],key=['lu','ke'][i],ready=r.status==='ready';
  push({id:`source:study:${key}`,title:`父母${kind}的学习关联逐项核对`,status:ready?'ready':'held',source:r.source,refs:ready?[edgeRef(r.edge,`父母${kind}直接条件`)]:[],
   text:ready?`${r.edge.star}化${kind}从本命父母联系${r.edge.to}。${r.rule.relevanceLabel}，可从“${r.rule.angle}”这一面观察。${r.rule.relevance==='other'?'这条落宫没有被转写为学习或考试结果。':'这里的学习关联仍不足以决定考试或录取结果。'}`:r.reason,
   condition:ready?{sourceId:r.source.id,sourceUrl:r.source.url,ruleId:r.rule.id,relevance:r.rule.relevance,exits:r.exits}:null,
   checks:r.rules.map(rule=>({id:rule.id,text:`${rule.locator} · ${rule.relevanceLabel}：${rule.angle}。`})),qualification:ready?r.transferBoundary+' '+r.boundary:'完整宫干关系不足，不补猜学习条件。'});
 }
 const ke=readings[1];
 if(ke.status==='ready'){
  const born=ke.birthKe.status==='ready';
  push({id:'source:study:birth-ke',title:'生年科坐父母与宫干科分开',status:born?'ready':'held',source:FEIXING_STUDY_SOURCES.科,refs:born?[edgeRef(ke.birthKe.edge,'生年科坐父母条件')]:[],
   text:born?`生年${ke.birthKe.edge.star}化科在${ke.birthKe.edge.to}。${ke.birthKe.matches?'另符合课件的生年科坐父母一项，可从学习步骤和表达条理观察。':'未套用课件的生年科坐父母一项，不因此判断学习能力或考试结果。'}`:ke.birthKe.reason,
   condition:born?{sourceId:FEIXING_STUDY_SOURCES.科.id,matches:ke.birthKe.matches}:null,
   qualification:'本项按网页十干表另算生年科，和软件所选表及本命父母宫干科分别保留；不借盘推测父母自身命盘或他人内心，也不叠加成考试强度。'});
 }
 if(readings[0].status==='ready'){
  const t=traceFeixingLu(graph,'父母'),refs=[edgeRef(readings[0].edge,'学习入口的父母禄起点')];
  for(const s of t.steps){refs.push(edgeRef(s.edge,'父母禄的运输关系'));for(const d of s.donors)refs.push(edgeRef(d.edge,'父母禄路径中的同曜禄来源'));for(const p of s.powers)refs.push(edgeRef(p,'父母禄来会后的同曜权'));for(const e of s.excludedLu)refs.push(edgeRef(e,'同宫异曜禄，未纳入父母禄转运'));}
  for(const p of t.initialPowers||[])refs.push(edgeRef(p,'父母禄起点的同曜权'));
  push({id:'source:study:lu-transport',title:'父母禄的一般运输（未限定体用）',status:t.status==='ready'?'ready':'held',source:t.source,refs:[...new Set(refs)],
   text:`本项未限定体用或搭桥范围。已核宫干转运落点：${t.steps.map(s=>s.edge.to).join(' → ')||'待核'}。${t.reason}${t.natalReason?' '+t.natalReason:''}`,
   condition:{sourceUrl:t.source.url,stop:t.stop,steps:t.steps.map(s=>({id:s.edge.id,donors:s.donors.map(d=>({id:d.edge.id,kind:d.kind,reused:d.reused})),excluded:s.excludedLu.map(e=>e.id)})),origins:t.origins.map(e=>e.id)},
   qualification:t.boundary+' 一般禄转忌路径与父母宫课件的学习关联分别核对，不把运输落点当作录取阶段、结果或发生月份；完整来源不足继续待核。'});
 }
 appendFeixingProfileSynthesis(graph,'study','source:study',{evidence,roleScope,push});
 return {findings,evidence:[...evidence.values()],basis:graph.basis||graph.reason};
}
