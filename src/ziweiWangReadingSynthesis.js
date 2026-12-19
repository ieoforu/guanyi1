import {createZiweiRoleScope} from './ziweiEvidenceRoles.js';
import {reviewWangReading,WANG_READING_SOURCE} from './ziweiWangReading.js';
import {reviewWangBorrowing} from './ziweiWangBorrowing.js';
import {ZIWEI_MAJOR_GROUPS} from './data/ziweiMajor.js';
const unique=rows=>[...new Set(rows)];
const hours=['早子时','丑时','寅时','卯时','辰时','巳时','午时','未时','申时','酉时','戌时','亥时','晚子时'];
export function buildWangReadingSynthesis(candidate,topic,periods,query){
 const r=reviewWangReading(candidate,topic,periods,query),evidence=new Map(),findings=[];
 const roleScope=createZiweiRoleScope(),push=f=>findings.push(roleScope.finish(f));
 const source=pages=>({...WANG_READING_SOURCE,pages});
 const qualification='位置及四化沿用当前所选软件口径；文献只提供已核观察顺序。主题分类属于观易的组织，不据这些位置确认家庭贫富、真实感受、事件结果或应期。';
 const base=(id,title,pages)=>({id:'source:wang:reading:'+id,title,source:source(pages),qualification,coverageKind:'method-common'});
 if(r.status==='held')return {findings:[{...base('context','按文献观察全盘背景',[110]),status:'held',text:r.reason,refs:[]}],evidence:[]};
 const add=(id,text,fact,role,pages)=>{
  if(!evidence.has(id))evidence.set(id,{id,text,fact,roles:[],source:source(pages)});
  const row=evidence.get(id);if(!row.roles.includes(role))row.roles.push(role);roleScope.record(id,role);return id;
 };
 const palaceRefs=(p,role,pages,includeMisc=false)=>{
  const native=candidate.chart.palaces.find(t=>t.branchIndex===p.branchIndex);
  return [add(`wang:palace:${p.branchIndex}`,`${p.name}（${p.ganzhi}）`,{scope:'natal-source-palace',name:p.name,index:p.index,branchIndex:p.branchIndex,ganzhi:p.ganzhi},role,pages),
   ...[...native.majorStars,...native.supportStars,...(includeMisc&&Array.isArray(native.adjectiveStars)?native.adjectiveStars.filter(s=>s&&typeof s.name==='string'&&s.name):[])].map(s=>add(`wang:star:${p.branchIndex}:${s.name}`,`${s.name}${s.brightness?'〔'+s.brightness+'〕':''}${s.mutagen?'化'+s.mutagen:''}，原位${p.name}（${p.ganzhi}）`,{scope:'natal-source-review',name:s.name,branchIndex:p.branchIndex,palace:p.name,ganzhi:p.ganzhi,brightness:s.brightness||'',mutagen:s.mutagen||''},role,pages))];
 };
 const packFact=p=>({name:p.name,index:p.index,branchIndex:p.branchIndex,ganzhi:p.ganzhi});
 const checks=ps=>ps.map(p=>({id:String(p.branchIndex),text:`${p.relation||''}${p.name}（${p.ganzhi}）：${p.stars.map(s=>s.name+(s.brightness?'〔'+s.brightness+'〕':'')+(s.mutagen?'化'+s.mutagen:'')).join('、')||'无十四主星，另查对宫参照'}${p.constraints.length?'；同宫制约星：'+p.constraints.join('、'):''}。`}));
 push({...base('context','先核对父母与田宅背景',[110]),status:'ready',text:`父母在${r.context[0].ganzhi}、田宅在${r.context[1].ganzhi}。这里先列盘面事实，实际支持、居住及资源条件仍需本人核实。`,refs:unique(r.context.flatMap(p=>palaceRefs(p,'文献背景观察',[110]))),condition:{sourcePages:[110],palaces:r.context.map(packFact)},checks:checks(r.context)});
 push({...base('paired','命宫与福德分别核对四正',[110,111]),status:'ready',text:'命宫、福德分别展开本宫与三方四正；外在进展和内在体验不互相替代，宫位联系也不确定真实感受。',refs:unique(r.paired.flatMap(g=>g.palaces.flatMap(p=>palaceRefs(p,g.name+'观察的'+p.relation,[110,111])))),condition:{groups:r.paired.map(g=>({name:g.name,palaces:g.palaces.map(packFact)}))},checks:r.paired.flatMap(g=>checks(g.palaces).map(c=>({id:g.name+':'+c.id,text:g.name+'观察 · '+c.text})))});
 push({...base('focus','按问题回到主题四正',[111,112]),status:'ready',text:`本题“${topic.name}”以${r.focus.palaces[0].name}为入口，再核对其四正；主题入口采用观易分类，不把源文例题结果迁移到本盘。`,refs:unique(r.focus.palaces.flatMap(p=>palaceRefs(p,'文献主题观察的'+p.relation,[111,112]))),condition:{topicId:topic.id,palaces:r.focus.palaces.map(packFact)},checks:checks(r.focus.palaces)});
 if(topic.id==='career'){
  const authority=reviewWangReading(candidate,{name:'事业中的上司与主管',palaces:['父母']}),f=base('career-authority','父母宫在事业问题中的上司观察角色',[116,117,118,125]);
  f.coverageKind='topic-specific';
  f.source={...f.source,identity:'指定网络重排本第125页明确提及父母宫亦用于上司、主管；本项仅采用这一观察角色，不迁移该页亲属例题的经历与结局。空宫完整参照另据第116—118页，宫位及已排星曜仍沿当前候选。'};
  f.qualification='本项的四正展开是观易按已核观察顺序组织，原位及四化沿当前软件配置。父母宫的亲属题例条件不迁移为主管事件条件；上司身份、可观察行为及组织安排仍需现实资料核实。这里不确定他人动机、能力、品行、职级变化或发生年月。';
  if(authority.status!=='ready')push({...f,status:'held',text:authority.reason,refs:[]});
  else{
   const ps=authority.focus.palaces,parent=ps[0],inventory=candidate.chart.palaces.flatMap(p=>p.majorStars),names=new Set(ZIWEI_MAJOR_GROUPS.flatMap(g=>g.stars.map(s=>s[0]))),majorComplete=inventory.length===14&&new Set(inventory.map(s=>s.name)).size===14&&inventory.every(s=>names.has(s.name));
   const borrowing=reviewWangBorrowing(candidate.chart,parent.branchIndex),borrowingComplete=borrowing.status==='ready'&&borrowing.rows.every(row=>row.status==='ready'),refs=ps.flatMap(p=>palaceRefs(p,'事业上司观察的'+p.relation,[125])),positions=checks(ps);
   if(borrowing.status!=='ready')positions.push({id:'borrowing-held',text:'上司观察四正的空宫参照待核：'+borrowing.reason});
   else for(const row of borrowing.rows.filter(row=>row.empty)){
    positions.push({id:'borrowing:'+row.target.branchIndex,text:`${row.relation}${row.target.name}（${row.target.ganzhi}）无十四主星；${row.status==='ready'?'参照对宫'+row.reference.name+'（'+row.reference.ganzhi+'）的完整已排星系：'+row.borrowed.map(s=>s.name).join('、'):'对宫主星资料不足，保持待核'}。原星保留本命位置，不把参照改成原位同宫。`});
    if(row.status==='ready')refs.push(...palaceRefs(candidate.chart.palaces.find(p=>p.branchIndex===row.reference.branchIndex),'事业上司观察中'+row.target.name+'的空宫对宫参照',[116,117,118],true));
   }
   const complete=majorComplete&&borrowingComplete;
   push({...f,status:complete?'ready':'held',text:`指定文献把父母宫列为上司、主管的观察入口之一。本题保留本命父母（${parent.ganzhi}）及其四正。${parent.stars.length?'当前已列主星为'+parent.stars.map(s=>s.name).join('、'):'本宫未列十四主星；逐宫对宫参照见下方路径'}。${majorComplete?'':'十四主星清单尚未齐备，不能把未列清单当作已核空宫。'}${borrowingComplete?'':'部分空宫参照仍待核，已知原位继续保留。'}宫位的观察角色与现实中的亲属、主管身份分别核对，具体人事结果保留未决。`,
    refs:unique(refs),condition:{topicId:'career',role:'career-authority',scope:'natal',majorInventoryComplete:majorComplete,borrowingComplete,sourcePages:[116,117,118,125],palaces:ps.map(packFact)},checks:positions});
  }
 }
 // Without an explicit current query, keep the natal source review only.
 // Do not infer a time context from a possibly old periods object.
 if(query)for(const l of r.layers){
  const f=base(l.key,`按文献顺序核对${l.key==='decadal'?'大限':'流年'}位置`,[112,113]);
  if(l.status==='held'){
   const notStarted=l.notStarted&&r.queryBasis?.status==='ready';
   push({...f,status:notStarted?'not-started':'held',text:l.reason,refs:[],condition:{date:query.date,timeIndex:query.timeIndex,scope:l.key}});continue;
  }
  const refs=[],rows=[];
  for(const t of l.targets){
   refs.push(...t.surrounding.flatMap(p=>palaceRefs(p,l.name+t.name+'的'+p.relation,[112,113])));
   for(const x of t.transforms)refs.push(add(`wang:layer:${l.key}:${x.star}`,`${l.ganzhi}${l.name}${x.star}化${x.kind}在本命${x.palace}（${candidate.chart.palaces.find(p=>p.branchIndex===x.branchIndex).branch}）`,{scope:l.key,queryDate:query.date,timeIndex:query.timeIndex,ganzhi:l.ganzhi,...x},l.name+t.name+'四正中的本层四化',[112,113]));
   rows.push({id:t.name,text:`${l.ganzhi}${l.name}${t.name} → 本命${t.landing.name}（${t.landing.ganzhi}）；四正为${t.surrounding.map(p=>p.name+'（'+p.branch+'）').join('、')}。${l.transformsComplete?t.transforms.length?'本层四化：'+t.transforms.map(x=>x.star+'化'+x.kind+'在'+x.palace).join('、'):'本层四化未落此范围，不据此判定事件没有变化。':l.transformsReason}`});
  }
  push({...f,status:l.transformsComplete?'ready':'held',text:`采用${query.date}、${hours[query.timeIndex]}，核对${l.ganzhi}${l.name}各主题宫名落到的本命位置。${l.transformsComplete?'四化来源与本命原位分别保留。':l.transformsReason}`,refs:unique(refs),condition:{date:query.date,timeIndex:query.timeIndex,effectiveDate:r.queryBasis?.effectiveDate||null,scope:l.key,ganzhi:l.ganzhi,transformsComplete:l.transformsComplete,targets:l.targets.map(t=>({name:t.name,landing:packFact(t.landing),surrounding:t.surrounding.map(packFact)}))},checks:rows});
 }
 // A layer's life/fortune pair is independent of the theme anchor. This is
 // observation order, not an executable judgement of feelings or outcomes.
 if(query)for(const l of r.layers){
  const pages=l.key==='yearly'?[110,117,119]:[110,112,113,117],f=base('paired-'+l.key,`${l.name}命宫与福德分别核对四正`,pages);
  f.qualification+=' 逐层并排展示是观易按文献观察顺序的组织；第119页例题提示流年福德也须核对，不迁移例题的感情、考试或其他结果。本命杂曜保留原位身份，未改称本层流曜；软件清单不等同于原书全部安星范围。';
  if(!r.queryBasis){push({...f,status:'held',text:'没有明确的当前查询日期与时辰，不沿用旧运限核对命福。',refs:[]});continue;}
  if(l.status!=='ready'){push({...f,status:l.notStarted&&r.queryBasis?.status==='ready'?'not-started':'held',text:l.reason,refs:[],condition:{date:query.date,timeIndex:query.timeIndex,scope:l.key}});continue;}
  const refs=[],groups=[],checks=[];let miscComplete=true,borrowingComplete=true;
  for(const t of l.pairedTargets){
   const role=l.name+t.name+'四正';
   for(const p of t.surrounding){const native=candidate.chart.palaces.find(x=>x.branchIndex===p.branchIndex),misc=Array.isArray(native.adjectiveStars)&&native.adjectiveStars.every(s=>s&&typeof s.name==='string'&&s.name);
    miscComplete&&=misc;refs.push(...palaceRefs(p,role+'的'+p.relation,pages,true));
    checks.push({id:t.name+':'+p.branchIndex,text:`${role} · ${p.relation}本命${p.name}（${p.ganzhi}）：主星${p.stars.map(s=>s.name).join('、')||'无十四主星，另核对宫参照'}；本命制约星${p.constraints.join('、')||'本清单未列'}；本命杂曜${misc?native.adjectiveStars.map(s=>s.name).join('、')||'本清单未列':'资料待核'}。`});
   }
   for(const x of t.transforms)refs.push(add(`wang:layer:${l.key}:${x.star}`,`${l.ganzhi}${l.name}${x.star}化${x.kind}在本命${x.palace}（${candidate.chart.palaces.find(p=>p.branchIndex===x.branchIndex).branch}）`,{scope:l.key,queryDate:query.date,timeIndex:query.timeIndex,ganzhi:l.ganzhi,...x},role+'中的本层四化',pages));
   const borrowing=reviewWangBorrowing(candidate.chart,t.landing.branchIndex),borrowings=[],borrowedTransforms=[];
   if(borrowing.status!=='ready'){borrowingComplete=false;checks.push({id:t.name+':borrowing-held',text:`${role}空宫参照待核：${borrowing.reason}`});}
   else for(const row of borrowing.rows.filter(r=>r.empty)){
    if(row.status!=='ready')borrowingComplete=false;
    const starIds=[];
    if(row.status==='ready'){
     const native=candidate.chart.palaces.find(p=>p.branchIndex===row.reference.branchIndex);
     refs.push(...palaceRefs(native,role+'的'+row.target.name+'空宫对宫参照，星曜保留原位',pages,true));
     for(const s of row.borrowed){
      starIds.push(`wang:star:${s.sourceBranchIndex}:${s.name}`);
      if(!l.transformsComplete)continue;
      const i=periods[l.key].mutagen.indexOf(s.name);
      if(i<0)continue;
      const x={star:s.name,kind:['禄','权','科','忌'][i],branchIndex:s.sourceBranchIndex,palace:s.sourcePalace};
      borrowedTransforms.push({...x,via:row.target.branchIndex});
      refs.push(add(`wang:layer:${l.key}:${x.star}`,`${l.ganzhi}${l.name}${x.star}化${x.kind}在本命${x.palace}（${s.sourceBranch}）`,{scope:l.key,queryDate:query.date,timeIndex:query.timeIndex,ganzhi:l.ganzhi,...x},role+'经'+row.target.name+'空宫对宫参照的本层四化，承化原位不移动',pages));
     }
    }
    borrowings.push({target:row.target,reference:row.reference,status:row.status,starIds});
    checks.push({id:t.name+':borrow:'+row.target.branchIndex,text:row.status==='ready'?`${role} · ${row.relation}本命${row.target.name}（${row.target.ganzhi}）无十四主星，参照对宫本命${row.reference.name}（${row.reference.ganzhi}）的${row.borrowed.map(s=>s.name).join('、')}；主辅杂曜均保留来源原位，本宫自身已有星曜仍保留。`:`${role} · ${row.target.name}与对宫均无完整主星资料，不递归借星，参照待核。`});
   }
   groups.push({name:t.name,landing:packFact(t.landing),palaces:t.surrounding.map(packFact),transforms:t.transforms,borrowings,borrowedTransforms});
   if(borrowedTransforms.length)checks.push({id:t.name+':borrowed-transforms',text:`${role}经空宫参照核到的本层四化：${borrowedTransforms.map(x=>x.star+'化'+x.kind+'仍在本命'+x.palace).join('、')}；这是参照路径，不改称四化直接落入空宫，也不新增承化来源。`});
   checks.push({id:t.name+':transforms',text:`${role}本层四化：${l.transformsComplete?t.transforms.map(x=>x.star+'化'+x.kind+'在本命'+x.palace).join('、')||'未落入本组，不反推整体状态':l.transformsReason}。`});
  }
  push({...f,status:l.transformsComplete&&miscComplete&&borrowingComplete?'ready':'held',text:`${l.ganzhi}${l.name}命宫叠本命${groups[0].landing.name}，福德叠本命${groups[1].landing.name}；两组四正、制约信息与本层四化分别保留，空宫逐宫另核对宫完整已排星系。${miscComplete?'':'部分本命杂曜资料不足，整项继续待核。'}${borrowingComplete?'':'空宫参照条件尚不完整，已知原位保留。'}${l.transformsComplete?'':l.transformsReason}不从任一组概括整体顺利、真实感受或事件结果。`,refs:unique(refs),condition:{date:query.date,timeIndex:query.timeIndex,effectiveDate:r.queryBasis?.effectiveDate||null,scope:l.key,ganzhi:l.ganzhi,groups,miscComplete,borrowingComplete,transformsComplete:l.transformsComplete},checks});
 }
 return {findings,evidence:[...evidence.values()]};
}
