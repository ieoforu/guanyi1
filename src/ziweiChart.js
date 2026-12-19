import {buildZiweiCalendar} from './ziweiCalendar.js';
import {stemForZiweiLunarYear} from './ziweiMajor.js';
import {buildZiweiSupport} from './ziweiSupport.js';
import {reviewZiweiTransformations} from './ziweiTransformationReview.js';
export const ZIWEI_CHART_VERSION='GY-ZW-CHART-0.5.1';
// Retain every time/day candidate, including candidates whose lunar month is held.
export function buildZiweiChart(input){
  const calendar=buildZiweiCalendar(input);
  const candidates=calendar.candidates.map(time=>{
    const support=buildZiweiSupport({...time.baseInput,lunarDay:time.lunar.day,yearStem:stemForZiweiLunarYear(time.lunar.year),lunarYear:time.lunar.year,yearBasis:'candidate-lunar-year'});
    const chart=support.candidates[0]||null;
    const transformationReview=chart?reviewZiweiTransformations(chart,support.input.yearStem):null;
    return {id:time.id,time,major:support.major,support,chart,transformationReview,reason:support.reason||null};
  });
  return {kind:'guanyi.ziwei.chart',version:ZIWEI_CHART_VERSION,input:{...calendar.input},calendar,candidates,formalEligible:false,
    status:!candidates.length?'held':candidates.length===1?(candidates[0].chart?'ready':'held'):'choose-candidate',
    reason:calendar.reason||(!candidates.some(c=>c.chart)?candidates[0]?.reason:null),
    scope:'命身十二宫、宫干、五行局、十四主星及十四辅星。未包含其余杂曜、庙旺、四化和运限；宫位解读为基础象意说明，不是完整命理预测。'};
}
