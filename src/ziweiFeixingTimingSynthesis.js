import {reviewFeixingTiming,FEIXING_TIMING_SOURCES} from './ziweiFeixingTiming.js';
import {createZiweiRoleScope,evidenceForZiweiFinding} from './ziweiEvidenceRoles.js';
import {reviewFeixingYear,FEIXING_YEAR_SOURCES,feixingYearFrameFact} from './ziweiFeixingYear.js';
import {FEIXING_SOURCES} from './ziweiFeixing.js';
const labels={monthly:'流月',daily:'流日',hourly:'流时'};
export function buildFeixingTimingSynthesis(candidate,periods,query){
 if(!query)return {findings:[],evidence:[]};
 let r;try{r=reviewFeixingTiming(candidate,query.date,query.timeIndex,periods);}catch(e){r={status:'held',reason:e.message};}
 const evidence=[],findings=[],roles=createZiweiRoleScope();
 const yearId='feixing:timing:year-frame',yearEvidence=r.status==='review'?{id:yearId,text:`独立年宫：${r.scope.yearGanzhi}年命在${r.yearFrame.frame.branch}；${r.scope.yearBoundary}，十二宫名按年度地支另排。`,fact:feixingYearFrameFact(r.yearFrame),source:FEIXING_YEAR_SOURCES[0],roles:[]}:null;
 if(yearEvidence)evidence.push(yearEvidence);
 for(const [i,key] of Object.keys(labels).entries()){
  const label=labels[key],source=FEIXING_TIMING_SOURCES[i===2?1:0],base={id:`source:feixing:timing:${key}`,title:`按飞星资料另核${label}位置`,source,coverageKind:'method-common',qualification:'年宫在所选年界与换日下独立排出，本命安星沿当前候选；不宣称作者完整年盘及历法已独立实现。位置公式不决定事件、成败或应期；流时起子资料另据名词解释，未用软件本层位置补齐文献规则。'};
  if(r.status!=='review'){findings.push(roles.finish({...base,status:'held',text:r.reason,refs:[]}));continue;}
  const row=r.rows.find(x=>x.key===key),s=r.scope,ref=`feixing:timing:${key}`,landing=p=>`${p.branch} → 本命${p.name}（${p.ganzhi}）`;
  const text=`本命寅宫为${s.tiger.name}，在独立排出的${s.yearGanzhi}年宫中，以流年${s.tiger.name}所在的本命${s.firstMonth.name}（${s.firstMonth.ganzhi}）起正月。${row.referenceStatus==='held'?row.reason:`${s.effectiveDate}为${s.leap?'闰':''}${s.month}月${s.day}日，本节${label}在${landing(row.referenceLanding)}；${row.comparisonStatus==='held'?row.reason:`软件${label}在${landing(row.softwareLanding)}，${row.agrees?'位置相同':'位置不同，分别保留'}。`}`}`;
  const fact={scope:'feixing-source-flow-position',key,...s,referenceStatus:row.referenceStatus,comparisonStatus:row.comparisonStatus,referenceLanding:row.referenceLanding,softwareLanding:row.softwareLanding};
  roles.record(ref,'飞星资料'+label+'公式、独立年宫与软件对照');evidence.push({id:ref,text,fact,source,roles:['飞星资料'+label+'公式、独立年宫与软件对照']});
  const yearRole='本节'+label+'所用独立年宫';roles.record(yearId,yearRole);yearEvidence.roles.push(yearRole);
  const checks=[{id:'query',text:`查询${s.queryDate}；采用${s.effectiveDate}。${r.basis.dayNote}`},{id:'year',text:`${s.yearBoundary}，${s.yearGanzhi}流年命宫采用寅起索引${s.yearIndex}；本项不另定流年年界或岁数。`},{id:'first-month',text:`本命寅宫${s.tiger.name}（${s.tiger.ganzhi}） → 同名流年宫所在本命${s.firstMonth.name}（${s.firstMonth.ganzhi}），作为正月起点。`},{id:'formula',text:row.referenceStatus==='held'?row.reason:row.rule},{id:'positions',text:row.referenceStatus==='ready'?`本节${landing(row.referenceLanding)}；${row.comparisonStatus==='ready'?'软件'+landing(row.softwareLanding):'软件对照待核'}。`:'本节未输出月、日、时位置，不以软件填补。'}];
  findings.push(roles.finish({...base,status:row.referenceStatus==='ready'&&row.comparisonStatus==='ready'?'ready':'held',text,refs:[ref,yearId],condition:fact,checks,qualification:base.qualification+' '+r.boundary}));
 }
 return {findings,evidence};
}
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
export function compareFeixingMonthReadings(records=[]){
 const values=records.map((record,i)=>{
  const f=record.result?.findings?.find(f=>f.id==='source:feixing:timing:monthly'),evidence=f?evidenceForZiweiFinding(record.result,f):[],available=f?.status==='ready'&&Boolean(f.condition)&&evidence.length>0&&evidence.every(e=>e?.fact);
  return {candidateId:record.candidateId,label:record.label||`候选${i+1}`,available,text:f?.text||record.reason||'飞星资料流月条件不足。',checks:f?.checks||[],qualification:f?.qualification||'',fact:available?canonical({condition:f.condition,evidence:evidence.map(e=>({fact:e.fact,roles:e.roles,source:e.source.url}))}):null};
 });
 const known=values.filter(v=>v.available),hasDifferences=new Set(known.map(v=>JSON.stringify(v.fact))).size>1,complete=values.length>=2&&new Set(values.map(v=>v.candidateId)).size===values.length&&known.length===values.length;
 return {status:complete?(hasDifferences?'different':'same'):'held',hasDifferences,values,source:FEIXING_TIMING_SOURCES[0],displayTitle:'飞星资料的流月位置',boundary:'本节先在所选年界下独立排年宫，再按本命寅宫宫名定位正月、顺排普通农历月。与软件、王氏斗君公式分别列状态；查询闰月或软件对照不足保留待核，相同缺资料不计一致，日期段不是事件窗口。'};
}

