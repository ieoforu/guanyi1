import {calculateZiweiHoroscope} from './ziweiCalculationScope.js';
import {reviewWangReading} from './ziweiWangReading.js';
import {reviewFeixingFrame} from './ziweiFeixingFrame.js';
import {WANG_LECTURE_HOUR_SOURCE} from './ziweiWangLectureHour.js';
import {createZiweiRoleScope} from './ziweiEvidenceRoles.js';
import {reviewWangLectureBorrowing,WANG_LECTURE_BORROWING_SOURCE} from './ziweiWangLectureBorrowing.js';

export const WANG_LECTURE_TERMS_SOURCE=Object.freeze({id:'WANG-LECTURE-TERMS-SCRIBD-761380840',title:'《中州派紫微斗数初级讲义》网页转录 · 术语与事业层次',url:WANG_LECTURE_HOUR_SOURCE.url,
 locator:'转录标页55—56流曜条目、57—60基本术语及借星条目、63—64两条借星说明、187—190事业宫总论；标页未与印本对应',
 identity:'只核这份网页转录的术语定义及观察范围，印本版次及书影仍未核。事业总论提供一般原则，要求参考命福和大限流年，不支持只凭官禄星曜确定具体职业。',review:Object.freeze({transcription:true,facsimile:false,edition:false})});
export const WANG_LECTURE_TERM_GROUPS=Object.freeze([
 ['fu','辅曜',['左辅','右弼','天魁','天钺']],['zu','佐曜',['文昌','文曲','禄存','天马']],['four','四煞',['火星','铃星','擎羊','陀罗']],['empty','空劫',['地空','地劫']],['xing','刑曜',['擎羊','天刑']],['ji','忌曜',['陀罗']],
].map(([id,title,stars])=>Object.freeze({id,title,stars:Object.freeze(stars),includesJi:id==='ji'})));
export const WANG_LECTURE_FLOW_SYMBOLS=Object.freeze({魁:'天魁',钺:'天钺',禄:'禄存',羊:'擎羊',陀:'陀罗',昌:'文昌',曲:'文曲'});
const softwareSource={title:'iztro 2.6.5 · 当前配置的宫位与运限星曜',url:'https://docs.iztro.com/posts/horoscope'};
const pack=p=>({name:p.name,index:p.index,branch:p.branch,branchIndex:p.branchIndex,ganzhi:p.ganzhi}),mod=n=>(n%12+12)%12;
const limits=['四煞与空劫分别列出；转录另有合称六煞的用法，本节不替事业条文选定四煞或六煞。','本次未核定事业条文中耗曜的完整采用范围，不以大耗一颗星代替整类。','术语与已算位置可核对，不把成员齐备、同源重复或数量转成职业、晋升、成败或应期结论。'];

