import {buildZiweiMonthCalendarAsync,snapshotZiweiMonthCalendarCandidate} from './ziweiMonthCalendar.js';
import {parseZiweiWallTime} from './ziweiTime.js';
const next=d=>new Date(Date.parse(d+'T00:00:00Z')+86400000).toISOString().slice(0,10);
export async function buildZiweiMonthNavigation(candidate,date,timeIndex=0,{shouldCancel=()=>false,onProgress=()=>{},yieldControl=()=>new Promise(r=>setTimeout(r,0))}={}){
 parseZiweiWallTime(date+'T12:00');
 if(!Number.isInteger(timeIndex)||timeIndex<0||timeIndex>12)throw new Error('请选择有效查询时辰。');
 const birth=candidate?.options?.dateStr;if(!birth||date<birth)throw new Error('查询日期不能早于出生日期。');
 const snapshot=snapshotZiweiMonthCalendarCandidate(candidate),center=Number(date.slice(0,4)),rows=[];
 await yieldControl();
 for(let year=Math.max(1950,center-1,Number(birth.slice(0,4)));year<=Math.min(2099,center+1);year++){
  if(shouldCancel())return {status:'cancelled',rows:[]};
  const cal=await buildZiweiMonthCalendarAsync(snapshot,year,timeIndex,{shouldCancel,onProgress,yieldControl});
  if(cal.status==='cancelled'||shouldCancel())return {status:'cancelled',rows:[]};
  for(const s of cal.segments){
   const m=s.periods.monthly,key=JSON.stringify([s.lunarYear,s.lunarMonth,m.index,m.heavenlyStem,m.earthlyBranch,m.palaceNames,m.mutagen]);
   const previous=rows.at(-1);
   if(previous?.key===key&&next(previous.end)===s.start)previous.end=s.end;
   else rows.push({start:s.start,end:s.end,key,label:s.label,ganzhi:s.ganzhi,monthPalace:s.monthPalace});
  }
  await yieldControl();
 }
 if(shouldCancel())return {status:'cancelled',rows:[]};
 if(!rows.some(r=>r.start<=date&&r.end>=date))throw new Error('该查询时辰超出当前可核对的流月范围。');
 return {status:'ready',rows,center,timeIndex,note:'按当前候选及查询时辰的实际流月宫位、干支与四化分段；保留普通月、闰月及闰月中点差异。大限或年龄单独改变，不另算一个流月；跨公历元旦且流月事实相同则合并。切换到相邻段首日，保留查询时辰。日期段不表示事件窗口。'};
}
export function locateZiweiMonthNavigation(result,date){
 const rows=result?.status==='ready'?result.rows:[],index=rows.findIndex(r=>r.start<=date&&r.end>=date);
 return index<0?null:{current:rows[index],previous:rows[index-1]||null,next:rows[index+1]||null};
}
