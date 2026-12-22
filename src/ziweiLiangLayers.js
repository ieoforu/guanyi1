import {adaptLiangCandidate} from './ziweiLiangAdapter.js';
import {reviewFeixingDecade} from './ziweiFeixingDecade.js';
import {reviewFeixingYear} from './ziweiFeixingYear.js';
import {reviewFeixingTiming} from './ziweiFeixingTiming.js';

// Project a physical route onto another frame. Keep the origin key unchanged
// even when the same palace is selected at more than one scale.
export function projectLiangLayers(candidate, date, timeIndex, periods, palace) {
  const ref=adaptLiangCandidate(candidate);
  if(ref.status!=='ready'||!ref.graph.edges.some(e=>e.from===palace))
    return {status:'held',reason:ref.reason||'宫位不完整。',layers:[],timing:[]};
  const decade=reviewFeixingDecade(candidate,date,timeIndex,periods);
  const year=reviewFeixingYear(candidate,date,timeIndex,periods);
  const timing=reviewFeixingTiming(candidate,date,timeIndex,periods);
  const effective=year.query?.effectiveDate;
  const origins=new Map();
  function project(label,frame,field){
    if(frame.status!=='ready')return {label,status:frame.status,reason:frame.reason,rows:[]};
    const origin=frame.rows.find(r=>r[field]===palace).natal;
    const rows=ref.facts.filter(e=>e.fromBranchIndex===origin.branchIndex).map(e=>{
      const dest=frame.rows.find(r=>r.natal.branchIndex===e.toBranchIndex)[field];
      const sources=origins.get(e.key)||[];
      sources.push(label);
      origins.set(e.key,sources);
      return {key:JSON.stringify([e.key,effective,timeIndex,label,dest]),edge:e,dest};
    });
    return {label,status:'ready',origin,rows,source:frame.sources[0],
      comparison:frame.software?.status||frame.softwareComparison?.status};
  }
  const natal={status:'ready',rows:candidate.chart.palaces.map(natal=>({natal,name:natal.name})),sources:ref.graph.sources};
  const layers=[project('本命',natal,'name'),project('大限',decade,'decadeName'),project('流年',year,'yearName')];
  return {status:'reference',effective,timeIndex,origins,layers,timing:timing.rows,reason:timing.reason,
    repeated:[...origins.values()].filter(labels=>labels.length>1),
    boundary:'同一原位只计一条。月日时只示命宫位置，层间投影不推断事件或应期。'};
}
