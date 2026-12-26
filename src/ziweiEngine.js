import {astro} from 'iztro';
import {Solar,LunarMonth} from 'lunar-javascript';
import {assertZiweiQuery,ziweiNominalAge} from './ziweiPeriodBasis.js';

// iztro normalizes late Zi to early Zi before calling lunar-lite. This is
// correct for the adopted lunar day, but a solar term may lie between the
// two clock slots. Keep lunar-lite's representative-time convention for
// the original slot (23:30 for late Zi), independent of the day boundary.
function lateZiMonth(date){
 return Solar.fromYmdHms(...date.split('-').map(Number),23,30,0).getLunar().getMonthInGanZhiExact();
}

// iztro 2.6.5 also consults horoscopeDivide for the natal month pillar,
// annual auxiliary stars and cycles. Only the natal engine binds them to
// yearDivide. Keep the submitted options untouched for subsequent transits.
export function natalEngine(options){
 const config=options.config;
 const engine=astro.withOptions(config.yearDivide===config.horoscopeDivide?options:
  {...options,config:{...config,horoscopeDivide:config.yearDivide}});
 if(config.yearDivide==='exact'&&options.timeIndex===12){
  // Only the month pillar uses a solar term. Natal stars and palace
  // placements still use the adopted lunar month and the leap rule.
  const pillars=engine.rawDates.chineseDate;
  [pillars.monthly[0],pillars.monthly[1]]=lateZiMonth(options.dateStr);
  engine.chineseDate=pillars.toString();
 }
 return engine;
}

function correctLateZiMonth(engine,date,forward,monthly){
 const expected=lateZiMonth(date);
 if(monthly.heavenlyStem+monthly.earthlyBranch===expected)return;
 // For midnight rollover, early Zi was before the term: take the next
 // day's midday. For 23:00 rollover the normalized clock ran ahead: take
 // the original day's midday. The same configured engine owns all the
 // month-dependent stars and transformations. Keep the actual lunar
 // month's palace index and names, even across lunar New Year.
 const anchorDate=Solar.fromYmd(...date.split('-').map(Number)).next(forward?0:1).toYmd();
 const anchor=engine.horoscope(anchorDate,6).toJSON().monthly;
 if(anchor.heavenlyStem+anchor.earthlyBranch!==expected)throw new Error('晚子时节气月与参照月干支不一致，请核对时辰。');
 const {heavenlyStem,earthlyBranch,mutagen,stars}=anchor;
 Object.assign(monthly,{heavenlyStem,earthlyBranch,mutagen,stars});
}

// A calendar can reuse one instance for a whole year. No global iztro
// configuration or chart is shared between candidates.
export function periodEngine(options){
 const {yearDivide,horoscopeDivide,dayDivide}=options.config;
 const sameBoundary=yearDivide===horoscopeDivide;
 const engine=sameBoundary?natalEngine(options):astro.withOptions(options);
 const birthday=options.config.ageDivide==='birthday';
 function periods(date,timeIndex){
  assertZiweiQuery(options,date,timeIndex);
  const result=engine.horoscope(date,timeIndex).toJSON();
  if(horoscopeDivide==='exact'&&timeIndex===12)correctLateZiMonth(engine,date,dayDivide==='forward',result.monthly);
  if(!birthday)return result;
  const birth=engine.rawDates.lunarDate;
  const late=timeIndex===12&&options.config.dayDivide==='forward';
  const solar=Solar.fromYmd(...date.split('-').map(Number)).next(late?1:0);
  const q=solar.getLunar(),year=q.getYear(),month=Math.abs(q.getMonth()),day=q.getDay(),leap=q.getMonth()<0;
  if(month!==birth.lunarMonth||leap===birth.isLeap)return result;
  const {expected,increment}=ziweiNominalAge(birth,{year,month,day,leap},'birthday');
  if(result.age.nominalAge===expected)return result;

  // iztro compares unsigned month numbers. For the repeated month only,
  // take the complete age-dependent layers (including stars and mutagens)
  // from the same chart at an unambiguous age. The other layers, including
  // day and hour, must stay at the actual query instant.
  const shift=increment?LunarMonth.fromYm(year,q.getMonth()).getDayCount()-day+1:1-day;
  const anchor=engine.horoscope(solar.next(shift).toYmd(),0).toJSON();
  if(anchor.age.nominalAge!==expected)throw new Error('闰月生日与运限年龄不一致，请核对出生资料。');
  return {...result,age:anchor.age,decadal:anchor.decadal};
 }
 // Reuse the chart for decade navigation only if the boundaries agree.
 return {periods,get frame(){
  return (sameBoundary?engine:natalEngine(options)).toJSON();
 }};
}
