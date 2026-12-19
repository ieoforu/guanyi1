import {buildFeixingGraph} from './ziweiFeixing.js';
import {readFeixingCareerLu,FEIXING_CAREER_LU_SOURCE} from './ziweiFeixingCareerLu.js';
const fact=e=>({id:e.id,from:e.from,stem:e.stem,star:e.star,kind:e.kind,fromBranchIndex:e.fromBranchIndex,to:e.to,toBranchIndex:e.toBranchIndex});
const route=e=>`${e.from}${e.stem}干 → ${e.star}化${e.kind} → ${e.to}（${e.toBranch}）`;
const sorted=es=>es.map(fact).sort((a,b)=>a.id.localeCompare(b.id));
export function compareFeixingCareerLuCandidates(packet){
 const cs=packet?.candidates,base={source:FEIXING_CAREER_LU_SOURCE};
 const held=reason=>({...base,status:'held',reason,facets:[],candidates:[]});
 if(!Array.isArray(cs)||cs.length<2)return held('需要两份以上出生候选，才能比较事业禄条件。');
 if(cs.some(c=>!c?.id)||new Set(cs.map(c=>c.id)).size!==cs.length)return held('候选标识缺失或重复，暂不合并比较。');
 const facets=[['path','宫干禄与落宫条件'],['birth','生年禄位置'],['transport','已核宫干转运与停止位置'],['origins','完整同曜来源汇集']].map(([key,name])=>({key,name,values:[]}));
 for(const c of cs){
  const r=readFeixingCareerLu(buildFeixingGraph(c));
  const add=(key,available,value,text)=>facets.find(f=>f.key===key).values.push({candidateId:c.id,available,fact:available?value:null,text});
  if(r.status==='held'){for(const f of facets)add(f.key,false,null,r.reason);continue;}
  add('path',true,{edge:fact(r.edge),ruleId:r.rule.id,exits:r.exits},`${route(r.edge)} · ${r.rule.angle}`);
  const born=r.birth.status==='ready';
  add('birth',born,born?{edge:fact(r.birth.edge),matches:r.birth.matches}:null,born?`${route(r.birth.edge)}；${r.birth.matches?'另落官禄':'未落官禄'}`:r.birth.reason);
  const t=r.trace;
  add('transport',true,{steps:t.steps.map(s=>({edge:fact(s.edge),exits:s.exits})),stop:t.stop},`${t.steps.map(s=>route(s.edge)).join('；')}。${t.reason}`);
  add('origins',born,born?{initialPowers:sorted(t.initialPowers),origins:sorted(t.origins),steps:t.steps.map(s=>({edgeId:s.edge.id,donors:s.donors.map(d=>({edge:fact(d.edge),kind:d.kind,reused:d.reused})).sort((a,b)=>a.edge.id.localeCompare(b.edge.id)),powers:sorted(s.powers),excludedLu:sorted(s.excludedLu)}))}:null,
   born?`原始禄来源：${t.origins.slice().sort((a,b)=>a.id.localeCompare(b.id)).map(route).join('；')}。起点同曜权：${t.initialPowers.map(route).join('；')||'无'}。${t.steps.map((s,i)=>`转运${i+1}同曜禄：${s.donors.map(d=>`${route(d.edge)} · ${d.kind}${d.reused?'（已查看）':''}`).join('；')||'无'}；同曜权：${s.powers.map(route).join('；')||'无'}；异曜禄未纳入：${s.excludedLu.map(route).join('；')||'无'}。`).join('')}`:`${r.birth.reason}已知宫干转运保留，完整来源汇集暂缓比较。`);
 }
 for(const f of facets){f.availableCount=f.values.filter(v=>v.available).length;f.differentAmongAvailable=new Set(f.values.filter(v=>v.available).map(v=>JSON.stringify(v.fact))).size>1;f.status=f.values.some(v=>!v.available)?'held':f.differentAmongAvailable?'different':'same';}
 const hasDifferences=facets.some(f=>f.differentAmongAvailable),allComparable=facets.every(f=>f.status!=='held');
 return {...base,status:allComparable?(hasDifferences?'different':'same'):'held',hasDifferences,allComparable,facets,candidates:cs.map((c,i)=>({id:c.id,label:`候选${i+1}`,time:c.time?.calculationTime||'采用时间未提供',policy:c.time?.policyLabel||''})),
  summary:allComparable?(hasDifferences?'事业禄的已核条件存在候选差异。':'事业禄的已核条件在这些候选中相同。'):'存在资料待核项，保留已知差异，不判为全部一致。',
  boundary:'比较实际位置、来源身份及停止条件；相同待核项不算一致。没有选定出生时间，也没有比较职业结果或事件概率。'};
}
