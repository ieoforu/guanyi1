import {experiment,exportRegister,FORECAST_RULE,importRegister,MAX_FILE_BYTES,nextWindow,recordKey,shanghaiDay,validDay as isDay} from './ziweiForecast.js';

// No dates of birth, choices, scores, directions or chart facts go to the
// reviewer. A digest is a check against accidental edits, not a time stamp,
// attestation, or protection against a determined owner of the original.
const ASK='GY-ZW-BLIND-1',RETURN='GY-ZW-RETURN-1';
function ensure(ok,reason='盲核文件内容不符合规则。'){
  if(!ok)throw new Error(reason);
}
function exact(obj,keys){
  ensure(obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k)));
}
const sorted=value=>Object.keys(value).sort().map(k=>[k,value[k]]);
async function fingerprint(record){
  const {registered,event,start,end,profile,baseline,spans}=record;
  const data=JSON.stringify([FORECAST_RULE,registered,event,start,end,sorted(profile),baseline,spans.map(sorted)]);
  ensure(globalThis.crypto?.subtle,'请在 HTTPS 页面导出或合并盲核记录。');
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data));
  return [...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join('');
}
function unpack(text,format,today){
  ensure(typeof text==='string'&&text.length<=MAX_FILE_BYTES&&new TextEncoder().encode(text).length<=MAX_FILE_BYTES,'文件超过 2 MB。');
  let data;
  try{data=JSON.parse(text);}catch{throw new Error('请选择正确的盲核 JSON 文件。');}
  exact(data,['format','cases']);
  ensure(data.format===format&&Array.isArray(data.cases)&&data.cases.length>=1&&data.cases.length<=5400,'文件类型不对或没有案例。');
  const seen=new Set();
  for(const c of data.cases){
    exact(c,['event','start','end','id',...(format===RETURN?['result']:[])]);
    experiment(c.event);
    ensure(typeof c.id==='string'&&/^[a-f0-9]{64}$/.test(c.id)&&isDay(c.start)&&isDay(c.end)&&isDay(today)&&c.start.endsWith('-01'));
    const previous=new Date(Date.parse(c.start)-86400000).toISOString().slice(0,10);
    ensure(nextWindow(previous).end===c.end&&today>c.end,'只核对已经结束的完整公历月。');
    ensure(!seen.has(recordKey(c))&&!seen.has(c.id),'同一观察月和事件不能重复。');
    seen.add(recordKey(c));seen.add(c.id);
    if(format===RETURN){
      const r=c.result;
      exact(r,['answer','reviewed','occurred']);
      ensure(['yes','no','unknown'].includes(r.answer)&&isDay(r.reviewed)&&r.reviewed>c.end&&r.reviewed<=today);
      ensure(r.answer==='yes'?isDay(r.occurred)&&r.occurred>=c.start&&r.occurred<=c.end:r.occurred==='','请核对实际日期与所选结果。');
    }
  }
  return data.cases;
}
export async function exportBlindSheet(records,today=shanghaiDay()){
  const due=records.filter(r=>!r.result&&today>r.end);
  ensure(due.length,'目前没有已到期且未回访的记录。');
  const cases=await Promise.all(due.map(async r=>({id:await fingerprint(r),event:r.event,start:r.start,end:r.end})));
  const file=JSON.stringify({format:ASK,cases},null,2);
  readBlindSheet(file,today);
  return file;
}
export function readBlindSheet(text,today=shanghaiDay()){
  return unpack(text,ASK,today);
}
export function answerBlindSheet(rows,answers,today=shanghaiDay()){
  const cases=rows.map(c=>{
    const a=answers[c.id];
    ensure(a&&a.checked===true&&a.answer,'每条都需要核实。材料不全请选择资料不足。');
    return {...c,result:{answer:a.answer,occurred:a.answer==='yes'?a.occurred:'',reviewed:today}};
  });
  const file=JSON.stringify({format:RETURN,cases},null,2);
  unpack(file,RETURN,today);
  return file;
}
export async function applyBlindAnswers(text,records,today=shanghaiDay()){
  const sheet=unpack(text,RETURN,today);
  const index=new Map(records.map(r=>[recordKey(r),r]));
  const updated=await Promise.all(sheet.map(async item=>{
    const original=index.get(recordKey(item));
    ensure(original&&await fingerprint(original)===item.id,'找不到完全相符的原始登记，请先导入出题时的个人记录。');
    return {...original,result:{...item.result,method:'masked'}};
  }));
  // All rows must agree with the existing journal before any can be used.
  return importRegister(exportRegister(updated),records,today);
}

export function evaluatePersonalEvidence(group){
  const due=group.total-group.pending,disagree=group.onlyForecast+group.onlyBaseline;
  const coverage=due?Math.round(100*(due-group.dueAbstain)/due):null;
  const known=due-group.overdue-group.unknown;
  const result=(status,text)=>({status,text,coverage,due,known,disagree});
  if(due<12)return result('collect','到期案例不足 12 条，先积累资料。');
  if(group.dueAbstain*2>due)return result('sparse','超过一半的到期案例未给出方向，暂不采用这条规则。');
  if(known*5<due*4)return result('missing','有明确结果的到期记录不足八成，先补齐回访。');
  if(group.scored<12||disagree<6)return result('collect','可评分记录不足 12 条或两种判断的分歧不足 6 次，暂不判断优劣。');
  const best=Math.max(group.baselineHits,group.occurred,group.scored-group.occurred);
  if(group.hits<=best)return result('stop','没有超过现实判断和两项固定猜测中的最好结果，建议停用这条个人假设。');
  return result('review','本批命中较多。请用下一批未看过结果的记录复核，暂不外推到其他人。');
}
