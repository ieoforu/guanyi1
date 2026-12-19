import {buildFeixingLayerComparisonReading,compareFeixingLayerReadings} from './ziweiFeixingLayerComparison.js';
import {astro} from 'iztro';
import {reviewZiweiCurrentNatalFrame} from './ziweiCurrentNatalFrame.js';
import {reviewZiweiPeriodBasis} from './ziweiPeriodBasis.js';
import {reviewZiweiCandidateFacts} from './ziweiCandidateFactComparison.js';
import {reviewZiweiCandidateMutagens} from './ziweiCandidateMutagens.js';
import {snapshotZiweiComparisonCandidate} from './ziweiCandidateSnapshot.js';
import {PROFESSIONAL_TOPICS} from './ziweiTopicCatalog.js';
import {professionalPeriods} from './ziweiProfessionalChart.js';
import {buildWangTimingSynthesis,compareWangMonthReadings} from './ziweiWangTimingSynthesis.js';
import {buildFeixingTimingSynthesis,compareFeixingMonthReadings,buildFeixingYearSynthesis,compareFeixingYearReadings} from './ziweiFeixingTimingSynthesis.js';
const kinds=['禄','权','科','忌'];
const nameOf=name=>name==='仆役'?'交友':name;
const stars=p=>[...p.majorStars,...p.supportStars];
const frameText=(rows,frame)=>rows.length?rows.map(r=>`${r.star}化${r.kind}在${frame==='natal'?r.palace:r.layerPalace}（${r.branch}）`).join('、'):'四化未直接落入所列主题宫位';
function scopeSummary(s){
 if(s.status!=='ready')return `${s.name}：${s.reason}`;
 if(s.key==='origin')return `本命生年四化，按主题宫位看：${frameText(s.focusByFrame.natal,'natal')}。本命与运限四化分别读取。`;
 return `${s.ganzhi}${s.name}四化，按本命主题宫位看：${frameText(s.focusByFrame.natal,'natal')}；按${s.name}主题宫位看：${frameText(s.focusByFrame.layer,'layer')}。同一星曜的两种宫名不当作两份独立事件证据。`;
}
export const DYNAMIC_SOURCES=[
 {title:'运限分层',url:'https://docs.iztro.com/learn/horoscope'},
 {title:'四化含义',url:'https://docs.iztro.com/learn/mutagen'},
 {title:'排盘计算接口',url:'https://docs.iztro.com/posts/horoscope'},
];
const topicEffects={
 career:['工作投入与机会线索','职责、主导与推进','专业表达与可见度','进度、沟通与职责边界'],
 business:['资源投入与合作接口','经营职责与控制方式','业务呈现与约定表达','成本、履约与反复投入'],
 money:['资源增加与使用方式','资金分配与承担责任','资源呈现与管理条理','支出、占用与牵挂'],
 romance:['交往投入与相处期待','相处中的主导与边界','表达方式与外在印象','关系中的反复与在意'],
 marriage:['共同生活的投入','承诺、分工与决定权','沟通与关系呈现','牵挂、相处边界与分歧'],
 relationship:['彼此投入与支持','职责、控制与配合','沟通与彼此认可','合作或相处中的牵挂'],
 study:['学习投入与资源','学习安排与执行','表达、条理与成果呈现','反复修改与节奏约束'],
 move:['外部连接与环境投入','迁移安排与推进责任','对外表达与手续条理','适应、手续与反复调整'],
 home:['居住投入与资源安排','家庭分工与安排权','生活秩序与对外约定','居住成本与安排反复'],
 family:['陪伴、照护与支持投入','家庭角色与分工','沟通与彼此认可','关系中的在意与边界'],
 self:['兴趣与投入','决定与行动责任','表达与被看见','反复关注与自我约束'],
 health:['生活照护的投入','作息安排与自我要求','表达感受与寻求支持','压力体验与反复牵挂'],
 dispute:['合作资源与投入','职责与决定权','约定表达与信息呈现','履约过程中的牵挂'],
 review:['投入的主题','职责与推进的主题','呈现与沟通的主题','反复关注的主题'],
};
export function analyzeZiweiLayers(candidate,topicId,periods,query=null){
 const topic=PROFESSIONAL_TOPICS.find(t=>t.id===topicId)||PROFESSIONAL_TOPICS[0];
 const chart=candidate?.chart,ps=Array.isArray(chart?.palaces)?chart.palaces:[],labels={decadal:'大限',yearly:'流年',monthly:'流月'};
 // Use the same physical-origin checks as point candidate comparisons before
 // any topic filter. Retain the original natal display order after validation.
 const natalFrame=reviewZiweiCurrentNatalFrame(candidate),natalReview=reviewZiweiCandidateMutagens(candidate),validNatal=natalFrame.status==='ready'&&natalReview.status==='ready';
 const natal=validNatal?ps.flatMap(p=>stars(p).filter(s=>s.mutagen).map(s=>({kind:s.mutagen,star:s.name,palace:p.name,branch:p.branch,branchIndex:p.branchIndex}))):[];
 const scopes=[{key:'origin',name:'本命',status:validNatal?'ready':'held',reason:validNatal?'':natalFrame.status!=='ready'?natalFrame.reason:natalReview.reason,rows:natal}];
 const basis=query?.date?reviewZiweiPeriodBasis(candidate,query.date,query.timeIndex,periods,{requireMonthly:false,requireYearly:false}):null;
 let current,queryReason=natalFrame.status!=='ready'?natalFrame.reason:!basis?'没有明确的当前查询日期与时辰，不沿用旧运限。':basis.status!=='ready'?(basis.reason||'查询年龄与当前候选不对应，先复核日期及口径。'):'';
 if(!queryReason)try{current=astro.withOptions(candidate.options).horoscope(query.date,query.timeIndex).toJSON();}catch{queryReason='无法按当前候选与查询重新核对运限。';}
 const frame=p=>p&&JSON.stringify([p.name,p.index,p.heavenlyStem,p.earthlyBranch,Array.isArray(p.palaceNames)?p.palaceNames.map(nameOf):null]);
 for(const key of ['decadal','yearly','monthly']){
  const p=periods?.[key];if(!p&&!query)continue;
  const base={key,name:labels[key],ganzhi:p?.heavenlyStem&&p?.earthlyBranch?p.heavenlyStem+p.earthlyBranch:'',rows:[],themePalaces:[],queryDate:query?.date||null,timeIndex:query?.timeIndex??null,effectiveDate:basis?.effectiveDate||null};
  if(queryReason){scopes.push({...base,status:'held',reason:queryReason});continue;}
  if(!p||frame(p)!==frame(current?.[key])){scopes.push({...base,status:'held',reason:'本层宫名、索引或干支资料不足，或与当前候选、日期及时辰不对应，请重新计算。'});continue;}
  if(key==='decadal'&&p.name==='童限'){scopes.push({...base,name:'童限',status:'not-started',reason:'当前尚未进入大限，不把童限四化套作大限联系。'});continue;}
  const physical=reviewZiweiCandidateMutagens(candidate,p);
  if(physical.status!=='ready'){scopes.push({...base,status:'held',reason:physical.reason});continue;}
  const rows=physical.rows.map(({kind,star,palace})=>{const target=ps.find(t=>t.name===palace);return {kind,star,palace:target.name,branch:target.branch,branchIndex:target.branchIndex,layerPalace:nameOf(p.palaceNames[target.index])};});
  scopes.push({...base,status:'ready',reason:'',rows,landing:ps.find(t=>t.index===p.index).name,
   themePalaces:ps.filter(t=>topic.palaces.includes(nameOf(p.palaceNames[t.index]))).map(t=>({layerName:nameOf(p.palaceNames[t.index]),natalName:t.name,branch:t.branch,ganzhi:t.ganzhi}))});
 }
 const effect=topicEffects[topic.id]||topicEffects.self;
 const relevant=scopes.map(s=>{
  const rows=s.rows.map(r=>{const natalRelevant=topic.palaces.includes(r.palace),layerRelevant=s.key!=='origin'&&topic.palaces.includes(r.layerPalace);return {...r,layerKey:s.key,layerName:s.name,queryDate:s.queryDate||null,timeIndex:s.timeIndex??null,effectiveDate:s.effectiveDate||null,natalRelevant,layerRelevant,relevant:natalRelevant||layerRelevant,
   relevanceLabel:natalRelevant&&layerRelevant?'本命与本层主题均有关':natalRelevant?'本命主题宫位':layerRelevant?`${s.name}主题宫位`:'所列主题宫位之外',effect:effect[kinds.indexOf(r.kind)]};});
  const scope={...s,rows,focus:rows.filter(r=>r.relevant),focusByFrame:{natal:rows.filter(r=>r.natalRelevant),layer:rows.filter(r=>r.layerRelevant)}};
  return {...scope,summary:scopeSummary(scope)};
 });
 const interactions=[];
 for(let i=0;i<relevant.length;i++)for(let j=i+1;j<relevant.length;j++){
  for(const a of relevant[i].rows)for(const b of relevant[j].rows){
   if(!a.relevant||!b.relevant)continue;
   if(a.star===b.star){
    interactions.push({type:a.kind===b.kind?'same-star-same-kind':'same-star-different-kind',layers:[relevant[i].name,relevant[j].name],palace:a.palace,branch:a.branch,
     title:`${a.star}：${relevant[i].name}${a.kind}／${relevant[j].name}${b.kind}`,
     text:a.kind===b.kind?'同一星曜在两个层次出现同一种四化，说明同一象意在两层重复；重复不等于事件强度或概率加倍。':'同一星曜在两层出现不同四化，需同时看投入、职责、呈现或牵挂；不把一种四化自动抵消另一种。',facts:[a,b]});
   }else if(a.branch===b.branch&&[a.kind,b.kind].includes('忌')&&[a.kind,b.kind].includes('禄')){
    interactions.push({type:'same-palace-mixed',layers:[relevant[i].name,relevant[j].name],palace:a.palace,branch:a.branch,
     title:`${a.palace}同时见${relevant[i].name}${a.star}化${a.kind}、${relevant[j].name}${b.star}化${b.kind}`,
     text:'不同星曜的禄与忌落在同一宫位，投入与牵挂并存。先核对各自星曜、层次与现实条件，不做相减后的好坏结论。',facts:[a,b]});
   }
  }
 }
 const annual=relevant.find(s=>s.key==='yearly');
 return {topic,scopes:relevant,interactions,queryBasis:basis,sources:DYNAMIC_SOURCES,incompleteLayers:relevant.filter(s=>s.status==='held').map(s=>s.name),
  summary:annual?annual.summary:'先看本命的相关宫位；选定运限日期后加入阶段与年度。',
  boundary:'这里展示本命与各层宫名下的四化联系及传统象意；筛选入口为观易的阅读组织。事件是否发生、发生到什么程度和具体月份，需要额外的区分依据。'};
}

