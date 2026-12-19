import {calculateZiweiHoroscope} from './ziweiCalculationScope.js';
import {reviewWangReading,WANG_READING_SOURCE} from './ziweiWangReading.js';
import {createZiweiRoleScope} from './ziweiEvidenceRoles.js';
import {ZIWEI_MAJOR_GROUPS} from './data/ziweiMajor.js';
export const WANG_STUDY_INTERACTION_SOURCE={...WANG_READING_SOURCE,pages:[118,119,120],identity:'指定网络重排本“星曜互涉”及图六学业例题。以下分组复查由观易按例题组织，位置沿当前软件口径，不是通用考试或感情判法。'};
const softwareSource={title:'iztro · 当前软件运限位置',url:'https://docs.iztro.com/learn/horoscope'};
const kinds=['禄','权','科','忌'],helpers=['左辅','右弼','文昌','文曲'],miscNames=['咸池','大耗','红鸾','天喜'];
const boundary='本项复查第118—120页例题提示的多组身份；分组顺序为观易整理。本命已排星曜、当前所选流年四化及软件大限流曜分别标明，未核定原书全部安星、本／流杂曜身份及“禄相叠”的完整取法。图六流禄在子、禄存在午，不能将源文“相叠”直接改写为同宫。这里不据文曜、化科确定考试通过，也不据咸池、大耗等推断恋爱、分心或失败；原例结局不迁移到当前人。';
const pack=p=>({name:p.name,branch:p.branch,branchIndex:p.branchIndex,index:p.index,ganzhi:p.ganzhi});
const relation=(a,b)=>a===b?'同宫':(a+6)%12===b?'对宫':[4,8].some(o=>(a+o)%12===b)?'三合':'本组之外';
const starText=s=>`${s.name}在本命${s.palace}（${s.branch}）`;

