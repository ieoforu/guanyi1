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
  if(!['number','string'].includes(typeof longitude)||!String(longitude).trim()||!Number.isFinite(Number(longitude))||Math.abs(Number(longitude))>180)throw new Error('请填写出生地经度，东经为正、西经为负，范围 −180° 至 180°。');
  const lon=Number(longitude),mean=instant+lon*4*MINUTE,eot=equationOfTime(instant);
  return {longitude:lon,longitudeCorrectionMinutes:(lon-120)*4,equationOfTimeMinutes:eot,meanSolarTime:formatZiweiTime(mean),trueSolarTime:formatZiweiTime(mean+eot*MINUTE),totalCorrectionMinutes:(lon-120)*4+eot,source:SOLAR_SOURCE};
}
// IANA includes historical offsets with seconds, e.g. Monrovia −00:44:30.
// Rounding to whole minutes can move a birth across a calendar or hour boundary.
function zoneOffsetSeconds(instant,formatter){
  const parts=Object.fromEntries(formatter.formatToParts(new Date(instant)).map(p=>[p.type,p.value]));
  const wall=Date.UTC(+parts.year,+parts.month-1,+parts.day,+parts.hour,+parts.minute,+parts.second);
  return wall/1000-Math.floor(instant/1000);
}
function offsetLabel(seconds){
  const abs=Math.abs(seconds),pad=n=>String(n).padStart(2,'0');
  return (seconds>=0?'+':'−')+pad(Math.floor(abs/3600))+':'+pad(Math.floor(abs/60)%60)+(abs%60?':'+pad(abs%60):'');
}
export function resolveBirthTime(input){
  // Legacy domestic records can omit the zone. An explicitly cleared field
  // or an overseas record must not silently become a Shanghai clock.
  const timeZone=input.timeZone===undefined&&input.province!=='overseas'?'Asia/Shanghai':input.timeZone;
  if(typeof timeZone!=='string'||!timeZone.trim())throw new Error('请填写出生地法定时区，例如 Asia/Tokyo。');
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
  const standard=input.recordBasis==='standard-beijing';
  const offsets=standard?[480*60]:[...new Set([-48,-24,0,24,48].map(h=>zoneOffsetSeconds(parsed.wallEpoch+h*60*MINUTE,formatter)))];
  const candidates=offsets.filter(offset=>standard||zoneOffsetSeconds(parsed.wallEpoch-offset*1000,formatter)===offset).map(offset=>{
    const instant=parsed.wallEpoch-offset*1000;
    return {id:`utc-${instant}`,instant:new Date(instant).toISOString(),recordOffsetMinutes:offset/60,recordOffset:offsetLabel(offset),
      standardTime:formatZiweiTime(instant+480*MINUTE),localTime:formatZiweiTime(instant+zoneOffsetSeconds(instant,formatter)*1000),correctionMinutes:480-offset/60};
  }).sort((a,b)=>a.instant.localeCompare(b.instant));
  return {...base,candidates,status:candidates.length>1?'ambiguous-clock-time':candidates.length?'resolved':'nonexistent-clock-time',reason:candidates.length>1?'法定时钟回拨产生两个绝对时刻，分别保留。':candidates.length?null:'这段钟表时间处于法定时钟跳时区间，不存在，请核实记录。'};
}

// A single minute without seconds may straddle an adopted date, birth
// slot or historical clock change. Compare all branches, including gaps.
export function crossesBirthMinute(input,start,civil){
  if(input.rangeEnd||start.precision!=='minute'||input.recordBasis==='unknown')return false;
  const solar=['mean-solar','true-solar'].includes(input.calculationBasis);
  if(solar&&(input.longitude===''||input.longitude==null))return false;
  civil??=resolveBirthTime({...input,wallTime:start.original});
  if(!solar&&civil.timeZone==='Asia/Shanghai')return false;
  const key=candidate=>{
    let wall=input.calculationBasis==='local-clock'?candidate.localTime:candidate.standardTime;
    if(solar){
      const times=solarTimes(Date.parse(candidate.instant),input.longitude);
      wall=input.calculationBasis==='true-solar'?times.trueSolarTime:times.meanSolarTime;
    }
    return [candidate.recordOffset,wall.slice(0,10),ziweiClockSlot(Number(wall.slice(11,13)))].join('|');
  };
  const end=resolveBirthTime({...input,wallTime:formatZiweiTime(start.wallEpoch+59000)});
  return civil.candidates.length!==end.candidates.length||civil.candidates.some((candidate,i)=>key(candidate)!==key(end.candidates[i]));
}
