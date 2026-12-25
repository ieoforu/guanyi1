import {ZIWEI_BRANCHES,ZIWEI_PALACE_NAMES} from './ziweiBase.js';
import {ZIWEI_SOFTWARE_TRANSFORMATIONS,ZIWEI_REPRODUCTION_TRANSFORMATIONS} from './data/ziweiTransformations.js';
import {PROFESSIONAL_VERSION,ENGINE_VERSION} from './ziweiProfessionalChart.js';
import {reviewReadingChart} from './ziweiReadingLens.js';
import {reviewZiweiCandidateMutagens} from './ziweiCandidateMutagens.js';
import {periodEngine} from './ziweiEngine.js';

// Falsifiable product hypotheses, NOT claims from the sources in the chart.
// Define the population before revealing the predicted class. One entry per
// event per calendar month in a personal register, even if settings change.
export const FORECAST_RULE='GY-ZW-PILOT-1';
export const MAX_FILE_BYTES=2_000_000;
// Future releases can still close an old observation. Never pool results
// across chart or engine versions, even if the experiment has not changed.
const supportedVersions=new Map([['GY-ZW-1.218.0','iztro@2.6.5'],['GY-ZW-1.219.0','iztro@2.6.5'],[PROFESSIONAL_VERSION,ENGINE_VERSION]]);
export const experiments=Object.freeze([
  {id:'offer',title:'书面录用',palace:'官禄',kind:'科',
    eligible:'本人已完成终面、还没收到结果的最近一个岗位。若同日有多个，取最早投递的一个。',
    outcome:'下月内收到该岗位的正式书面录用通知。口头意向、进入下一轮或其他岗位不计。',proof:'录用邮件或盖章通知'},
  {id:'promotion',title:'正式晋升',palace:'官禄',kind:'权',
    eligible:'本人已进入正式职级评审，结果尚未公布。只追踪当前职级评审。',
    outcome:'下月内有正式生效的职级上调。只加薪、代理职责、调岗和推迟生效不计。',proof:'人事系统或职级生效文件'},
  {id:'payment',title:'应收款到账',palace:'财帛',kind:'禄',
    eligible:'本人有已约定下月到期、尚未收取的款项。取最早到期的一笔，同日取最早签约的一笔。',
    outcome:'下月内该笔款项全额到账。只开票、口头承诺或部分到账不计。',proof:'对应的入账流水'},
].map(item=>Object.freeze(item)));
const tables={software:ZIWEI_SOFTWARE_TRANSFORMATIONS,transcription:ZIWEI_REPRODUCTION_TRANSFORMATIONS};
const choices={
  version:[...supportedVersions.keys()],engine:[...supportedVersions.values()],
  table:Object.keys(tables),algorithm:['zhongzhou','default'],yearDivide:['normal','exact'],
  horoscopeDivide:['normal','exact'],dayDivide:['current','forward'],ageDivide:['normal','birthday'],fixLeap:[true,false],
  basis:['standard-beijing','local-clock','mean-solar','true-solar'],
};
const answers=['yes','no'];
const check=(ok,message='记录格式或内容不符合本版规则。')=>{if(!ok)throw new Error(message);};
export const validDay=d=>typeof d==='string'&&/^(19[5-9]\d|20\d\d)-\d\d-\d\d$/.test(d)&&
  Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