export function buildFeixingYearSynthesis(candidate,topic,periods,query){
 if(!query)return {findings:[],evidence:[]};
 let r;try{r=reviewFeixingYear(candidate,query.date,query.timeIndex,periods);}catch(e){r={status:'held',reason:e.message};}
 const evidence=new Map(),findings=[],roles=createZiweiRoleScope(),source=FEIXING_YEAR_SOURCES[0];
 const push=f=>findings.push(roles.finish(f)),add=(id,text,fact,role,s=source)=>{if(!evidence.has(id))evidence.set(id,{id,text,fact,source:s,roles:[]});const e=evidence.get(id);if(!e.roles.includes(role))e.roles.push(role);roles.record(id,role);return id;};
 const base={source,coverageKind:'method-common',qualification:'年界与换日沿当前设置，本命安星及出生年宫干沿候选；本项只核年宫位置、原位宫干飞化和软件对照，未核定作者完整历法、大限起运、岁数或年度事件取舍。'};
 if(r.status!=='ready'){for(const [key,title] of [['yearly-frame','按年度地支独立核对飞星年宫'],['yearly-flights','飞星年宫干与软件年干四化分别核对']])push({...base,id:'source:feixing:timing:'+key,title,status:'held',text:r.reason,refs:[]});return {findings,evidence:[]};}
 const mapping=feixingYearFrameFact(r),frameId='feixing:timing:year-frame';
 const frameText=`${r.query.effectiveDate}采用${r.frame.yearGanzhi}，流年命宫在${r.frame.branch}，对应本命${r.life.natal.name}（${r.life.natal.ganzhi}）；流年十二宫从此独立逆排。${r.softwareFrameStatus==='ready'?'软件年宫位置对应。':r.softwareReason}`;
 add(frameId,frameText,mapping,'独立年宫与本命原位对应');push({...base,id:'source:feixing:timing:yearly-frame',title:'按年度地支独立核对飞星年宫',status:r.softwareFrameStatus==='ready'?'ready':'held',text:frameText,refs:[frameId],condition:{...mapping,softwareFrameStatus:r.softwareFrameStatus},checks:r.rows.map(p=>({id:p.yearName,text:`流年${p.yearName} → 本命${p.natal.name}（${p.natal.ganzhi}）。`}))});
 const selected=[...new Set(['命宫',...(topic?.palaces||[])])],rows=r.rows.filter(p=>selected.includes(p.yearName)),refs=[add(frameId,frameText,mapping,'年度论事宫的原位与宫名')];
 const edgeRef=(e,role)=>{const {yearFrom,yearTo,...original}=e;return add('feixing:'+e.id,`${e.from}${e.stem}干 → ${e.star}化${e.kind} → ${e.to}（${e.toBranch}）`,{scope:'natal-palace-reference',...original},role,FEIXING_SOURCES[0]);};
 for(const p of rows)for(const e of p.flights)refs.push(edgeRef(e,`流年${p.yearName}所踏本命${p.natal.name}的宫干飞化`));
 const sw=r.softwareComparison,comparisonId='feixing:timing:year-stem-comparison';
 refs.push(add(comparisonId,`年宫干${sw.palaceStem}与软件年干${sw.yearStem}分别列四化。`,{scope:'feixing-year-stem-comparison',status:sw.status,palaceStem:sw.palaceStem,yearStem:sw.yearStem,reference:r.life.flights.map(e=>({kind:e.kind,star:e.star,branchIndex:e.toBranchIndex})),software:sw.rows},'年宫干四化与软件年干四化分开'));
 push({...base,id:'source:feixing:timing:yearly-flights',title:'飞星年宫干与软件年干四化分别核对',status:sw.status==='ready'?'ready':'held',text:`流年命宫踏本命${r.life.natal.name}（${r.life.natal.ganzhi}），本节取${sw.palaceStem}宫干，${r.life.flights.map(e=>e.star+'化'+e.kind+'入本命'+e.to).join('、')}。${sw.status==='ready'?`软件年度另取${sw.yearStem}年干；${sw.sameStars?'承化星恰好相同，来源仍分开。':'承化星存在差异，分别保留。'}`:sw.reason}`,refs:[...new Set(refs)],condition:{yearGanzhi:r.frame.yearGanzhi,selected,rows:rows.map(p=>({yearName:p.yearName,natal:p.natal,flights:p.flights.map(e=>({id:e.id,yearTo:e.yearTo}))})),softwareComparison:sw},checks:[...rows.flatMap(p=>p.flights.map(e=>({id:p.yearName+e.id,text:`流年${p.yearName}（本命${p.natal.name}，${e.stem}干）→ ${e.star}化${e.kind} → 本命${e.to}／流年${e.yearTo}。`}))),...sw.rows.map(e=>({id:'software:'+e.kind,text:`软件${sw.yearStem}年干：${e.star}化${e.kind} → 本命${e.natal.name}／流年${e.yearPalace}。`}))],qualification:base.qualification+' 同步列出的主题宫位采用观易主题入口，未冒充作者完整选宫。每条飞化保留本命与年度两种宫名，同一原位事实不叠加为强度。'});
 return {findings,evidence:[...evidence.values()]};
}

