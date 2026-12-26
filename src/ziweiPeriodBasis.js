import {Solar,LunarYear} from 'lunar-javascript';
import {parseZiweiWallTime} from './ziweiTime.js';
const hours=['早子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥','晚子'];
const canonical=d=>String(d||'').split('-').map(Number).join('-');
// Compare the civil slots first. A late Zi may advance the lunar date,
// but it is still the last clock slot on its original civil day.
export function firstZiweiQueryDate(options,timeIndex){
 if(!Number.isInteger(timeIndex)||timeIndex<0||timeIndex>12)throw new Error('请指定0—12之间的有效运限时辰。');
 if(!Number.isInteger(options?.timeIndex)||options.timeIndex<0||options.timeIndex>12)throw new Error('出生时辰无效，请重新排盘。');
 const birth=parseZiweiWallTime(options.dateStr+'T00:00');
 return timeIndex<options.timeIndex?new Date(birth.wallEpoch+86400000).toISOString().slice(0,10):options.dateStr;
}
export function assertZiweiQuery(options,date,timeIndex){
 parseZiweiWallTime(date+'T12:00');
 if(date<firstZiweiQueryDate(options,timeIndex)){
  throw new Error(date===options.dateStr?'运限时辰不能早于出生时段。':'运限日期不能早于出生日期。');
 }
 if(date==='2099-12-31'&&timeIndex===12&&options.config.dayDivide==='forward')throw new Error('晚子时将查询日期推进2100年，超出当前运限范围。');
}

export function ziweiNominalAge(birth,{year,month,day,leap=false},rule){
 if(!['normal','birthday'].includes(rule)||!Number.isInteger(birth?.lunarYear)||!Number.isInteger(birth.lunarMonth)||birth.lunarMonth<1||birth.lunarMonth>12||!Number.isInteger(birth.lunarDay)||birth.lunarDay<1||birth.lunarDay>30||!Number.isInteger(year)||!Number.isInteger(month)||month<1||month>12||!Number.isInteger(day)||day<1||day>30)throw new Error('虚岁日期或分界资料不足。');
 // A leap-born person observes the leap anniversary when present, and
 // the regular anniversary otherwise. Count the day after, once per year.
 const leapAnniversary=rule==='birthday'&&birth.isLeap&&month===birth.lunarMonth&&LunarYear.fromYear(year).getLeapMonth()===month;
 const birthOrder=2*birth.lunarMonth+Number(Boolean(leapAnniversary)),queryOrder=2*month+Number(leap);
 const afterBirthday=queryOrder>birthOrder||(queryOrder===birthOrder&&day>birth.lunarDay);
 const increment=rule==='normal'?1:Number(afterBirthday);
 return {increment,expected:year-birth.lunarYear+increment};
}
export function reviewZiweiPeriodBasis(candidate,date,timeIndex,periods,{requireMonthly=true,requireYearly=true}={}){
 const held=reason=>({status:'held',reason});
 try{assertZiweiQuery(candidate?.options,date,timeIndex);}catch(e){return held(e.message);}
 const config=candidate?.options?.config,birth=candidate?.chart?.rawDates?.lunarDate;
 if(!config||!['current','forward'].includes(config.dayDivide)||!['normal','birthday'].includes(config.ageDivide)||!birth||!Number.isInteger(birth.lunarYear)||!Number.isInteger(birth.lunarMonth)||birth.lunarMonth<1||birth.lunarMonth>12||!Number.isInteger(birth.lunarDay)||birth.lunarDay<1||birth.lunarDay>30||typeof birth.isLeap!=='boolean')return held('出生农历日期或查询口径资料不足。');
 if(!periods?.age||(requireYearly&&!periods.yearly)||(requireMonthly&&!periods.monthly)||canonical(periods.solarDate)!==canonical(date))return held('运限结果与当前查询日期不对应，请重新计算。');
 const advanced=timeIndex===12&&config.dayDivide==='forward';
 const effectiveDate=Solar.fromYmd(...date.split('-').map(Number)).next(advanced?1:0).toYmd();
 try{parseZiweiWallTime(effectiveDate+'T12:00');}catch(e){return held(e.message);}
 const q=Solar.fromYmd(...effectiveDate.split('-').map(Number)).getLunar(),year=q.getYear(),month=Math.abs(q.getMonth()),day=q.getDay(),leap=q.getMonth()<0;
 // solarDate records the requested clock date, not the day after a late-Zi
 // boundary. Equal ages therefore cannot establish the adopted lunar day.
 // Check that date independently; layer-specific checks still own their
 // headers/stars, and a genuine age disagreement remains a separate result.
 if(typeof periods.lunarDate!=='string'||periods.lunarDate!==q.toString())return {...held('运限结果的农历日期与本次采用日不对应，请重新计算。'),date,effectiveDate,advanced,hour:hours[timeIndex]+'时'};
 const {increment,expected}=ziweiNominalAge(birth,{year,month,day,leap},config.ageDivide);
 if(expected<0)return held('查询日期早于出生资料。');
 const software=periods.age.nominalAge;
 if(!Number.isInteger(software))return held('当前虚岁结果缺失。');
 const leapBirthday=config.ageDivide==='birthday'&&(birth.isLeap||leap);
 const lunarLabel=(y,m,d,l)=>`${y}年${l?'闰':''}${m}月${d}日`;
 return {status:software===expected?'ready':'different',date,effectiveDate,advanced,hour:hours[timeIndex]+'时',
  dayNote:advanced?'本候选采用23点换日；晚子时先推进一天，再算农历年月日、年龄与运限。':timeIndex===12?'本候选采用0点换日；晚子时保留所选公历日，子时位置按本口径计算。':'查询时辰未触发晚子时进日。',
  birthLunar:lunarLabel(birth.lunarYear,birth.lunarMonth,birth.lunarDay,birth.isLeap),queryLunar:lunarLabel(year,month,day,leap),
  age:{expected,software,agrees:software===expected,formula:`${year} − ${birth.lunarYear} + ${increment} = ${expected}`,
   rule:config.ageDivide==='normal'?'农历年差加一；正月初一随农历年加岁。':leapBirthday?'按农历生日次日加一，生日当天尚不加，出生当天为0。':'固定库按农历月日严格晚于生日才加一；生日当天尚不加，出生当天可能为0。',
   leapNote:leapBirthday?'普通月出生按普通月过生日。闰月出生优先用同名闰月，无同名闰月则用普通月，每年只加岁一次。':null},
  yearRule:config.horoscopeDivide==='exact'?'流年、流月干支采用库的立春与节气口径；虚岁仍按上面的农历规则独立计算。'+(timeIndex===12?'晚子节气月按原查询日 23:30 取值，不使用换日后的早子时刻。':''):'流年、流月采用农历年月口径；虚岁另按所选分界计算。',
  yearGanzhi:periods.yearly?periods.yearly.heavenlyStem+periods.yearly.earthlyBranch:null,monthGanzhi:periods.monthly?periods.monthly.heavenlyStem+periods.monthly.earthlyBranch:null,
  boundary:'查询使用所选公历日与钟表时辰，不追加出生地太阳时。这里只解释固定计算库的日期与年龄行为，不把虚岁当周岁，也不据此预测事件。'};
}
