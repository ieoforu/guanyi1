import {professionalPeriods} from './ziweiProfessionalChart.js';
import {PROFESSIONAL_TOPICS} from './ziweiTopicCatalog.js';
import {analyzeZiweiLayers} from './ziweiDynamics.js';
import {reviewZiweiQuestionContext} from './ziweiQuestionContext.js';
import {compareZiweiQuestionWindow} from './ziweiQuestionWindow.js';
import {ZIWEI_EVENT_TOPICS} from './ziweiEventTopics.js';
import {reviewZiweiFlowMethods} from './ziweiFlowMethodReview.js';
import {ziweiPeriodSourceMonthKey as sourceMonthKey} from './ziweiPeriodSourceMonthIdentity.js';
import {snapshotZiweiComparisonCandidate} from './ziweiCandidateSnapshot.js';
const DAY=86400000,ms=d=>Date.parse(d+'T00:00:00Z'),ymd=t=>new Date(t).toISOString().slice(0,10);
const scopeKey=p=>p&&JSON.stringify([p.name,p.index,p.heavenlyStem,p.earthlyBranch,p.palaceNames,p.mutagen]);
export function ziweiQuestionPeriodTargets(candidate,interpretation,topicId,date){
 if(!interpretation?.needsEventDefinition||interpretation.isMind||interpretation.realDecision||interpretation.isExplanationReview)return [];
 const c=reviewZiweiQuestionContext({result:interpretation,topicId,date,birthDate:candidate?.options?.dateStr}),targets=[];
 const add=(id,label,context,reasons=[])=>{
  const ranges=context.navigation?.ranges||[],open=(context.window?.intersections||[]).some(r=>!r.from||!r.to),sources=(context.window?.sources||[]).map(s=>({...s,window:{windows:s.windows}}));
  const uncertain=sources.flatMap(s=>s.windows.map(w=>w.uncertainBoundary).filter(Boolean)).some(d=>ranges.some(r=>d>=r.from&&d<=r.to)&&compareZiweiQuestionWindow(sources,d).status==='boundary');
  const reason=reasons.length?reasons.join('；'):context.blocked?'本项期限或发生标准仍待核。':context.navigation?.status!=='ready'?context.navigation?.reason||'本项范围尚未明确。':open?'本项期限起点或终点尚未明确，先补齐闭合范围。':uncertain?'本项边界日是否包含尚未明确，先核清后再逐日展开整个期限。':!ranges.length?'没有本项期限内的可计算日期。':'';
  const years=[...new Set(ranges.flatMap(r=>Array.from({length:Number(r.to.slice(0,4))-Number(r.from.slice(0,4))+1},(_,i)=>Number(r.from.slice(0,4))+i)))];
  targets.push({id,label,status:reason?'held':'ready',reason,ranges,years});
 };
 const events=c.eventContexts.length?c.eventContexts:(interpretation.requestedEvents||[]).map(e=>({...e,context:c,status:c.blocked?'held':'bound',reasons:[]}));
 for(const e of events){
  if(!ZIWEI_EVENT_TOPICS[e.id]?.includes(topicId))continue;
  if(e.context.stageContexts.some(s=>s.parentEventId===e.id)){for(const s of e.context.stageContexts.filter(s=>s.parentEventId===e.id))add(s.id,s.label,s.context,s.status==='bound'&&s.definition?.status==='corresponding'?[]:s.reasons.length?s.reasons:['本阶段期限与标准尚未对应。']);}
  else{const definition=interpretation.definitionReview?.rows?.find(r=>r.id===e.id);add(e.id,e.label,e.context,e.status==='bound'&&definition?.status==='corresponding'?[]:e.reasons.length?e.reasons:[definition?.reason||'本事件期限与标准尚未对应。']);}
 }
 return targets;
}
// Every civil day is calculated at the same selected query hour. Only natal,
// decade, year and month software structures are merged, never day/hour rules.
// year='all' retains all navigable target ranges, including gaps and clipping.
export async function buildZiweiQuestionPeriodReading(candidate,interpretation,topicId,targetId,year,timeIndex,date,{includeSourceMonths=false,shouldCancel=()=>Boolean(false),onProgress=(_value)=>{},yieldControl=()=>new Promise(r=>setTimeout(r,0))}={}){
 const cancelled=()=>({status:'cancelled',segments:[]});
 if(shouldCancel())return cancelled();
 // Retain the submitted chart and question together before the first yield.
 // Decade library methods are excluded by the shared public-field snapshot.
 candidate=candidate?snapshotZiweiComparisonCandidate(candidate):candidate;
 interpretation=structuredClone(interpretation);
 const target=ziweiQuestionPeriodTargets(candidate,interpretation,topicId,date).find(t=>t.id===targetId);
 if(!target||target.status!=='ready')throw new Error(target?.reason||'请选择当前主题中期限与标准已对应的事件。');
 const allYears=year==='all',years=allYears?target.years:[year];
 if(!PROFESSIONAL_TOPICS.some(t=>t.id===topicId)||!years.length||years.some(y=>!Number.isInteger(y)||!target.years.includes(y)||y<1950||y>2099))throw new Error('请选择本项期限内的有效公历年，或核对整个所问期限。');
 if(!Number.isInteger(timeIndex)||timeIndex<0||timeIndex>12)throw new Error('请选择有效的查询时辰。');
 if(typeof includeSourceMonths!=='boolean')throw new Error('请明确是否另核指定资料的流月定位。');
 const days=[...new Set(target.ranges.flatMap(r=>{const start=allYears?ms(r.from):Math.max(ms(r.from),ms(`${year}-01-01`)),end=allYears?ms(r.to):Math.min(ms(r.to),ms(`${year}-12-31`)),out=[];for(let t=start;t<=end;t+=DAY)out.push(ymd(t));return out;}))].sort();
 const segments=[];let previousKeys=null,previousSourceKey=null,availableDays=0,sourceMonthKnownDays=0;
 await yieldControl();
 for(const [i,currentDate]of days.entries()){
  if(shouldCancel())return cancelled();
  let p,analysis,error='';try{p=professionalPeriods(candidate,currentDate,timeIndex);}catch(e){error=e.message;}
  let sourceMonth=null;
  if(includeSourceMonths){try{sourceMonth=p?reviewZiweiFlowMethods(candidate,p,{date:currentDate,timeIndex}).facets.find(f=>f.key==='monthly'):null;}catch(e){sourceMonth={status:'held',hasDifferences:false,values:[],summary:e.message};}if(!sourceMonth)sourceMonth={status:'held',hasDifferences:false,values:[],summary:error||'本日流月定位资料不足。'};if(['same','different'].includes(sourceMonth.status))sourceMonthKnownDays++;}
  const keys=p?Object.fromEntries(['decadal','yearly','monthly'].map(k=>[k,scopeKey(p[k])])):null,sourceKey=sourceMonthKey(sourceMonth),key=p?JSON.stringify([keys,p.age?.nominalAge,sourceKey]):null,previous=segments.at(-1);
  if(key&&previous?.status==='ready'&&previous.key===key&&ms(currentDate)===ms(previous.end)+DAY){previous.end=currentDate;previous.days++;availableDays++;}
  else{
   if(p)analysis=analyzeZiweiLayers(candidate,topicId,p,{date:currentDate,timeIndex});
   const ready=analysis&&analysis.scopes.every(s=>s.status!=='held');
   if(ready)availableDays++;
   segments.push({id:currentDate,start:currentDate,end:currentDate,days:1,key,status:ready?'ready':'held',reason:error||analysis?.scopes.filter(s=>s.status==='held').map(s=>s.reason).join('；')||'',age:p?.age?.nominalAge??null,sourceMonth,sourceMonthChanged:Boolean(previous&&ms(currentDate)===ms(previous.end)+DAY&&sourceKey!==previousSourceKey),
    changedLayers:keys&&previousKeys&&previous&&ms(currentDate)===ms(previous.end)+DAY?Object.keys(keys).filter(k=>keys[k]!==previousKeys[k]):[],scopes:analysis?.scopes||[],interactions:analysis?.interactions||[]});
  }
  previousKeys=keys;previousSourceKey=sourceKey;onProgress({done:i+1,total:days.length});if(i%7===6)await yieldControl();
 }
 if(shouldCancel())return cancelled();
 const rangeLimited=target.ranges.some(r=>r.limitedStart||r.limitedEnd);
 return {status:availableDays===days.length&&(!includeSourceMonths||sourceMonthKnownDays===days.length)?'ready':'partial',targetId,label:target.label,topicId,year,years,coverage:allYears?'target-ranges':'selected-year',rangeLimited,timeIndex,segments,requestedDays:days.length,availableDays,includeSourceMonths,sourceMonthKnownDays,ranges:target.ranges,
  scope:'software-natal-decade-year-month',boundary:(includeSourceMonths?'另逐日核指定王氏文献与张世贤网页的有限流月位置公式；其原位、公式与待核范围也参与分段，不由软件月界代替。软件盘面仍用已选配置，来源缺项不借另一资料补齐，跨体系事件合读继续暂缓。':'')+'逐日计算当前已选候选在本项闭合期限、'+(allYears?'全部可计算年份':'所选公历年')+'和固定查询时辰下的本命、大限、流年、流月。结构相同时合并连续日期；跨年不凭公历元旦强行分段，分离范围之间的空档不补算。段首展示该段共同的年/月层联系。未计算流日、流时的逐日解释，也未将王氏或张氏完整事件规则套入分段。'+(allYears?'本次覆盖上方列出的全部可计算范围，不代表其他事件或其他候选已核。':'这里只覆盖所选一年，不代表其他年份或其他候选已核。')+(rangeLimited?'所列范围已按当前候选出生日期及1950—2099排盘界限裁切，不把边界外日期写成已核。':'')+'分段、持续或变化都不作为事件结果、强弱或发生窗口，不保存浏览记录。'};
}
