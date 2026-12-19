import {createZiweiRoleScope} from './ziweiEvidenceRoles.js';
import {buildFeixingGraph,FEIXING_SOURCES} from './ziweiFeixing.js';
import {readFeixingCareerLu} from './ziweiFeixingCareerLu.js';
import {readFeixingCareerPower} from './ziweiFeixingCareer.js';
import {readFeixingCareerKeJi} from './ziweiFeixingCareerKeJi.js';
import {appendFeixingProfileSynthesis} from './ziweiFeixingProfileSynthesis.js';
export function buildZiweiCareerSynthesis(candidate){
 const graph=buildFeixingGraph(candidate),lu=readFeixingCareerLu(graph),power=readFeixingCareerPower(graph),evidence=new Map();
 const edgeRef=(e,role)=>{
  const id=`feixing:${e.id}`;
  if(!evidence.has(id))evidence.set(id,{id,text:`${e.from}${e.stem}干 → ${e.star}化${e.kind} → ${e.to}（${e.toBranch}）`,source:FEIXING_SOURCES[0],roles:[],fact:{scope:e.from==='生年'?'natal-year-reference':'natal-palace-reference',...e}});
  const row=evidence.get(id);if(!row.roles.includes(role))row.roles.push(role);roleScope.record(id,role);return id;
 };
 const findings=[];
 const roleScope=createZiweiRoleScope(),push=f=>findings.push(roleScope.finish(f));
 for(const [key,r] of [['lu',lu],['power',power]]){
  const title=key==='lu'?'事业禄联系哪些生活领域':'事业权联系哪些生活领域';
  if(r.status==='held'){push({id:`source:career:${key}`,title,status:'held',text:r.reason,refs:[],source:r.source,qualification:'完整宫干关系不足，本项不补猜。'});continue;}
  const ready=r.status==='ready';
  push({id:`source:career:${key}`,title,status:ready?'ready':'held',text:ready?`${key==='lu'?r.rule.angle+'。':r.rule.reading}本条从本命官禄宫干出发，实际化入${r.edge.to}。`:r.reason,
   refs:[edgeRef(r.edge,key==='lu'?'事业禄条件':'事业权条件')],source:r.source,
   condition:{sourceId:r.source.id,sourceUrl:r.source.url,ruleId:r.rule.id,exits:r.exits},
   qualification:key==='lu'?r.boundary:r.transferBoundary+' '+r.boundary});
 }
 for(const [key,kind] of [['ke','科'],['ji','忌']]){
  const r=readFeixingCareerKeJi(graph,kind),title=`事业${kind}联系哪些生活领域`;
  if(r.status==='held'){push({id:`source:career:${key}`,title,status:'held',text:r.reason,refs:[],source:r.source,qualification:'完整宫干关系不足，本项不补猜。'});continue;}
  push({id:`source:career:${key}`,title,status:'ready',text:`${r.rule.angle}。本条从本命官禄宫干出发，实际化入${r.edge.to}。${r.exits.self?'本条为官禄本宫自化。':r.exits.opposite?'本条化入官禄对宫夫妻。':''}`,
   refs:[edgeRef(r.edge,`事业${kind}条件`)],source:r.source,condition:{sourceId:r.source.id,sourceUrl:r.source.url,ruleId:r.rule.id,exits:r.exits},
   checks:r.rules.map(x=>({id:x.id,text:`${x.locator}：${x.angle}。`})),qualification:r.transferBoundary+' '+r.boundary});
  const born=r.birth.status==='ready';
  push({id:`source:career:${key}-birth`,title:`生年${kind}与宫干${kind}分别核对`,status:born?'ready':'held',
   text:born?`生年${kind}在${r.birth.edge.to}。${r.birth.matches?'另符合生年'+kind+'入事业一项，可从'+r.birth.angle+'观察。':'不套用生年'+kind+'入事业一项。'}`:r.birth.reason,
   refs:born?[edgeRef(r.birth.edge,`生年${kind}条件`)]:[],source:r.source,condition:born?{sourceId:r.source.id,matches:r.birth.matches}:null,
   qualification:'生年来源与宫干来源分别保留；采用网页十干表，不覆盖当前软件所选表，也不增加一份事件结论。'});
 }
 if(lu.status!=='held'&&power.status!=='held'){
  const born=lu.birth.status==='ready'&&power.birth.status==='ready';
  push({id:'source:career:birth',title:'生年禄权与宫干禄权分别保留',status:born?'ready':'held',
   text:born?`生年禄在${lu.birth.edge.to}、生年权在${power.birth.edge.to}。${lu.birth.matches?'另符合生年禄入事业条件。':'不套用生年禄入事业一项。'}${power.birth.matches?'另符合生年权入事业条件。':'不套用生年权入事业一项。'}`:lu.birth.reason||power.birth.reason,
   refs:born?[edgeRef(lu.birth.edge,'生年禄条件'),edgeRef(power.birth.edge,'生年权条件')]:[],source:lu.source,
   condition:born?{luMatches:lu.birth.matches,powerMatches:power.birth.matches,sources:[lu.source.url,power.source.url]}:null,
   qualification:'生年条件使用网页十干表，和上方当前排盘口径下的生年四化分别核对。二者可能因四化表不同而有差异，不互相覆盖；不把同一承化星的重现计成多份事件证据。'});
 }
 if(lu.status!=='held'){
  const t=lu.trace,complete=t.status==='ready';
  const refs=[edgeRef(lu.edge,'事业禄起点')];
  for(const s of t.steps){refs.push(edgeRef(s.edge,'禄的运输关系'));for(const d of s.donors)refs.push(edgeRef(d.edge,'同曜禄来源'));for(const p of s.powers)refs.push(edgeRef(p,'禄来会后的同曜权'));for(const e of s.excludedLu)refs.push(edgeRef(e,'同宫异曜禄，未纳入转运'));}
  for(const p of t.initialPowers)refs.push(edgeRef(p,'禄起点的同曜权'));
  push({id:'source:career:lu-transport',title:'官禄禄的一般运输（未限定体用）',status:complete?'ready':'held',text:`本项未限定体用或搭桥范围。已核宫干转运落点：${t.steps.map(s=>s.edge.to).join(' → ')}。${t.reason}${complete?'':' '+t.natalReason}`,
   refs:[...new Set(refs)],source:t.source,condition:{sourceUrl:t.source.url,stop:t.stop,steps:t.steps.map(s=>({id:s.edge.id,donors:s.donors.map(d=>({id:d.edge.id,kind:d.kind,reused:d.reused})),excluded:s.excludedLu.map(e=>e.id)})),origins:t.origins.map(e=>e.id)},
   qualification:t.boundary+' 生年来源不足时保留已知宫干事实，完整来源汇集仍待核。'});
 }
 appendFeixingProfileSynthesis(graph,'career-achievement','source:career',{evidence,roleScope,push});
 return {findings,evidence:[...evidence.values()],basis:graph.basis||graph.reason};
}
