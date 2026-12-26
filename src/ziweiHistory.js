export const birthDefaults=()=>({calendarType:'solar',date:'',time:'',birthSecond:'',gender:'',lunarYear:'',lunarMonth:1,lunarDay:1,isLeapMonth:false,province:'',city:'',longitude:'',timeZone:'Asia/Shanghai',recordBasis:'legal-clock',calculationBasis:'true-solar',dayBoundary:'compare',leapRule:'split',algorithm:'zhongzhou',transformationTable:'software',brightnessTable:'extended',yearDivide:'normal',horoscopeDivide:'normal',ageDivide:'normal',rangeEnd:''});

const key='guanyi.ziwei.history.v1';
const limit=30;

// Store only native form values and the chosen time slot. Always rebuild
// using the current engine. Never trust a serialized chart or interpretation.
export function birthRecord(form,slot,label='',saved=Date.now()){
  const data=birthDefaults();
  if(!form||!['男','女'].includes(form.gender)||!['solar','lunar'].includes(form.calendarType)||
    typeof slot!=='string'||!slot||!Number.isFinite(saved))return null;
  for(const name of Object.keys(data)){
    const v=form[name];
    if(v===undefined)continue;
    if(!['string','number','boolean'].includes(typeof v)||String(v).length>120)return null;
    data[name]=v;
  }
  if(data.province==='overseas'&&form.timeZone===undefined)data.timeZone='';
  if(data.calendarType==='solar'){
    data.lunarYear='';data.lunarMonth=1;data.lunarDay=1;data.isLeapMonth=false;
  }else{ data.date='';data.rangeEnd=''; }
  return {form:data,slot,label:String(label).trim().slice(0,24),saved};
}
export function birthSummary({form:f}){
  const date=f.calendarType==='solar'?f.date:'农历 '+f.lunarYear+'年'+(f.isLeapMonth?'闰':'')+f.lunarMonth+'月'+f.lunarDay+'日';
  return [date,f.time,f.gender].join(' · ');
}
export function readHistory(storage){
  const rows=JSON.parse(storage.getItem(key)||'[]');
  if(!Array.isArray(rows))throw new Error('历史记录格式不正确');
  return rows.slice(0,limit).map(r=>r&&birthRecord(r.form,r.slot,r.label,r.saved)).filter(Boolean);
}
export function storeHistory(storage,rows){
  if(rows.length)storage.setItem(key,JSON.stringify(rows));
  else storage.removeItem(key);
  return rows;
}
export function addHistory(storage,row){
  const saved=readHistory(storage).filter(r=>r.slot!==row.slot||JSON.stringify(r.form)!==JSON.stringify(row.form));
  return storeHistory(storage,[row,...saved].slice(0,limit));
}
