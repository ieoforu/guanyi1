import {reviewZiweiCurrentNatalFrame} from './ziweiCurrentNatalFrame.js';
import {describeZiweiBoardPalace} from './ziweiBoardLayer.js';
import {ZIWEI_BRANCHES} from './ziweiBase.js';
export function buildZiweiBoardNavigation(candidate,layer,frameStatus){
 const ps=Array.isArray(candidate?.chart?.palaces)?candidate.chart.palaces:[],ready=(frameStatus??reviewZiweiCurrentNatalFrame(candidate).status)==='ready';
 const rows=ps.filter(p=>p&&Number.isInteger(p.branchIndex)&&p.branchIndex>=0&&p.branchIndex<12).map(p=>{
  const valid=ready&&ps.filter(t=>t?.branchIndex===p.branchIndex).length===1&&Array.isArray(p.majorStars)&&p.majorStars.every(s=>typeof s?.name==='string'&&s.name)&&Array.isArray(p.supportStars)&&Array.isArray(p.adjectiveStars),identity=describeZiweiBoardPalace({...p,majorStars:Array.isArray(p.majorStars)?p.majorStars.filter(s=>typeof s?.name==='string'):null},layer);
  return {branchIndex:p.branchIndex,natalName:p.name,ganzhi:p.ganzhi,context:identity.context,label:identity.context+' · '+p.ganzhi,stars:valid?p.majorStars.map(s=>s.name).join('、')||'无十四主星':'主星清单待核',status:valid?'ready':'held'};
 }).sort((a,b)=>a.branchIndex-b.branchIndex);
 return {candidate,rows,status:ready&&rows.length===12&&rows.every(r=>r.status==='ready')?'ready':'held',note:ready?'':'本命宫位资料待核，请先重新排盘。'};
}
export function resolveZiweiBoardNavigation(candidate,model,row){
 if(!candidate||model?.candidate!==candidate||!model.rows?.includes(row)||row.status!=='ready'||reviewZiweiCurrentNatalFrame(candidate).status!=='ready')return null;
 const hits=candidate.chart.palaces.filter(p=>p.branchIndex===row.branchIndex),p=hits[0];
 if(hits.length!==1||p.name!==row.natalName||p.ganzhi!==row.ganzhi||p.branch!==ZIWEI_BRANCHES[row.branchIndex]||!Array.isArray(p.majorStars)||!p.majorStars.every(s=>typeof s?.name==='string'&&s.name)||!Array.isArray(p.supportStars)||!Array.isArray(p.adjectiveStars))return null;
 return p;
}
