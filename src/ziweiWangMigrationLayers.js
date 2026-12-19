import {reviewWangReading} from './ziweiWangReading.js';
import {reviewWangBorrowing,WANG_BORROWING_SOURCE} from './ziweiWangBorrowing.js';
import {reviewZiweiTransformationScopes} from './ziweiTransformationScopes.js';
import {WANG_TIMING_SOURCE} from './ziweiWangTiming.js';
import {ZIWEI_REPRODUCTION_TRANSFORMATIONS,ZIWEI_TRANSFORMATION_SOURCES} from './data/ziweiTransformations.js';
import {ZIWEI_MAJOR_GROUPS} from './data/ziweiMajor.js';
import {createZiweiRoleScope} from './ziweiEvidenceRoles.js';

export const WANG_MIGRATION_SOURCE=Object.freeze({...WANG_TIMING_SOURCE,pages:[150,151,152,153],locator:'第150—152页迁移宫两例；第二例原图在第153页上部，该页下部已转入奴仆宫',identity:'指定网络重排本的迁移两例，只采用分层与参照的观察身份，不移植历史人物或匿名例题的经历、动机、关系评价、结局和年份。印本对应及完整取舍仍待核。'});
const tableSource={...ZIWEI_TRANSFORMATION_SOURCES.reproduction,pages:[49],locator:'本篇PDF第49页〈安四化星诀〉；只按当前已采用层干查表，不替代原书运限起法'};
const softwareSource={...ZIWEI_TRANSFORMATION_SOURCES.software,title:'iztro 2.6.5 · 当前候选所选四化与运限',locator:'固定软件当前配置；本命及限年框架和承化星独立核对，不固定为包默认四化表'};
const kinds=['禄','权','科','忌'],labels={origin:'本命生年',decadal:'大限',yearly:'流年'},mod=n=>(n%12+12)%12;
const pack=p=>({name:p.name,branch:p.branch,branchIndex:p.branchIndex,index:p.index,ganzhi:p.ganzhi});
const majorNames=new Set(ZIWEI_MAJOR_GROUPS.flatMap(g=>g.stars.map(s=>s[0])));
const boundary='以下矩阵由观易按迁移两例整理，非作者命名格局或完整事件判法。当前宫位、层干与四化沿已选软件配置；本篇第49页只在同一已采用天干下另行查表，不等于完整重排原书本命与运限，也不借陆著王注另一文件替代本篇出处。各层四化、同一原星的不同观察路径分别保留，星曜不移动、不累计次数；不由科忌并见判断宜迁、移民获准、关系变化、个人品行、成败或发生年月。';
const routeText=value=>!value.origin?'承化原位待核':value.readingState==='held'?'完整参照路径仍待核':value.routes.length?value.routes.map(r=>r.kind==='direct'?({本宫:'本宫原位同度',三合:'三合原位会照',对宫:'对宫原位拱照'}[r.relation]):`经本命${r.target.name}（${r.target.ganzhi}）空宫参照对宫`).join('；'):'本组原位及已核参照范围之外';
const valueText=v=>v.star?`${v.star}化${v.kind}${v.origin?'原在本命'+v.origin.name+'（'+v.origin.ganzhi+'）':'原位待核'}；${routeText(v)}`:'本层四化资料待核';

