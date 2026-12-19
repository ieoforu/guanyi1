import {createZiweiRoleScope} from './ziweiEvidenceRoles.js';
import {buildFeixingGraph,FEIXING_SOURCES} from './ziweiFeixing.js';
import {readFeixingRomance,FEIXING_ROMANCE_SOURCES} from './ziweiFeixingRomance.js';
export function buildZiweiRomanceSynthesis(candidate){
 const graph=buildFeixingGraph(candidate),evidence=new Map(),findings=[],reads=[];
 const roleScope=createZiweiRoleScope(),push=f=>findings.push(roleScope.finish(f));
 const ref=(e,role)=>{
  const id=`feixing:${e.id}`;
  if(!evidence.has(id))evidence.set(id,{id,text:`${e.from}${e.stem}干 → ${e.star}化${e.kind} → ${e.to}（${e.toBranch}）`,source:FEIXING_SOURCES[0],roles:[],fact:{scope:e.from==='生年'?'natal-year-reference':'natal-palace-reference',...e}});
  const row=evidence.get(id);if(!row.roles.includes(role))row.roles.push(role);roleScope.record(id,role);return id;
 };
 for(const [i,from] of ['命宫','夫妻'].entries()){
  const r=readFeixingRomance(graph,from),key=i===0?'life':'spouse',id=`source:romance:${key}`,title=i===0?'从自身出发的命宫禄':'从关系主题出发的夫妻宫禄';reads.push(r);
  if(r.status==='held'){push({id,title,status:'held',text:r.reason,refs:[],source:FEIXING_ROMANCE_SOURCES[i],qualification:'完整宫干资料不足，不补猜关系解释。'});continue;}
  push({id,title,status:'ready',text:r.angle?`${r.angle}。本条由本命${from}化禄入${r.edge.to}。`:`本盘命宫禄化入${r.edge.to}，未直接入夫妻，不套用课件“命宫化禄入夫妻”一项。`,
   refs:[ref(r.edge,from+'禄起点')],source:r.conditionSource,condition:{from,sourceUrl:r.conditionSource.url,lifeToSpouse:i===0?r.lifeCondition.matches:null,self:r.edge.self},qualification:r.boundary});
  const t=r.trace,refs=[ref(r.edge,from+'禄起点')];
  for(const p of t.initialPowers)refs.push(ref(p,from+'禄起点的同曜权'));
  for(const s of t.steps){refs.push(ref(s.edge,from+'禄的运输关系'));for(const d of s.donors)refs.push(ref(d.edge,from+'路径的同曜禄来源'));for(const p of s.powers)refs.push(ref(p,from+'禄来会后的同曜权'));for(const e of s.excludedLu)refs.push(ref(e,from+'路径的异曜禄，未纳入转运'));}
  push({id:id+'-transport',title:`沿${from}禄核对来源与停止处`,status:t.status==='ready'?'ready':'held',text:`已核转运落点：${t.steps.map(s=>s.edge.to).join(' → ')}。${t.reason}${t.status==='partial'?' '+t.natalReason:''}`,
   refs:[...new Set(refs)],source:t.source,condition:{from,sourceUrl:t.source.url,stop:t.stop,origins:t.origins.map(e=>e.id),steps:t.steps.map(s=>({edgeId:s.edge.id,donors:s.donors.map(d=>({id:d.edge.id,kind:d.kind,reused:d.reused})),excluded:s.excludedLu.map(e=>e.id)}))},qualification:t.boundary+' 两个起点分别追溯，共用路段及同一来源不累加成关系结果。'});
 }
 const valid=reads.every(r=>r.status==='ready'),born=valid&&reads[0].birth.status==='ready';
 push({id:'source:romance:birth',title:'生年禄另保留原位身份',status:born?'ready':'held',text:born?`网页十干表的生年禄在${reads[0].birth.edge.to}；这是独立于命宫、夫妻宫干禄的计算身份。`:valid?reads[0].birth.reason:'宫干与生年资料不足，暂缓本项。',
  refs:born?[ref(reads[0].birth.edge,'生年禄原位')]:[],source:FEIXING_SOURCES[0],condition:born?{scope:'natal-year-reference',sourceUrl:FEIXING_SOURCES[0].url}:null,
  qualification:'这里只保留位置，不由生年禄落点确认恋爱、婚姻或对方感受。网页表与当前所选软件四化表分别计算。'});
 const starts=valid?reads.map(r=>ref(r.edge,r.from+'禄起点')):[];
 push({id:'source:romance:integration',title:'主星结构、两种起点与年月怎样衔接',coverageKind:'product-organization',status:valid?'ready':'held',linkAnchor:true,refs:[...new Set(starts)],
  text:valid?`先读本主题主宫及三方四正，再分别看命宫禄入${reads[0].edge.to}、夫妻宫禄入${reads[1].edge.to}。两种起点即使共用承化星或运输路段，也不合成两份独立事件证据；上方年月层次仍按各自日期、宫名和四化核对。`:'关系宫干条件尚不齐备，保留已知主星与分层事实，暂不合读。',
  condition:{framework:'guanyi-source-separated',sources:FEIXING_ROMANCE_SOURCES.map(s=>s.url),starts:valid?reads.map(r=>r.edge.id):[]},
  qualification:'衔接顺序属于观易的阅读组织，不是新增的作者组合规则。未核定双方意愿、现实关系状态、成立结果及应期。 '+(graph.basis||graph.reason)});
 return {findings,evidence:[...evidence.values()],basis:graph.basis||graph.reason};
}