export {buildZiweiMonthCalendar} from './ziweiMonthCalendar.js';

function* ziweiCandidateComparisonSteps(packet,topicId,date,timeIndex=0,{includeShortPeriods=false}={}){
 if(!packet?.candidates?.length)return {rows:[],count:0,causes:[]};
 if(!Array.isArray(packet.candidates)||packet.candidates.some(c=>typeof c?.id!=='string'||!c.id.trim())||new Set(packet.candidates.map(c=>c.id)).size!==packet.candidates.length)throw new Error('候选盘身份缺失或重复，请重新生成独立候选后比较。');
 const topic=PROFESSIONAL_TOPICS.find(t=>t.id===topicId)||PROFESSIONAL_TOPICS[0];
 const psOf=c=>c.chart?.palaces||[];
 const mod=n=>(n%12+12)%12;
 const canonicalStars=p=>[...(p.majorStars||[]),...(p.supportStars||[]),...(p.adjectiveStars||[])].map(s=>({name:s.name,brightness:s.brightness||'',mutagen:s.mutagen||''})).sort((a,b)=>a.name.localeCompare(b.name,'zh-CN'));
 const palaceFact=p=>({name:p.name,branch:p.branch,ganzhi:p.ganzhi,stars:canonicalStars(p)});
 const summarize=p=>`${p.name}（${p.ganzhi}）：${canonicalStars(p).map(s=>s.name+(s.mutagen?'化'+s.mutagen:'')+(s.brightness?'〔'+s.brightness+'〕':'')).join('、')||'未排星曜'}`;
 // Each candidate's periods are computed once, then reused for every topic palace.
 const cache=new Map();
 for(const [i,c]of packet.candidates.entries()){
  const natal=reviewZiweiCandidateMutagens(c),natalFrame=reviewZiweiCurrentNatalFrame(c);
  if(natalFrame.status!=='ready'){cache.set(c.id,{natal,natalFrame,periods:null,error:natalFrame.reason});yield {phase:'periods',done:i+1,total:packet.candidates.length};continue;}
  if(!date)cache.set(c.id,{natal,natalFrame,periods:null,error:'尚未指定运限日期。'});
  else try{const periods=professionalPeriods(c,date,timeIndex),queryBasis=reviewZiweiPeriodBasis(c,date,timeIndex,periods,{requireMonthly:false}),mutagens=Object.fromEntries(['decadal','yearly','monthly',...(includeShortPeriods?['daily','hourly']:[])].map(key=>[key,reviewZiweiCandidateMutagens(c,periods[key]||{})]));cache.set(c.id,{natal,natalFrame,periods,queryBasis,mutagens,error:''});}catch(e){cache.set(c.id,{natal,natalFrame,periods:null,error:e.message});}
  yield {phase:'periods',done:i+1,total:packet.candidates.length};
 }
 const value=(c,available,fact,text)=>({candidateId:c.id,available,fact,text});
 const rows=[];
 for(const name of topic.palaces){
  const facets=[{key:'natal',name:'本宫与三方四正的完整星曜',values:[]},{key:'origin',name:'生年四化',values:[]},
   ...['decadal','yearly','monthly',...(includeShortPeriods?['daily','hourly']:[])].map((key,i)=>({key,name:['阶段（童限／大限）主题宫位及四化','流年主题宫位及四化','流月主题宫位及四化','软件流日主题宫位及四化','软件流时主题宫位及四化'][i],values:[]}))];
  const values=packet.candidates.map(c=>{
   const ps=psOf(c),p=ps.find(p=>p.name===name),cached=cache.get(c.id);
   if(!p){for(const f of facets)f.values.push(value(c,false,null,'缺少主题宫位。'));return {candidateId:c.id,available:false,text:'缺少宫位'};}
   const around=[0,4,8,6].map(o=>ps.find(t=>t.branchIndex===mod(p.branchIndex+o)));
   const complete=cached.natalFrame?.status==='ready'&&ps.length===12&&new Set(ps.map(t=>t.branchIndex)).size===12&&around.every(t=>t&&Array.isArray(t.majorStars)&&Array.isArray(t.supportStars)&&Array.isArray(t.adjectiveStars));
   facets[0].values.push(value(c,complete,complete?around.map(palaceFact):null,complete?around.map(summarize).join('；'):cached.natalFrame?.status!=='ready'?cached.natalFrame?.reason:'三方四正或星曜资料不足。'));
   const natal=cached.natal.rows.filter(r=>r.palace===name).map(({star,kind})=>({star,kind})).sort((a,b)=>a.star.localeCompare(b.star,'zh-CN')),natalReady=complete&&cached.natal.status==='ready';
   facets[1].values.push(value(c,natalReady,natalReady?natal:null,natalReady?(natal.map(s=>s.star+'化'+s.kind).join('、')||'生年四化未入本宫'):cached.natal.reason||'生年四化：本宫资料不足。'));
   for(const f of facets.slice(2)){
    const l=cached.periods?.[f.key];
    if(!l){f.values.push(value(c,false,null,cached.error||'该层资料不足。'));continue;}
    const short=['daily','hourly'].includes(f.key),basis=cached.queryBasis;
    if(basis?.status!=='ready'){f.values.push(value(c,false,null,basis?.reason||'当前查询日期、时辰或虚岁不对应，暂缓本层比较。'));continue;}
    if(f.key==='decadal'&&l.index===-1){f.values.push(value(c,true,{state:'not-started'},'尚未进入本层运限。'));continue;}
    const checked=cached.mutagens[f.key];if(checked.status!=='ready'){f.values.push(value(c,false,null,checked.reason));continue;}
    const landing=ps.filter(t=>nameOf(l.palaceNames?.[t.index])===name);
    if(landing.length!==1||!complete||!Array.isArray(l.mutagen)||l.mutagen.length!==4){f.values.push(value(c,false,null,'本层宫位或四化资料不足。'));continue;}
    const target=landing[0],scope=[0,4,8,6].map(o=>ps.find(t=>t.branchIndex===mod(target.branchIndex+o)));
    const transforms=checked.rows.filter(r=>scope.some(t=>t.branch===r.branch));
    const fact={layerName:l.name,ganzhi:l.heavenlyStem+l.earthlyBranch,landing:palaceFact(target),surrounding:scope.map(palaceFact),transforms};
    const result=value(c,true,fact,`${short?`查询 ${date} · ${basis.hour}；采用日 ${basis.effectiveDate}。软件`:''}${fact.ganzhi}${fact.layerName} · 本层${name}叠本命${target.name}（${target.ganzhi}）；三方四正为${scope.map(t=>t.name+'（'+t.branch+'）').join('、')}；逐宫星曜：${scope.map(summarize).join('；')}；本层四化在此范围：${transforms.map(t=>t.star+'化'+t.kind+'在'+t.palace).join('、')||'未见'}。`);
    if(short)result.query={date,timeIndex,hour:basis.hour,effectiveDate:basis.effectiveDate};
    f.values.push(result);
   }
   return {candidateId:c.id,available:complete,branch:p.branch,stars:p.majorStars.map(s=>s.name),text:`${p.ganzhi} · ${p.majorStars.map(s=>s.name).join('、')||'无十四主星'} · 生年${natalReady?(natal.map(s=>s.star+'化'+s.kind).join('、')||'四化未入本宫'):'四化待核'}`};
  });
  for(const f of facets)Object.assign(f,reviewZiweiCandidateFacts(f.values));
  rows.push({name,values,facets,hasDifferences:facets.some(f=>f.hasDifferences),status:facets.some(f=>f.status==='held')?'held':facets.every(f=>f.status==='same')?'same':'different',consistent:facets.every(f=>f.status==='same')});
  yield {phase:'native-palaces',done:rows.length,total:topic.palaces.length};
 }
 const differs=fn=>new Set(packet.candidates.map(fn)).size>1;
 const causes=[];
 if(packet.input?.rangeEnd)causes.push({kind:'birth-data',text:'出生记录为一个时间范围，候选按实际采用日期和时辰保留。'});
 if(differs(c=>c.time?.recordOffsetMinutes))causes.push({kind:'birth-data',text:'当地钟表时间对应不同UTC偏移，存在回拨等时间分歧。'});
 if(differs(c=>c.options?.config?.dayDivide))causes.push({kind:'rule-policy',text:'子时换日口径不同，分别保留0点换日与23点换日。'});
 if(differs(c=>JSON.stringify(c.options?.config?.mutagens)))causes.push({kind:'rule-policy',text:'候选采用的四化表不同。'});
 if(differs(c=>JSON.stringify([c.options?.config?.algorithm,c.options?.fixLeap,c.options?.config?.yearDivide,c.options?.config?.horoscopeDivide,c.options?.config?.ageDivide])))causes.push({kind:'rule-policy',text:'安星、闰月、年界或虚岁口径存在差异。'});
 const records=[];
 for(const [i,c]of packet.candidates.entries()){
  const cached=cache.get(c.id),wrap=result=>({candidateId:c.id,result,reason:cached.error});
  records.push({month:wrap(buildWangTimingSynthesis(c,cached.periods,{date,timeIndex})),feixingMonth:wrap(buildFeixingTimingSynthesis(c,cached.periods,{date,timeIndex})),feixingYear:wrap(buildFeixingYearSynthesis(c,topic,cached.periods,{date,timeIndex})),feixingLayers:wrap(buildFeixingLayerComparisonReading(c,topic,cached.periods,{date,timeIndex}))});
  yield {phase:'sources',done:i+1,total:packet.candidates.length};
 }
 const sourceMonth=compareWangMonthReadings(records.map(r=>r.month)),sourceFeixingMonth=compareFeixingMonthReadings(records.map(r=>r.feixingMonth)),sourceFeixingYear=compareFeixingYearReadings(records.map(r=>r.feixingYear)),sourceFeixingLayers=compareFeixingLayerReadings(records.map(r=>r.feixingLayers));
 return {count:packet.candidates.length,rows,topic:topic.name,causes,date,timeIndex,sourceMonth,sourceFeixingMonth,sourceFeixingYear,sourceFeixingLayers,...(includeShortPeriods?{periodDepth:'hourly'}:{}),
  boundary:(includeShortPeriods?'日时层只比较当前查询点的软件宫位与四化；各候选沿自己的换日口径取得采用日，不表示整个月段都相同。文献日时公式及待核仍各自保留，软件结果不替代文献核定。':'')+'一致仅指本次所列事实相同，不等于结论成立或事件概率。资料不足单列，不把相同报错计为一致；星曜参照、完整事件规则和现实结果未由此验证。'};
}

