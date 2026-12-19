// Resolve calendar months against the explicit question reference date, never
// the currently browsed horoscope or the machine's clock. Rolling durations,
// lunar dates and alternative textual anchors require clarification.
export function resolveZiweiQuestionRelativeMonths(input,referenceDate){
 const original=String(input||'').normalize('NFKC'),issues=[],resolved=[],terms=[];
 const match=/^(\d{4})-(\d{2})-(\d{2})$/.exec(referenceDate||'');
 const [year,month,date]=match?match.slice(1).map(Number):[],check=match?new Date(Date.UTC(year,month-1,date)):null;
 const referenceValid=check&&check.getUTCFullYear()===year&&check.getUTCMonth()===month-1&&check.getUTCDate()===date;
 const lunar=/农历|阴历/.test(original);
 if(/(?:上上|下下)(?:个)?月|(?:未来|接下来|往后|最近|近)\s*[\d一二三四五六七八九十两]+(?:个)?月|[\d一二三四五六七八九十两]+个月/.test(original))issues.push('相对月数的起止尚未核定，请补充完整公历年月日范围。');
 const text=original.replace(/(?<![上下])(?:这个月|这月|本月|上个月|下个月|上月|下月)/g,(term,index)=>{
  terms.push(term);
  if(lunar)return term;
  if(!referenceValid){issues.push('使用相对月份，但当前没有有效的提问参考日期。');return term;}
  const before=original.slice(0,index),after=original.slice(index+term.length);
  if(/(?:今年|明年|后年|\d{4}年(?:\d+月)?)(?:的)?\s*$/.test(before)||/(?:以|按|从|自)\s*\d{4}[-年][^，,。；;！？?\n]{0,24}(?:为准|为基准|为起点|算起|起算)/.test(original)){
   issues.push('相对月份另有年份或起算说明，尚不能只按提问参考日期换算，请写清完整公历年月。');return term;
  }
  if(/^[一二三四五六七八九十廿卅]+(?:日|号)/.test(after))issues.push('相对月份后的中文日数尚未核定，请改写完整公历年月日及数字日数。');
  const offset=term.startsWith('上')?-1:term.startsWith('下')?1:0,total=year*12+month-1+offset,y=Math.floor(total/12),m=total%12+1,pad=n=>String(n).padStart(2,'0');
  const expansion={term,referenceDate,calendar:'公历月',year:y,month:m,resolvedAs:`${y}年${m}月`,from:`${y}-${pad(m)}-01`,to:`${y}-${pad(m)}-${new Date(Date.UTC(y,m,0)).getUTCDate()}`};
  resolved.push(expansion);return expansion.resolvedAs;
 });
 return {text,terms,resolved,issues:[...new Set(issues)]};
}
