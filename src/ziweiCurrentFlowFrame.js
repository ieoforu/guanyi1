import {calculateZiweiHoroscope} from './ziweiCalculationScope.js';
import {ZIWEI_BRANCHES,ZIWEI_PALACE_NAMES} from './ziweiBase.js';
import {reviewZiweiPeriodBasis} from './ziweiPeriodBasis.js';
import {reviewZiweiCurrentNatalFrame} from './ziweiCurrentNatalFrame.js';

const labels={decadal:'大限',yearly:'流年',monthly:'流月',daily:'流日',hourly:'流时'},nameOf=n=>n==='仆役'?'交友':n;
const header=p=>p&&JSON.stringify([p.name,p.index,p.heavenlyStem,p.earthlyBranch,Array.isArray(p.palaceNames)?p.palaceNames.map(nameOf):null]);
const valid=(p,label)=>p?.name===label&&Number.isInteger(p.index)&&p.index>=0&&p.index<12&&/^[甲乙丙丁戊己庚辛壬癸]$/.test(p.heavenlyStem)&&ZIWEI_BRANCHES.includes(p.earthlyBranch)&&Array.isArray(p.palaceNames)&&p.palaceNames.length===12&&p.palaceNames.every(n=>ZIWEI_PALACE_NAMES.includes(nameOf(n)));

// A structurally valid ring can still belong to another date or hour. Rebuild
// the current software headers, without replacing the caller's horoscope or
// using those headers to complete any traditional source formula.
export function reviewZiweiCurrentFlowFrame(candidate,date,timeIndex,periods,{keys=['monthly','daily','hourly'],requireYearly=true}={}){
 const selected=keys.filter((key,index)=>Object.hasOwn(labels,key)&&keys.indexOf(key)===index).map(key=>[key,labels[key]]);
 const held=(reason,basis)=>({status:'held',reason,effectiveDate:basis?.effectiveDate||null,layers:Object.fromEntries(selected.map(([key,label])=>[key,{label,status:'held',reason}]))});
 const natalFrame=reviewZiweiCurrentNatalFrame(candidate);if(natalFrame.status!=='ready')return held(natalFrame.reason);
 let basis;try{basis=reviewZiweiPeriodBasis(candidate,date,timeIndex,periods,{requireMonthly:false,requireYearly});}catch{return held('当前候选、查询日期或运限资料不足。');}
 if(basis.status!=='ready')return held(basis.reason||'软件查询年龄与当前采用日不对应，先重新核对日期与口径。',basis);
 let current;try{current=calculateZiweiHoroscope(candidate.options,date,timeIndex);}catch{return held('无法按当前候选、日期和时辰重新核对软件运限。',basis);}
 const layers=Object.fromEntries(selected.map(([key,label])=>{
  const actual=periods?.[key],expected=current[key],notStarted=key==='decadal'&&actual?.name==='童限'&&header(actual)===header(expected),ready=notStarted||valid(actual,label)&&valid(expected,label)&&header(actual)===header(expected);
  return [key,{label,status:ready?'ready':'held',...(notStarted?{notStarted:true}:{}),reason:ready?'':!actual?`缺少软件${label}结果，先重新计算。`:`软件${label}的宫名、命宫位置或干支与当前候选、日期及时辰不对应，先重新计算；不把旧结果当作文献公式冲突。`}];
 }));
 const known=Object.values(layers).filter(r=>r.status==='ready').length;
 return {status:known===selected.length?'ready':known?'partial':'held',layers,effectiveDate:basis.effectiveDate,
  boundary:'这里只核对软件'+(selected.map(([key])=>key).join(',')==='monthly,daily,hourly'?'月日时层':selected.map(([,label])=>label).join('、'))+'的宫名、索引和干支是否对应当前查询；未核星曜清单、四化或作者事件规则。独立文献位置仍由各自公式计算，不以重新核算结果补盘。'};
}

