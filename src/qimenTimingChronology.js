// Audit the chronology of an already recorded date window. Never infer hits
// or alter the reading; all dates refer to the site's fixed UTC+8 convention.
import {isQimenGregorianDate as date} from './qimenDeadline.js';
import {qimenBeijingDay as localDay} from './qimenTime.js';
export function auditTimingWindowChronology(timing,{writtenAt,importedAt}={}){
 const given=timing?.status==='给出窗口';
 const valid=given&&date(timing.from)&&date(timing.to)&&timing.from<=timing.to;
 const compare=at=>{
  const day=localDay(at);
  const status=!given?'no-window':!valid?'invalid-window':!day?'unknown-time':timing.to<day?'ended':timing.from<day?'started':timing.from===day?'same-day':'future';
  return {day,status};
 };
 const written=compare(writtenAt),imported=compare(importedAt),gates=[];
 for(const [key,label,v] of [['WRITING','所报撰写时间',written],['IMPORT','本地导入时间',imported]]){
  const message={
   ended:`按${label}换算的北京时间日期，应期窗口已经结束；不能只凭自报较早问时或结果未知声明将其认定为事前应期预测。`,
   started:`按${label}换算的北京时间日期，应期窗口已经开始；过去与未来部分尚未预先分开，不能将整个窗口认定为事前报出。`,
   'same-day':`应期窗口起始日与${label}在北京时间同一天；窗口只有日期，不能证明整段窗口都晚于该时间。`,
   'unknown-time':`缺少有效的${label}，不能核对应期窗口与该时间的先后。`,
   'invalid-window':'所报应期窗口日期缺失或无效，不能核对先后。'
  }[v.status];
  if(message)gates.push({id:'TIMING-WINDOW-'+key,status:v.status,message});
 }
 return {version:'GY-QM-TIMING-WINDOW-CHRONOLOGY-0.2',written,imported,gates,
  boundary:'这里只按固定UTC+8比较保存的有效时间字段与日级窗口，不认证真实撰写、导入或知情时点；没有发现先后问题也不证明事前独立性或预测命中。'};
}
