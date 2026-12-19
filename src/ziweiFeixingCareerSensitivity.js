import {buildFeixingGraph} from './ziweiFeixing.js';
import {readFeixingCareerPower,FEIXING_CAREER_SOURCE} from './ziweiFeixingCareer.js';
const edgeFact=e=>({id:e.id,from:e.from,fromBranchIndex:e.fromBranchIndex,stem:e.stem,kind:e.kind,star:e.star,to:e.to,toBranchIndex:e.toBranchIndex});
const route=e=>`${e.from}${e.stem}干 → ${e.star}化${e.kind} → ${e.to}（${e.toBranch}）`;
export function compareFeixingCareerCandidates(packet){
 const cs=packet?.candidates,held=reason=>({status:'held',reason,facets:[],candidates:[],source:FEIXING_CAREER_SOURCE});
 if(!Array.isArray(cs)||cs.length<2)return held('需要两份以上出生候选，才能比较课件条件。');
 if(cs.some(c=>!c?.id)||new Set(cs.map(c=>c.id)).size!==cs.length)return held('候选标识缺失或重复，暂不合并比较。');
 const reads=cs.map(c=>({candidate:c,result:readFeixingCareerPower(buildFeixingGraph(c))}));
 const facets=[{key:'path',name:'官禄宫干、承化星与落点'},{key:'rule',name:'匹配的课件条件'},{key:'birth',name:'生年权位置与课件条件'},{key:'coFacts',name:'同星的宫干及生年来源'}].map(f=>({...f,values:[]}));
 for(const {candidate:c,result:r} of reads){
  const add=(key,available,fact,text)=>facets.find(f=>f.key===key).values.push({candidateId:c.id,available,fact:available?fact:null,text});
  if(r.status==='held'){for(const f of facets)add(f.key,false,null,r.reason);continue;}
  add('path',true,{edge:edgeFact(r.edge),exits:r.exits},route(r.edge)+(r.exits.self?' · 本宫自化':r.exits.opposite?' · 入对宫':r.exits.external?' · 向外呈现':''));
  add('rule',r.status==='ready',{sourceId:r.source.id,ruleId:r.rule.id},r.status==='ready'?`${r.rule.locator} · ${r.rule.reading}`:r.reason);
  const born=r.birth.status==='ready';
  add('birth',born,born?{edge:edgeFact(r.birth.edge),matches:r.birth.matches}:null,born?`${route(r.birth.edge)}；${r.birth.matches?'符合生年权入事业条件':'不套用生年权入事业条件'}`:r.birth.reason);
  const sorted=r.coFacts.map(edgeFact).sort((a,b)=>a.id.localeCompare(b.id));
  add('coFacts',born,sorted,born?r.coFacts.slice().sort((a,b)=>a.id.localeCompare(b.id)).map(route).join('；')||'未见其他同星来源。':`${r.birth.reason}已知宫干来源可在当前盘展开，完整同星来源暂缓比较。`);
 }
 for(const f of facets){
  f.availableCount=f.values.filter(v=>v.available).length;
  f.differentAmongAvailable=new Set(f.values.filter(v=>v.available).map(v=>JSON.stringify(v.fact))).size>1;
  f.status=f.values.some(v=>!v.available)?'held':f.differentAmongAvailable?'different':'same';
 }
 const hasDifferences=facets.some(f=>f.differentAmongAvailable),allComparable=facets.every(f=>f.status!=='held');
 return {status:allComparable?(hasDifferences?'different':'same'):'held',hasDifferences,allComparable,facets,source:FEIXING_CAREER_SOURCE,
  candidates:reads.map(({candidate:c,result:r},i)=>({id:c.id,label:`候选${i+1}`,time:c.time?.calculationTime||'采用时间未提供',policy:c.time?.policyLabel||'',status:r.status})),
  summary:allComparable?(hasDifferences?'这组候选在已核课件项目中存在差异。':'这组候选在已核课件项目中相同。'):`${hasDifferences?'已核项目存在差异；':''}存在课件或资料待核项，保留各项结果，不判为全部一致。`,
  boundary:'只比较本节已核条件及计算事实，不比较事件概率。相同报错或相同待核项不算一致；这里没有选定出生时间，也没有完成其他事业规则或年月应期验证。'};
}
