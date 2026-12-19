import {astro} from 'iztro';
import {Solar,LunarMonth} from 'lunar-javascript';
import {assertZiweiQuery,ziweiNominalAge} from './ziweiPeriodBasis.js';

// iztro 2.6.5 also consults horoscopeDivide for the natal month pillar,
// annual auxiliary stars and cycles. Only the natal engine binds them to
// yearDivide. Keep the submitted options untouched for subsequent transits.
export function natalEngine(options){
 const config=options.config;
 if(config.yearDivide===config.horoscopeDivide)return astro.withOptions(options);
 return astro.withOptions({...options,config:{...config,horoscopeDivide:config.yearDivide}});
}

// A calendar can reuse one instance for a whole year. No global iztro
// configuration or chart is shared between candidates.
export function periodEngine(options){
 const engine=astro.withOptions(options);
 const birthday=options.config.ageDivide==='birthday';
 function periods(date,timeIndex){
  assertZiweiQuery(options,date,timeIndex);
  const result=engine.horoscope(date,timeIndex).toJSON();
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
  const {yearDivide,horoscopeDivide}=options.config;
  return (yearDivide===horoscopeDivide?engine:natalEngine(options)).toJSON();
 }};
}
