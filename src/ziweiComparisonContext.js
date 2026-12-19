import {BASIS_LABELS} from './ziweiProfessionalChart.js';
import {ZIWEI_QUERY_HOURS} from './ziweiQueryNavigation.js';
import {parseZiweiWallTime} from './ziweiTime.js';

const wall=value=>{
 try{return typeof value==='string'?parseZiweiWallTime(value).normalized.replace('T',' '):'资料待核';}
 catch{return '资料待核';}
};
const label=(labels,key,fallback)=>typeof key==='string'&&Object.hasOwn(labels,key)?labels[key]:fallback;
// A display snapshot taken before the comparison yields. It contains no live
// chart objects and never changes candidate order, facts or comparison status.
export function buildZiweiComparisonContext(packet,date,timeIndex){
 const queryDate=wall(typeof date==='string'?date+'T12:00':null);
 return {
  date:queryDate==='资料待核'?queryDate:queryDate.slice(0,10),
  hour:Number.isInteger(timeIndex)&&ZIWEI_QUERY_HOURS[timeIndex]?ZIWEI_QUERY_HOURS[timeIndex]+'时':'查询时辰待核',
  candidates:(Array.isArray(packet?.candidates)?packet.candidates:[]).map((c,i)=>{
   const start=wall(c?.recordRangeStart),end=wall(c?.recordRangeEnd);
   const hour=c?.options?.timeIndex;
   return {candidateId:typeof c?.id==='string'?c.id:'',label:`候选${i+1}`,
    recordRange:start===end?start:`${start} 至 ${end}`,
    calculationTime:wall(c?.time?.calculationTime),
    basis:label(BASIS_LABELS,c?.time?.calculationBasis,'时间基准待核'),
    hour:Number.isInteger(hour)&&ZIWEI_QUERY_HOURS[hour]?ZIWEI_QUERY_HOURS[hour]+'时':'出生时辰待核',
    policy:label({current:'0点换日',forward:'23点换日'},c?.options?.config?.dayDivide,'换日口径待核'),
    offset:typeof c?.time?.recordOffset==='string'&&/^[+−-]\d{2}:\d{2}$/.test(c.time.recordOffset)?'UTC'+c.time.recordOffset:'记录偏移待核'};
  })
 };
}