export function reviewWangLectureCareerTerms(candidate,periods,query){
 const source=WANG_LECTURE_TERMS_SOURCE,held=reason=>({status:'held',reason,source,scopes:[{key:'natal',name:'本命',status:'held',reason,groups:[],targets:[]}],limits,sourceRuleComplete:false});
 let base;try{base=reviewWangReading(candidate,{name:'事业术语观察',palaces:['命宫','福德','官禄']},periods,query);}catch{return held('当前候选宫位或星曜资料不足。');}
 if(base.status!=='ready')return held(base.reason);
 const ps=candidate.chart.palaces;
 if(ps.some(p=>p.ganzhi!==p.heavenlyStem+p.branch))return held('本命宫干支与原位不对应。');
 const natalFrame=reviewFeixingFrame(ps.map(p=>({name:p.name,branch:p.branch,branchIndex:p.branchIndex,stem:p.heavenlyStem})),candidate.chart.rawDates?.chineseDate?.yearly?.[0]);
 if(natalFrame.status!=='ready')return held(natalFrame.reason);
 const inventoryComplete=ps.every(p=>['majorStars','supportStars','adjectiveStars'].every(k=>Array.isArray(p[k])&&p[k].every(s=>s&&typeof s.name==='string'&&s.name.trim())));
 const all=ps.flatMap(p=>[...p.majorStars,...p.supportStars,...(Array.isArray(p.adjectiveStars)?p.adjectiveStars:[])].filter(Boolean).map(s=>({p,s}))),names=[...new Set(WANG_LECTURE_TERM_GROUPS.flatMap(g=>g.stars))];
 const locate=name=>{const hits=all.filter(({s})=>s.name===name);return hits.length===1?{id:'wang:lecture-term:position:natal:'+name,name,displayName:'本命'+name,sourceScope:'natal',status:'ready',origin:pack(hits[0].p)}:{id:'wang:lecture-term:position:natal:'+name,name,displayName:'本命'+name,sourceScope:'natal',status:'held',origin:null,reason:name+'原位缺失或重复，不把缺资料当作未见。'};};
 const natalRows=names.map(locate),birthStem=candidate.chart.rawDates?.chineseDate?.yearly?.[0];
 const jiRow=(key,stem,star,valid)=>{const r=typeof star==='string'?locate(star):null,ready=valid&&r?.status==='ready';return {id:'wang:lecture-term:ji:'+key,name:typeof star==='string'?star:'化忌承星待核',displayName:(key==='natal'?'生年':key==='decadal'?'大限':'流年')+(typeof star==='string'?star:'')+'化忌',sourceScope:key,kind:'忌',stem:stem||null,adoptedStar:typeof star==='string'?star:null,status:ready?'ready':'held',origin:ready?r.origin:null,reason:ready?'':'本项化忌与所选表、采用天干或唯一承化原位不对应。'};};
 const bornExpected=candidate.options?.config?.mutagens?.[birthStem]?.[3],bornActual=all.filter(({s})=>s.mutagen==='忌'),bornJi=jiRow('natal',birthStem,bornExpected,natalFrame.year.status==='ready'&&bornActual.length===1&&bornActual[0].s.name===bornExpected);
 const quartet=p=>[0,4,8,6].map((o,i)=>({...pack(ps.find(t=>t.branchIndex===mod(p.branchIndex+o))),relation:['本宫','三合','三合','对宫'][i]}));
 const target=name=>{const p=ps.find(p=>p.name===name);return {name,landing:pack(p),surrounding:quartet(p)};};
 let current;try{if(query&&base.queryBasis?.status==='ready')current=calculateZiweiHoroscope(candidate.options,query.date,query.timeIndex);}catch{}
 const flowRows=(p,key)=>{
  if(!Array.isArray(p?.stars)||p.stars.length!==12||p.stars.some(a=>!Array.isArray(a)||a.some(s=>!s||typeof s.name!=='string')))return null;
  const prefix=key==='decadal'?'运':'流';
  return p.stars.flatMap((a,index)=>a.filter(s=>s.name.length===2&&s.name[0]===prefix&&Object.hasOwn(WANG_LECTURE_FLOW_SYMBOLS,s.name[1])).map(s=>({id:'wang:lecture-term:flow:'+key+':'+s.name,name:WANG_LECTURE_FLOW_SYMBOLS[s.name[1]],displayName:s.name,sourceScope:key,status:s.scope===key?'ready':'held',origin:pack(ps.find(p=>p.index===index))})));
 };
 const views=(row,targets)=>row.origin?targets.flatMap(t=>{const p=t.surrounding.find(p=>p.branchIndex===row.origin.branchIndex);return p?[{name:t.name,relation:p.relation}]:[];}):[];
 const referenceCache=new Map();
 const referenceFor=t=>{if(!referenceCache.has(t.landing.branchIndex))referenceCache.set(t.landing.branchIndex,reviewWangLectureBorrowing(candidate.chart,t.landing.branchIndex));return referenceCache.get(t.landing.branchIndex);};
 const routes=(row,targets)=>row.origin?targets.flatMap(t=>{
  const own=t.surrounding.filter(p=>p.branchIndex===row.origin.branchIndex).map(p=>({name:t.name,kind:'own',relation:p.relation,target:pack(p),reference:null}));
  const borrowed=referenceFor(t).rows.filter(r=>r.empty&&r.status==='ready'&&r.reference?.branchIndex===row.origin.branchIndex).map(r=>({name:t.name,kind:'opposite-reference',relation:r.relation,target:r.target,reference:r.reference}));
  return [...own,...borrowed];
 }):[];
 const groupScope=(key,name,targets,extra=[],flowReady=true,layerJi=null,reason='')=>{
  const references=targets.map(t=>{const r=referenceFor(t),ready=r.status==='ready'&&r.rows.every(row=>row.status==='ready');return {name:t.name,landing:t.landing,status:ready?'ready':'held',reason:ready?'':r.reason||'部分空宫的对宫亦无正曜，不递归补借。',rows:r.rows.map(row=>({relation:row.relation,target:row.target,empty:row.empty,reference:row.reference,status:row.status}))};}),referenceComplete=references.every(r=>r.status==='ready');
  const groups=WANG_LECTURE_TERM_GROUPS.map(g=>{
   const members=[...natalRows.filter(r=>g.stars.includes(r.name)),...extra.filter(r=>g.stars.includes(r.name)),...(g.includesJi?[bornJi,...(layerJi?[layerJi]:[])]:[])].map(r=>({...r,views:views(r,targets),readingRoutes:routes(r,targets)}));
   const ready=inventoryComplete&&referenceComplete&&members.every(r=>r.status==='ready');
   return {...g,status:ready?'ready':'held',members,reason:ready?'':[...(!inventoryComplete?['完整主辅杂曜清单仍待核。']:[]),...(!referenceComplete?['本层部分观察宫位的完整空宫参照仍待核；已知原位及已核参照路径分别保留。']:[]),...members.filter(r=>r.status!=='ready').map(r=>r.reason||r.displayName+'与当前查询不对应。')].join(' ')};
  });
  return {key,name,status:groups.every(g=>g.status==='ready')?'ready':'partial',targets,groups,references,referenceStatus:referenceComplete?'ready':'held',flowStatus:key==='natal'?'not-used':flowReady?'ready':'held',reason,queryDate:key==='natal'?null:query?.date||null,timeIndex:key==='natal'?null:query?.timeIndex??null,effectiveDate:key==='natal'?null:base.queryBasis?.effectiveDate||null};
 };
 const scopes=[groupScope('natal','本命',['命宫','福德','官禄'].map(target))];
 if(query)for(const l of base.layers){
  if(l.status!=='ready'){scopes.push({key:l.key,name:l.name,status:l.notStarted?'not-started':'held',reason:l.reason,groups:[],targets:[],queryDate:query.date,timeIndex:query.timeIndex});continue;}
  const p=periods?.[l.key],actual=flowRows(p,l.key),expected=flowRows(current?.[l.key],l.key),prefix=l.key==='decadal'?'运':'流';
  const verified=Object.entries(WANG_LECTURE_FLOW_SYMBOLS).map(([symbol,name])=>{
   const displayName=prefix+symbol,a=actual?.filter(r=>r.displayName===displayName),e=expected?.filter(r=>r.displayName===displayName),valid=a?.length===1&&e?.length===1&&a[0].status==='ready'&&e[0].status==='ready'&&a[0].origin.index===e[0].origin.index;
   return valid?a[0]:{id:'wang:lecture-term:flow:'+l.key+':'+displayName,name,displayName,sourceScope:l.key,status:'held',origin:null,reason:displayName+'不足、重复或与当前查询不对应，不借旧流曜补位。'};
  }),valid=verified.every(r=>r.status==='ready');
  const star=p?.mutagen?.[3],expectedJi=candidate.options.config.mutagens?.[p?.heavenlyStem]?.[3],layerJi=jiRow(l.key,p?.heavenlyStem,star,typeof star==='string'&&star===expectedJi&&star===current?.[l.key]?.mutagen?.[3]);
  scopes.push({...groupScope(l.key,l.name,l.targets,verified,valid,layerJi,valid?'':'本层部分流曜不足、重复或不对应当前查询；分别保留已核位置，受影响的分类仍待核。'),ganzhi:l.ganzhi,
   excluded:(Array.isArray(p?.stars)?p.stars:[]).flatMap(a=>Array.isArray(a)?a:[]).filter(s=>typeof s?.name==='string'&&!actual?.some(r=>r.displayName===s.name)).map(s=>s.name)});
 }
 return {status:scopes.every(s=>['ready','not-started'].includes(s.status))?'ready':'partial',source,scopes,limits,sourceRuleComplete:false};
}