export function reviewWangStudyInteraction(candidate,periods,query){
 const source=WANG_STUDY_INTERACTION_SOURCE,held=reason=>({status:'held',reason,source,rows:[],boundary});
 if(!query?.date)return held('没有明确的当前查询日期与时辰，不沿用旧流年核对学业星组。');
 let reading;try{reading=reviewWangReading(candidate,{name:'学业源例复查',palaces:['命宫','福德']},periods,query);}catch{return held('本命星曜资料不完整，先复查排盘再核对学业星组。');}
 if(reading.status!=='ready')return held(reading.reason);
 const year=reading.layers.find(l=>l.key==='yearly'),decade=reading.layers.find(l=>l.key==='decadal');
 if(year.status!=='ready')return held(year.reason);
 const ps=candidate.chart.palaces,life=year.pairedTargets.find(t=>t.name==='命宫'),fortune=year.pairedTargets.find(t=>t.name==='福德'),native=p=>ps.find(t=>t.branchIndex===p.branchIndex),rows=[];
 const majorNames=new Set(ZIWEI_MAJOR_GROUPS.flatMap(g=>g.stars.map(s=>s[0]))),majorInventory=ps.flatMap(p=>p.majorStars),majorComplete=majorInventory.length===14&&new Set(majorInventory.map(s=>s.name)).size===14&&majorInventory.every(s=>majorNames.has(s.name));
 const groupComplete=key=>(key!=='majorStars'||majorComplete)&&ps.every(p=>Array.isArray(p[key])&&p[key].every(s=>s&&typeof s.name==='string'&&s.name));
 const all=ps.flatMap(p=>['majorStars','supportStars','adjectiveStars'].flatMap(key=>Array.isArray(p[key])?p[key].filter(s=>s&&typeof s.name==='string'&&s.name).map(s=>({...s,palace:p.name,branch:p.branch,branchIndex:p.branchIndex,ganzhi:p.ganzhi,group:key})):[]));
 const locate=names=>{const groups=names.map(name=>all.filter(s=>s.name===name));return {complete:names.every((n,i)=>groups[i].length===1&&groupComplete(miscNames.includes(n)?'adjectiveStars':['左辅','右弼','文昌','文曲','禄存'].includes(n)?'supportStars':'majorStars')),members:groups.filter(h=>h.length===1).flat(),positions:names.map((name,i)=>({name,positions:groups[i].map(s=>({palace:s.palace,branch:s.branch,branchIndex:s.branchIndex}))}))};};
 const push=(key,title,complete,data,members,text,extra={})=>rows.push({key,title,status:complete?'ready':'held',data,members,text:complete?text:'资料待核；'+text,...extra});
 const major=target=>native(target.landing).majorStars.map(s=>({...s,palace:target.landing.name,branch:target.landing.branch,branchIndex:target.landing.branchIndex,ganzhi:target.landing.ganzhi}));
 push('year-life','流年命宫的本有主星',majorComplete,{landing:pack(life.landing),majorStars:major(life).map(s=>s.name)},major(life),`流年命宫叠本命${life.landing.name}（${life.landing.branch}），本有主星${major(life).map(s=>s.name).join('、')||'未列十四主星；完整对宫参照在前项另查'}。源例为天府、武曲同守子宫，不能把借星参照改称本有同宫。`);
 const four=(key,layer)=>layer.status==='ready'&&layer.transformsComplete?periods[key].mutagen.flatMap((name,i)=>{const hits=all.filter(s=>s.name===name&&s.group!=='adjectiveStars');return hits.length===1?[{star:name,kind:kinds[i],branchIndex:hits[0].branchIndex,palace:hits[0].palace,branch:hits[0].branch}]:[];}):[];
 const annual=four('yearly',year),annualKe=annual.find(s=>s.kind==='科'),annualComplete=annual.length===4;
 push('annual-ke','流年科的承化原位',annualComplete,{ganzhi:year.ganzhi,ke:annualKe||null,inLifeQuartet:annualKe?life.surrounding.some(p=>p.branchIndex===annualKe.branchIndex):null},[],annualKe?`${year.ganzhi}流年${annualKe.star}化科在本命${annualKe.palace}（${annualKe.branch}）；${life.surrounding.some(p=>p.branchIndex===annualKe.branchIndex)?'落入':'未落入'}流年命宫的原位四正。化科与考试结果分别看。`:year.transformsReason||'本层四化承星存在缺失或重复，暂不补出流年科。',{transforms:annualKe?[{scope:'yearly',ganzhi:year.ganzhi,...annualKe}]:[]});
 const support=locate([...helpers,'禄存']),supportIn=support.members.filter(s=>life.surrounding.some(p=>p.branchIndex===s.branchIndex));
 push('life-support','年命四正中的辅弼、昌曲与禄存',support.complete,{scope:life.surrounding.map(pack),positions:support.positions,inScope:supportIn.map(s=>s.name)},support.members,`进入流年命宫原位四正的本命成员：${supportIn.map(starText).join('；')||'本清单未列'}。各成员原位分别保留；不由其中一组独立确认“禄文拱命”或考试结果。`);
 let flowLu,flowReason=decade.reason||'大限流曜资料不足。';
 if(decade.status==='ready'){
  try{
   const expected=calculateZiweiHoroscope(candidate.options,query.date,query.timeIndex).decadal;
   const signature=stars=>Array.isArray(stars)&&stars.length===12&&stars.every(ss=>Array.isArray(ss)&&ss.every(s=>s&&typeof s.name==='string'&&s.name&&s.scope==='decadal'))?JSON.stringify(stars.map(ss=>ss.map(s=>[s.name,s.type,s.scope]).sort((a,b)=>a[0].localeCompare(b[0],'zh-CN')))):null;
   const supplied=signature(periods.decadal.stars);if(!supplied||supplied!==signature(expected.stars))flowReason='软件大限流曜与当前候选、日期或层次不对应，不沿用旧运禄位置。';
   else {const hits=periods.decadal.stars.flatMap((ss,index)=>ss.filter(s=>s.name==='运禄').map(()=>ps.find(p=>p.index===index)));if(hits.length===1)flowLu={...pack(hits[0]),scope:'decadal',star:'运禄',ganzhi:decade.ganzhi,natalGanzhi:hits[0].ganzhi};else flowReason='软件大限运禄存在缺失或重复，暂不补猜。';}
  }catch{flowReason='无法重新核对当前软件大限运禄。';}
 }
 const lu=locate(['禄存']),natalLu=lu.members[0],luRelation=flowLu&&lu.complete?relation(flowLu.branchIndex,natalLu.branchIndex):null;
 push('two-lu','本命禄存与软件大限运禄的位置',Boolean(flowLu)&&lu.complete,{nativeLu:lu.positions,softwareFlowLu:flowLu||null,relation:luRelation,sourceMeaning:'held'},lu.members,flowLu&&lu.complete?`${starText(natalLu)}；软件${decade.ganzhi}大限运禄在本命${flowLu.name}（${flowLu.branch}），两者位置为${luRelation}。源图流禄子、禄存午；“禄相叠”的完整取法待核，不把本项关系自动命名为叠禄。`:flowReason,{periodStar:flowLu||null});
 const lifeMisc=locate(['咸池','大耗']);
 push('life-misc','流年命宫本有的咸池、大耗',lifeMisc.complete,{landing:pack(life.landing),positions:lifeMisc.positions,bothAtLife:lifeMisc.complete?lifeMisc.members.every(s=>s.branchIndex===life.landing.branchIndex):null},lifeMisc.members,`${lifeMisc.members.map(starText).join('；')||'成员位置待核'}。${lifeMisc.complete?lifeMisc.members.every(s=>s.branchIndex===life.landing.branchIndex)?'两者本命原位均叠当前流年命宫。':'两者本命原位未同时叠当前流年命宫。':'缺项或重复不当作未见。'}本项指本命已排杂曜，不改称流年新安杂曜。`);
 const fortuneMain=locate(['贪狼','廉贞']),fortuneOwn=major(fortune),fortuneOpposite=(fortune.landing.branchIndex+6)%12;
 push('fortune-main','流年福德的本有主星与对宫',fortuneMain.complete,{landing:pack(fortune.landing),majorStars:fortuneOwn.map(s=>s.name),positions:fortuneMain.positions,tanAlone:fortuneOwn.length===1&&fortuneOwn[0].name==='贪狼',lianOpposite:fortuneMain.complete?fortuneMain.members.find(s=>s.name==='廉贞').branchIndex===fortuneOpposite:null},[...fortuneOwn,...fortuneMain.members],`流年福德叠本命${fortune.landing.name}（${fortune.landing.branch}），本有主星${fortuneOwn.map(s=>s.name).join('、')||'未列十四主星，完整参照另查'}；${fortuneMain.members.map(starText).join('；')||'贪狼、廉贞位置待核'}。原例的贪狼独守、廉贞对照不能由其他星系替代。`);
 const decadal=four('decadal',decade),decadalJi=decadal.find(s=>s.kind==='忌');
 push('decadal-ji','大限忌与流年福德分层核对',decadal.length===4,{ganzhi:decade.ganzhi||null,ji:decadalJi||null,inFortuneQuartet:decadalJi?fortune.surrounding.some(p=>p.branchIndex===decadalJi.branchIndex):null},[],decadalJi?`${decade.ganzhi}大限${decadalJi.star}化忌在本命${decadalJi.palace}（${decadalJi.branch}）；${fortune.surrounding.some(p=>p.branchIndex===decadalJi.branchIndex)?'落入':'未落入'}当前流年福德的原位四正。源例的贪狼忌来自癸干大限，不能用流年忌或宫干忌替换。`:decade.transformsReason||decade.reason||'当前大限四化位置不完整。',{transforms:decadalJi?[{scope:'decadal',ganzhi:decade.ganzhi,...decadalJi}]:[]});
 const fortuneOthers=locate(['红鸾','天喜',...helpers]),fortuneIn=fortuneOthers.members.filter(s=>fortune.surrounding.some(p=>p.branchIndex===s.branchIndex));
 push('fortune-others','福德四正内的鸾喜与辅弼昌曲',fortuneOthers.complete,{scope:fortune.surrounding.map(pack),positions:fortuneOthers.positions,inScope:fortuneIn.map(s=>s.name)},fortuneOthers.members,`进入流年福德原位四正的本命成员：${fortuneIn.map(starText).join('；')||'本清单未列'}。与年命的文曜、流年科及大限忌分别看，不能据此确定真实感受、恋爱或考试成败。`);
 return {status:'ready',complete:rows.every(r=>r.status==='ready'),sourceRuleComplete:false,source,query:{date:query.date,timeIndex:query.timeIndex,effectiveDate:reading.queryBasis.effectiveDate},life:pack(life.landing),fortune:pack(fortune.landing),rows,boundary};
}

