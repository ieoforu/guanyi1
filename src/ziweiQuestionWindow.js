// Civil-date text constraints for browsing, never an event timing rule.
import {reviewZiweiDateStartWording} from './ziweiDateStartWording.js';
const pad=n=>String(n).padStart(2,'0'),day=(y,m,d)=>`${y}-${pad(m)}-${pad(d)}`;
const last=(y,m)=>new Date(Date.UTC(y,m,0)).getUTCDate();
function valid(y,m,d=1){const x=new Date(Date.UTC(y,m-1,d));return x.getUTCFullYear()===y&&x.getUTCMonth()===m-1&&x.getUTCDate()===d;}
export function readZiweiQuestionWindow(input='',referenceYear=null){
 let text=String(input).normalize('NFKC').replace(/(十二|十一|十|[一二三四五六七八九])月/g,(_,n)=>({一:1,二:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9,十:10,十一:11,十二:12}[n]+'月'));
 if(referenceYear)for(const [word,n] of [['今年',0],['明年',1],['后年',2]])text=text.replaceAll(word,`${referenceYear+n}年`);
 const windows=[],spans=[],issues=[];
 if(/农历|阴历/.test(text)&&/年|月|日/.test(text))return {windows,issues:['农历年月日尚未转换为明确公历期限。'],unresolved:true};
 const occupied=(a,b)=>spans.some(([x,y])=>a<y&&x<b);
 const scan=(pattern,convert)=>{for(const m of text.matchAll(pattern)){const a=m.index,b=a+m[0].length;if(occupied(a,b))continue;spans.push([a,b]);const value=convert(m,a,b);if(value)windows.push({...value,text:m[0]});}};
 const interval=(from,to,precision)=>from>to?(issues.push('时间范围起止倒置，请核对。'),null):{from,to,precision,uncertainBoundary:null};
 const isDeadlineAt=index=>/(?:截至|截止(?:到|至)?|不晚于)[ \t]*$/.test(text.slice(0,index));
 const wordingAt=end=>{const r=reviewZiweiDateStartWording(text.slice(end));if(r.kind==='held')issues.push(r.reason);return r;};
 const annotate=(row,wording)=>row&&wording.kind==='event'?{...row,dateWordingNote:wording.note}:row;
 const range=(from,to,precision,end,start)=>{
  const r=interval(from,to,precision);if(!r)return null;
  if(Number.isInteger(start)&&isDeadlineAt(start)){issues.push('范围同时写了截止前缀和两个起止端点，请明确采用范围还是截止日期。');return null;}
  const after=text.slice(end).replace(/^[ \t]+/,''),wording=wordingAt(end);
  if(wording.kind==='held')return null;
  if(/^(?:以前|之前|前)/.test(after)){if(precision==='day-range')return {...r,uncertainBoundary:to};issues.push('年月范围末端的前后边界尚未明确，请补充完整公历日期。');return null;}
  if(/^(?:以后|之后|后)/.test(after)||wording.kind==='open'){issues.push('日期范围末端的开放方向尚未明确，请写清起止日期。');return null;}
  return annotate(r,wording);
 };
 scan(/(?<!\d)(\d{4})[-/.年](\d+)[-/.月](\d+)(?:日|号)?\s*(?:(?:开始|起)[ \t]*)?(?:至|到|—|~|～|-)\s*(\d{4})[-/.年](\d+)[-/.月](\d+)(?:日|号)?(?!\d)(?:[ \t]*结束)?/g,(m,start,end)=>{
  const [y,a,b,z,c,d]=m.slice(1).map(Number);if(!valid(y,a,b)||!valid(z,c,d)){issues.push('公历日期范围中有不存在的日期。');return null;}return range(day(y,a,b),day(z,c,d),'day-range',end,start);
 });
 // Only adjacent range endpoints share the written year/month. A bare day
 // elsewhere in the sentence cannot inherit them, nor can an omitted year
 // silently turn a descending range into a cross-year one.
 scan(/(?<!\d)(\d{4})[-/.年](\d+)[-/.月](\d+)(?:日|号)?\s*(?:(?:开始|起)[ \t]*)?(?:至|到|—|~|～|-)\s*(?:(\d+)月)?(\d+)(?:日|号)(?!\d)(?:[ \t]*结束)?/g,(m,start,end)=>{
  const y=Number(m[1]),a=Number(m[2]),b=Number(m[3]),c=Number(m[4]||m[2]),d=Number(m[5]);
  if(!valid(y,a,b)||!valid(y,c,d)){issues.push('缩写日期范围中有不存在的日期，请核对完整年月日。');return null;}
  return range(day(y,a,b),day(y,c,d),'day-range',end,start);
 });
 scan(/(?<!\d)(\d{4})年(\d+)月\s*(?:(?:开始|起)[ \t]*)?(?:至|到|—|~|～)\s*(?:(\d{4})年)?(\d+)月(?:[ \t]*结束)?/g,(m,start,end)=>{
  const y=Number(m[1]),a=Number(m[2]),z=Number(m[3]||m[1]),b=Number(m[4]);if(!valid(y,a)||!valid(z,b)){issues.push('月份范围中有不存在的月份。');return null;}return range(day(y,a,1),day(z,b,last(z,b)),'month-range',end,start);
 });
 scan(/(?<!\d)(\d{4})[-/.年](\d+)[-/.月](\d+)(?:日|号)?(?!\d)/g,(m,a,b)=>{
  const [y,n,d]=m.slice(1).map(Number);if(!valid(y,n,d)){issues.push('公历日期不存在，请核对。');return null;}const date=day(y,n,d),after=text.slice(b).replace(/^[ \t]+/,''),wording=wordingAt(b);if(wording.kind==='held')return null;
  const deadline=isDeadlineAt(a)||/^(?:以内|及以前|含当日)/.test(after);if(deadline&&wording.kind==='open'){issues.push('同一日期同时写了截止与开放起点，请明确期限方向。');return null;}
  if(deadline)return annotate({from:null,to:date,precision:'deadline',uncertainBoundary:null},wording);
  if(/^(?:以前|之前|前)/.test(after))return {from:null,to:date,precision:'deadline',uncertainBoundary:date};
  if(wording.kind==='open')return {from:date,to:null,precision:'start-day',uncertainBoundary:null};
  if(/^(?:以后|之后|后)/.test(after)){issues.push('日期之后的边界是否包含当日尚未明确。');return null;}
  return annotate(interval(date,date,'day'),wording);
 });
 scan(/(?<!\d)(\d{4})年(\d+)月/g,(m,a,b)=>{
  const y=Number(m[1]),n=Number(m[2]);if(!valid(y,n)){issues.push('月份不存在，请核对。');return null;}const wording=wordingAt(b);if(wording.kind==='held')return null;
  const deadline=isDeadlineAt(a);if(deadline&&wording.kind==='open'){issues.push('同一月份同时写了截止与开放起点，请明确期限方向。');return null;}
  if(deadline)return annotate({from:null,to:day(y,n,last(y,n)),precision:'deadline-month',uncertainBoundary:null},wording);
  if(wording.kind==='open')return {from:day(y,n,1),to:null,precision:'start-month',uncertainBoundary:null};
  if(/^(?:前|后|以前|以后|之前|之后)/.test(text.slice(b).replace(/^[ \t]+/,''))){issues.push('月份前后的具体边界尚未明确。');return null;}
  return annotate(interval(day(y,n,1),day(y,n,last(y,n)),'month'),wording);
 });
 scan(/(?<!\d)(\d{4})年?\s*(?:(?:开始|起)[ \t]*)?(?:至|到|—|-|~|～)\s*(\d{4})年?(?!\d)(?:[ \t]*结束)?/g,(m,start,end)=>range(`${m[1]}-01-01`,`${m[2]}-12-31`,'year-range',end,start));
 scan(/(?<!\d)(\d{4})年/g,(m,a,b)=>{
  const wording=wordingAt(b);if(wording.kind==='held')return null;
  const deadline=isDeadlineAt(a);if(deadline&&wording.kind==='open'){issues.push('同一年份同时写了截止与开放起点，请明确期限方向。');return null;}
  if(deadline)return annotate({from:null,to:`${m[1]}-12-31`,precision:'deadline-year',uncertainBoundary:null},wording);
  if(wording.kind==='open')return {from:`${m[1]}-01-01`,to:null,precision:'start-year',uncertainBoundary:null};
  if(/^(?:前|后|以前|以后|之前|之后)/.test(text.slice(b).replace(/^[ \t]+/,''))){issues.push('年份前后的具体边界尚未明确。');return null;}
  return annotate(interval(`${m[1]}-01-01`,`${m[1]}-12-31`,'year'),wording);
 });
 // Do not form a year/month Cartesian product from disconnected mentions.
 let missingYear=false;
 for(const m of text.matchAll(/(?<!\d)\d+月/g))if(!occupied(m.index,m.index+m[0].length)){missingYear=true;if(windows.length)issues.push('部分月份没有明确对应年份或范围，请写出完整年月。');}
 let missingDay=false;
 for(const m of text.matchAll(/(?<!\d)\d+(?:日|号)/g))if(!occupied(m.index,m.index+m[0].length)){
  const after=text.slice(m.index+m[0].length);
  // Currency and common numbered places/objects are not calendar endpoints.
  if(m[0].endsWith('日')&&/^(?:元|均|薪)/.test(after)||m[0].endsWith('号')&&/^(?:线|楼|车|机|门|房|站|窗口|航班|地块|项目)/.test(after))continue;
  missingDay=true;issues.push('部分日数没有明确对应年月或连续范围，请补充完整公历日期。');
 }
 if(spans.some(([,end])=>/^\s*(?:至|到|—|~|～|-)\s*\d/.test(text.slice(end))))issues.push('日期范围的另一端尚未完整识别，请写清起止年月日。');
 if(/上半年|下半年|季度|上旬|中旬|下旬|月初(?!试)|月底|年初(?!试)|年底/.test(text))issues.push('部分时间用语的具体起止尚未核定，请补充公历年月日或完整月份范围。');
 return {windows,issues:[...new Set(issues)],unresolved:issues.length>0||missingYear||missingDay};
}
export function compareZiweiQuestionWindow(sources,date){
 const active=(sources||[]).filter(s=>s.window?.windows.length||s.window?.unresolved),boundary='只核对当前浏览日与文字时间条件，不是事件应期，也不代表已浏览完整观察期间。';
 if(!active.length)return {status:'unclassified',hasConstraint:false,boundary};
 if(active.some(s=>s.window.unresolved))return {status:'held',hasConstraint:true,boundary};
 const known=active.map(s=>({id:s.id,label:s.label,windows:s.window.windows}));
 let intersections=[{from:null,to:null}];
 for(const s of known)intersections=intersections.flatMap(a=>s.windows.map(b=>({from:[a.from,b.from].filter(Boolean).sort().at(-1)||null,to:[a.to,b.to].filter(Boolean).sort()[0]||null}))).filter(x=>!x.from||!x.to||x.from<=x.to);
 if(!intersections.length)return {status:'conflict',hasConstraint:true,sources:known,intersections,boundary};
 const states=known.map(s=>s.windows.some(w=>(!w.from||date>=w.from)&&(!w.to||date<=w.to)&&w.uncertainBoundary!==date)?'inside':s.windows.some(w=>w.uncertainBoundary===date)?'boundary':'outside');
 return {status:states.includes('outside')?'outside':states.includes('boundary')?'boundary':'inside',hasConstraint:true,sources:known,intersections,openStart:intersections.some(x=>!x.from),boundary};
}
