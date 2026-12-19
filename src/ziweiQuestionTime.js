import {readZiweiQuestionWindow,compareZiweiQuestionWindow} from './ziweiQuestionWindow.js';
import {splitCriterion} from './ziweiCriterionReview.js';
import {resolveZiweiQuestionRelativeMonths} from './ziweiQuestionRelativeMonth.js';
const monthNames={一:1,二:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9,十:10,十一:11,十二:12};
const unique=a=>[...new Set(a)];
function validDate(y,m,d){const date=new Date(Date.UTC(y,m-1,d));return date.getUTCFullYear()===y&&date.getUTCMonth()===m-1&&date.getUTCDate()===d;}
export function readZiweiQuestionTime(question='',criterion='',referenceDate=''){
 const reference=/^(\d{4})-(\d{2})-(\d{2})$/.exec(referenceDate||'');
 const referenceYear=reference&&validDate(...reference.slice(1).map(Number))?Number(reference[1]):null;
 const criterionParts=splitCriterion(String(criterion||''));
 const sources=[['question','问题',question],['criterion','发生标准',criterionParts.positive]].map(([id,label,input])=>{
  const relativeMonth=resolveZiweiQuestionRelativeMonths(input,referenceDate),text=relativeMonth.text,years=[...text.matchAll(/(?<!\d)(\d{4})(?=年|至|到|[-—]\d{4}(?:年|$))/g)].map(m=>Number(m[1]));
  const months=[...text.matchAll(/(?<!\d)(1[0-2]|[1-9])月/g)].map(m=>Number(m[1]));
  months.push(...[...text.matchAll(/(十二|十一|十|[一二三四五六七八九])月/g)].map(m=>monthNames[m[1]]));
  const relative=[['今年',0],['明年',1],['后年',2]].filter(([word])=>text.includes(word));
  if(referenceYear)years.push(...relative.map(([,offset])=>referenceYear+offset));
  const window=readZiweiQuestionWindow(text,referenceYear),dates=[],issues=[...window.issues,...relativeMonth.issues],yearRanges=[];
  if(relativeMonth.issues.length)window.unresolved=true;
  for(const match of text.matchAll(/(?<!\d)(\d{4})年?\s*(?:至|到|—|-|~|～)\s*(\d{4})年?(?!\d)/g)){
   const [from,to]=match.slice(1).map(Number);
   years.push(from,to);
   if(from>to)issues.push(`${label}的年份范围起止倒置，请核对。`);
   else yearRanges.push({from,to});
  }
  for(const match of text.matchAll(/(?<!\d)(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})(?:日|号)?(?!\d)/g)){
   const [y,m,d]=match.slice(1,4).map(Number);years.push(y);
   const nearby=text.slice(Math.max(0,match.index-8),match.index);
   if(/农历|阴历/.test(nearby)){dates.push({text:match[0],calendar:'lunar-unresolved'});issues.push(`${label}含农历日期，尚未核对闰月及公历对应。`);}
   else if(validDate(y,m,d)){dates.push({text:`${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`,calendar:'solar'});months.push(m);}
   else issues.push(`${label}中的日期“${match[0]}”不存在，请核对。`);
  }
  // The range parser alone may supply an abbreviated endpoint. Keep that
  // provenance explicit and expose both ends to existing date navigation.
  for(const w of window.windows)if(w.precision==='day-range')for(const value of [w.from,w.to])if(!dates.some(d=>d.calendar==='solar'&&d.text===value)){
   dates.push({text:value,calendar:'solar',via:'range-endpoint',rangeText:w.text});years.push(Number(value.slice(0,4)));months.push(Number(value.slice(5,7)));
  }
  if(relative.length&&!referenceYear)issues.push(`${label}使用相对年份，但当前没有有效的参考日期。`);
  return {id,label,window,years:unique(years).sort((a,b)=>a-b),yearRanges,months:unique(months).sort((a,b)=>a-b),dates,issues,relative:[...relative.map(([word])=>word),...unique(relativeMonth.terms)],...(relativeMonth.terms.length?{relativeMonths:relativeMonth.resolved}:{}),...(id==='criterion'?{excludedText:criterionParts.excluded}:{})};
 });
 const years=unique(sources.flatMap(s=>s.years)).sort((a,b)=>a-b),months=unique(sources.flatMap(s=>s.months)).sort((a,b)=>a-b);
 const issues=sources.flatMap(s=>s.issues);
 const window=compareZiweiQuestionWindow(sources,referenceDate);
 if(window.status==='conflict')issues.push('问题与发生标准的具体时间范围没有交集，请统一期限。');
 const [a,b]=sources;
 const spans=s=>[...s.yearRanges,...s.years.map(y=>({from:y,to:y}))];
 if(a.years.length&&b.years.length&&!spans(a).some(x=>spans(b).some(y=>x.from<=y.to&&y.from<=x.to)))issues.push('问题与发生标准出现不同年份，请确认是跨年观察，还是需要统一期限。');
 const state=issues.length?'needs-confirmation':years.length?'identified':'missing';
 const caption=(years.length?years.map(y=>y+'年').join('、'):'尚未识别明确年份')+(months.length?' · '+months.map(m=>m+'月').join('、'):'');
 return {sources,years,yearRanges:sources.flatMap(s=>s.yearRanges),months,issues,state,caption,referenceDate:referenceYear?referenceDate:null,hasRelative:sources.some(s=>s.relative.length),
  boundary:'这里只识别文字中的时间信息，不把识别到的年份自动当成已确认的完整期限；未明确时不默认采用当前流年。发生标准中的排除条款原文另留，不作为正向期限。'};
}
