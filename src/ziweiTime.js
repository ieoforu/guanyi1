import {ZIWEI_TIME_VERSION,ZIWEI_TZ_VERSION,ZIWEI_TIME_SOURCE,ZIWEI_PRC_DST} from './data/ziweiTime.js';
const MINUTE=60000,HOUR=60*MINUTE;
const nominal=day=>Date.UTC(...day.split('-').map((n,i)=>i===1?Number(n)-1:Number(n)));
const transitions=ZIWEI_PRC_DST.map(row=>({...row,startUtc:nominal(row.start)+2*HOUR-8*HOUR,endUtc:nominal(row.end)+2*HOUR-9*HOUR}));
const formatWall=ms=>new Date(ms).toISOString().slice(0,19);

// Keep 00:00 (early Zi, 0) distinct from 23:00 (late Zi, 12).
export const ziweiClockSlot=hour=>Math.floor((hour+1)/2);

export function parseZiweiWallTime(value){
  if(typeof value!=='string')throw new Error('请填写完整的公历记录时间。');
  const match=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(value);
  if(!match)throw new Error('时间须为公历年月日和时分，可选秒数；不接受隐含时区。');
  const [year,month,day,hour,minute,second]=match.slice(1).map(v=>Number(v||0));
  if(year<1950||year>2099)throw new Error('当前公历核对范围为1950—2099年；其他年份需另行核查时间资料。');
  if(month<1||month>12||day<1||day>31||hour>23||minute>59||second>59)throw new Error('记录时间包含无效的年月日或时分秒。');
  const wallEpoch=Date.UTC(year,month-1,day,hour,minute,second),check=new Date(wallEpoch);
  if(check.getUTCFullYear()!==year||check.getUTCMonth()!==month-1||check.getUTCDate()!==day)throw new Error('这个公历日期不存在，请核对闰年和每月天数。');
  return {original:value,normalized:formatWall(wallEpoch),wallEpoch,precision:match[6]===undefined?'minute':'second',year,month,day,hour,minute,second};
}

export function shanghaiOffsetAt(instant){
  if(!Number.isFinite(instant))throw new Error('无效的绝对时刻。');
  return transitions.some(t=>instant>=t.startUtc&&instant<t.endUtc)?540:480;
}

export function resolveZiweiCivilTime(input){
  const parsed=parseZiweiWallTime(input?.wallTime);
  if(!['legal-clock','standard-beijing','unknown'].includes(input?.recordBasis))throw new Error('请明确出生记录的时间口径。');
  const envelope={kind:'guanyi.ziwei.civil-time',version:ZIWEI_TIME_VERSION,tzdbVersion:ZIWEI_TZ_VERSION,
    input:{wallTime:parsed.original,recordBasis:input.recordBasis},normalizedRecord:parsed.normalized,precision:parsed.precision,source:ZIWEI_TIME_SOURCE,
    scope:'本版只处理明确采用北京时间的记录，不由地点名称猜测地方时，也不代替出生记录核实。',
  };
  if(input.recordBasis==='unknown')return {...envelope,status:'held',reason:'须先确认记录采用当年的法定钟表时间，还是已经还原为UTC+8标准时；未确定前不自动扣夏令时。',candidates:[]};
  const offsets=input.recordBasis==='standard-beijing'?[480]:[480,540].filter(offset=>shanghaiOffsetAt(parsed.wallEpoch-offset*MINUTE)===offset);
  if(!offsets.length)return {...envelope,status:'nonexistent-clock-time',reason:'这个钟表时刻处于夏令时调快时跳过的一小时，在当前已声明的时间口径下不存在。请核实原记录，不能自动挪到下一小时。',candidates:[]};
  const candidates=offsets.map(offset=>{
    const instant=parsed.wallEpoch-offset*MINUTE;
    return {id:`utc-${instant}`,instant:new Date(instant).toISOString(),recordOffsetMinutes:offset,recordOffset:offset===540?'+09:00':'+08:00',
      daylightSaving:input.recordBasis==='legal-clock'&&offset===540,standardTime:formatWall(instant+8*HOUR),
      correctionMinutes:480-offset,sourceId:ZIWEI_TIME_SOURCE.id};
  }).sort((a,b)=>a.instant.localeCompare(b.instant));
  return {...envelope,status:candidates.length>1?'ambiguous-clock-time':'resolved',candidates,
    reason:candidates.length>1?'该记录处于夏令时回拨后的重复小时，对应两个不同的绝对时刻；两种结果分别保留。':null};
}
