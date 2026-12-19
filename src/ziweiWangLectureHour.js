import {calculateZiweiNatal} from './ziweiCalculationScope.js';
import {Solar} from 'lunar-javascript';
import {ZIWEI_BRANCHES} from './ziweiBase.js';
import {parseZiweiWallTime} from './ziweiTime.js';
import {reviewFeixingFrame} from './ziweiFeixingFrame.js';

export const WANG_LECTURE_HOUR_SOURCE=Object.freeze({
 id:'WANG-LECTURE-HOUR-SCRIBD-761380840',
 title:'《中州派紫微斗数初级讲义》网页转录 · 流时定位',
 url:'https://www.scribd.com/document/761380840/王亭之-中州派紫微斗数初级讲义',
 locator:'转录标页223—224〈流日流时的推断〉中的固定地支流时段；不是已核印本页码',
 identity:'页面题名署王亭之，含后加推广文字；本节只核网页转录所明示的位置公式，印本版次、书影及转录完整性尚未核定。与《安星法及推断实例》指定重排本分别保留。',
 review:Object.freeze({transcription:true,facsimile:false,edition:false}),
});
const rule='按所选时支直接定位同名地支宫；本节不从流日命宫累计时数。';
const pack=p=>({name:p.name,ganzhi:p.ganzhi,branch:p.branch,branchIndex:p.branchIndex,index:p.index});
const nameOf=n=>n==='仆役'?'交友':n;

// This is a separate transcription's position-only reader. It neither repairs
// the other reprint's ambiguous wording nor needs a monthly/daily horoscope.
export function reviewWangLectureHour(candidate,date,timeIndex){
 const source=WANG_LECTURE_HOUR_SOURCE,held=reason=>({status:'held',reason,source,rule,position:null,sourceRuleComplete:false});
 try{parseZiweiWallTime(date+'T12:00');parseZiweiWallTime(candidate?.options?.dateStr+'T12:00');}catch(e){return held(e.message);}
 const options=candidate?.options,config=options?.config;
 if(!Number.isInteger(timeIndex)||timeIndex<0||timeIndex>12||!['current','forward'].includes(config?.dayDivide))return held('查询时辰或所选换日口径无效。');
 if(date<options.dateStr)return held('查询日期早于当前候选的出生采用日期。');
 const advanced=timeIndex===12&&config.dayDivide==='forward',effectiveDate=Solar.fromYmd(...date.split('-').map(Number)).next(advanced?1:0).toYmd();
 try{parseZiweiWallTime(effectiveDate+'T12:00');}catch(e){return held(e.message);}
 const ps=candidate?.chart?.palaces;
 if(!Array.isArray(ps)||ps.length!==12||ps.some(p=>!p||!Number.isInteger(p.index)||p.index<0||p.index>11||p.branchIndex!==(p.index+2)%12||p.ganzhi!==p.heavenlyStem+p.branch)||new Set(ps.map(p=>p.index)).size!==12)return held('本命宫名、宫干或地支索引不足，先复核当前候选。');
 const frame=reviewFeixingFrame(ps.map(p=>({name:p.name,branch:p.branch,branchIndex:p.branchIndex,stem:p.heavenlyStem})),candidate.chart.rawDates?.chineseDate?.yearly?.[0]);
 if(frame.status!=='ready'||frame.year.status!=='ready')return held(frame.reason||frame.year.reason);
 // A coherent but stale natal ring must not be attributed to the new options.
 let current;try{current=calculateZiweiNatal(options);}catch{return held('无法按当前出生采用资料重新核对本命框架。');}
 if(current.palaces.some(p=>{const actual=ps.find(a=>a.index===p.index);return !actual||actual.name!==nameOf(p.name)||actual.branch!==p.earthlyBranch||actual.heavenlyStem!==p.heavenlyStem;}))return held('当前本命宫名或宫干与出生采用资料不对应，先重新排盘。');
 const position=pack(ps.find(p=>p.branch===ZIWEI_BRANCHES[timeIndex%12]));
 return {status:'ready',source,rule,position,sourceRuleComplete:false,
  scope:{date,effectiveDate,timeIndex,advanced,hourBranch:ZIWEI_BRANCHES[timeIndex%12]},
  qualification:'本位置仅按这份网页转录计算，未核印本版次；不解除指定重排本的流时起点待核，也不据此合并两书规则。',
  boundary:'本命宫名与宫干沿当前候选，换日沿所选设置；固定地支定位不依赖流月或流日命宫，闰月亦不借用其他资料的月日规则。本节没有重排流时全盘、核定作者完整历法或输出事件应期。'};
}
