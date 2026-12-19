import {prepareZiweiMethodComparison} from './ziweiMethodComparison.js';
import {professionalPeriods} from './ziweiProfessionalChart.js';
import {withZiweiCalculationScope} from './ziweiCalculationScope.js';
import {parseZiweiWallTime} from './ziweiTime.js';
import {ZIWEI_QUERY_HOURS} from './ziweiQueryNavigation.js';
import {reviewZiweiPeriodBasis} from './ziweiPeriodBasis.js';
import {reviewZiweiBoardLayer} from './ziweiBoardLayer.js';
import {reviewZiweiCandidateMutagens} from './ziweiCandidateMutagens.js';
import {reviewZiweiCandidateFacts} from './ziweiCandidateFactComparison.js';

const layers=Object.freeze({decadal:'大限',age:'小限',yearly:'流年',monthly:'流月',daily:'流日',hourly:'流时'});
const compare=(key,name,values)=>({key,name,values,...reviewZiweiCandidateFacts(values)});
const held=(candidateId,reason)=>({candidateId,available:false,fact:null,text:'待核：'+reason});
const known=(candidateId,value,text)=>({candidateId,available:true,fact:{value},text});
function side(candidate,review,index,date,hour){
 const context={...review.sides[index],queryDate:date,queryHour:ZIWEI_QUERY_HOURS[hour]+'时',basis:null,reason:''};
 try{
  if(review.sides[index].reason)throw new Error(review.sides[index].reason);
  if(candidate.chart.gender!==candidate.options.gender)throw new Error('本侧出生性别标记与采用设置不对应，不能核对运限顺逆。');
  const periods=professionalPeriods(candidate,date,hour),basis=reviewZiweiPeriodBasis(candidate,date,hour,periods);
  if(basis.status!=='ready')throw new Error(basis.reason||'当前虚岁或采用日与查询不对应。');
  context.basis=basis;return {candidate,context,periods,basis};
 }catch(e){context.reason=e.message||'无法核对本侧查询。';return {candidate,context,reason:context.reason};}
}
function checked(s,read){
 const id=s.candidate.id;if(s.reason)return held(id,s.reason);
 try{const {value,text}=read();return known(id,value,text);}catch(e){return held(id,e.message||'本项资料不足。');}
}
export function buildZiweiMethodPeriodComparison(candidate,axis,date,timeIndex){
 return withZiweiCalculationScope(()=>{
  const fail=reason=>({status:'held',reason,rows:[],summary:[],sides:[]});
  try{parseZiweiWallTime(date+'T12:00');}catch(e){return fail(e.message);}
  if(!Number.isInteger(timeIndex)||timeIndex<0||timeIndex>12)return fail('请选择有效的查询时辰。');
  const prepared=prepareZiweiMethodComparison(candidate,axis);if(!prepared.candidates)return fail(prepared.reason);
  const cs=prepared.candidates,review=prepared.review,sides=cs.map((c,i)=>side(c,review,i,date,timeIndex));
  const summary=[['effectiveDate','本侧采用公历日',s=>s.basis.effectiveDate],['lunarDate','本侧采用农历日',s=>s.periods.lunarDate],['nominalAge','本侧虚岁',s=>s.basis.age.software]].map(([key,name,read])=>compare(key,name,sides.map(s=>checked(s,()=>{const value=read(s);return {value,text:String(value)};}))));
  const rows=Object.entries(layers).map(([key,label])=>{
   const frames=sides.map((s,i)=>checked(s,()=>{
    const ps=s.candidate.chart.palaces;
    if(ps.length!==12||review.rows.some(r=>!r.locations[i].available))throw new Error('本侧本命原位尚未齐备核实，不能定位本层宫名。');
    const frame=reviewZiweiBoardLayer(key,s.periods),p=s.periods[key];
    if(frame.status==='not-started')return {value:{state:'not-started'},text:'尚未进入'+label+'；不采用库的占位宫序、星曜或四化。'};
    if(frame.status!=='ready')throw new Error(frame.reason);
    const ring=[...ps].sort((a,b)=>a.branchIndex-b.branchIndex).map(p=>({branch:p.branch,natalPalace:p.name,layerPalace:frame.palaceNames[p.index]})),landing=ps.find(t=>t.index===p.index);
    const value={state:p.name==='童限'?'childhood':'active',name:p.name,ganzhi:p.heavenlyStem+p.earthlyBranch,landing:landing.branch,ring};
    return {value,text:value.ganzhi+value.name+' · 本层命宫入本命'+landing.name+'（'+landing.branch+'）'+(p.name==='童限'?'；当前为童限，尚未进入大限。':'')};
   }));
   const mutagens=sides.map((s,i)=>checked(s,()=>{
    const f=frames[i];if(!f.available)throw new Error('本层宫位框架待核，不能标四化落宫。');
    if(f.fact.value.state==='not-started')return {value:{state:'not-started'},text:'本层尚未进入，不展示占位四化。'};
    if(f.fact.value.state==='childhood')throw new Error('童限与大限分别处理，这里不套用大限四化。');
    if(review.rows.some(r=>r.facets.some(f=>['majorStars','supportStars'].includes(f.key)&&!f.values[i].available)))throw new Error('本侧主辅星原位尚未齐备核实。');
    const p=s.periods[key],physical=reviewZiweiCandidateMutagens(s.candidate,p);if(physical.status!=='ready')throw new Error(physical.reason);
    const rows=physical.rows.map(r=>{const palace=s.candidate.chart.palaces.find(p=>p.branch===r.branch);return {...r,layerPalace:f.fact.value.ring.find(t=>t.branch===palace.branch).layerPalace};});
    return {value:{state:'active',rows},text:rows.map(r=>r.star+'化'+r.kind+'在本命'+r.palace+'（'+r.branch+'）／本层'+r.layerPalace).join('；')};
   }));
   const facets=[compare('frame','阶段与宫位框架',frames),compare('mutagens','本层四化原位',mutagens)],hasDifferences=facets.some(f=>f.hasDifferences),status=facets.some(f=>f.status==='held')?'held':hasDifferences?'different':'same';
   return {key,label,facets,status,hasDifferences};
  });
  return {status:summary.some(f=>f.status==='held')||rows.some(r=>r.status==='held')?'partial':'ready',axis,name:prepared.name,change:prepared.change,date,timeIndex,hour:ZIWEI_QUERY_HOURS[timeIndex]+'时',summary,rows,sides:sides.map(s=>s.context),sources:prepared.sources,
   boundary:'仅核同一公历查询日与钟表时辰的所列软件运限项目，未追加出生地太阳时，不比较流曜清单、宫干飞化或作者事件规则。童限与大限分别保留，未进入的占位数据不参加已成立的层次比较。没有本次差异不表示整套口径相同；不替换主盘。'};
 });
}
