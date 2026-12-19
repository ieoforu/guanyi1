import {validateFeixingReference} from './ziweiFeixingReference.js';
import {resolveFeixingRoleProfile} from './ziweiFeixingProfiles.js';
import {traceFeixingLu} from './ziweiFeixingLu.js';

export function reviewFeixingProfileLu(graph,profileId){
 const p=resolveFeixingRoleProfile(graph,profileId),ref=validateFeixingReference(graph);
 const held=reason=>({status:'held',reason,profile:p,paths:[],contacts:[],palaces:[]});
 if(ref.status!=='ready')return held(ref.reason);
 if(p.status!=='ready'||!p.profile.bridges)return held(p.reason||'本项只用于已核定论禄搭桥范围的配置。');
 const main=[p.profile.body,...p.profile.uses],allowedFrom=[...new Set([...main,...p.profile.bridges])];
 const roleOf=e=>e.from==='生年'?['生年来源']:[...(e.from===p.profile.body?['体宫']:p.profile.uses.includes(e.from)?['用宫']:[]),...(p.profile.bridges.includes(e.from)?['论禄搭桥']:[])];
 const paths=main.map((from,i)=>({from,role:i?'用宫':'体宫',trace:traceFeixingLu(graph,from,{allowedFrom})}));
 if(ref.natal.status==='ready')paths.push({from:'生年',role:'生年另核',trace:traceFeixingLu(graph,'生年',{allowedFrom})});
 const body=paths[0].trace,contacts=paths.slice(1).filter(p=>p.role==='用宫').map(p=>{
  const a=body.initial,b=p.trace.initial,entries=[];
  if(a.star===b.star&&a.toBranchIndex===b.toBranchIndex)entries.push({kind:'initial-same-star',edgeIds:[a.id,b.id],text:`体宫与${p.from}的起始禄同曜同宫；保留各自原始身份。`});
  for(const [trace,wanted,where] of [[body,b,'体宫路径'],[p.trace,a,'用宫路径']])for(const [i,s] of trace.steps.entries())if(s.donors.some(d=>d.edge.id===wanted.id))entries.push({kind:'donor',step:i+1,edgeIds:[trace.initial.id,...trace.steps.slice(0,i+1).map(s=>s.edge.id),wanted.id],text:`${where}第${i+1}步的${s.edge.star}承接另一主起点的同曜禄。`});
  return {from:p.from,state:entries.length?'met':ref.natal.status==='ready'?'not-seen':'held',entries};
 });
 const palaces=allowedFrom.map(name=>{const e=ref.edges.find(e=>e.from===name&&e.kind==='忌');return {name,branchIndex:e.fromBranchIndex,branch:e.fromBranch,stem:e.stem,roles:roleOf(e)};});
 return {status:ref.natal.status==='ready'?'ready':'partial',profile:p,paths,contacts,palaces,allowedFrom,natal:ref.natal,
  boundary:'主用宫与论禄搭桥角色分开。仅在当前选宫范围内按同曜禄承接继续转运，范围外来源另列，不借其延长路径；运输所经宫位不自动成为新主用宫。主起点的同曜承接只是已核联系，不等于完整体用合一、回溯取舍、事件成立或年月应期；未见本项也不排除其他完整联系。'};
}