export function compareFeixingYearReadings(records=[]){
 const boundary='逐份比较本次日期的独立年宫与本命原位，再比较所列年度论事宫的原位宫干四化及软件年干对照。查询闰月只暂停未核定的月日时，不自动暂停年宫。两项状态分别保留；缺失、重复候选或相同待核不算一致，差异不换算事件、程度或概率。';
 const facets=[['yearly-frame','飞星年宫与本命原位'],['yearly-flights','飞星年度宫干四化及年干对照']].map(([key,displayTitle])=>{
  const values=records.map((record,i)=>{
   const f=record.result?.findings?.find(f=>f.id==='source:feixing:timing:'+key),evidence=f?evidenceForZiweiFinding(record.result,f):[];
   const available=f?.status==='ready'&&Boolean(f.condition)&&evidence.length>0&&evidence.every(e=>e?.fact);
   return {candidateId:record.candidateId,label:record.label||`候选${i+1}`,available,text:f?.text||record.reason||'飞星资料年度条件不足。',checks:f?.checks||[],qualification:f?.qualification||'',fact:available?canonical({condition:f.condition,evidence:evidence.map(e=>({fact:e.fact,roles:e.roles,source:e.source.url}))}):null};
  });
  const known=values.filter(v=>v.available),hasDifferences=new Set(known.map(v=>JSON.stringify(v.fact))).size>1;
  const complete=values.length>=2&&values.every(v=>typeof v.candidateId==='string'&&v.candidateId.length>0)&&new Set(values.map(v=>v.candidateId)).size===values.length&&known.length===values.length;
  return {key,displayTitle,ariaLabel:displayTitle+'候选核对',checkTitle:'逐项年宫与飞化',status:complete?(hasDifferences?'different':'same'):'held',hasDifferences,values,source:FEIXING_YEAR_SOURCES[0],boundary};
 });
 return {status:facets.some(f=>f.status==='held')?'held':facets.some(f=>f.status==='different')?'different':'same',hasDifferences:facets.some(f=>f.hasDifferences),facets,sources:[FEIXING_YEAR_SOURCES[0],FEIXING_YEAR_SOURCES[2],FEIXING_SOURCES[0]],boundary};
}


