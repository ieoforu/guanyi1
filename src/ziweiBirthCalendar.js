import {Lunar,LunarMonth} from 'lunar-javascript';
import {parseZiweiWallTime} from './ziweiTime.js';

const number=value=>['number','string'].includes(typeof value)&&String(value).trim()?Number(value):NaN;
// Calendar conversion precedes clock/solar correction and astrological rules.
// A negative month must never silently override the separate leap-month flag.
export function resolveZiweiLunarInput(input){
 const year=number(input?.lunarYear),month=number(input?.lunarMonth),day=number(input?.lunarDay);
 if(!Number.isInteger(year)||year<1950||year>2099)throw new Error('请填写1950—2099年内的农历年份。');
 if(!Number.isInteger(month)||month<1||month>12)throw new Error('请选择1—12月，闰月由“闰月”选项单独标记。');
 if(input.isLeapMonth!==undefined&&typeof input.isLeapMonth!=='boolean')throw new Error('请明确勾选或取消“闰月”。');
 const isLeapMonth=input.isLeapMonth===true,signedMonth=isLeapMonth?-month:month;
 const monthInfo=LunarMonth.fromYm(year,signedMonth),dateLabel=`${year}年${isLeapMonth?'闰':''}${month}月`;
 if(!monthInfo)throw new Error(`所填农历年份中没有${isLeapMonth?'闰':''}${month}月，请核对年份、月份和闰月标记。`);
 const monthDays=monthInfo.getDayCount();
 if(!Number.isInteger(day)||day<1||day>monthDays)throw new Error(`${dateLabel}共${monthDays}天，请填写1—${monthDays}日。`);
 const wallTime=Lunar.fromYmd(year,signedMonth,day).getSolar().toYmd()+'T'+input.time;
 const parsed=parseZiweiWallTime(wallTime);
 return {year,month,day,isLeapMonth,monthDays,wallTime,normalizedWallTime:parsed.normalized,inputLabel:`农历 ${dateLabel}${day}日 · ${parsed.normalized.slice(11)}`};
}
// Review the actual submitted packet, not the form currently being edited.
// This is display provenance, not an additional author or calendar system.
export function reviewZiweiBirthCalendar(packet){
 if(packet?.input?.calendarType!=='lunar')return null;
 try{
  const result=resolveZiweiLunarInput(packet.input),stored=parseZiweiWallTime(packet.input.wallTime).normalized;
  if(stored!==result.normalizedWallTime)throw new Error('农历原输入与本次采用的公历钟表记录不对应。');
  return {...result,status:'ready',gregorianRecord:stored.replace('T',' ')};
 }catch(e){return {status:'held',reason:e.message};}
}
