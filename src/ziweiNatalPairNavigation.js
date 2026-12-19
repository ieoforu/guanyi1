import {buildZiweiNatalPairComparison} from './ziweiNatalPairComparison.js';
import {snapshotZiweiComparisonCandidate} from './ziweiCandidateSnapshot.js';
import {calculateZiweiNatal,withZiweiCalculationScope} from './ziweiCalculationScope.js';

// Only authenticate live UI requests. WeakSet retains no request or birth
// record, and nothing is stored outside the current page's component state.
const issued=new WeakSet();
const snapshot=c=>JSON.stringify({...snapshotZiweiComparisonCandidate(c),recordRangeStart:c.recordRangeStart,recordRangeEnd:c.recordRangeEnd});
export function createZiweiNatalPairNavigation(packet,leftId,rightId,alignment='branch'){
 return withZiweiCalculationScope(()=>{
  const cs=Array.isArray(packet?.candidates)?packet.candidates:[],review=buildZiweiNatalPairComparison(packet,leftId,rightId,alignment),candidates=[cs.find(c=>c?.id===leftId),cs.find(c=>c?.id===rightId)];
  const signatures=candidates.map(c=>{try{return snapshot(c);}catch{return null;}});
  const openReady=candidates.map((c,i)=>{
   if(!signatures[i]||review.sides[i]?.reason||!Array.isArray(c?.decades)||!Array.isArray(c.chart?.palaces)||c.chart.palaces.length!==12)return false;
   try{const expected=calculateZiweiNatal(c.options);return ['gender','solarDate','lunarDate','chineseDate','time'].every(key=>c.chart[key]===expected[key])&&c.time.hour===expected.time;}catch{return false;}
  });
  const request=Object.freeze({packet,leftId,rightId,alignment,candidates:Object.freeze(candidates),review,signature:JSON.stringify(review),candidateSignatures:Object.freeze(signatures),openReady:Object.freeze(openReady),inputSignature:JSON.stringify(packet?.input)});
  issued.add(request);return request;
 });
}
export function canOpenZiweiNatalPairSide(request,index){
 const review=request?.review;
 if(!request||!issued.has(request)||request.openReady[index]!==true||![0,1].includes(index)||!review||review.sides?.length!==2||review.rows?.length!==12||review.summary?.length!==5)return false;
 const side=review.sides[index],id=side?.candidateId;
 if(side?.reason||!id||!side.context||['recordRange','calculationTime','basis','hour','policy','offset'].some(k=>typeof side.context[k]!=='string'||side.context[k].includes('待核')))return false;
 const ready=f=>f?.values?.[index]?.candidateId===id&&f.values[index].available===true;
 return Array.from(review.summary).every(ready)&&Array.from(review.rows).every(r=>r?.locations?.[index]?.available===true&&r.locations[index].candidateId===id&&r?.facets?.length===8&&Array.from(r.facets).every(ready));
}
export function resolveZiweiNatalPairNavigation(packet,request,row,index){
 const held=()=>({status:'held',reason:'对照资料或候选已变化，请重新展开当前两候选复查后再定位。'});
 if(!request||!issued.has(request)||request.packet!==packet||packet?.kind!=='guanyi.ziwei.professional'||!Array.isArray(request.review?.rows)||!request.review.rows.includes(row)||!canOpenZiweiNatalPairSide(request,index))return held();
 const cs=packet.candidates;
 if(!Array.isArray(cs)||request.candidates.some((c,i)=>!c||cs.find(x=>x?.id===(i?request.rightId:request.leftId))!==c))return held();
 try{
  // The complete public candidates are the same ones freshly checked when
  // this request was created, including header and decade navigation data.
  if(JSON.stringify(request.review)!==request.signature||JSON.stringify(packet.input)!==request.inputSignature||request.candidates.some((c,i)=>snapshot(c)!==request.candidateSignatures[i]))return held();
  const candidate=request.candidates[index],location=row.locations?.[index],palace=candidate.chart.palaces.find(p=>p.branchIndex===location?.branchIndex);
  if(!location?.available||location.candidateId!==candidate.id||!palace||!Array.isArray(candidate.decades))return held();
  return {status:'ready',candidate,candidateId:candidate.id,branchIndex:location.branchIndex};
 }catch{return held();}
}
