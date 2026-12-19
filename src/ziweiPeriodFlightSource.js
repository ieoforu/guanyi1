import {professionalPeriods} from './ziweiProfessionalChart.js';
import {reviewZiweiPeriodBasis} from './ziweiPeriodBasis.js';
import {ZIWEI_BRANCHES} from './ziweiBase.js';
const names={decadal:'大限',age:'小限',yearly:'流年',monthly:'流月',daily:'流日',hourly:'流时'},kinds=['禄','权','科','忌'];
export function reviewZiweiPeriodFlightSource(candidate,date,timeIndex,periods,scope){
 const held=reason=>({status:'held',reason,flights:[]});
 if(!Object.hasOwn(names,scope))return held('请先选择大限、小限或流年、月、日、时层次。');
 const basis=reviewZiweiPeriodBasis(candidate,date,timeIndex,periods);if(basis.status!=='ready')return held(basis.reason||'运限日期与虚岁前提尚未对应。');
 let expected;try{expected=professionalPeriods(candidate,date,timeIndex)[scope];}catch(e){return held(e.message);}
 const p=periods[scope],signature=x=>x&&JSON.stringify([x.index,x.heavenlyStem,x.earthlyBranch,x.mutagen,x.palaceNames]);
 if(!p||!expected||signature(p)!==signature(expected))return held('本层干支、四化或宫序与当前查询不对应，先重新计算。');
 if(p.index<0)return {...held('尚未进入当前运限，不补画本层四化。'),status:'not-started'};
 const ps=candidate.chart.palaces;if(!Array.isArray(ps)||ps.length!==12||ps.some(p=>!p||!Number.isInteger(p.index)||p.index<0||p.index>11||!p.name||!Number.isInteger(p.branchIndex)||p.branchIndex<0||p.branchIndex>11||p.branch!==ZIWEI_BRANCHES[p.branchIndex]||!Array.isArray(p.majorStars)||!Array.isArray(p.supportStars)||[...p.majorStars,...p.supportStars].some(s=>!s||typeof s.name!=='string'))||new Set(ps.map(p=>p.index)).size!==12||new Set(ps.map(p=>p.branchIndex)).size!==12||!Array.isArray(p.mutagen)||p.mutagen.length!==4||new Set(p.mutagen).size!==4||p.palaceNames?.length!==12||p.palaceNames.some(n=>typeof n!=='string'||!n)||new Set(p.palaceNames).size!==12)return held('本层四化或本命原位不完整。');
 const label=names[scope]+p.heavenlyStem+p.earthlyBranch,flights=[];
 for(const [i,star] of p.mutagen.entries()){
  const targets=ps.flatMap(p=>[...p.majorStars,...p.supportStars].filter(s=>s.name===star).map(()=>p));if(targets.length!==1)return held('本层承化星存在缺失或重复，不补猜落宫。');
  const target=targets[0];flights.push({kind:kinds[i],star,from:label,to:target.name,toBranch:target.branch,toBranchIndex:target.branchIndex,layerPalace:p.palaceNames[target.index].replace('仆役','交友'),self:false});
 }
 return {status:'ready',scope,label,date,effectiveDate:basis.effectiveDate,flights,boundary:'本层干支四化按当前排盘所选口径计算，落在本命星曜原位；本命宫名与本层宫名分别标明。中宫仅作图示起点，不是另取本命宫干，也不是已核定作者应期规则。'};
}
