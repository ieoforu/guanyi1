import {assertZiweiQuery} from './ziweiPeriodBasis.js';
import {reviewZiweiQuestionContext} from './ziweiQuestionContext.js';
import {buildZiweiMonthCalendarAsync} from './ziweiMonthCalendar.js';
import {analyzeZiweiLayers} from './ziweiDynamics.js';
import {reviewReadingChart} from './ziweiReadingLens.js';
import {PROFESSIONAL_TOPICS} from './ziweiTopicCatalog.js';

const day=86400000;
const next=date=>new Date(Date.parse(date)+day).toISOString().slice(0,10);
const held=reason=>({status:'held',reason,segments:[]});
export function observationRequest({candidate,topicId,interpretation,date,timeIndex,guide}){
  const topic=PROFESSIONAL_TOPICS.find(t=>t.id===topicId);
  if(!topic||!guide.plan.canTime||guide.boundary||['review','health'].includes(topicId))
    return held(guide.boundary||guide.plan.cause||'只核对本命结构。');
  const ctx=interpretation?reviewZiweiQuestionContext({result:interpretation,topicId,date,birthDate:candidate.options.dateStr}):null;
  // A stage's agreed interval takes precedence over a proposed parent interval.
  const context=ctx?.stageContexts?.[0]?.context??ctx;
  if(ctx?.blocked||ctx?.stageContexts?.length>1||context?.blocked||ctx?.unmatched?.length)
    return held('待核的事件或阶段不能合并推算。');
  const window=context?.window;
  const year=String(date).slice(0,4);
  let from=year+'-01-01',to=year+'-12-31',source='所选公历年';
  if(window?.hasConstraint){
    const unique=new Map((window.intersections||[]).map(w=>[w.from+'|'+w.to,w]));
    if(window.status!=='inside'||unique.size!==1)return held('请选定一个明确且连续的观察期。');
    ({from,to}=[...unique.values()][0]);
    if(!from||!to||window.sources?.some(s=>s.windows.some(w=>w.uncertainBoundary&&w.uncertainBoundary>=from&&w.uncertainBoundary<=to)))
      return held('请写明观察期的首尾日期以及是否包含边界日。');
    source='问题与发生标准的交集';
  }else if(interpretation?.needsEventDefinition||interpretation?.asksExact||ctx?.hasYears){
    return held('请写明观察范围，避免用浏览年份替代提问期限。');
  }
  try{
    assertZiweiQuery(candidate.options,from,timeIndex);
    assertZiweiQuery(candidate.options,to,timeIndex);
    assertZiweiQuery(candidate.options,date,timeIndex);
  }catch(e){return held(e.message);}
  if(date<from||date>to)return held('所选日期不在这段时间内。');
  const days=1+(Date.parse(to)-Date.parse(from))/day;
  if(!Number.isInteger(days)||days<1||days>366)return held('请将观察范围缩小到连续的 366 天以内。');
  return {status:'ready',from,to,timeIndex,topicId,anchor:topic.palaces[0],source,days};
}

function readSegment(candidate,segment,request){
  const {topicId,timeIndex,anchor}=request;
  // Regenerate the four physical origins through the same checks as a point
  // reading. A calendar row cannot supply a conclusion on its own.
  const data=analyzeZiweiLayers(candidate,topicId,segment.periods,{date:segment.start,timeIndex});
  if(data.scopes.some(s=>s.status!=='ready'))return held(data.scopes.find(s=>s.status!=='ready').reason||'部分运限不能核对。');
  const bands=data.scopes.map(s=>{
    const direct=s.rows.filter(r=>r.palace===anchor);
    const moving=s.rows.filter(r=>r.palace!==anchor&&r.layerPalace===anchor);
    return {key:s.key,name:s.name,ganzhi:s.ganzhi||'',
      direct:direct.map(r=>({star:r.star,kind:r.kind})),
      moving:moving.map(r=>r.star+'化'+r.kind+'在本命'+r.palace)};
  });
  const dynamic=bands.slice(1);
  const tracing=dynamic.filter(b=>b.direct.length).map(b=>b.name);
  const marks=dynamic.flatMap(b=>b.direct),kinds=new Set(marks.map(m=>m.kind));
  const repeated=[...new Set(marks.filter(m=>marks.filter(t=>t.star===m.star).length>1).map(m=>m.star))];
  const mixed=kinds.has('忌')&&kinds.size>1;
  const caption=tracing.length?'本命'+anchor+'有'+tracing.join('、')+'直接落入':'本命'+anchor+'无运限四化直接落入';
  const summary=mixed?'同时涉及变化与成本，分别核对':!tracing.length?'未见直接联系':
    tracing.length===1?'仅'+tracing[0]+'直接联系':tracing.join('、')+'同落主宫';
  return {status:'ready',bands,caption,summary,repeated,mixed,label:segment.label,
    from:segment.start<request.from?request.from:segment.start,to:segment.end>request.to?request.to:segment.end};
}

export async function traceObservationWindow(input,{cancelled=()=>Boolean(false),progress=(_value)=>{},yieldControl=()=>new Promise(r=>setTimeout(r,0))}={}){
  const stop=()=>({status:'cancelled',segments:[]});
  if(cancelled())return stop();
  const request=observationRequest(input);
  if(request.status!=='ready')return request;
  const {candidate}=input,review=reviewReadingChart(candidate);
  if(review.status!=='ready')return held(review.reason);
  const captured=JSON.stringify(candidate.options);
  const stale=()=>cancelled()||captured!==JSON.stringify(candidate.options);
  const segments=[];
  let cursor=request.from;
  for(let year=+request.from.slice(0,4);year<=+request.to.slice(0,4);year++){
    const calendar=await buildZiweiMonthCalendarAsync(candidate,year,request.timeIndex,
      {shouldCancel:stale,yieldControl,onProgress:p=>progress(year+' 年 · 核对历法分界 '+p.done+' / '+p.total)});
    if(stale()||calendar.status==='cancelled')return stop();
    const rows=calendar.segments.filter(s=>s.end>=request.from&&s.start<=request.to);
    for(const [i,row] of rows.entries()){
      progress(year+' 年 · 比较运限 '+(i+1)+' / '+rows.length);
      await yieldControl();
      if(stale())return stop();
      const segment=readSegment(candidate,row,request);
      if(segment.status!=='ready')return segment;
      if(segment.from!==cursor||segment.to<segment.from)return held('范围不连续，先核对历法与出生时段。');
      cursor=next(segment.to);
      segments.push(segment);
    }
  }
  if(stale())return stop();
  if(cursor!==next(request.to)||reviewReadingChart(candidate).status!=='ready')return held('盘面或时间范围未能完整复核。');
  return {...request,segments};
}
