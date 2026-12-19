import {Solar} from 'lunar-javascript';
import {resolveZiweiCivilTime,parseZiweiWallTime} from './ziweiTime.js';
import {ZIWEI_TIME_VERSION,ZIWEI_CALENDAR_SOURCES} from './data/ziweiTime.js';
import {buildZiweiBase,ZIWEI_BRANCHES} from './ziweiBase.js';
const DAY=86400000;
const dateEpoch=date=>Date.UTC(...date.split('-').map((n,i)=>i===1?Number(n)-1:Number(n)));
export const ZIWEI_CALENDAR_ENGINE='lunar-javascript@1.7.8';

export function ziweiLunarDate(solarDate){
  const p=parseZiweiWallTime(solarDate+'T12:00:00');
  const lunar=Solar.fromYmd(p.year,p.month,p.day).getLunar();
  return {year:lunar.getYear(),month:Math.abs(lunar.getMonth()),day:lunar.getDay(),leap:lunar.getMonth()<0};
}

export function buildZiweiCalendar(input){
  if(!['midnight','zi-start','compare'].includes(input?.dayBoundary))throw new Error('请选择0点换日、23点换日或保留两种口径。');
  if(!['standard-beijing','true-solar'].includes(input?.calculationBasis))throw new Error('请明确排盘使用的时间基准。');
  const civil=resolveZiweiCivilTime(input);
  const envelope={kind:'guanyi.ziwei.calendar-research',version:ZIWEI_TIME_VERSION,calendarEngine:ZIWEI_CALENDAR_ENGINE,
    input:{...civil.input,dayBoundary:input.dayBoundary,calculationBasis:input.calculationBasis},civil,candidates:[],formalEligible:false,
    calendarSources:ZIWEI_CALENDAR_SOURCES,
    verificationScope:'现有独立历表核对范围为2023和2024两整年；不将该范围外的计算写成已经独立核验。',
    boundary:'时间事实与换日选择分别保存。这里是研究试算，未冻结中州或飞星的完整排盘口径，也未形成命理判断。',
  };
  if(!civil.candidates.length)return {...envelope,status:'held',reason:civil.reason};
  if(input.calculationBasis==='true-solar')return {...envelope,status:'held',reason:'真太阳时口径尚未核定，出生地、经度及均时差也未核验；保留已还原的绝对时刻，不自动代入标准时试算。'};
  const candidates=[];
  for(const time of civil.candidates){
    const parsed=parseZiweiWallTime(time.standardTime),standardSolarDate=time.standardTime.slice(0,10),standardLunar=ziweiLunarDate(standardSolarDate);
    const recordSolarDate=civil.normalizedRecord.slice(0,10),recordLunar=ziweiLunarDate(recordSolarDate);
    const policies=input.dayBoundary==='compare'&&parsed.hour===23?['midnight','zi-start']:[input.dayBoundary==='compare'?'midnight':input.dayBoundary];
    for(const policy of policies){
      const shift=policy==='zi-start'&&parsed.hour===23?1:0;
      const calculationDate=new Date(dateEpoch(standardSolarDate)+shift*DAY).toISOString().slice(0,10);
      // Do not silently extrapolate beyond the admitted calendar range at a day boundary.
      if(+calculationDate.slice(0,4)>2099)return {...envelope,status:'held',reason:'所选换日口径包含2100年的排盘日期，超过当前范围；未舍弃这一分歧后强给唯一候选。'};
      const lunar=ziweiLunarDate(calculationDate),hourIndex=Math.floor((parsed.hour+1)/2)%12;
      const baseInput={lunarMonth:lunar.month,monthKind:lunar.leap?'leap':'regular',hours:[hourIndex]};
      candidates.push({id:`${time.id}-${policy}`,timeId:time.id,recordOffset:time.recordOffset,daylightSaving:time.daylightSaving,
        instant:time.instant,standardTime:time.standardTime,recordSolarDate,recordLunar,standardSolarDate,standardLunar,calculationDate,lunar,
        policy,policyLabel:policy==='midnight'?'0点换日':'23点换日',policiesEquivalent:input.dayBoundary==='compare'&&parsed.hour!==23,
        dateShiftDays:shift,hourIndex,hour:ZIWEI_BRANCHES[hourIndex],baseInput,baseTrial:buildZiweiBase(baseInput)});
    }
  }
  if(!candidates.length)return {...envelope,status:'held',reason:'所选换日口径将排盘日期推进到2100年，超过当前已接入范围。'};
  return {...envelope,status:candidates.length===1?'research-single':'research-candidates',candidates,
    reason:candidates.length>1?'夏令时或换日选择产生多个候选，分别保留；候选数量不代表概率。':null};
}
