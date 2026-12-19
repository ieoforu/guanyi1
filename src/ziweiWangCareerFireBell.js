import {reviewWangCareerTanLang} from './ziweiWangCareer.js';
import {reviewWangLectureCareerTerms} from './ziweiWangLectureTerms.js';
import {WANG_CAREER_LECTURE_SOURCE} from './ziweiWangCareerLecture.js';
import {createZiweiRoleScope} from './ziweiEvidenceRoles.js';
import {reviewWangLectureBorrowing,WANG_LECTURE_BORROWING_SOURCE} from './ziweiWangLectureBorrowing.js';
import {reviewWangCareerFireBellPassages} from './ziweiWangFireBellPassages.js';

export const WANG_CAREER_FIRE_BELL_SOURCE=Object.freeze({...WANG_CAREER_LECTURE_SOURCE,id:'WANG-LECTURE-CAREER-FIRE-BELL-SCRIBD-761380840',title:'《中州派紫微斗数初级讲义》网页转录 · 官禄火贪与铃贪前提',locator:'转录标页193—194〈事业宫〉第9项贪狼，火／铃同度及其余煞刑忌劫耗排除段；分类据57—60基本术语，完整参照据63—64两条借星说明；标页未与印本对应'});
const softwareSource={title:'iztro 2.6.5 · 当前所选本命星曜与四化',url:'https://docs.iztro.com/posts/astrolabe'},mod=n=>(n%12+12)%12;
const boundary='本节只复查这份讲义转录的本命官禄同度入口与已知排除障碍。原位四正与经空宫完整参照进入的羊陀、刑曜或生年忌分别保留，参照仍不改称原位同度；同一星的分类和多条路径不相加。没有列出这些障碍，不等于排除条件完整满足。“其余”是否包括另一颗火／铃、四／六煞的本条采用、劫与耗的完整范围尚未核定，不以大耗一星补成耗类。不会输出投机许可、收益、特殊幸运、职业去留或发生年月；不以另一版本或软件分类补齐作者完整判断。';
const definitions=[{id:'fire',name:'火贪',star:'火星'},{id:'bell',name:'铃贪',star:'铃星'}];