const nextDay=d=>new Date(Date.parse(d)+86400000).toISOString().slice(0,10);
export function shanghaiDay(instant=new Date()){
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(instant);
  const fields=Object.fromEntries(parts.map(p=>[p.type,p.value]));
  return fields.year+'-'+fields.month+'-'+fields.day;
}
export function nextWindow(day){
  check(validDay(day),'当前日期超出排盘范围。');
  const [year,month]=day.split('-').map(Number);
  const start=new Date(Date.UTC(year,month,1)).toISOString().slice(0,10);
  const end=new Date(Date.UTC(year,month+1,0)).toISOString().slice(0,10);
  check(validDay(end),'下月超出排盘范围。');
  return {start,end};
}
export function experiment(id){
  const spec=experiments.find(s=>s.id===id);
  check(spec,'请选择可核验的事件。');
  return spec;
}
function profileFor(c){
  const {algorithm,yearDivide,horoscopeDivide,dayDivide,ageDivide,mutagens}=c.options.config;
  const table=Object.keys(tables).find(key=>Object.entries(tables[key]).every(([stem,names])=>
    JSON.stringify(mutagens[stem])===JSON.stringify(names)));
  return {version:PROFESSIONAL_VERSION,engine:ENGINE_VERSION,table,algorithm,yearDivide,horoscopeDivide,
    dayDivide,ageDivide,fixLeap:c.options.fixLeap,basis:c.time.calculationBasis};
}
export function relationTo(target,palace){
  check(ZIWEI_PALACE_NAMES.includes(target)&&ZIWEI_PALACE_NAMES.includes(palace));
  // The twelve natal palaces are cyclic. The set is invariant under reversal.
  const distance=Math.abs(ZIWEI_PALACE_NAMES.indexOf(target)-ZIWEI_PALACE_NAMES.indexOf(palace));
  return distance===0?'本宫':distance===6?'对宫':[4,8].includes(distance)?'三合':'范围外';
}
export function forecastDirection(record){
  const target=experiment(record.event).palace;
  const seen=record.spans.map(s=>relationTo(target,s.palace)!=='范围外');
  check(seen.length>0);
  return seen.every(Boolean)?'yes':seen.some(Boolean)?'abstain':'no';
}
export const recordKey=r=>r.start+'-'+r.event;
export function canRegister({candidate,candidateCount,incomplete,demo,records,event,today}){
  check(candidate&&!demo,'教学示例不参加前瞻检验。请先用本人资料排盘。');
  check(!incomplete,'出生时间范围中存在未排出的候选，请先核实完整出生资料。');
  check(candidateCount===1,'存在多份出生候选，请先核实出生时刻和换日口径。不能挑一份有利结果登记。');
  check(candidate.options.dateStr<=today,'出生日期晚于登记日。');
  const {start}=nextWindow(today);
  check(!records.some(r=>r.event===event&&r.start===start),'本月已登记此类事件，不能更换设置重测。');
  const current=profileFor(candidate);
  for(const r of records){
    if(!Object.keys(choices).every(k=>r.profile[k]===current[k]))continue;
    const agrees=r.spans.every(s=>candidate.chart.palaces.some(p=>p.name===s.palace&&
      [...p.majorStars,...p.supportStars].some(star=>star.name===s.star)));
    check(agrees,'已有记录的星位和本盘不一致。请先导出旧记录，再清空资料并核对本人出生信息。');
  }
}

// Use every civil day at noon, so late-Zi day changes and arbitrary query
// dates never determine the window. Adjacent identical facts are compressed.
export async function registerForecast(input,{clock=shanghaiDay,yieldControl=()=>new Promise(resolve=>setTimeout(resolve,0)),cancelled=()=>Boolean(false)}={}){
  const {candidate:c,event,baseline,confirmed}=input;
  const registered=clock(),{start,end}=nextWindow(registered),spec=experiment(event);
  canRegister({...input,today:registered});
  check(confirmed===true&&answers.includes(baseline),'先核对参与条件并填写现实判断。');
  const verified=reviewReadingChart(c);
  check(verified.status==='ready',verified.reason);
  const profile=profileFor(c),engine=periodEngine(structuredClone(c.options)),spans=[];
  check(profile.table,'当前四化表未在本轮检验中登记。');
  for(let d=start,i=0;d<=end;d=nextDay(d),i++){
    if(i%6===0)await yieldControl();
    check(!cancelled(),'排盘或选项已改变，本次未登记。');
    const {monthly}=engine.periods(d,6);
    const review=reviewZiweiCandidateMutagens(c,monthly);
    check(review.status==='ready',review.reason);
    const {star,palace}=review.rows.find(row=>row.kind===spec.kind);
    const stem=monthly.heavenlyStem,branch=monthly.earthlyBranch,last=spans.at(-1);
    if(last&&last.stem===stem&&last.branch===branch&&last.star===star&&last.palace===palace)last.to=d;
    else spans.push({from:d,to:d,stem,branch,star,palace});
  }
  check(registered===clock(),'已经跨日，请重新登记。');
  return validateRecord({registered,event,start,end,profile,baseline,spans,result:null},registered);
}

export function followUp(record,{answer,occurred='',checked=false},today=shanghaiDay()){
  check(!record.result,'这条记录已核对，不能覆盖原结果。');
  check(today>record.end,'请等完整观察期结束后再核对。');
  check(checked===true,'请先核对整个观察期的实际材料。');
  return validateRecord({...record,result:{answer,occurred,reviewed:today}},today);
}