export function reviewWangMigrationLayers(candidate,periods,query){
 const held=reason=>({status:'held',reason,groups:[],source:WANG_MIGRATION_SOURCE,boundary,sourceRuleComplete:false});
 let reading,tableReview;
 try{reading=reviewWangReading(candidate,{name:'迁移例题的分层观察',palaces:['迁移']},periods,query);if(reading.status!=='ready')return held(reading.reason);tableReview=reviewZiweiTransformationScopes(candidate,periods,query);}catch{return held('当前候选、宫位或星曜资料不足，暂缓迁移例题的分层核对。');}
 const ps=candidate.chart.palaces,major=ps.flatMap(p=>p.majorStars),majorComplete=major.length===14&&new Set(major.map(s=>s.name)).size===14&&major.every(s=>majorNames.has(s.name));
 const rawYear=candidate.chart.rawDates?.chineseDate?.yearly,natalGanzhi=Array.isArray(rawYear)?rawYear.join(''):typeof rawYear==='string'?rawYear:null;
 const inventoriesComplete=majorComplete&&ps.every(p=>['majorStars','supportStars','adjectiveStars'].every(key=>Array.isArray(p[key])&&p[key].every(s=>s&&typeof s.name==='string'&&s.name&&(key==='adjectiveStars'?(!Object.hasOwn(s,'branchIndex')||s.branchIndex===p.branchIndex)&&(!Object.hasOwn(s,'branch')||s.branch===p.branch)&&(!Object.hasOwn(s,'palace')||s.palace===p.name):s.branchIndex===p.branchIndex&&s.branch===p.branch&&s.palace===p.name))))&&['supportStars','adjectiveStars'].every(key=>{const members=ps.flatMap(p=>p[key]);return new Set(members.map(s=>s.name)).size===members.length;});
 const all=ps.flatMap(p=>[...p.majorStars,...p.supportStars].map(s=>({s,p})));
 const locate=star=>{const hits=all.filter(x=>x.s.name===star);if(hits.length!==1)return null;const {s,p}=hits[0];return s.branchIndex===p.branchIndex&&s.branch===p.branch&&s.palace===p.name?pack(p):null;};
 const sourceScopes=query?['origin','decadal','yearly']:['origin'];
 const calculations=sourceScopes.map(key=>{
  const frame=key==='origin'?{status:'ready'}:reading.layers.find(l=>l.key===key),review=tableReview.layers?.find(l=>l.key===key),notStarted=frame?.notStarted&&reading.queryBasis?.status==='ready';
  if(notStarted)return {key,label:labels[key],status:'not-started',reason:frame.reason,rows:[]};
  const frameReady=frame?.status==='ready',stem=frameReady?review?.stem:null,reason=!frameReady?frame?.reason||'本层框架待核。':review?.reason||'';
  const rows=kinds.map((kind,i)=>{
   const actual=review?.rows?.find(r=>r.kind===kind)?.values.find(v=>v.id==='active'),referenceStar=stem?ZIWEI_REPRODUCTION_TRANSFORMATIONS[stem]?.[i]:null;
   const value=(star,ready,table)=>({sourceScope:key,label:labels[key],stem:stem||null,ganzhi:key==='origin'?natalGanzhi:frame?.ganzhi||null,kind,star:star||null,origin:ready&&star?locate(star):null,status:'held',table,reason});
   const adopted=value(actual?.star,frameReady&&actual?.status==='ready','adopted'),reference=value(referenceStar,frameReady,'wang-reproduction-lookup');
   for(const v of [adopted,reference]){v.status=v.origin?'ready':'held';if(v.status==='held')v.reason=reason||actual?.reason||'本层采用表、承化星唯一原位或对应关系待核。';}
   return {kind,adopted,reference,status:adopted.status==='ready'&&reference.status==='ready'?(adopted.star===reference.star?'same':'different'):'held'};
  });
  return {key,label:labels[key],stem:stem||null,status:rows.every(r=>r.status!=='held')?'ready':'held',reason,rows};
 });
 const natal=ps.find(p=>p.name==='迁移'),quartet=p=>[0,4,8,6].map((offset,i)=>({...pack(ps.find(t=>t.branchIndex===mod(p.branchIndex+offset))),relation:['本宫','三合','三合','对宫'][i]}));
 const frames=[{key:'origin',label:'本命迁移',status:'ready',landing:pack(natal),palaces:quartet(natal)},...(query?reading.layers.map(l=>({key:l.key,label:labels[l.key]+'迁移',status:l.status==='ready'?'ready':l.notStarted&&reading.queryBasis?.status==='ready'?'not-started':'held',reason:l.reason||'',landing:l.targets?.[0]?.landing?pack(l.targets[0].landing):null,palaces:l.targets?.[0]?.surrounding?.map(p=>({...pack(p),relation:p.relation}))||[]})):[])];
 const groups=frames.map(frame=>{
  if(frame.status!=='ready')return {...frame,matrix:[],borrowing:null};
  const borrowing=inventoriesComplete?reviewWangBorrowing(candidate.chart,frame.landing.branchIndex):{status:'held',reason:'十四主星清单或主辅杂曜原位不完整，不能把未列主星当作已核空宫。',rows:[]};
  const borrowingComplete=borrowing.status==='ready'&&borrowing.rows.every(r=>r.status==='ready');
  const enter=value=>{
   const routes=[],direct=value.origin&&frame.palaces.find(p=>p.branchIndex===value.origin.branchIndex);
   if(direct)routes.push({kind:'direct',relation:direct.relation,target:pack(direct)});
   if(value.origin&&borrowing.status==='ready')for(const r of borrowing.rows.filter(r=>r.empty&&r.status==='ready'))if(r.borrowed.some(s=>s.name===value.star&&s.sourceBranchIndex===value.origin.branchIndex))routes.push({kind:'opposite-reference',target:r.target,reference:r.reference});
   return {...value,routes,readingState:value.status!=='ready'?'held':routes.length?'observed':borrowingComplete?'outside':'held'};
  };
  const matrix=calculations.map(c=>({...c,rows:c.rows.map(row=>({...row,adopted:enter(row.adopted),reference:enter(row.reference)}))}));
  const complete=borrowingComplete&&matrix.every(c=>c.status!=='held'&&c.rows.every(r=>r.status!=='held'&&r.adopted.readingState!=='held'&&r.reference.readingState!=='held'));
  return {...frame,frameStatus:frame.status,status:complete?'ready':'held',reason:complete?'':borrowing.reason||'本组部分四化身份或进入路径仍待核，已知原位分别保留。',borrowing,borrowingComplete,matrix};
 });
 return {status:groups.some(g=>g.status==='held')?'partial':'ready',groups,source:WANG_MIGRATION_SOURCE,boundary,majorComplete,inventoriesComplete,sourceRuleComplete:false,query:query?{date:query.date,timeIndex:query.timeIndex,effectiveDate:reading.queryBasis?.effectiveDate||null}:null};
}