export function reviewWangCareerFireBell(candidate){
 const source=WANG_CAREER_FIRE_BELL_SOURCE,held=reason=>({status:'held',reason,source,boundary,applies:null,branches:[],positions:[],requirements:[{id:'wang-career-fire-bell-frame',status:'held',text:reason}],sourceRuleComplete:false});
 let base;try{base=reviewWangCareerTanLang(candidate);}catch{return held('本命宫位或星曜资料不足。');}if(base.status==='held')return held(base.reason);
 const ps=candidate.chart.palaces,anchor=base.anchor,inventoryComplete=ps.every(p=>['majorStars','supportStars','adjectiveStars'].every(k=>Array.isArray(p[k])&&p[k].every(s=>s&&typeof s.name==='string'&&s.name.trim()))),positions=new Map();
 const greedy={id:'wang:career-fire-bell:position:贪狼',name:'贪狼',displayName:'本命贪狼',status:'ready',origin:base.origin,relation:base.applies?'同度':'原位不坐官禄',kind:null};positions.set(greedy.id,greedy);
 if(!base.applies)return {status:'ready',source,boundary,applies:false,anchor,branches:definitions.map(d=>({...d,status:'not-applied',pairMatched:false,exclusion:'not-applied',blockers:[],requirements:[],text:'贪狼原位不坐官禄，本项不套入；不是对事业或现实机会的否定。'})),positions:[...positions.values()],requirements:[],sourceRuleComplete:false};
 const terms=reviewWangLectureCareerTerms(candidate),native=terms.scopes.find(s=>s.key==='natal');
 if(!native?.groups?.length)return held(terms.reason||native?.reason||'本命术语位置尚不能核对。');
 const reference=reviewWangLectureBorrowing(candidate.chart,anchor.branchIndex),referenceComplete=reference.status==='ready'&&reference.rows.every(r=>r.status==='ready');
 const routesFor=m=>m.origin?reference.rows.flatMap(r=>[['own',r.own],['opposite-reference',r.borrowed]].flatMap(([kind,stars])=>stars.some(s=>s.name===m.name&&s.sourceBranchIndex===m.origin.branchIndex)?[{kind,relation:r.relation,target:r.target,reference:kind==='opposite-reference'?r.reference:null}]:[])):[];
 const scopeReference={status:referenceComplete?'ready':'held',reason:reference.reason||(!referenceComplete?'部分空宫的对宫亦无正曜，不递归补借。':''),rows:reference.rows.map(r=>({relation:r.relation,target:r.target,empty:r.empty,reference:r.reference,status:r.status}))};
 const group=id=>native.groups.find(g=>g.id===id),originText=m=>m.displayName+'原在'+m.origin.name+'（'+m.origin.ganzhi+'）',record=m=>{
  const id=m.kind?'wang:career-fire-bell:ji:natal':'wang:career-fire-bell:position:'+m.name;
  if(!positions.has(id)){const offset=m.origin?mod(m.origin.branchIndex-anchor.branchIndex):null;positions.set(id,{id,name:m.name,displayName:m.displayName,status:m.status,origin:m.origin,relation:m.origin?offset===0?'同度':offset===6?'对宫原位拱照':[4,8].includes(offset)?'三合原位会照':'原位四正之外':'原位待核',kind:m.kind||null,stem:m.stem||null});}return positions.get(id);
 };
 const branches=definitions.map(d=>{
  const member=group('four').members.find(m=>m.name===d.star),pair=member?record(member):null,pairReady=inventoryComplete&&pair?.status==='ready',pairMatched=pairReady?pair.origin.branchIndex===anchor.branchIndex:null;
  if(!pairReady)return {...d,status:'held',pairMatched:null,exclusion:'held',blockers:[],requirements:[{id:'wang-career-fire-bell-pair:'+d.id,status:'held',text:d.name+'所需唯一原位或完整清单仍待核，不由缺资料判为未同度。'}],text:d.name+'同度入口的原位资料不足，暂不检查后续排除条件。'};
  if(!pairMatched)return {...d,status:'not-applied',pairMatched:false,exclusion:'not-applied',blockers:[],requirements:[],text:'贪狼与'+d.star+'原位未同在官禄，不套入'+d.name+'同度入口；三合、对宫及借星不改称同度。'};
  const blockerMap=new Map();for(const id of ['four','xing','ji'])for(const m of group(id).members.filter(m=>m.status==='ready'&&!(id==='four'&&['火星','铃星'].includes(m.name)))){const routes=routesFor(m);if(!routes.length)continue;const p=record(m);if(!blockerMap.has(p.id))blockerMap.set(p.id,{...p,categories:[],routes});blockerMap.get(p.id).categories.push(group(id).title);}
  const blockers=[...blockerMap.values()],otherFireBell=group('four').members.filter(m=>m.status==='ready'&&['火星','铃星'].includes(m.name)&&m.name!==d.star&&routesFor(m).length).map(m=>({...record(m),routes:routesFor(m)})),emptyPositions=group('empty').members.map(record),observed=[...new Set([...blockers,...otherFireBell,...emptyPositions].map(m=>m.id))];
  const routeText=m=>m.routes.map(r=>r.kind==='own'?m.relation:'经'+r.target.name+'（'+r.target.ganzhi+'）空宫参照进入'+r.relation+'，原位不移动').join('；');
  // A known member disproves the conjunction of exclusions even when other
  // classes remain unresolved. The reverse inference is never made.
  if(blockers.length)return {...d,status:'ready',pairMatched:true,exclusion:'not-met',blockers,otherFireBell,observed,requirements:[],text:d.name+'原位同度入口成立；其余排除前提已见障碍：'+blockers.map(m=>originText(m)+'，'+routeText(m)+'〔'+m.categories.join('、')+'〕').join('；')+'。不能仅凭同度套用后续完整条文，也不据此推出相反的事件或财务结果。'};
  const requirements=[
   {id:'wang-career-fire-bell-four-six:'+d.id,status:'held',text:'本条“其余煞曜”采用四煞还是另纳空劫，仍待核；不按哪一种结果有利选择。'},
   {id:'wang-career-fire-bell-jie:'+d.id,status:'held',text:'本条“劫”的完整采用范围未核；地空、地劫已知原位另列，不擅自补成整类。'},
   {id:'wang-career-fire-bell-hao:'+d.id,status:'held',text:'本条“耗”的完整采用范围未核，不以本命大耗一颗星代替。'},
  ];
  if(otherFireBell.length)requirements.push({id:'wang-career-fire-bell-other:'+d.id,status:'held',text:'另一颗火／铃的原位已列，但本段“其余”是否包含它尚未核定，不径作完整排除障碍。'});
  for(const id of ['four','xing','ji'])if(group(id).status!=='ready')requirements.push({id:'wang-career-fire-bell-category:'+d.id+':'+id,status:'held',text:group(id).title+'的完整原位或化忌身份仍待核，不将未列出当作没有。'});
  if(!inventoryComplete)requirements.push({id:'wang-career-fire-bell-inventory:'+d.id,status:'held',text:'完整主辅杂曜清单仍待核。'});
  if(!referenceComplete)requirements.push({id:'wang-career-fire-bell-reference:'+d.id,status:'held',text:'完整空宫参照仍待核：'+scopeReference.reason});
  return {...d,status:'held',pairMatched:true,exclusion:'held',blockers,otherFireBell,observed,requirements,text:d.name+'原位同度入口成立，'+(referenceComplete?'已核原位及空宫参照范围':'已知原位及部分参照范围')+'未列出羊陀、刑曜或生年忌障碍；'+(otherFireBell.length?'另见'+otherFireBell.map(originText).join('、')+'，是否属于本段“其余”仍待核；':'')+'后续分类'+(!referenceComplete?'及完整参照范围':'')+'仍待核，不能据此认定条文成立。'};
 });
 const requirements=branches.flatMap(b=>b.requirements);
 return {status:requirements.length?'partial':'ready',source,boundary,applies:true,anchor,branches,positions:[...positions.values()],reference:scopeReference,requirements,sourceRuleComplete:false};
}

