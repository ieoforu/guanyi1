import {ziweiClockSlot,parseZiweiWallTime,resolveZiweiCivilTime,shanghaiOffsetAt} from './ziweiTime.js';
const MINUTE=60000,DAY=86400000;
export const SOLAR_SOURCE='https://gml.noaa.gov/grad/solcalc/calcdetails.html';
export const formatZiweiTime=ms=>new Date(ms).toISOString().slice(0,19);
const rad=n=>n*Math.PI/180;
// NOAA/Meeus Julian-century equation of time. Positive means apparent time ahead of mean time.
export function equationOfTime(instant){
  const t=(instant/DAY+2440587.5-2451545)/36525;
  const l=(280.46646+t*(36000.76983+t*.0003032))%360;
  const m=357.52911+t*(35999.05029-.0001537*t);
  const e=.016708634-t*(.000042037+.0000001267*t);
  const ob=23+(26+(21.448-t*(46.815+t*(.00059-t*.001813)))/60)/60;
  const y=Math.tan(rad(ob+.00256*Math.cos(rad(125.04-1934.136*t)))/2)**2;
  return 4*180/Math.PI*(y*Math.sin(2*rad(l))-2*e*Math.sin(rad(m))+4*e*y*Math.sin(rad(m))*Math.cos(2*rad(l))-.5*y*y*Math.sin(4*rad(l))-1.25*e*e*Math.sin(2*rad(m)));
}
export function solarTimes(instant,longitude){
  if(!Number.isFinite(instant))throw new Error('太阳时换算需要有效的绝对时刻。');
  if(longitude===''||longitude===null||longitude===undefined||!Number.isFinite(Number(longitude))||Math.abs(Number(longitude))>180)throw new Error('请填写出生地经度，东经为正、西经为负，范围 −180° 至 180°。');
  const lon=Number(longitude),mean=instant+lon*4*MINUTE,eot=equationOfTime(instant);
  return {longitude:lon,longitudeCorrectionMinutes:(lon-120)*4,equationOfTimeMinutes:eot,meanSolarTime:formatZiweiTime(mean),trueSolarTime:formatZiweiTime(mean+eot*MINUTE),totalCorrectionMinutes:(lon-120)*4+eot,source:SOLAR_SOURCE};
}
function zoneOffset(instant,formatter){
  const parts=Object.fromEntries(formatter.formatToParts(new Date(instant)).map(p=>[p.type,p.value]));
  const wall=Date.UTC(+parts.year,+parts.month-1,+parts.day,+parts.hour,+parts.minute,+parts.second);
  return Math.round((wall-Math.floor(instant/1000)*1000)/MINUTE);
}
export function resolveBirthTime(input){
  const timeZone=input.timeZone||'Asia/Shanghai';
  if(timeZone==='Asia/Shanghai'){
    const civil=resolveZiweiCivilTime(input);
    const candidates=civil.candidates.map(candidate=>{
      const instant=Date.parse(candidate.instant);
      return {...candidate,localTime:formatZiweiTime(instant+shanghaiOffsetAt(instant)*MINUTE)};
    });
    return {...civil,timeZone,candidates};
  }
  const parsed=parseZiweiWallTime(input.wallTime);
  let formatter;try{formatter=new Intl.DateTimeFormat('en-GB',{timeZone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});}catch{throw new Error('时区无效，请使用有效的 IANA 时区名称。');}
  if(!['legal-clock','standard-beijing','unknown'].includes(input.recordBasis))throw new Error('请选择出生记录的钟表口径。');
  const base={kind:'guanyi.ziwei.civil-time',timeZone,normalizedRecord:parsed.normalized,input:{wallTime:input.wallTime,recordBasis:input.recordBasis,timeZone},source:{title:'运行环境 IANA 时区数据（Intl）',url:'https://www.iana.org/time-zones'},candidates:[]};
  if(input.recordBasis==='unknown')return {...base,status:'held',reason:'请先核实记录使用的钟表时间口径。'};
  const offsets=input.recordBasis==='standard-beijing'?[480]:[...new Set([-48,-24,0,24,48].map(h=>zoneOffset(parsed.wallEpoch+h*60*MINUTE,formatter)))];
  const candidates=offsets.filter(offset=>input.recordBasis==='standard-beijing'||zoneOffset(parsed.wallEpoch-offset*MINUTE,formatter)===offset).map(offset=>{
    const instant=parsed.wallEpoch-offset*MINUTE;
    return {id:`utc-${instant}`,instant:new Date(instant).toISOString(),recordOffsetMinutes:offset,recordOffset:`${offset>=0?'+':'−'}${String(Math.floor(Math.abs(offset)/60)).padStart(2,'0')}:${String(Math.abs(offset)%60).padStart(2,'0')}`,standardTime:formatZiweiTime(instant+480*MINUTE),localTime:formatZiweiTime(instant+zoneOffset(instant,formatter)*MINUTE),correctionMinutes:480-offset};
  }).sort((a,b)=>a.instant.localeCompare(b.instant));
  return {...base,candidates,status:candidates.length>1?'ambiguous-clock-time':candidates.length?'resolved':'nonexistent-clock-time',reason:candidates.length>1?'夏令时回拨产生两个绝对时刻，分别保留。':candidates.length?null:'这段钟表时间处于夏令时跳时区间，不存在，请核实记录。'};
}

// Only expand an imprecise solar minute if it actually contains two
// different dates or birth slots. Solar time is monotone over one minute.
// Check each UTC offset separately during a repeated civil hour.
export function crossesSolarMinute(input,start,civil){
  if(input.rangeEnd||start.precision!=='minute'||!['mean-solar','true-solar'].includes(input.calculationBasis))return false;
  if(input.longitude===''||input.longitude==null)return false;
  civil??=resolveBirthTime({...input,wallTime:start.original});
  const key=instant=>{
    const times=solarTimes(instant,input.longitude);
    const wall=input.calculationBasis==='true-solar'?times.trueSolarTime:times.meanSolarTime;
    return wall.slice(0,10)+'|'+ziweiClockSlot(Number(wall.slice(11,13)));
  };
  return civil.candidates.some(({instant})=>{
    const first=Date.parse(instant);
    return key(first)!==key(first+59000);
  });
}
