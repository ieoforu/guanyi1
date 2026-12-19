import {version} from 'iztro';
import {natalEngine} from './ziweiEngine.js';
import {Solar} from 'lunar-javascript';
import {ziweiClockSlot,parseZiweiWallTime} from './ziweiTime.js';
import {ZIWEI_BRANCHES} from './ziweiBase.js';
import {ZIWEI_LEAP_SOFTWARE_SOURCE as source} from './data/ziweiLeapSoftwareSource.js';
const mod=n=>(n%12+12)%12;
const lunarId=d=>JSON.stringify([d?.lunarYear,d?.lunarMonth,d?.lunarDay,d?.isLeap]);
const nameOf=name=>name==='仆役'?'交友':name;
const boundary='这里只核固定软件的本命月份入口与流月公式的出生月加项。月序和公式月数不是改写后的农历日期，也不等同于已核定王氏或其他作者的完整闰月判法。';

export function reviewZiweiLeapMonthBasis(candidate){
 const held=reason=>({status:'held',reason,source,boundary});
 try{
  if(version!=='2.6.5')return held('当前软件版本与本节已核实现不对应。');
  const o=candidate?.options,c=o?.config,chart=candidate?.chart;
  if(o?.type!=='solar'||o.language!=='zh-CN'||!['男','女'].includes(o.gender)||!Number.isInteger(o.timeIndex)||o.timeIndex<0||o.timeIndex>12||typeof o.fixLeap!=='boolean'||!['current','forward'].includes(c?.dayDivide)||!['zhongzhou','default'].includes(c.algorithm)||!['normal','exact'].includes(c.yearDivide)||!['normal','exact'].includes(c.horoscopeDivide)||!['normal','birthday'].includes(c.ageDivide))return held('本次日期、时辰或安星口径不足，先重新生成候选。');
  const clock=parseZiweiWallTime(candidate.time?.calculationTime),clockHour=ziweiClockSlot(clock.hour);
  if(clock.normalized.slice(0,10)!==o.dateStr||clockHour!==o.timeIndex)return held('采用钟表日期或时辰与本盘设置不对应，暂缓用月说明。');
  const late=o.timeIndex===12&&c.dayDivide==='forward',effective=Solar.fromYmd(...o.dateStr.split('-').map(Number)).next(late?1:0),effectiveDate=effective.toYmd();
  parseZiweiWallTime(effectiveDate+'T12:00');
  const l=effective.getLunar(),expected={lunarYear:l.getYear(),lunarMonth:Math.abs(l.getMonth()),lunarDay:l.getDay(),isLeap:l.getMonth()<0};
  if(lunarId(chart?.rawDates?.lunarDate)!==lunarId(expected))return held('本盘农历日期与采用日期、换日设置不对应。');
  // Fresh calculation retains each chart's own configuration. Verify the
  // existing natal frame before describing its month; do not repair it here.
  const raw=natalEngine(o).toJSON(),ps=chart.palaces;
  if(lunarId(raw.rawDates.lunarDate)!==lunarId(expected)||!Array.isArray(ps)||ps.length!==12||new Set(ps.map(p=>p?.index)).size!==12||raw.palaces.some(p=>{const a=ps.find(a=>a?.index===p.index);return !a||a.name!==nameOf(p.name)||a.branch!==p.earthlyBranch||a.branchIndex!==ZIWEI_BRANCHES.indexOf(p.earthlyBranch)||a.ganzhi!==p.heavenlyStem+p.earthlyBranch;})||chart.life!==raw.earthlyBranchOfSoulPalace||chart.body!==raw.earthlyBranchOfBodyPalace)return held('当前命身宫或宫位框架与采用设置不对应，先重新排盘。');
  const soul=raw.palaces.find(p=>p.name==='命宫'),hour=o.timeIndex%12;
  const actualMonthIndex=mod(soul.index+hour),addNatal=expected.isLeap&&o.fixLeap&&expected.lunarDay>15;
  if(actualMonthIndex!==mod(expected.lunarMonth-1+(addNatal?1:0)))return held('实际命宫所用月序与本节已核的软件月份入口不对应。');
  const natalMonth=actualMonthIndex+1,flowAddition=expected.isLeap&&expected.lunarDay>15?1:0,flowBirthMonth=expected.lunarMonth+flowAddition;
  return {status:'ready',source,boundary,effectiveDate,calculationTime:clock.normalized,late,adopted:expected,lunarDate:raw.lunarDate,
   policy:c.dayDivide==='forward'?'23点换日':'0点换日',fixLeap:o.fixLeap,natalMonth,flowBirthMonth,flowAddition,
   natalReason:!expected.isLeap?'本次采用日为普通农历月，安星月序沿本月。':!o.fixLeap?'本次选整月作同名月份，保留该月的本命安星月序。':expected.lunarDay<=15?'本次采用日处于闰月初一至十五，本命安星用同名月序。':'本次采用日处于闰月十六日起，本命安星用下一月序。',
   flowReason:flowAddition?'此版本流月公式按闰月十六日起对出生月数加一，此加项独立于本命安星开关。':'此版本流月公式在本次出生日期上不增加闰月月数。',
   different:flowBirthMonth!==natalMonth};
 }catch(e){return held(e.message||'本次月份入口资料不足。');}
}