export function buildWangLectureCareerTermsSynthesis(candidate,periods,query){
 const r=reviewWangLectureCareerTerms(candidate,periods,query),roles=createZiweiRoleScope(),registry=new Map(),findings=[];
 const add=(id,text,fact,source,role,refs)=>{if(!registry.has(id))registry.set(id,{id,text,fact,source,roles:[]});const e=registry.get(id);if(!e.roles.includes(role))e.roles.push(role);roles.record(id,role);refs.push(id);};
 for(const s of r.scopes){
  const refs=[],checks=[],id=s.key==='natal'?'source:wang:career:lecture-terms':'source:wang:reading:'+s.key+'-career-terms',title=s.name+'事业术语：辅佐、刑忌与原位分别核对';
  for(const g of s.groups){
   const role=s.name+g.title+'定义与所列位置';
   for(const m of g.members.filter(m=>m.status==='ready')){const text=m.displayName+'，原位本命'+m.origin.name+'（'+m.origin.ganzhi+'）'+(m.kind?'；采用'+m.stem+'干的当前所选化忌表项':'')+'。';add(m.id,text,{scope:'wang-lecture-term-position',status:'ready',name:m.name,displayName:m.displayName,sourceScope:m.sourceScope,origin:m.origin,kind:m.kind||null,stem:m.stem||null},softwareSource,role,refs);}
   const seen=g.members.filter(m=>m.status==='ready'&&m.readingRoutes.length),text=g.title+'：'+(seen.length?seen.map(m=>m.displayName+'原在'+m.origin.name+'（'+m.origin.ganzhi+'），'+m.readingRoutes.map(v=>v.kind==='own'?'见于'+s.name+v.name+'的'+v.relation+'原位':'经'+s.name+v.name+'的'+v.relation+v.target.name+'（'+v.target.ganzhi+'）空宫，参照对宫'+v.reference.name+'（'+v.reference.ganzhi+'）进入，原位不移动').join('；')).join('；'):g.status==='ready'?'本次所列命福／事业原位及空宫参照范围未见本组已核成员。':'已知原位及参照路径未见本组成员，完整资料仍待核。')+(g.status==='held'?' '+g.reason:'');
   checks.push({id:g.id,text});add('wang:lecture-terms:'+s.key+':'+g.id,text,{scope:'wang-lecture-term-group',status:g.status,key:s.key,group:g.id,definition:[...g.stars],includesJi:g.includesJi,queryDate:s.queryDate||null,timeIndex:s.timeIndex??null,effectiveDate:s.effectiveDate||null,targets:s.targets,members:g.members},r.source,role,refs);
  }
  for(const ref of s.references||[]){const text=s.name+ref.name+'：'+(ref.rows.length?ref.rows.map(row=>row.relation+row.target.name+'（'+row.target.ganzhi+'）'+(row.empty?row.status==='ready'?'无正曜，参照对宫'+row.reference.name+'（'+row.reference.ganzhi+'）完整已排星系':'无正曜，对宫亦无正曜，不递归补借':'有正曜，保留本有星系')).join('；'):ref.reason)+'。';checks.push({id:'reference:'+ref.name,text});add('wang:lecture-terms:'+s.key+':reference:'+ref.name,text,{scope:'wang-lecture-term-reference',status:ref.status,key:s.key,queryDate:s.queryDate||null,timeIndex:s.timeIndex??null,effectiveDate:s.effectiveDate||null,...ref},WANG_LECTURE_BORROWING_SOURCE,s.name+ref.name+'的空宫完整参照',refs);}
  const text=s.status==='not-started'||s.status==='held'?s.reason:`按讲义转录的定义，分别核对${s.name}所列观察宫位。${s.key==='natal'?'本命命宫、福德与官禄分别作为入口。':'本层命宫、福德与官禄分别映回本命原位；本命星曜与本层新增流曜保留不同身份。'}擎羊可以同时属于四煞与刑曜，陀罗可以同时属于四煞与忌曜；这不是新增两颗星，也不叠加强弱。`;
  if(s.excluded?.length)checks.push({id:'excluded',text:'软件另列'+[...new Set(s.excluded)].join('、')+'，本节未纳入转录流曜条目，不把它们补作已核文献流曜。'});
  findings.push(roles.finish({id,title,status:s.status==='ready'?'ready':s.status==='not-started'?'not-started':'held',text,source:r.source,refs:[...new Set(refs)],checks,coverageKind:'topic-specific',condition:{key:s.key,queryDate:s.queryDate||null,timeIndex:s.timeIndex??null,effectiveDate:s.effectiveDate||null,targets:s.targets,groups:s.groups,referenceStatus:s.referenceStatus||null,flowStatus:s.flowStatus||null,sourceRuleComplete:false},
   qualification:'术语与逐宫完整参照采用这份网页转录；本命及运限位置、年龄和化忌沿当前软件配置，并非独立完成作者全部安星。本命星曜与已核本层流曜按其所在宫分别追溯原位及参照路径，未以参照补造原位同度或复制流曜。这里只核名称、定义和位置，源文事业条文的完整取舍仍分别处理。'+r.limits.join(' ')}));
 }
 return {findings,evidence:[...registry.values()]};
}