export function buildWangStudyInteractionSynthesis(candidate,periods,query){
 const r=reviewWangStudyInteraction(candidate,periods,query),evidence=new Map(),roles=createZiweiRoleScope(),base={id:'source:wang:study:interaction',title:'学业文曜与其他星组，放回命福分别复查',source:WANG_STUDY_INTERACTION_SOURCE,qualification:boundary,coverageKind:'topic-specific'};
 if(r.status==='held')return {findings:[roles.finish({...base,status:'held',text:r.reason,refs:[]})],evidence:[]};
 const refs=[],add=(id,text,fact,role,source=softwareSource)=>{if(!evidence.has(id))evidence.set(id,{id,text,fact,source,roles:[]});const e=evidence.get(id);if(!e.roles.includes(role))e.roles.push(role);roles.record(id,role);refs.push(id);};
 for(const row of r.rows){
  for(const s of row.members)add(`wang:star:${s.branchIndex}:${s.name}`,`${s.name}${s.brightness?'〔'+s.brightness+'〕':''}${s.mutagen?'化'+s.mutagen:''}，原位${s.palace}（${s.ganzhi}）`,{scope:'natal-source-review',name:s.name,branchIndex:s.branchIndex,palace:s.palace,ganzhi:s.ganzhi,brightness:s.brightness||'',mutagen:s.mutagen||''},row.title+'的本命原位');
  for(const t of row.transforms||[])add(`wang:layer:${t.scope}:${t.star}`,`${t.ganzhi}${t.scope==='yearly'?'流年':'大限'}${t.star}化${t.kind}在本命${t.palace}（${t.branch}）`,{scope:t.scope,queryDate:query.date,timeIndex:query.timeIndex,ganzhi:t.ganzhi,star:t.star,kind:t.kind,branchIndex:t.branchIndex,palace:t.palace},row.title+'的本层四化');
  if(row.periodStar){const s=row.periodStar;add('wang:study:software-decadal-lu',`软件${s.ganzhi}大限运禄在本命${s.name}（${s.branch}）`,{...s,scope:'selected-software-period-star',periodScope:s.scope,status:'ready',queryDate:query.date,timeIndex:query.timeIndex},row.title+'的软件大限流曜');}
  if(row.status==='ready')add('wang:study:group:'+row.key,row.text,{scope:'wang-study-position-group',status:'ready',key:row.key,query:r.query,actual:row.data,sourceRuleComplete:false},row.title+'的分组位置核对',WANG_STUDY_INTERACTION_SOURCE);
 }
 const byKey=key=>r.rows.find(row=>row.key===key),ke=byKey('annual-ke').data.ke,ji=byKey('decadal-ji').data.ji,support=byKey('life-support'),misc=byKey('life-misc'),fortune=byKey('fortune-main'),twoLu=byKey('two-lu');
 const supportText=support.data.inScope.length?'年命原位四正已知见'+support.data.inScope.join('、'):support.status==='ready'?'年命原位四正未列这组成员':'年命辅弼、昌曲及禄存位置待核';
 const fortuneText=fortune.status==='ready'?fortune.data.majorStars.length?'流年福德本有'+fortune.data.majorStars.join('、'):'流年福德无十四主星，另查完整对宫参照':'流年福德主星资料待核';
 const overview=`当前流年命宫叠本命${r.life.name}，福德叠本命${r.fortune.name}。${ke?`${byKey('annual-ke').data.ganzhi}流年${ke.star}化科在本命${ke.palace}`:'流年科的位置待核'}；${supportText}${support.status==='held'?'，成员清单尚未齐备':''}。${misc.status==='ready'?misc.data.bothAtLife?'咸池、大耗均本有于当前年命宫。':'咸池、大耗未同时本有于当前年命宫。':'年命杂曜位置待核。'}${fortuneText}；${ji?`${byKey('decadal-ji').data.ganzhi}大限${ji.star}化忌在本命${ji.palace}`:'大限忌的位置待核'}。${twoLu.status==='ready'?`本命禄存与软件运禄位置为${twoLu.data.relation}，源文“叠”的完整取法仍待核。`:''}这些是分组复查线索，不凭科、忌或杂曜选定考试结果。${r.complete?'':'部分位置或层次待核，已知原位继续保留。'}`;
 const finding=roles.finish({...base,status:r.complete?'ready':'held',refs:[...new Set(refs)],text:overview,condition:{query:r.query,life:r.life,fortune:r.fortune,sourceRuleComplete:false,rows:r.rows.map(row=>({key:row.key,status:row.status,data:row.data}))},checks:r.rows.map(row=>({id:row.key,text:row.title+'：'+row.text}))});
 return {findings:[finding],evidence:[...evidence.values()]};
}
