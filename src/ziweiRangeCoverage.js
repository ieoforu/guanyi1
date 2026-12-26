import {parseZiweiWallTime} from './ziweiTime.js';
const MINUTE=60000;
const held=reason=>({status:'held',reason,coverage:null});
function offsetMinutes(value){
 if(typeof value!=='string'||!/^([+−-])(\d{2}):([0-5]\d)(?::[0-5]\d)?$/.test(value))return null;
 const hour=Number(value.slice(1,3));if(hour>23)return null;
 return (value[0]==='+'?1:-1)*(hour*60+Number(value.slice(4,6))+Number(value.slice(7))/60);
}
// Review the reported sampling grid, not the user's true birth time. No clock
// rule or chart is recomputed, and no missing sample is synthesized here.
export function reviewZiweiRangeCoverage(coverage,expected){
 const incomplete=()=>held('逐段覆盖明细未齐备或互不对应，不能据此确认范围完整；请重新排盘复查。');
 if(!coverage||typeof coverage!=='object')return incomplete();
 try{
  const start=parseZiweiWallTime(coverage.start),end=parseZiweiWallTime(coverage.end),span=end.wallEpoch-start.wallEpoch;
  if(span<0||span>86400000||coverage.samples!==Math.ceil(span/MINUTE)+1||!Number.isInteger(coverage.invalidSamples)||coverage.invalidSamples<0||coverage.invalidSamples>coverage.samples)return incomplete();
  if(expected&&(start.normalized!==parseZiweiWallTime(expected.start).normalized||end.normalized!==parseZiweiWallTime(expected.end).normalized))return held('覆盖明细与本次提交的原钟表范围不对应，请重新排盘复查。');
  if(!Array.isArray(coverage.clockSegments)||!coverage.clockSegments.length)return incomplete();
  const counts={single:0,multiple:0,gap:0},normalized=[];let cursor=0;
  const sampleAt=i=>Math.min(start.wallEpoch+i*MINUTE,end.wallEpoch);
  for(const s of coverage.clockSegments){
   if(!s||!Object.hasOwn(counts,s.kind)||!Number.isInteger(s.samples)||s.samples<1||cursor+s.samples>coverage.samples||!Array.isArray(s.recordOffsets))return incomplete();
   const offsets=s.recordOffsets.map(offsetMinutes);
   if(offsets.some(o=>o===null)||new Set(offsets).size!==offsets.length||offsets.length!==({single:1,multiple:2,gap:0})[s.kind])return incomplete();
   if(parseZiweiWallTime(s.start).wallEpoch!==sampleAt(cursor)||parseZiweiWallTime(s.end).wallEpoch!==sampleAt(cursor+s.samples-1))return incomplete();
   counts[s.kind]+=s.samples;cursor+=s.samples;
   const key=s.kind+'|'+offsets.sort((a,b)=>a-b).join(','),last=normalized.at(-1);
   if(last?.key===key){last.end=parseZiweiWallTime(s.end).normalized;last.samples+=s.samples;}
   else normalized.push({key,start:parseZiweiWallTime(s.start).normalized,end:parseZiweiWallTime(s.end).normalized,samples:s.samples});
  }
  if(cursor!==coverage.samples||counts.gap!==coverage.invalidSamples)return incomplete();
  return {status:'ready',reason:'',coverage,counts,signature:JSON.stringify({start:start.normalized,end:end.normalized,samples:coverage.samples,invalidSamples:coverage.invalidSamples,segments:normalized})};
 }catch{return incomplete();}
}
const bases=['standard-beijing','local-clock','mean-solar','true-solar'];
export function reviewZiweiTimeBasisCoverage(input,groups){
 if(!input?.rangeEnd)return {status:'not-requested',coverage:null,rows:[]};
 if(!['legal-clock','standard-beijing'].includes(input.recordBasis))return {...held('原钟表记录口径尚未确认，不能据此核定范围覆盖。'),rows:[]};
 if(!Array.isArray(groups)||groups.length!==bases.length||new Set(groups.map(g=>g?.basis)).size!==bases.length||groups.some(g=>!bases.includes(g?.basis)))return {...held('四种时间基准的覆盖结果未齐备或身份重复，请重新比较。'),rows:[]};
 const expected={start:input.wallTime||input.date+'T'+input.time,end:input.rangeEnd};
 const rows=groups.map(g=>({basis:g.basis,...(g.rangeCoverage?reviewZiweiRangeCoverage(g.rangeCoverage,expected):held(g.reason||'本基准未提供范围覆盖明细。'))}));
 const ready=rows.filter(r=>r.status==='ready');
 if(!ready.length)return {...held('本次尚无可对应原记录的逐段覆盖明细，各基准的暂缓原因分别保留。'),rows};
 if(new Set(ready.map(r=>r.signature)).size!==1)return {...held('各基准所列的原钟表覆盖不一致，暂不合并；请逐份核对并重新比较。'),rows,conflict:true};
 return {status:ready.length===bases.length?'ready':'partial',coverage:ready[0].coverage,rows};
}