// No executable content, arbitrary text, birth record, question or externally
// supplied score. Validation catches mistakes, not dishonest editing of files.
function fields(obj,keys){
  check(obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k)));
}
function validateRecord(record,today){
  fields(record,['registered','event','start','end','profile','baseline','spans','result']);
  const {registered,event,start,end,profile,baseline,spans,result}=record;
  const window=nextWindow(registered),spec=experiment(event);
  check(validDay(today)&&registered<=today&&window.start===start&&window.end===end&&answers.includes(baseline));
  fields(profile,Object.keys(choices));
  check(supportedVersions.get(profile.version)===profile.engine,'不支持该排盘版本或引擎。');
  for(const [key,values] of Object.entries(choices))check(values.includes(profile[key]));
  check(Array.isArray(spans)&&spans.length>0&&spans.length<=31);
  let day=start;
  const locations=new Map();
  for(const s of spans){
    fields(s,['from','to','stem','branch','star','palace']);
    check(s.from===day&&validDay(s.to)&&s.from<=s.to&&s.to<=end);
    const table=tables[profile.table];
    check(typeof s.stem==='string'&&Object.hasOwn(table,s.stem)&&ZIWEI_BRANCHES.includes(s.branch));
    check(table[s.stem][['禄','权','科','忌'].indexOf(spec.kind)]===s.star&&ZIWEI_PALACE_NAMES.includes(s.palace));
    check(!locations.has(s.star)||locations.get(s.star)===s.palace);
    locations.set(s.star,s.palace);
    day=nextDay(s.to);
    Object.freeze(s);
  }
  check(day===nextDay(end),'观察期没有完整覆盖。');
  if(result!==null){
    fields(result,['answer','reviewed','occurred',...(result.method==='masked'?['method']:[])]);
    check(['yes','no','unknown'].includes(result.answer)&&validDay(result.reviewed)&&result.reviewed>end&&result.reviewed<=today);
    check(result.answer==='yes'?validDay(result.occurred)&&result.occurred>=start&&result.occurred<=end:result.occurred==='','请填写观察期内的实际发生日期。');
    Object.freeze(result);
  }
  return Object.freeze({registered,event,start,end,profile:Object.freeze(profile),baseline,spans:Object.freeze(spans),result});
}

export function exportRegister(records){
  return JSON.stringify({rule:FORECAST_RULE,records},null,2);
}
export function importRegister(text,current=[],today=shanghaiDay()){
  check(typeof text==='string'&&text.length<=MAX_FILE_BYTES&&new TextEncoder().encode(text).length<=MAX_FILE_BYTES,'文件超过 2 MB。');
  let data;
  try{data=JSON.parse(text);}catch{throw new Error('无法读取检验文件，请选择导出的 JSON 文件。');}
  fields(data,['rule','records']);
  check(data.rule===FORECAST_RULE,'规则版本不同，不能混合统计。');
  check(Array.isArray(data.records)&&data.records.length>0&&data.records.length<=5400);
  const merged=new Map(current.map(r=>[recordKey(r),r]));
  for(const item of data.records){
    const record=validateRecord(item,today),key=recordKey(record),old=merged.get(key);
    if(old){
      const same=Object.keys(choices).every(k=>old.profile[k]===record.profile[k])&&old.registered===record.registered&&old.baseline===record.baseline&&
        old.spans.length===record.spans.length&&old.spans.every((s,i)=>Object.keys(s).every(k=>s[k]===record.spans[i][k]));
      check(same,'同一月份和事件存在不同的初始判断，未导入。');
      if(old.result){
        check(!record.result||['answer','reviewed','occurred','method'].every(k=>old.result[k]===record.result[k]),'同一记录有不同结果，未导入。');
        continue;
      }
    }
    merged.set(key,record);
  }
  return [...merged.values()].sort((a,b)=>recordKey(a).localeCompare(recordKey(b)));
}

// Paired scoring only. Compare exactly the same known, directional cases.
// Record non-calls, unknowns and overdue outcomes so selection is visible.
export function summarizeRegister(records,today=shanghaiDay()){
  const groups=new Map();
  for(const r of records){
    const key=[r.event,...Object.keys(choices).map(k=>r.profile[k])].join('|');
    if(!groups.has(key))groups.set(key,{key,event:r.event,profile:r.profile,total:0,pending:0,overdue:0,unknown:0,abstain:0,
      scored:0,hits:0,baselineHits:0,onlyForecast:0,onlyBaseline:0,falsePositive:0,missed:0,occurred:0,
      masked:0,maskedScored:0,maskedHits:0,maskedBaseline:0,dueAbstain:0});
    const g=groups.get(key),direction=forecastDirection(r);
    g.total++;
    if(direction==='abstain')g.abstain++;
    if(direction==='abstain'&&today>r.end)g.dueAbstain++;
    if(!r.result){if(today>r.end)g.overdue++;else g.pending++;continue;}
    if(r.result.method==='masked')g.masked++;
    if(r.result.answer==='unknown'){g.unknown++;continue;}
    if(direction==='abstain')continue;
    g.scored++;
    if(r.result.method==='masked'){
      g.maskedScored++;
      if(direction===r.result.answer)g.maskedHits++;
      if(r.baseline===r.result.answer)g.maskedBaseline++;
    }
    if(r.result.answer==='yes')g.occurred++;
    if(r.baseline===r.result.answer)g.baselineHits++;
    if(direction!==r.baseline){
      if(direction===r.result.answer)g.onlyForecast++;
      else g.onlyBaseline++;
    }
    if(direction===r.result.answer)g.hits++;
    else if(direction==='yes')g.falsePositive++;
    else g.missed++;
  }
  return [...groups.values()];
}