export function buildWangCareerFireBellSynthesis(candidate){
 const r=reviewWangCareerFireBell(candidate),roles=createZiweiRoleScope(),registry=new Map(),refs=[],checks=[];
 const passageScope=reviewWangCareerFireBellPassages(r.positions.find(p=>p.name==='贪狼'&&!p.kind)?.origin,r.branches);
 const add=(id,text,fact,source,role)=>{if(!registry.has(id))registry.set(id,{id,text,fact,source,roles:[]});const e=registry.get(id);if(!e.roles.includes(role))e.roles.push(role);roles.record(id,role);refs.push(id);};
 for(const b of r.branches){
  const role=b.name+'的原位入口与已知排除障碍',ids=new Set(['wang:career-fire-bell:position:贪狼','wang:career-fire-bell:position:'+b.star,...(b.observed||[]),...b.blockers.map(m=>m.id)]);
  for(const p of r.positions.filter(p=>p.status==='ready'&&ids.has(p.id)))add(p.id,p.displayName+'原在'+p.origin.name+'（'+p.origin.ganzhi+'），'+p.relation+'。',{scope:'wang-career-fire-bell-position',status:'ready',...p},softwareSource,role);
  add('wang:career-fire-bell:branch:'+b.id,b.text,{scope:'wang-career-fire-bell-premises',anchor:r.anchor,...b},r.source,role);checks.push({id:b.id,text:b.name+'：'+b.text});
 }
 if(r.reference){const text=(r.reference.rows.length?r.reference.rows.map(row=>row.empty?row.relation+row.target.name+'（'+row.target.ganzhi+'）无正曜；'+(row.status==='ready'?'参照对宫'+row.reference.name+'（'+row.reference.ganzhi+'）完整已排星系':'对宫亦无正曜，不递归补借'):row.relation+row.target.name+'（'+row.target.ganzhi+'）有正曜，保留本有星系').join('；'):r.reference.reason||'空宫参照资料仍待核')+'。原星不移动，同度入口仍按原位。';add('wang:career-fire-bell:borrowing',text,{scope:'wang-career-fire-bell-borrowing',status:r.reference.status,rows:r.reference.rows},WANG_LECTURE_BORROWING_SOURCE,'本条排除范围的完整空宫参照');checks.push({id:'borrowing',text});}
 for(const p of passageScope.rows){add('wang:career-fire-bell:passage:'+p.id,p.title+'：'+p.text,{scope:'wang-career-fire-bell-passage',status:'ready',id:p.id,actualOrigin:passageScope.actualOrigin,adopted:p.adopted,passageScope:p.scope,positionMatches:p.positionMatches??null,branchGroup:p.branchGroup||null,crossScopeExample:passageScope.crossScopeExample,sourceRuleComplete:false},p.source,'本题各段落的位置范围及采用说明');checks.push({id:'passage:'+p.id,text:p.title+'：'+p.text});}
 const text=r.status==='held'?r.reason:r.applies?r.branches.map(b=>b.text).join(' '):'贪狼原位不坐官禄，本项火贪／铃贪前提不套入；不作为事业或机会的否定。';
 add('wang:career-fire-bell:scope',text,{scope:'wang-career-fire-bell-scope',status:r.status==='ready'?'ready':'held',applies:r.applies,requirements:r.requirements,sourceRuleComplete:false},r.source,'本条采用范围及待核条件');
 return {findings:[roles.finish({id:'source:wang:career:fire-bell',title:'讲义转录：火贪、铃贪同度与排除前提',status:r.status==='ready'?'ready':'held',source:r.source,text,refs:[...new Set(refs)],checks,condition:{applies:r.applies,anchor:r.anchor||null,branches:r.branches,reference:r.reference||null,passageScope,requirements:r.requirements,sourceRuleComplete:false},coverageKind:'topic-specific',qualification:r.boundary+' '+(passageScope.boundary||'')})],evidence:[...registry.values()]};
}
