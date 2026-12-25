import {compareZiweiQuestionWindow} from './ziweiQuestionWindow.js';
import {buildZiweiQuestionWindowNavigation} from './ziweiQuestionWindowNavigation.js';
import {collectZiweiQuestionStageTimes,scopeZiweiQuestionStageTimes} from './ziweiQuestionStageScope.js';
import {ziweiQuestionStageSubject} from './ziweiQuestionStageCatalog.js';
// Product navigation only: event/topic routes do not add any prediction rules.
import {ZIWEI_EVENT_TOPICS as routes,ZIWEI_EVENT_TOPIC_NAMES as names} from './ziweiEventTopics.js';
function parseDate(value){
 const match=/^(\d{4})-(\d{2})-(\d{2})$/.exec(value||'');if(!match)return null;
 const [y,m,d]=match.slice(1).map(Number),dt=new Date(Date.UTC(y,m-1,d));
 return dt.getUTCFullYear()===y&&dt.getUTCMonth()===m-1&&dt.getUTCDate()===d?{y,m,d}:null;
}
const pad=n=>String(n).padStart(2,'0');
export function reviewZiweiQuestionContext({result=undefined,topicId='',date='',birthDate=''}={}){
 if(result?.isExplanationReview)return {eventContexts:[],stageContexts:[],studyStageContexts:[],moveStageContexts:[],homeStageContexts:[],productStageContexts:[],productStageGroups:[],window:{status:'unclassified',hasConstraint:false},navigation:{status:'held',reason:'解释复查不把上次原话中的日期当作新事件入口。',actions:[],ranges:[]},precise:false,unmatched:[],suggestedTopics:[],currentDate:parseDate(date)?date:null,hasYears:false,yearMatches:false,blocked:false,targets:[],wideRange:false,caption:'当前只展示本次候选和日期的依据；它不自动等于上次输入、版本或判断时的依据。'};
 // An explicit empty requested set is not permission to reuse background
 // events. Older callers without this field retain their existing event set.
 const events=Array.isArray(result?.requestedEvents)?result.requestedEvents:result?.events||[],time=result?.time;
 const unmatched=events.filter(e=>routes[e.id]&&!routes[e.id].includes(topicId));
 const suggestedTopics=[...new Set(unmatched.flatMap(e=>routes[e.id]))].map(id=>({id,name:names[id],events:unmatched.filter(e=>routes[e.id].includes(id)).map(e=>e.label)}));
 const current=parseDate(date),birth=parseDate(birthDate),years=new Set(time?.years||[]),ranges=time?.yearRanges||[];
 const wideRange=ranges.some(r=>r.to-r.from>20);
 for(const r of ranges)if(r.to-r.from<=20)for(let y=r.from;y<=r.to;y++)years.add(y);
 const yearMatches=current?years.has(current.y)||ranges.some(r=>current.y>=r.from&&current.y<=r.to):false;
 const window=compareZiweiQuestionWindow(time?.sources,date);
 const stageTimes=collectZiweiQuestionStageTimes(result),stageScoped=stageTimes.length>0;
 const stageSubject=[...new Set(stageTimes.map(t=>ziweiQuestionStageSubject(t.parentEventId)))].join('与');
 const definitionBlocked=Boolean(result?.definitionReview?.issues?.length),blocked=Boolean(time?.issues?.length)||definitionBlocked||['held','conflict'].includes(window.status)||result?.timeBinding==='held'||stageTimes.some(t=>t.status==='held'),targets=[];
 const add=(target,kind,label)=>{
  if(targets.some(t=>t.date===target))return;
  const y=Number(target.slice(0,4));let reason='';
  if(stageScoped)reason=stageSubject+'各阶段分别核对，请使用对应阶段的日期入口。';
  else if(blocked)reason=definitionBlocked?'问题与发生标准尚未对应，请先核对。':'时间文字尚有待核内容，请先核对。';
  else if(y<1950||y>2099)reason='超出1950—2099年的排盘范围。';
  else if(birth&&target<birthDate)reason='该日期早于当前候选出生日期。';
  targets.push({date:target,kind,label,disabled:Boolean(reason),reason});
 };
 for(const s of time?.sources||[])for(const d of s.dates)if(d.calendar==='solar')add(d.text,'date',`核对${d.text}盘面`);
 for(const s of time?.sources||[])for(const w of s.window?.windows||[]){
  if(['month','month-range','deadline-month'].includes(w.precision))for(const d of [...new Set([w.from,w.to].filter(Boolean).map(d=>d.slice(0,7)+'-01'))])add(d,'month',`核对${d.slice(0,7)}月盘面`);
 }
 if(current)for(const y of [...years].sort((a,b)=>a-b)){
  const max=new Date(Date.UTC(y,current.m,0)).getUTCDate();
  const target=`${y}-${pad(current.m)}-${pad(Math.min(current.d,max))}`;
  add(target,'year',`切到${y}年`);
 }
 const precise=window.sources?.some(s=>s.windows.some(w=>!['year','year-range'].includes(w.precision)));
 const eventContexts=(result?.eventTimes||[]).map(t=>{const definition=result.definitionReview?.rows.find(r=>r.id===t.id);return {id:t.id,label:t.label,status:t.status,reasons:t.reasons,questionClauses:t.questionClauses,criterionClauses:t.criterionClauses,boundary:t.boundary,context:reviewZiweiQuestionContext({result:{...result,eventTimes:[],...scopeZiweiQuestionStageTimes(stageTimes,t.id),events:events.filter(e=>e.id===t.id),requestedEvents:events.filter(e=>e.id===t.id),time:t.time,timeBinding:t.status,definitionReview:{issues:definition?.reason?[definition.reason]:[]}},topicId,date,birthDate})};});
 const stageContexts=stageTimes.map(t=>{
  const context=reviewZiweiQuestionContext({result:{...result,eventTimes:[],...scopeZiweiQuestionStageTimes(),events:events.filter(e=>e.id===(t.parentEventId||'exam')),requestedEvents:events.filter(e=>e.id===(t.parentEventId||'exam')),time:t.time,timeBinding:t.status,definitionReview:{issues:t.definition?.reason?[t.definition.reason]:[]}},topicId,date,birthDate});
  if(context.precise)context.targets=context.targets.map(target=>{const status=compareZiweiQuestionWindow(t.time.sources,target.date).status;return !target.disabled&&!['inside'].includes(status)?{...target,disabled:true,reason:status==='boundary'?'本阶段边界日是否包含尚未明确。':'入口日不在本阶段已识别的期限交集内，请使用对应范围入口。'}:target;});
  return {id:t.id,key:t.key,parentEventId:t.parentEventId||'exam',label:t.label,status:t.status,timeBindingStatus:t.timeBindingStatus||'unknown',reasons:t.reasons,definition:t.definition,questionClauses:t.questionClauses,criterionClauses:t.criterionClauses,boundary:t.boundary,context};
 });
 const studyStageContexts=stageContexts.filter(s=>s.parentEventId==='exam'),moveStageContexts=stageContexts.filter(s=>s.parentEventId==='move'),homeStageContexts=stageContexts.filter(s=>s.parentEventId==='home'),productStageContexts=stageContexts.filter(s=>!['exam','move','home'].includes(s.parentEventId));
 const productStageGroups=[...new Set(productStageContexts.map(s=>s.parentEventId))].map(id=>({id,subject:ziweiQuestionStageSubject(id),rows:productStageContexts.filter(s=>s.parentEventId===id)}));
 const navigation=buildZiweiQuestionWindowNavigation({window,blocked:blocked||stageScoped,date,birthDate});
 return {eventContexts,stageContexts,studyStageContexts,moveStageContexts,homeStageContexts,productStageContexts,productStageGroups,navigation,window,precise,unmatched,suggestedTopics,currentDate:current?date:null,hasYears:years.size>0,yearMatches,blocked,targets,wideRange,
  caption:stageScoped?stageSubject+'多阶段的期限按阶段明细分别核对；总日期并集不表示每个阶段的期限与标准已对应。':eventContexts.length?'复合问题的期限按各事件明细分别核对；全部文字涉及某日不代表每项事件都在该期限内。':!current?'当前运限日期无效。':window.status==='conflict'?'问题与发生标准的具体时间范围没有交集。':window.status==='held'?'时间范围仍待明确，当前日不作为已对应期限的依据。':window.status==='boundary'?'当前浏览日位于尚未明确是否包含当日的期限边界，请核实。':precise?window.status==='outside'?`当前浏览日${date}不在所写的具体时间范围内。`:`当前浏览日${date}符合已识别的时间条件${window.openStart?'，期限起点尚未给出':''}；这里只核对这一日，不代表完整期限已核。`:!years.size?'文字尚未给出可对照的年份。':yearMatches?`当前运限日期${date}位于文字涉及的年份内，仍须核对具体期限及月段。`:`当前运限日期${date}不在文字涉及的年份内。`};
}
