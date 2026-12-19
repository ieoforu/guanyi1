import {reviewWangTiming,WANG_TIMING_SOURCE} from './ziweiWangTiming.js';
import {ZIWEI_BRANCHES,ZIWEI_PALACE_NAMES} from './ziweiBase.js';
import {createZiweiRoleScope,evidenceForZiweiFinding} from './ziweiEvidenceRoles.js';
const mod=n=>(n%12+12)%12;
export function buildWangTimingSynthesis(candidate,periods,query){
 if(!query)return {findings:[],evidence:[]};
 const base={id:'source:wang:timing:monthly',title:'按文献斗君公式核对流月命宫',source:WANG_TIMING_SOURCE,coverageKind:'method-common',
  qualification:'公式只定位流月命宫，不决定事件月份。流年地支及年界沿当前所选口径，出生月与时支沿当前候选；未将这几项借用条件称为文献完整历法或安星。主题宫名按本命原位说明，不补造流月十二宫或作者的月度四化判法。'};
 const held=reason=>({findings:[{...base,status:'held',text:reason,refs:[],referenceRoles:{}}],evidence:[]});
 let review;try{review=reviewWangTiming(candidate,query.date,query.timeIndex,periods);}catch(e){return held(e.message);}
 if(review.status!=='review')return held(review.reason);
 const ps=candidate?.chart?.palaces;
 if(!Array.isArray(ps)||ps.length!==12||new Set(ps.map(p=>p.branchIndex)).size!==12||new Set(ps.map(p=>p.index)).size!==12||new Set(ps.map(p=>p.name)).size!==12||ps.some(p=>!Number.isInteger(p.index)||p.index<0||p.index>11||p.branchIndex!==mod(p.index+2)||p.branch!==ZIWEI_BRANCHES[p.branchIndex]||!ZIWEI_PALACE_NAMES.includes(p.name)))return held('本命十二宫名、地支或寅起索引不对应，暂缓流月原位说明。');
 const r=review.rows.find(r=>r.key==='monthly'),s=review.scope;
 if(!r)return held('文献流月位置未形成，暂缓比较。');
 const target=ps.find(p=>p.branch===r.branch),software=ps.find(p=>p.branch===r.softwareBranch);
 const pack=p=>p?{name:p.name,ganzhi:p.ganzhi,index:p.index,branchIndex:p.branchIndex}:null;
 const fact={scope:'source-month-position',queryDate:query.date,timeIndex:query.timeIndex,effectiveDate:s.effectiveDate,yearBranch:s.yearBranch,birthMonth:s.birthMonth,birthHour:s.birthHour,doujun:s.doujun,month:s.month,leap:s.leap,leapHalf:s.leap?(s.day>15?'后半':'前半'):null,branch:r.branch,softwareBranch:r.softwareBranch,referenceLanding:pack(target),softwareLanding:pack(software),yearBoundary:s.yearBoundary};
 const scope=createZiweiRoleScope(),ref='wang:timing:monthly';scope.record(ref,'文献流月命宫公式与软件对照');
 const text=`${s.effectiveDate}（${s.lunar}），按${s.yearBranch}年支、出生农历${s.birthMonth}月及${ZIWEI_BRANCHES[s.birthHour]}时支，斗君在${s.doujun}；本节流月命宫在${r.branch}，对应本命${target.name}（${target.ganzhi}）。${r.status==='held'?(r.softwareReason||'软件流月位置缺失或无效。')+' 不能判断双方是否一致。':`软件流月命宫在${r.softwareBranch}，对应本命${software.name}（${software.ganzhi}），${r.agrees?'位置相同':'存在差异，分别保留'}。`}`;
 const evidence=[{id:ref,text,fact,roles:['文献流月命宫公式与软件对照'],source:WANG_TIMING_SOURCE}];
 const checks=[{id:'inputs',text:`查询日${query.date}，采用日${s.effectiveDate}；${s.yearBoundary}；出生农历${s.birthMonth}月、${ZIWEI_BRANCHES[s.birthHour]}时支。`},{id:'formula',text:`${r.rule} 当年斗君${s.doujun}，采用${s.leap?'闰':''}${s.month}月${s.leap?'（'+(s.day>15?'后半':'前半')+'）':''}，得${r.branch}。`},{id:'reference',text:`文献公式${r.branch} → 本命${target.name}（${target.ganzhi}）。`},{id:'software',text:r.status==='held'?'软件对照待核，不以无结果当作存在差异。':`软件${r.softwareBranch} → 本命${software.name}（${software.ganzhi}）；${r.agrees?'位置相同':'位置不同'}。`}];
 return {findings:[scope.finish({...base,status:r.status,text,refs:[ref],condition:fact,checks})],evidence};
}

const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])])):value;
export function compareWangMonthReadings(records=[]){
 const values=records.map((record,i)=>{
  const f=record.result?.findings?.find(f=>f.id==='source:wang:timing:monthly');
  const evidence=f?evidenceForZiweiFinding(record.result,f):[];
  const available=f?.status==='ready'&&Boolean(f.condition)&&evidence.length>0&&evidence.every(e=>e?.fact);
  return {candidateId:record.candidateId,label:record.label||`候选${i+1}`,available,text:f?.text||record.reason||'文献流月资料不足。',checks:f?.checks||[],qualification:f?.qualification||'',
   fact:available?canonical({condition:f.condition,evidence:evidence.map(e=>({fact:e.fact,roles:e.roles,source:e.source?.url}))}):null};
 });
 const known=values.filter(v=>v.available),hasDifferences=new Set(known.map(v=>JSON.stringify(v.fact))).size>1;
 const complete=values.length>=2&&new Set(values.map(v=>v.candidateId)).size===values.length&&known.length===values.length;
 return {status:complete?(hasDifferences?'different':'same'):'held',hasDifferences,values,source:WANG_TIMING_SOURCE,
  boundary:'这里独立比较文献斗君／流月公式的输入、位置和本命原位，未比较其他作者的完整月度判法。软件盘面与文献公式各自列状态；相同缺资料不计一致，位置相同也不代表事件会在这一段发生。'};
}