export function buildWangMigrationLayersSynthesis(candidate,periods,query){
 const r=reviewWangMigrationLayers(candidate,periods,query),roles=createZiweiRoleScope(),evidence=new Map(),findings=[];
 let refs=[];
 const add=(id,text,fact,role,source)=>{if(!evidence.has(id))evidence.set(id,{id,text,fact,roles:[],source});const e=evidence.get(id);if(!e.roles.includes(role))e.roles.push(role);roles.record(id,role,source);refs.push(id);};
 const push=f=>{findings.push(roles.finish({...f,refs:[...new Set(refs)]}));refs=[];};
 const scopeText='迁移两例同时涉及本命、限年与相关宫位；相邻文字中的四化须先辨身份。第151页原图本有天府科与丙限廉贞忌并列，不据此改写成丙干天府科；第152—153页原图四化、限年四化与借星参照也分别保留。';
 add('wang:migration:passage-scope',scopeText,{scope:'wang-migration-passage-scope',pages:[49,151,152,153],sourceRuleComplete:false,scopeDistinctions:['本命原有四化','大限四化','流年四化','空宫参照的原星身份'],fullEventRule:'unverified'},'迁移原例中需要区分的身份',WANG_MIGRATION_SOURCE);
 add('wang:migration:passage-table','本篇表中庚干天府科、丙干文昌科与廉贞忌分别列出；原例并见不能改写同干表。',{scope:'wang-migration-cited-table',rows:['庚','丙'].map(stem=>({stem,stars:[...ZIWEI_REPRODUCTION_TRANSFORMATIONS[stem]]})),exampleDoesNotOverrideTable:true},'本篇例图及语句的查表边界',tableSource);
 push({id:'source:wang:migration:scope',title:'迁移例题先分清本命、限年与借星身份',status:'ready',text:scopeText,source:WANG_MIGRATION_SOURCE,coverageKind:'topic-specific',condition:{sourceRuleComplete:false},checks:[],qualification:boundary});
 if(r.status==='held'){push({id:'source:wang:migration:matrix',title:'迁移例题的当前分层位置核对',status:'held',text:r.reason,source:WANG_MIGRATION_SOURCE,coverageKind:'product-organization',condition:{framework:'guanyi-source-separated',sourceRuleComplete:false},checks:[],qualification:boundary});return {findings,evidence:[...evidence.values()]};}
 for(const group of r.groups){
  const checks=[],observedSources=group.matrix.map(c=>c.label).join('、');
  add('wang:migration:frame:'+group.key,group.landing?`${group.label}叠本命${group.landing.name}（${group.landing.ganzhi}）`:`${group.label}：${group.reason}`,{scope:'wang-migration-current-frame',status:group.frameStatus||group.status,frame:group.key,landing:group.landing||null,palaces:group.palaces,query:r.query},'本组当前软件框架',softwareSource);
  if(group.borrowing){add('wang:migration:borrowing:'+group.key,group.borrowingComplete?'本组四正的完整星系参照已逐宫核对；原星不移动。':group.borrowing.reason||'本组部分对宫参照仍待核。',{scope:'wang-migration-borrowing',status:group.borrowingComplete?'ready':'held',frame:group.key,rows:group.borrowing.rows},'本组空宫参照，另据本篇第116—118页',WANG_BORROWING_SOURCE);for(const row of group.borrowing.rows.filter(row=>row.empty))checks.push({id:'borrowing:'+row.target.branchIndex,text:row.status==='ready'?`${row.relation}${row.target.name}（${row.target.ganzhi}）无十四主星，参照对宫${row.reference.name}（${row.reference.ganzhi}）的完整已排星系：${row.borrowed.map(s=>s.name).join('、')}。星曜及本命四化仍在来源原位。`:`${row.target.name}空宫参照资料待核，不递归借星。`});}
  for(const calc of group.matrix){
   if(calc.status==='not-started'){checks.push({id:calc.key+':not-started',text:calc.label+'尚未进入，不用童限四化补大限来源。'});continue;}
   for(const row of calc.rows){
    for(const [table,value,source]of [['adopted',row.adopted,softwareSource],['reference',row.reference,tableSource]]){
     const role=group.label+'观察中'+calc.label+row.kind+'的'+(table==='adopted'?'当前所选表':'本篇同干查表参照');
     if(value.origin){const p=candidate.chart.palaces.find(p=>p.branchIndex===value.origin.branchIndex),s=[...p.majorStars,...p.supportStars].find(s=>s.name===value.star);add(`wang:star:${p.branchIndex}:${s.name}`,`${s.name}${s.brightness?'〔'+s.brightness+'〕':''}${s.mutagen?'化'+s.mutagen:''}，原位${p.name}（${p.ganzhi}）`,{scope:'natal-source-review',name:s.name,branchIndex:p.branchIndex,palace:p.name,ganzhi:p.ganzhi,brightness:s.brightness||'',mutagen:s.mutagen||''},role+'的原星',softwareSource);}
     add(`wang:migration:${table}:${calc.key}:${row.kind}`,`${calc.label}${value.ganzhi||''} ${value.star?value.star+'化'+value.kind:'四化待核'}${value.origin?'原在本命'+value.origin.name+'（'+value.origin.ganzhi+'）':'，承化原位待核'}`,{scope:'wang-migration-transformation-identity',status:value.status,sourceScope:calc.key,kind:row.kind,star:value.star,stem:value.stem,ganzhi:value.ganzhi,origin:value.origin,table,query:r.query,lookupOnly:table==='reference'},role,source);
     add(`wang:migration:route:${group.key}:${table}:${calc.key}:${row.kind}`,valueText(value),{scope:'wang-migration-reading-route',status:value.readingState==='held'?'held':'ready',frame:group.key,sourceScope:calc.key,kind:row.kind,star:value.star,origin:value.origin,routes:value.routes,readingState:value.readingState,table},role+'进入本组的路径',source);
    }
    checks.push({id:calc.key+':'+row.kind,text:`${calc.label} ${row.adopted.stem||'干待核'}干 · 当前采用：${valueText(row.adopted)}。本篇同干表参照：${valueText(row.reference)}。${row.status==='same'?'此项承化星相同，不等于完整体系相同。':row.status==='different'?'承化星不同，保留两份原位，不合成一项。':'本项部分资料待核，不计作相同或未见。'}`});
   }
  }
  const requirements=group.status==='held'?[{id:'migration:'+group.key,status:'held',text:group.reason||'本组框架、四化身份或完整参照尚未齐备。'}]:[];
  push({id:'source:wang:migration:'+group.key,title:group.label+'：分开原星、四化来源与参照路径',status:group.status,text:group.landing?`${group.label}叠本命${group.landing.name}（${group.landing.ganzhi}）。分别核对${observedSources}四化进入本组的路径；本篇查表与当前采用表单列，不把借星改称原位同宫，也不按并见次数判迁移结果。${group.status==='held'?' 部分资料仍待核，已知位置保留。':''}`:group.reason,source:WANG_MIGRATION_SOURCE,coverageKind:'product-organization',condition:{framework:'guanyi-source-separated',sourceRuleComplete:false,frame:group.key,query:r.query,landing:group.landing||null,borrowingComplete:group.borrowingComplete??null,requirements},checks,qualification:boundary});
 }
 return {findings,evidence:[...evidence.values()]};
}
