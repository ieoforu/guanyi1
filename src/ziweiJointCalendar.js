import {compareZiweiCandidates} from './ziweiDynamics.js';
import {buildZiweiMonthCalendarAsync} from './ziweiMonthCalendar.js';
import {snapshotZiweiComparisonCandidate} from './ziweiCandidateSnapshot.js';
const DAY=86400000,ms=d=>Date.parse(d+'T00:00:00Z'),ymd=t=>new Date(t).toISOString().slice(0,10);
export async function buildZiweiJointCalendar(packet,topicId,year,timeIndex=0,{onProgress=(_value)=>{},shouldCancel=()=>Boolean(false),yieldControl=()=>new Promise(resolve=>setTimeout(resolve,0))}={}){
 if(!Number.isInteger(year)||year<1950||year>2099)throw new Error('共同分段年份须在1950—2099年内。');
 if(!Number.isInteger(timeIndex)||timeIndex<0||timeIndex>12)throw new Error('请指定有效的运限时辰。');
 const submitted=packet?.candidates;
 if(!Array.isArray(submitted)||submitted.length<2||submitted.some(c=>!c?.id)||new Set(submitted.map(c=>c.id)).size!==submitted.length)throw new Error('需要两份以上标识独立的出生候选。');
 // Freeze this request before its first cooperative yield. Later edits never
 // enter only some candidates or only the source comparisons of the same run.
 const cs=submitted.map(snapshotZiweiComparisonCandidate),snapshot={candidates:cs,input:{rangeEnd:packet.input?.rangeEnd}};
 const cancelled=()=>({status:'cancelled',segments:[]});
 const start=ms(`${year}-01-01`),end=ms(`${year+1}-01-01`),cuts=new Set([start,end]),calendars=[],cache=new Map();
 for(let i=0;i<cs.length;i++){
  if(shouldCancel())return cancelled();
  const c=cs[i];let record,progressFailed=false;
  try{
   const key=JSON.stringify([c.options,c.chart.rawDates.lunarDate,c.chart.palaces.map(p=>[p.index,p.name]).sort((a,b)=>a[0]-b[0])]);
   if(!cache.has(key)){
    const calendar=await buildZiweiMonthCalendarAsync(c,year,timeIndex,{shouldCancel,yieldControl,onProgress:p=>{try{onProgress({...p,phase:'calendar-boundaries',candidate:i+1,candidates:cs.length});}catch(e){progressFailed=true;throw e;}}});
    if(calendar.status==='cancelled'||shouldCancel())return cancelled();
    cache.set(key,calendar);
   }
   record={candidate:c,calendar:cache.get(key),reason:''};
   for(const s of record.calendar.segments){cuts.add(ms(s.start));cuts.add(ms(s.end)+DAY);}
  }catch(e){if(progressFailed)throw e;record={candidate:c,calendar:null,reason:e.message};}
  calendars.push(record);onProgress({phase:'calendars',done:i+1,total:cs.length});await yieldControl();
 }
 const bounds=[...cuts].filter(n=>n>=start&&n<=end).sort((a,b)=>a-b),segments=[];
 for(let i=0;i<bounds.length-1;i++){
  if(shouldCancel())return cancelled();
  const from=ymd(bounds[i]),to=ymd(bounds[i+1]-DAY);
  const states=calendars.map(({candidate:c,calendar,reason})=>{
   const s=calendar?.segments.find(s=>s.start<=from&&s.end>=to);
   return {candidateId:c.id,available:Boolean(s),label:s?`${s.label} · ${s.ganzhi}月 · 月命入本命${s.monthPalace}`:'',signature:s?.signature||null,
    reason:s?'':reason||(from<c.options.dateStr?'早于本候选出生日期。':'该日期不在本候选可查询范围内。')};
  });
  let comparison=null,reason='';try{comparison=compareZiweiCandidates(snapshot,topicId,from,timeIndex);}catch(e){reason=e.message;}
  for(const state of states){
   const unavailable=comparison?.rows.flatMap(r=>r.facets.filter(f=>['decadal','yearly','monthly'].includes(f.key)).flatMap(f=>f.values)).find(v=>v.candidateId===state.candidateId&&!v.available);
   if(unavailable){state.available=false;state.reason=unavailable.text;state.signature=null;}
  }
  const rows=(comparison?.rows||[]).map(r=>({name:r.name,status:r.status,facets:r.facets.map(f=>({key:f.key,name:f.name,status:f.status,...(f.status==='held'&&f.hasDifferences?{hasDifferences:true,differencePairs:f.differencePairs}: {})}))}));
  const hasDifferences=rows.some(r=>r.facets.some(f=>f.status==='different'||f.hasDifferences));
  const complete=states.every(s=>s.available)&&rows.length>0&&rows.every(r=>r.status!=='held');
  segments.push({id:from,start:from,end:to,states,rows,sourceMonth:comparison?.sourceMonth||null,sourceFeixingMonth:comparison?.sourceFeixingMonth||null,sourceFeixingYear:comparison?.sourceFeixingYear||null,sourceFeixingLayers:comparison?.sourceFeixingLayers||null,hasDifferences,reason,status:complete?(hasDifferences?'different':'same'):'held'});
  onProgress({phase:'segments',done:i+1,total:bounds.length-1});await yieldControl();
 }
 if(shouldCancel())return cancelled();
 return {status:'ready',year,timeIndex,topic:topicId,segments,
  candidates:cs.map((c,i)=>({id:c.id,label:`候选${i+1}`,time:c.time?.calculationTime||'',policy:c.time?.policyLabel||''})),
  boundary:'日期切分取所有候选实际月段的共同边界。软件盘面、王氏文献斗君／流月公式、飞星资料流月、年度年宫／宫干四化及大限与跨层取舍分别列核对状态；不把软件已核当作文献已核，也不把一份资料已核当作另一份已核。相同报错不算一致。日期段不是事件窗口，相同或不同均不换算概率。'};
}

