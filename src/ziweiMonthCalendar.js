import {periodEngine} from './ziweiEngine.js';
import {firstZiweiQueryDate} from './ziweiPeriodBasis.js';
import {Lunar,Solar} from 'lunar-javascript';
const DAY=86400000,dateMs=date=>Date.parse(date+'T00:00:00Z'),dateText=ms=>new Date(ms).toISOString().slice(0,10);

function monthCaption(lunar){return `${lunar.getYear()}年${lunar.getMonth()<0?'闰':''}${Math.abs(lunar.getMonth())}月`;}
function signature(h,lunar){
 return JSON.stringify({lunarYear:lunar.getYear(),lunarMonth:lunar.getMonth(),scopes:['decadal','age','yearly','monthly'].map(k=>({name:h[k].name,index:h[k].index,stem:h[k].heavenlyStem,branch:h[k].earthlyBranch,age:h[k].nominalAge,mutagen:h[k].mutagen}))});
}
// A public calendar year may contain two lunar years, a leap month, or a
// solar-term boundary within a lunar month. Split on actual returned structures.
// Include every lunar/term boundary and its next day; compare equal segments.
function* monthCalendarFrames(candidate,year,timeIndex){
 if(!Number.isInteger(year)||year<1950||year>2099)throw new Error('年月浏览范围为1950—2099年。');
 if(!Number.isInteger(timeIndex)||timeIndex<0||timeIndex>12)throw new Error('请指定有效的运限时辰。');
 const start=Math.max(dateMs(`${year}-01-01`),dateMs(firstZiweiQueryDate(candidate.options,timeIndex))),end=dateMs(`${year+1}-01-01`);
 if(start>=end)throw new Error('这一公历年早于出生日期。');
 const cuts=new Set([start,end]);
 const lateForward=timeIndex===12&&candidate.options.config.dayDivide==='forward';
 const add=date=>{const ms=dateMs(date);for(const value of lateForward?[ms-DAY,ms]:[ms])if(value>start&&value<end)cuts.add(value);};
 if(year===2099&&lateForward)cuts.add(dateMs('2099-12-31'));
 for(const ly of [year-1,year,year+1]){
  for(let m=1;m<=12;m++)for(const sign of [1,-1]){
   for(const day of [1,16]){try{const l=Lunar.fromYmd(ly,m*sign,day);if(l.getYear()===ly&&l.getMonth()===m*sign&&l.getDay()===day)add(l.getSolar().toYmd());}catch{/* this lunar month does not exist */}}
  }
  for(const term of Object.values(Solar.fromYmd(ly,7,1).getLunar().getJieQiTable())){add(term.toYmd());add(term.next(1).toYmd());}
  if(candidate.options.config.ageDivide==='birthday'){
   const birth=candidate.chart.rawDates.lunarDate;
   for(const sign of [1,-1])try{const date=Lunar.fromYmd(ly,birth.lunarMonth*sign,birth.lunarDay).getSolar();add(date.toYmd());add(date.next(1).toYmd());}catch{}
  }
 }
 const bounds=[...cuts].sort((a,b)=>a-b),segments=[];
 yield {year,done:0,total:bounds.length-1};
 const engine=periodEngine(candidate.options);
 for(let i=0;i<bounds.length-1;i++){
  const from=dateText(bounds[i]),to=dateText(bounds[i+1]-DAY),effectiveDate=dateText(bounds[i]+(lateForward?DAY:0)),l=Solar.fromYmd(...effectiveDate.split('-').map(Number)).getLunar();
  // Avoid advancing a 2099 query into 2100 through the late-Zi policy.
  if(from==='2099-12-31'&&timeIndex===12&&candidate.options.config.dayDivide==='forward'){yield {year,done:i+1,total:bounds.length-1};continue;}
  const h=engine.periods(from,timeIndex),key=signature(h,l),previous=segments.at(-1);
  if(previous?.signature===key)previous.end=to;
  else segments.push({id:from,start:from,end:to,label:monthCaption(l),signature:key,periods:h,ganzhi:h.monthly.heavenlyStem+h.monthly.earthlyBranch,
    monthPalace:candidate.chart.palaces.find(p=>p.index===h.monthly.index)?.name||'未进入本层',lunarMonth:l.getMonth(),lunarYear:l.getYear()});
  yield {year,done:i+1,total:bounds.length-1};
 }
 return {year,timeIndex,segments,basis:candidate.options.config.horoscopeDivide==='exact'?'节气干支与农历月位分别保留':'农历年、月',
  note:'按所选运限时辰逐日核对公历范围；同一农历月遇年界、节气或运限变化时分段展示。日期范围不表示事件发生窗口。'};
}

// Copy only the public data needed by this calculation. A submitted candidate
// can contain functional star objects; never clone/cache the whole candidate.
export function snapshotZiweiMonthCalendarCandidate(candidate){
 return {options:structuredClone(candidate.options),chart:{rawDates:{lunarDate:structuredClone(candidate.chart.rawDates.lunarDate)},palaces:candidate.chart.palaces.map(p=>({index:p.index,name:p.name}))}};
}

export function buildZiweiMonthCalendar(candidate,year,timeIndex=0){
 const frames=monthCalendarFrames(candidate,year,timeIndex);
 for(;;){const step=frames.next();if(step.done)return step.value;}
}

// The same boundary algorithm also supports cooperative UI work. The local
// engine retains its own configuration; no calculation-scope map spans awaits.
export async function buildZiweiMonthCalendarAsync(candidate,year,timeIndex=0,{shouldCancel=()=>Boolean(false),onProgress=(_value)=>{},yieldControl=()=>new Promise(r=>setTimeout(r,0))}={}){
 const snapshot=snapshotZiweiMonthCalendarCandidate(candidate),frames=monthCalendarFrames(snapshot,year,timeIndex),cancelled=()=>({status:'cancelled',segments:[]});
 try{
  await yieldControl();let batch=0;
  for(;;){
   if(shouldCancel())return cancelled();
   const step=frames.next();if(step.done)return step.value;
   onProgress(step.value);
   if(step.value.done===0||++batch>=8){batch=0;await yieldControl();}
  }
 }finally{frames.return();}
}
