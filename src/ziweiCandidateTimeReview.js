import {birthWallTime,chartOptions,BASIS_LABELS} from './ziweiProfessionalChart.js';
import {parseZiweiWallTime} from './ziweiTime.js';
import {resolveBirthTime,solarTimes,crossesBirthMinute,formatZiweiTime} from './ziweiSolarTime.js';
import {reviewZiweiBirthCalendar} from './ziweiBirthCalendar.js';
import {ZIWEI_QUERY_HOURS} from './ziweiQueryNavigation.js';
const held=reason=>({status:'held',reason});
const close=(a,b)=>typeof a==='number'&&Number.isFinite(a)&&Math.abs(a-b)<1e-8;
// Recheck the selected sample's clock and conversion metadata, without building
// another natal chart or retaining a record. The UTC instant is the first
// sample of this candidate range, never a claim of the true birth instant.
export function reviewZiweiCandidateTime(candidate,input){
 try{
  if(!candidate?.time||!candidate.options||!input)return held('候选或原始输入未齐备。');
  const c=candidate,t=c.time,start=parseZiweiWallTime(c.recordRangeStart),end=parseZiweiWallTime(c.recordRangeEnd),submitted=birthWallTime(input),from=parseZiweiWallTime(submitted),to=parseZiweiWallTime(input.rangeEnd||submitted);
  const splitMinute=crossesBirthMinute(input,from);
  const last=to.wallEpoch+(splitMinute?59000:0);
  if(to.wallEpoch<from.wallEpoch||to.wallEpoch-from.wallEpoch>86400000||start.wallEpoch<from.wallEpoch||end.wallEpoch>last||end.wallEpoch<start.wallEpoch)return held('候选采样范围与本次提交的钟表范围不对应。');
  const onGrid=x=>(x-from.wallEpoch)%(splitMinute?1000:60000)===0||x===last;
  if(!onGrid(start.wallEpoch)||!onGrid(end.wallEpoch))return held('候选起止不在本次分钟及末端采样点上。');
  const calendar=reviewZiweiBirthCalendar({input:{...input,wallTime:input.wallTime||submitted}});
  if(calendar?.status==='held')return held(calendar.reason);
  if(!Object.hasOwn(BASIS_LABELS,input.calculationBasis)||t.calculationBasis!==input.calculationBasis)return held('候选采用的时间基准与提交资料不对应。');
  const civil=resolveBirthTime({...input,wallTime:start.normalized}),clock=civil.candidates.find(x=>x.instant===t.instant&&x.recordOffsetMinutes===t.recordOffsetMinutes);
  if(!clock||t.recordOffset!==clock.recordOffset||t.standardTime!==clock.standardTime||t.correctionMinutes!==clock.correctionMinutes||(t.localTime!==undefined&&t.localTime!==clock.localTime))return held('原记录、UTC 偏移、绝对时刻或校正后的钟表时间未相互对应。');
  const endClock=resolveBirthTime({...input,wallTime:end.normalized}).candidates.find(x=>x.recordOffsetMinutes===clock.recordOffsetMinutes);
  if(!endClock)return held('候选末端没有对应同一记录偏移的钟表时刻。');
  const hasLongitude=input.longitude!==''&&input.longitude!==undefined,solar=hasLongitude?solarTimes(Date.parse(clock.instant),input.longitude):null;
  if(solar){
   if(!t.solar||['longitude','longitudeCorrectionMinutes','equationOfTimeMinutes','totalCorrectionMinutes'].some(k=>!close(t.solar[k],solar[k]))||['meanSolarTime','trueSolarTime','source'].some(k=>t.solar[k]!==solar[k]))return held('候选太阳时或校正量与本次经度及起始绝对时刻不对应。');
  }else if(t.solar)return held('候选所列太阳时缺少对应的提交经度。');
  const calculation=point=>{
   if(input.calculationBasis==='standard-beijing')return point.standardTime;
   if(input.calculationBasis==='local-clock')return point.localTime;
   if(!hasLongitude)throw new Error('太阳时明细需要本次提交的出生地经度。');
   const s=solarTimes(Date.parse(point.instant),input.longitude);
   return input.calculationBasis==='mean-solar'?s.meanSolarTime:s.trueSolarTime;
  };
  const adopted=calculation(clock),lastAdopted=calculation(endClock);
  if(parseZiweiWallTime(t.calculationTime).normalized!==adopted)return held('本盘采用时间与原记录和所选校正基准不对应。');
  if(!['compare','midnight','zi-start'].includes(input.dayBoundary))return held('提交的换日口径未明确。');
  const allowed=value=>input.dayBoundary==='compare'?(value.slice(11,13)==='23'?['midnight','zi-start']:['midnight']):[input.dayBoundary];
  if(!allowed(adopted).includes(t.policy)||!allowed(lastAdopted).includes(t.policy))return held('候选换日分支与提交口径不对应。');
  const option=chartOptions(input,adopted,t.policy),lastOption=chartOptions(input,lastAdopted,t.policy),policy=option.config.dayDivide==='forward'?'23点换日':'0点换日';
  if(c.options.dateStr!==option.dateStr||c.options.timeIndex!==option.timeIndex||c.options.config?.dayDivide!==option.config.dayDivide||t.policyLabel!==policy||lastOption.dateStr!==option.dateStr||lastOption.timeIndex!==option.timeIndex)return held('候选日期、时辰或换日设置与采样范围未相互对应。');
  const hour=ZIWEI_QUERY_HOURS[option.timeIndex]+'时';
  if(t.hour!==hour)return held('候选所列时辰名称与本盘时辰索引不对应。');
  return {status:'ready',candidateId:c.id,recordStart:start.normalized,recordEnd:end.normalized,inputStart:from.normalized,inputEnd:formatZiweiTime(last),recordTimeZone:civil.timeZone,recordBasis:input.recordBasis==='standard-beijing'?'已还原为 UTC+8 标准时':'原始法定钟表记录',offset:'UTC'+clock.recordOffset,instant:clock.instant,standardTime:clock.standardTime,calculationTime:adopted,basis:BASIS_LABELS[input.calculationBasis],policy,hour,calendar:calendar?{inputLabel:calendar.inputLabel,gregorianRecord:calendar.gregorianRecord}:null,lunar:typeof c.chart?.lunarDate==='string'?c.chart.lunarDate:'软件农历日期待核',solar:solar?{...solar}:null};
 }catch(e){return held(e.message||'候选时间明细待核，请重新排盘。');}
}