export function compareZiweiCandidates(packet,topicId,date,timeIndex=0,options={}){
 const steps=ziweiCandidateComparisonSteps(packet,topicId,date,timeIndex,options);
 for(;;){const next=steps.next();if(next.done)return next.value;}
}
export async function compareZiweiCandidatesAsync(packet,topicId,date,timeIndex=0,{includeShortPeriods=false,onProgress=()=>{},shouldCancel=()=>false,yieldControl=()=>new Promise(resolve=>setTimeout(resolve,0))}={}){
 const cancelled=()=>({status:'cancelled',comparison:null});
 if(shouldCancel())return cancelled();
 const submitted=packet?.candidates;
 if(submitted?.length&&(!Array.isArray(submitted)||submitted.some(c=>typeof c?.id!=='string'||!c.id.trim())||new Set(submitted.map(c=>c.id)).size!==submitted.length))throw new Error('候选盘身份缺失或重复，请重新生成独立候选后比较。');
 // Snapshot before the first yield: later edits cannot enter only some
 // candidates, native facets or independent source readings of this request.
 const snapshot=submitted?.length?{candidates:submitted.map(snapshotZiweiComparisonCandidate),input:{rangeEnd:packet.input?.rangeEnd}}:null;
 const steps=ziweiCandidateComparisonSteps(snapshot,topicId,date,timeIndex,{includeShortPeriods});
 try{
  await yieldControl();
  for(;;){
   if(shouldCancel())return cancelled();
   const next=steps.next();
   if(next.done)return {status:'ready',comparison:next.value};
   onProgress(next.value);await yieldControl();
  }
 }finally{steps.return();}
}


