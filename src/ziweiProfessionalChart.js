import {natalEngine,periodEngine} from './ziweiEngine.js';
import {resolveZiweiLunarInput} from './ziweiBirthCalendar.js';
import {ziweiClockSlot,parseZiweiWallTime} from './ziweiTime.js';
import {resolveBirthTime,solarTimes,formatZiweiTime,crossesBirthMinute} from './ziweiSolarTime.js';
import {ZIWEI_BRANCHES} from './ziweiBase.js';
import {ZIWEI_REPRODUCTION_TRANSFORMATIONS,ZIWEI_SOFTWARE_TRANSFORMATIONS} from './data/ziweiTransformations.js';
import {supplementalBrightness} from './data/ziweiSupplementalBrightness.js';
export const PROFESSIONAL_VERSION='GY-ZW-1.220.0';
export const ENGINE_VERSION='iztro@2.6.5';
export const MUTAGENS=['禄','权','科','忌'];
export const BASIS_LABELS={'standard-beijing':'北京时间','local-clock':'当地钟表时','mean-solar':'地方平太阳时','true-solar':'真太阳时'};
const allStars=p=>[...p.majorStars,...p.minorStars];
const palaceName=name=>name==='仆役'?'交友':name;
// Both birth forms submit the precision of the clock record. An explicit
// zero means an exact minute. The hidden solar range stays in the form only.
export function professionalFormInput(form){
  const input={...form},birthSecond=input.birthSecond;
  if(input.calendarType==='lunar')input.rangeEnd='';
  // A hidden, unfinished overseas longitude must not affect a clock-only chart.
  if(input.province==='overseas'&&!['true-solar','mean-solar'].includes(input.calculationBasis))input.longitude='';
  if(birthSecond!==''&&birthSecond!=null){
    if(!Number.isInteger(birthSecond)||birthSecond<0||birthSecond>59)throw new Error('出生秒数应为 0 至 59 的整数。');
    input.time=input.time.slice(0,5)+':'+String(birthSecond).padStart(2,'0');
  }
  return input;
}
export function birthWallTime(input){
  if(input.calendarType==='lunar')return resolveZiweiLunarInput(input).wallTime;
  return input.wallTime||(input.date+'T'+input.time);
}
export function chartOptions(input,calculationTime,policy){
  const hour=Number(calculationTime.slice(11,13));
  return {type:'solar',brightnessTable:input.brightnessTable??'extended',dateStr:calculationTime.slice(0,10),timeIndex:ziweiClockSlot(hour),gender:input.gender,fixLeap:input.leapRule!=='same-month',language:'zh-CN',
    config:{algorithm:input.algorithm||'zhongzhou',dayDivide:policy==='zi-start'?'forward':'current',yearDivide:input.yearDivide||'normal',horoscopeDivide:input.horoscopeDivide||'normal',ageDivide:input.ageDivide||'normal',
      // Adopted tables belong to this chart; editing one must never rewrite
      // canonical references, a sibling candidate or a later calculation.
      mutagens:structuredClone(input.transformationTable==='transcription'?ZIWEI_REPRODUCTION_TRANSFORMATIONS:ZIWEI_SOFTWARE_TRANSFORMATIONS)}};
}
export function normalizeProfessionalChart(data,brightnessTable='extended'){
  if(!['extended','iztro'].includes(brightnessTable))throw new Error('星曜亮度表无效。');
  const palaces=data.palaces.map(p=>{
    const branchIndex=ZIWEI_BRANCHES.indexOf(p.earthlyBranch),name=palaceName(p.name);
    // Only supplement the natal inventory. Never change iztro's global configuration
    // or use a moving palace name to look up a natal star's level.
    const supplement=s=>{
      if(brightnessTable==='iztro'||s.brightness)return s;
      const level=supplementalBrightness(s.name,branchIndex);
      return level?{...s,brightness:level}:s;
    };
    const minorStars=p.minorStars.map(supplement);
    const decorate=s=>({...s,branchIndex,branch:p.earthlyBranch,palace:name});
    return {...p,name,branchIndex,branch:p.earthlyBranch,ganzhi:p.heavenlyStem+p.earthlyBranch,isBody:p.isBodyPalace,
      minorStars,adjectiveStars:p.adjectiveStars?.map(supplement),
      majorStars:p.majorStars.filter(s=>s.type==='major').map(decorate),supportStars:[...p.majorStars.filter(s=>s.type!=='major').map(supplement),...minorStars].map(decorate)};
  });
  return {...data,brightnessTable,palaces,life:data.earthlyBranchOfSoulPalace,bodyStar:data.body,body:data.earthlyBranchOfBodyPalace,majorStars:palaces.flatMap(p=>p.majorStars),supportStars:palaces.flatMap(p=>p.supportStars)};
}
// The synchronous board and cooperative comparisons consume the same work.
// Yielding never changes a sample, grouping key, candidate order or rule.
function* professionalChartSteps(input){
  if(!['男','女'].includes(input.gender))throw new Error('请选择排盘性别，用于确定大限顺逆等规则。');
  if(!['zhongzhou','default',undefined].includes(input.algorithm))throw new Error('安星口径无效。');
  for(const k of ['yearDivide','horoscopeDivide'])if(input[k]&&!['normal','exact'].includes(input[k]))throw new Error('年界口径无效。');
  if(input.leapRule&&!['split','same-month'].includes(input.leapRule))throw new Error('闰月口径无效。');
  if(input.transformationTable&&!['software','transcription'].includes(input.transformationTable))throw new Error('四化表无效。');
  if(input.ageDivide&&!['normal','birthday'].includes(input.ageDivide))throw new Error('虚岁口径无效。');
  if(!['compare','midnight','zi-start'].includes(input.dayBoundary))throw new Error('请选择换日口径。');
  if(!Object.hasOwn(BASIS_LABELS,input.calculationBasis))throw new Error('请选择排盘时间基准。');
  const wallTime=birthWallTime(input),start=parseZiweiWallTime(wallTime);
  const civil=resolveBirthTime({...input,wallTime});
  const packet={kind:'guanyi.ziwei.professional',version:PROFESSIONAL_VERSION,engine:ENGINE_VERSION,input:{...input,wallTime},civil,candidates:[],status:'held',reason:civil.reason};
  // At minute input precision enumerate the inclusive interval, retaining each
  // distinct date/hour/policy/UTC-offset. This catches solar and DST boundaries.
  const splitMinute=crossesBirthMinute(input,start,civil);
  const end=input.rangeEnd?parseZiweiWallTime(input.rangeEnd).wallEpoch:start.wallEpoch+(splitMinute?59000:0);
  const step=splitMinute?1000:60000;
  if(end<start.wallEpoch||end-start.wallEpoch>86400000)throw new Error('出生时间范围须从起始时间往后，且不超过24小时。');
  if(input.rangeEnd&&input.calendarType==='lunar')throw new Error('时间范围比较请先切换为公历输入。');
  if((!civil.candidates.length&&!input.rangeEnd&&!splitMinute)||input.recordBasis==='unknown')return packet;
  const samples=[];for(let ms=start.wallEpoch;ms<=end;ms+=step)samples.push(ms);if(samples.at(-1)!==end)samples.push(end);
  const groups=new Map(),unavailable=new Map(),clockSegments=[];let invalidSamples=0;
  function exclude(key,time,policy,reason){
    const found=unavailable.get(key);
    if(found){found.lastTime=time;return;}
    unavailable.set(key,{firstTime:time,lastTime:time,policy,reason});
  }
  for(const [sampleIndex,ms] of samples.entries()){
    const sampled=ms===start.wallEpoch?civil:resolveBirthTime({...input,wallTime:formatZiweiTime(ms)});
    if(!sampled.candidates.length)invalidSamples++;
    if(input.rangeEnd){
      const kind=!sampled.candidates.length?'gap':sampled.candidates.length>1?'multiple':'single',recordOffsets=sampled.candidates.map(c=>c.recordOffset),stamp=formatZiweiTime(ms),last=clockSegments.at(-1);
      if(last&&last.kind===kind&&JSON.stringify(last.recordOffsets)===JSON.stringify(recordOffsets)){last.end=stamp;last.samples++;}
      else clockSegments.push({start:stamp,end:stamp,samples:1,kind,recordOffsets});
    }
    for(const c of sampled.candidates){
      const instant=Date.parse(c.instant),solar=input.longitude!==''&&input.longitude!==undefined?solarTimes(instant,input.longitude):null;
      if(['true-solar','mean-solar'].includes(input.calculationBasis)&&!solar)throw new Error(input.province==='overseas'?'太阳时排盘需要出生地经度。请在更多设置填写经度，或改用钟表时间基准。':'太阳时排盘需要出生地区提供代表经度。请选择具体地区，或改用钟表时间基准。');
      const calculationTime=input.calculationBasis==='true-solar'?solar.trueSolarTime:input.calculationBasis==='mean-solar'?solar.meanSolarTime:input.calculationBasis==='local-clock'?c.localTime:c.standardTime;
      if(Number(calculationTime.slice(0,4))<1950||Number(calculationTime.slice(0,4))>2099){
        exclude('range|'+calculationTime.slice(0,10),calculationTime,null,'时间换算后的日期超出1950—2099年。');
        continue;
      }
      parseZiweiWallTime(calculationTime);
      const hour=Number(calculationTime.slice(11,13));
      const policies=input.dayBoundary==='compare'&&hour===23?['midnight','zi-start']:[input.dayBoundary==='compare'?'midnight':input.dayBoundary];
      for(const policy of policies){
        const options=chartOptions(input,calculationTime,policy),key=[options.dateStr,options.timeIndex,policy,c.recordOffsetMinutes].join('|');
        if(options.dateStr==='2099-12-31'&&options.timeIndex===12&&policy==='zi-start'){
          exclude(key,calculationTime,policy,'23点换日将采用日期推进到2100年，超出当前公历范围。');
          continue;
        }
        if(groups.has(key)){groups.get(key).recordRangeEnd=sampled.normalizedRecord;continue;}
        groups.set(key,{id:key,recordRangeStart:sampled.normalizedRecord,recordRangeEnd:sampled.normalizedRecord,time:{...c,solar,calculationTime,calculationBasis:input.calculationBasis,policy,policyLabel:policy==='midnight'?'0点换日':'23点换日'},options});
      }
    }
    if((sampleIndex+1)%32===0||sampleIndex+1===samples.length)yield {phase:'samples',processed:sampleIndex+1,total:samples.length};
  }
  for(const c of groups.values()){
    const a=natalEngine(c.options),raw=a.toJSON();
    c.chart=normalizeProfessionalChart(raw,c.options.brightnessTable);c.decades=a.decadalList();
    c.time.lunar=raw.rawDates.lunarDate;c.time.hour=raw.time;
    packet.candidates.push(c);
    yield {phase:'charts',processed:packet.candidates.length,total:groups.size};
  }
  packet.status=!packet.candidates.length?'held':packet.candidates.length>1?'choose-candidate':'ready';
  packet.invalidSamples=invalidSamples;
  if(splitMinute)packet.splitMinute=true;
  if(unavailable.size)packet.unavailableCandidates=[...unavailable.values()];
  if(input.rangeEnd)packet.rangeCoverage={start:start.normalized,end:parseZiweiWallTime(input.rangeEnd).normalized,samples:samples.length,invalidSamples,clockSegments};
  packet.reason=!packet.candidates.length?(unavailable.values().next().value?.reason||civil.reason):packet.candidates.length>1?'时间范围、夏令时或换日产生不同候选，请分别查看。':null;
  if(splitMinute&&packet.candidates.length)packet.reason='本分钟内换算结果跨越时辰、日期或时区偏移边界，已按秒分别计算。请按原始钟表的秒数范围查看候选，或补填出生秒数。';
  return packet;
}
export function buildProfessionalChart(input){
  const work=professionalChartSteps(input);let step=work.next();
  while(!step.done)step=work.next();
  return step.value;
}
// Engine/input failures are returned separately from control callback errors.
// A cancelled request never publishes its partially constructed packet.
export async function buildProfessionalChartAsync(input,{shouldCancel=()=>Boolean(false),onProgress=(_value)=>{},yieldControl=()=>new Promise(resolve=>setTimeout(resolve,0))}={}){
  const cancelled=()=>({status:'cancelled',packet:null});
  if(shouldCancel())return cancelled();
  const work=professionalChartSteps(structuredClone(input));
  try{
    await yieldControl();
    while(!shouldCancel()){
      let step;try{step=work.next();}catch(error){return {status:'failed',error,packet:null};}
      if(step.done)return {status:'ready',packet:step.value};
      onProgress(step.value);
      await yieldControl();
    }
    return cancelled();
  }finally{work.return();}
}
export function professionalPeriods(candidate,date,timeIndex=0){
  return periodEngine(candidate.options).periods(date,timeIndex);
}
export function palaceFlights(candidate,branchIndex){
  const p=candidate.chart.palaces.find(p=>p.branchIndex===branchIndex);
  if(!p)return [];
  const table=candidate.options.config.mutagens;
  return table[p.heavenlyStem].map((name,i)=>{
    const target=candidate.chart.palaces.find(t=>allStars(t).some(s=>s.name===name));
    return {kind:MUTAGENS[i],star:name,from:p.name,fromBranch:p.branch,to:target?.name,toBranch:target?.branch,toBranchIndex:target?.branchIndex,self:target?.branchIndex===branchIndex};
  });
}
export function periodTransformations(candidate,period){
  if(!period)return [];
  return period.mutagen.map((name,i)=>{const target=candidate.chart.palaces.find(p=>allStars(p).some(s=>s.name===name));return {kind:MUTAGENS[i],star:name,palace:target?.name,branch:target?.branch};});
}






