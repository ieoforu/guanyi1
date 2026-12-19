import {Solar} from 'lunar-javascript';
import {ZIWEI_BRANCHES} from './ziweiBase.js';
import {LU_WANG_GROUND_SOURCE} from './ziweiLuGround.js';
import {reviewZiweiPeriodBasis} from './ziweiPeriodBasis.js';
const stems=['甲','乙','丙','丁','戊','己','庚','辛','壬','癸'];
export const LU_FLOW_STEMS_SOURCE=Object.freeze({...LU_WANG_GROUND_SOURCE,reviewedPages:[1,4,79,80],printedPages:[140,142],locator:'PDF第79—80页，印刷140页五鼠遁补注、142页〈天魁星和天钺星的飞躔〉中的流月／流时天干说明',distinction:'流月按流年干用五虎遁起正月；流时按流日干用五鼠遁取干支。本节只校对干支，不由此判断某日某时发生事件。'});
export function luMonthGanzhi(yearStem,month){
 const y=stems.indexOf(yearStem);if(y<0||!Number.isInteger(month)||month<1||month>12)throw new Error('流年天干或普通农历月数无效。');
 return stems[(y%5*2+2+month-1)%10]+ZIWEI_BRANCHES[(month+1)%12];
}
export function luHourGanzhi(dayStem,timeIndex){
 const d=stems.indexOf(dayStem);if(d<0||!Number.isInteger(timeIndex)||timeIndex<0||timeIndex>12)throw new Error('流日天干或查询时辰无效。');
 const hour=timeIndex%12;return stems[(d%5*2+hour)%10]+ZIWEI_BRANCHES[hour];
}
export function reviewLuFlowStems(candidate,date,timeIndex,periods){
 const source=LU_FLOW_STEMS_SOURCE,held=reason=>({status:'held',reason,source,rows:[]}),basis=reviewZiweiPeriodBasis(candidate,date,timeIndex,periods);
 if(basis.status!=='ready')return held(basis.reason||'查询采用日或年龄资料不对应，先重新核对日期。');
 const q=Solar.fromYmd(...basis.effectiveDate.split('-').map(Number)).getLunar(),month=Math.abs(q.getMonth()),leap=q.getMonth()<0,dayGanzhi=q.getDayInGanZhi(),yearStem=periods.yearly.heavenlyStem;
 if(!stems.includes(yearStem)||!stems.includes(dayGanzhi[0]))return held('流年或流日天干资料不足。');
 const pack=(name,reference,p)=>({name,status:p?.heavenlyStem&&p?.earthlyBranch?'ready':'held',reference,software:p?.heavenlyStem&&p?.earthlyBranch?p.heavenlyStem+p.earthlyBranch:null,agrees:p?.heavenlyStem&&p?.earthlyBranch?reference===p.heavenlyStem+p.earthlyBranch:null});
 const rows=[];
 if(leap)rows.push({name:'流月干支',status:'held',reason:'查询采用日正处实际闰月；本扫描节未另核定流月天干在闰月的衔接方式，不用软件结果补填。'});
 else rows.push({...pack('流月干支',luMonthGanzhi(yearStem,month),periods.monthly),rule:`借用当前已采用流年${yearStem}干，五虎遁起正月，再按普通农历${month}月顺排。`});
 rows.push({...pack('流时干支',luHourGanzhi(dayGanzhi[0],timeIndex),periods.hourly),rule:`按查询采用日${basis.effectiveDate}的${dayGanzhi}日，以${dayGanzhi[0]}干五鼠遁起子时，再顺数所选时支。`});
 return {status:'ready',source,rows,effectiveDate:basis.effectiveDate,dayGanzhi,
  yearNote:candidate.options.config.horoscopeDivide==='exact'?'当前软件流年与月干支采用立春／节气；本节月公式采用普通农历月数，边界附近可以不同，分别保留，不把差异自动认定为软件错误。':'流年干沿当前软件已采用的农历年界，农历月数另由查询采用日换算；不据此宣称作者的全部时间边界已冻结。',
  boundary:'本节没有重排流月／流时十二宫，也未核天魁天钺等流曜的完整安法。干支核对与四化承星、事件解释分别处理；闰月待核不妨碍独立核对日干五鼠遁。'};
}
