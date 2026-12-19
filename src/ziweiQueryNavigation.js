import {parseZiweiWallTime} from './ziweiTime.js';

export const ZIWEI_QUERY_HOURS=Object.freeze(['早子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥','晚子']);
const DAY=86400000;

// Move the displayed civil query, never an already advanced astrological day.
// Early and late Zi are separate selectable parts of one civil day's timeline;
// a step is not a promise that every part lasts two hours. The selected chart
// engine applies its midnight/23:00 policy once, after this navigation.
// Civil month steps keep the current adopted day when possible, independently
// of the lunar/solar-term boundaries used by the chart's monthly layer.
export function shiftZiweiQuery(date,timeIndex,unit,amount){
 const current=parseZiweiWallTime(date+'T12:00');
 if(!Number.isInteger(timeIndex)||timeIndex<0||timeIndex>12)throw new Error('请先选择有效的查询时辰。');
 if(!['year','month','day','hour'].includes(unit)||![1,-1].includes(amount))throw new Error('请选择按公历年、公历月、公历日或时辰时段向前后移动一步。');
 let nextDate=date,nextTime=timeIndex,clampedDay=false;
 if(unit==='year'||unit==='month'){
  const first=new Date(Date.UTC(current.year+(unit==='year'?amount:0),current.month-1+(unit==='month'?amount:0),1));
  const year=first.getUTCFullYear(),month=first.getUTCMonth()+1,maxDay=new Date(Date.UTC(year,month,0)).getUTCDate(),day=Math.min(current.day,maxDay);
  nextDate=`${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;clampedDay=day!==current.day;
 }else{
  let days=unit==='day'?amount:0;
  if(unit==='hour'){
   nextTime+=amount;
   if(nextTime<0){nextTime=12;days=-1;}
   else if(nextTime>12){nextTime=0;days=1;}
  }
  if(days)nextDate=new Date(current.wallEpoch+days*DAY).toISOString().slice(0,10);
 }
 parseZiweiWallTime(nextDate+'T12:00');
 const clampNote=!clampedDay?'':unit==='month'?`目标月份没有${current.day}日，本次打开该月末日 ${nextDate}。`:'目标年份没有2月29日，本次打开2月28日。';
 const note=unit==='hour'?`已移至 ${nextDate} ${ZIWEI_QUERY_HOURS[nextTime]}时；按钟表时段顺序浏览，换日由当前排盘口径处理。`:`已按公历${({year:'年',month:'月',day:'日'})[unit]}移至 ${nextDate}，沿用${ZIWEI_QUERY_HOURS[nextTime]}时。${clampNote}`;
 return {date:nextDate,timeIndex:nextTime,unit,clampedDay,crossedDate:nextDate!==date,note};
}
