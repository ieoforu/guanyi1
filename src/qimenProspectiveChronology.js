import {isQimenGregorianDate} from './qimenDeadline.js';
import {parseQimenTimestamp as timestamp,qimenBeijingDay,parseQimenChartInput} from './qimenTime.js';
// Use saved timestamps only. This is not an external clock or proof of
// unknown outcomes. Fixed UTC+8 deliberately avoids historic DST changes.
export function reviewProspectiveChronology({createdAt,chartInput,deadline}){
 const generated=timestamp(createdAt),parsed= parseQimenChartInput(chartInput),asked=parsed?.instant??null,validDeadline=isQimenGregorianDate(deadline);
 const generatedDay=qimenBeijingDay(createdAt);
 const unit=parsed?.precision==='second'?'second':'minute',resolution=unit==='second'?1000:60000;
 const chartRelation=generated===null||asked===null?'unknown':asked>generated?'future-'+unit:Math.floor(asked/resolution)===Math.floor(generated/resolution)?'same-'+unit:'earlier-'+unit;
 const deadlineRelation=generatedDay===null||!validDeadline?'unknown':deadline<generatedDay?'ended':deadline===generatedDay?'same-day':'future-day';
 const issues=[];
 if(generated===null||generatedDay===null)issues.push({id:'PROSPECTIVE-GENERATION-TIME-UNKNOWN',reason:'缺少有效的报告生成时点，不能将本次记录登记为新的前瞻预测。'});
 if(asked===null)issues.push({id:'PROSPECTIVE-CHART-TIME-UNKNOWN',reason:'起局时间缺失或无效，不能核对本次前瞻登记的时间顺序。'});
 if(!validDeadline)issues.push({id:'PROSPECTIVE-DEADLINE-INVALID',reason:'截止日期缺失或无效，不能核对本次前瞻登记的时间范围。'});
 if(deadlineRelation==='ended')issues.push({id:'PROSPECTIVE-DEADLINE-ENDED',reason:'截止日期在报告生成的北京时间公历日之前，该期限已结束，不能登记为新的前瞻预测。'});
 if(chartRelation==='future-minute'||chartRelation==='future-second')issues.push({id:'PROSPECTIVE-CHART-IN-FUTURE',reason:'起局时间晚于本次报告生成时点，尚不能作为已经发生的问测时刻登记前瞻预测。'});
 return {version:'GY-QM-PROSPECTIVE-CHRONOLOGY-0.2',chartPrecision:parsed?.precision??null,createdAt:typeof createdAt==='string'?createdAt:null,
  chartInput:typeof chartInput==='string'?chartInput:null,deadline:typeof deadline==='string'?deadline:null,
  generatedBeijingDay:generatedDay,chartRelation,deadlineRelation,issues,localTimeGatePassed:issues.length===0,
  boundary:'仅核所保存的本地时间声明及固定UTC+8日期。起局较早不证明真实问时，期限未结束不证明结果未知，本地时钟或封存摘要也不是可信时间戳。'};
}
export function applyProspectiveChronology(assessment,review,purpose){
 if(purpose!=='前瞻观察')return assessment;
 return {...assessment,registrationReview:structuredClone(review),
  ...(review.issues.length?{issued:false,forecast:null,gates:[...assessment.gates,...structuredClone(review.issues)]}:{})};
}
