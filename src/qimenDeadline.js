// A deadline is a Gregorian date in the report's fixed Beijing convention.
// Validate components directly; Date.parse can normalise impossible dates.
export function isQimenGregorianDate(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const [year,month,day]=value.split('-').map(Number);
 if(year<1||month<1||month>12||day<1)return false;
 const leap=year%4===0&&(year%100!==0||year%400===0);
 return day<=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31][month-1];
}
export function reviewQimenDeadline(deadline,chartDate){
 const status=!isQimenGregorianDate(deadline)?'invalid-deadline':!isQimenGregorianDate(chartDate)?'invalid-chart-date':deadline<chartDate?'before-chart':'valid-order';
 return {status,deadline:typeof deadline==='string'?deadline:null,chartDate:typeof chartDate==='string'?chartDate:null};
}
export function validateQimenDeadline(deadline,chartDate){
 const review=reviewQimenDeadline(deadline,chartDate);
 const error={'invalid-deadline':'请填写有效的判断截止日期（YYYY-MM-DD）。','invalid-chart-date':'起局日期无效，请核对北京时间输入。','before-chart':'判断期限不能早于起局日期。'}[review.status];
 if(error)throw new Error(error);
 return true;
}
