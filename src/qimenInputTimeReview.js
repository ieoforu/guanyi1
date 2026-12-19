import {parseQimenChartInput,parseQimenTimestamp} from './qimenTime.js';
// A minute label describes [HH:MM:00, next minute), not a verified second.
// Do not alter the nominal chart or silently choose the more favourable side.
export function reviewQimenInputTime(chart){
 const parsed=parseQimenChartInput(chart.input);
 if(!parsed)throw new Error('起局时间无效，不能核对输入精度。');
 const events=[];
 if(parsed.precision==='minute')for(const [name,at]of [[chart.term,chart.termAt],[chart.nextTerm,chart.nextTermAt]]){
  const instant=parseQimenTimestamp(typeof at==='string'?at.replace(' ','T')+'+08:00':null);
  if(instant!==null&&instant>parsed.instant&&instant<parsed.instant+60000)events.push({name,at});
 }
 const issues=events.length?[{id:'INPUT-MINUTE-CROSSES-TERM',reason:'只确定到分钟，而这一分钟内跨过交节时刻；交节前后的起局依据可能不同，当前不能把00秒的暂定盘当作唯一确定盘。'}]:[];
 return {version:'GY-QM-INPUT-TIME-REVIEW-0.1',input:chart.input,precision:parsed.precision,nominalInput:parsed.normalised,events,issues,
  summary:events.length?'起局分钟内发生交节，请先核实秒数。':parsed.precision==='second'?'按所填写的秒数计算；秒数的真实性仍须自行核实。':'本次只记录到分钟，按该分钟00秒计算；该分钟内未发现交节。',
  boundary:'仅核输入分钟内的交节，不证明钟表准确、真实问时或结果未知，也未排除未声明的更大时间误差。旧记录不补算精度，更正须另立关联记录。'};
}
export function applyInputTimeReview(assessment,review){
 return {...assessment,inputTimeReview:structuredClone(review),...(review.issues.length?{issued:false,forecast:null,gates:[...assessment.gates,...structuredClone(review.issues)]}:{})};
}
export function inputTimeReviewLines(review){
 if(!review)return [];
 return ['起局时间精度核对',review.version,review.summary,`原输入：${review.input}；本页计算时刻：${review.nominalInput}`, ...review.events.map(e=>`${e.name}交节：${e.at}`),...review.issues.map(i=>i.reason),review.boundary];
}
