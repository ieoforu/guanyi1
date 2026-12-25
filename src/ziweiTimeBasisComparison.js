import {buildProfessionalChartAsync,BASIS_LABELS} from './ziweiProfessionalChart.js';

const bases=['standard-beijing','local-clock','mean-solar','true-solar'];
const canonical=v=>Array.isArray(v)?v.map(canonical).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const stars=ss=>ss.map(s=>({name:s.name,type:s.type||'',brightness:s.brightness||'',mutagen:s.mutagen||''}));
// Compare the declared natal display only. Equal positions do not establish
// equal birth dates, age boundaries, source rules, or event interpretations.
function natalFrame(c){
 return {life:c.chart.life,body:c.chart.body,bodyStar:c.chart.bodyStar,soul:c.chart.soul,fiveElementsClass:c.chart.fiveElementsClass,
  palaces:c.chart.palaces.map(p=>({branchIndex:p.branchIndex,branch:p.branch,name:p.name,ganzhi:p.ganzhi,isBody:p.isBody,
   majorStars:stars(p.majorStars),supportStars:stars(p.supportStars),adjectiveStars:stars(p.adjectiveStars)}))};
}
const describe=p=>`${p.name}（${p.ganzhi}）${p.isBody?' · 身宫':''}：`+[...p.majorStars,...p.supportStars,...p.adjectiveStars].map(s=>s.name+(s.brightness?'〔'+s.brightness+'〕':'')+(s.mutagen?'化'+s.mutagen:'')).join('、');
function difference(left,right){
 const a=natalFrame(left),b=natalFrame(right),summary=[];
 for(const [key,label]of [['life','命宫'],['body','身宫'],['bodyStar','身主'],['soul','命主'],['fiveElementsClass','五行局']])if(a[key]!==b[key])summary.push({key,label,left:a[key],right:b[key]});
 const palaces=a.palaces.flatMap(p=>{const q=b.palaces.find(q=>q.branchIndex===p.branchIndex);return JSON.stringify(canonical(p))===JSON.stringify(canonical(q))?[]:[{branch:p.branch,left:describe(p),right:describe(q)}];});
 return {summary,palaces};
}
export async function compareZiweiTimeBases(input,{shouldCancel=()=>Boolean(false),onProgress=(_value)=>{},onDetail=(_value)=>{},yieldControl=()=>new Promise(r=>setTimeout(r,0))}={}){
 // Freeze the submitted snapshot before yielding. Form edits must neither
 // change a running comparison nor supply values from a newer birth record.
 const snapshot=structuredClone(input),groups=[],candidates=[];
 const cancelled=()=>({status:'cancelled',groups:[],natalGroups:[],packet:{candidates:[]}});
 for(let i=0;i<bases.length;i++){
  await yieldControl();if(shouldCancel())return cancelled();
  const basis=bases[i],label=BASIS_LABELS[basis];
  const built=await buildProfessionalChartAsync({...snapshot,calculationBasis:basis},{shouldCancel,yieldControl,onProgress:p=>onDetail({...p,basis,label})});
  if(built.status==='cancelled')return cancelled();
  if(built.status==='failed')groups.push({basis,label,status:'held',reason:built.error.message,candidates:[],invalidSamples:null,rangeCoverage:null});
  else{
   const p=built.packet,cs=p.candidates.map((c,j)=>({...c,id:`time-basis:${basis}:${c.id}`,comparisonLabel:`${label} · 候选${j+1} · ${c.time.calculationTime.replace('T',' ')} · ${c.time.policyLabel}`}));
   groups.push({basis,label,status:cs.length?'ready':'held',reason:p.reason||'',candidates:cs,invalidSamples:p.invalidSamples||0,rangeCoverage:p.rangeCoverage||null});
   candidates.push(...cs);
  }
  onProgress({done:i+1,total:bases.length});
 }
 await yieldControl();if(shouldCancel())return cancelled();
 const map=new Map();
 for(const c of candidates){const key=JSON.stringify(canonical(natalFrame(c)));if(!map.has(key))map.set(key,{id:`natal-frame-${map.size+1}`,representative:c,members:[]});map.get(key).members.push({id:c.id,label:c.comparisonLabel,basis:c.time.calculationBasis});}
 const natalGroups=[...map.values()].map((g,i,all)=>({id:g.id,members:g.members,referenceLabel:all[0].representative.comparisonLabel,label:g.representative.comparisonLabel,differences:i?difference(all[0].representative,g.representative):{summary:[],palaces:[]}}));
 return {status:candidates.length?'ready':'held',groups,natalGroups,packet:{kind:'guanyi.ziwei.time-basis-comparison',candidates},
  boundary:'同一份原始出生记录、记录时区及钟表口径保持不变，只分别采用四种排盘时间基准；夏令时先按记录口径还原，不把真太阳时当作新的钟表记录再校正。每种基准的时间范围及换日候选分别保留，缺失经度或无效时刻单列待核。盘面分组只比较命身宫、命身主、五行局及十二宫宫名、干支、星曜、亮度、生年四化，不代表运限或事件解读一致。所列组数不是投票，不推荐其中一种基准，也不用于确定出生时间。'};
}
