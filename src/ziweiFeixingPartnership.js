import {buildFeixingGraph,FEIXING_SOURCES} from './ziweiFeixing.js';
import {validateFeixingReference} from './ziweiFeixingReference.js';
import {createZiweiRoleScope} from './ziweiEvidenceRoles.js';
const identity='张世贤网站的梁氏飞星课件，网页标注2019-07-18；不是梁若瑜出版著作的逐页校勘。只核正文，不采用页头混入的其他课件摘要。';
export const FEIXING_PARTNERSHIP_SOURCES=Object.freeze({
 scope:Object.freeze({title:'张世贤 · 生年忌坐十二宫：合伙范围',url:'https://www.transtar-csft-liang.url.tw/hot_132706-cn.html',locator:'正文第三堂第四单元，子女宫坐生年忌段：少数人共同经营的范围、子女与交友的角色；开头单象并非综合的限制',identity}),
 power:Object.freeze({title:'张世贤 · 子女化权：合伙附加条件',url:'https://www.transtar-csft-liang.url.tw/hot_171780.html',locator:'正文第15堂第二单元，生年权坐子女第6/8项及子女权入命第1/3/5项；不采用其他落宫的结果断语',identity}),
});
const boundary='这里只核本命网页表的生年与子女宫干原位及有限条文前提。少数人共同经营、独立经营与上市证券投资分别处理；没有据单人命盘判断合伙人的能力、诚信或内心，也不推出开业、盈利、损失、退出或发生日期。子女宫的合伙阅读不迁移为亲子或健康断语；不评分。';
const definitions=[
 {id:'birth-power-child',title:'生年权是否坐子女',from:'生年',kind:'权',target:'子女',source:'power'},
 {id:'child-power-life',title:'子女宫干权是否入命',from:'子女',kind:'权',target:'命宫',source:'power'},
 {id:'birth-ji-child',title:'生年忌是否坐子女',from:'生年',kind:'忌',target:'子女',source:'scope'},
];
export function reviewFeixingPartnership(graph,{scope='unknown'}={}){
 const held=reason=>({status:'held',reason,rows:[],scope,sources:FEIXING_PARTNERSHIP_SOURCES,boundary});
 if(!['unknown','small-team','independent','securities'].includes(scope))return held('请明确本节经营范围。');
 const ref=validateFeixingReference(graph);if(ref.status!=='ready')return held(ref.reason);
 const scopeStatus=scope==='small-team'?'specified':scope==='unknown'?'held':'not-applicable';
 const rows=definitions.map(d=>{
  const source=FEIXING_PARTNERSHIP_SOURCES[d.source],base={id:d.id,title:d.title,target:d.target,source};
  if(d.from==='生年'&&ref.natal.status!=='ready')return {...base,positionStatus:'held',matched:null,edge:null,interpretation:'reference-held',text:ref.natal.reason||'生年参考不足，不能将缺资料写成未见位置。',requirements:[]};
  const edge=(d.from==='生年'?ref.natal.rows:ref.edges).find(e=>e.from===d.from&&e.kind===d.kind),matched=edge.to===d.target;
  const requirements=d.source==='power'&&matched?[{id:'lu-strength',status:'held',text:'原文还要求相关禄串连具备足够条件；本节未核定其完整强度及取舍算法，不以禄的数量、到达或一条运输代替。'},...(d.id==='child-power-life'?[{id:'ji-countercondition',status:'held',text:'原文另列忌串连造成相反解释的情况，须与禄的前提一并核对；本节不以单条忌或数量判定。'}]:[])]:[];
  const interpretation=!matched?'position-not-formed':scopeStatus==='not-applicable'?'outside-scope':scopeStatus==='held'?'scope-held':requirements.length?'conditions-held':'limited-caution';
  const text=!matched?'未形成本条指定原位，只说明这一项位置不符合，不能反推合伙有利或不利。':d.source==='power'?'本条位置成立，课件的合伙正面说法另有串连前提；这些前提尚未核齐，不采用成事结论。':'本条位置成立，课件列为合伙限制的一面；仍须明确经营范围及全盘条件，不能据此认定会破财或不宜合作。';
  return {...base,positionStatus:'ready',matched,edge,interpretation,text,requirements};
 });
 return {status:rows.some(r=>r.positionStatus==='held')?'partial':'ready',scope,scopeStatus,rows,sources:FEIXING_PARTNERSHIP_SOURCES,
  reason:scopeStatus==='held'?'请先确认这里是否指少数人共同经营，不能由“创业与合伙”主题名称代替确认。':scopeStatus==='not-applicable'?'本节合伙条文不直接套用于当前选择的经营范围。':'已明确少数人共同经营；仍分别核位置、附加前提与传统解释边界。',boundary};
}
export function buildZiweiBusinessSynthesis(candidate){
 const graph=buildFeixingGraph(candidate),r=reviewFeixingPartnership(graph),evidence=new Map(),findings=[],roleScope=createZiweiRoleScope(),push=f=>findings.push(roleScope.finish(f));
 const add=(id,text,fact,source,role)=>{if(!evidence.has(id))evidence.set(id,{id,text,fact,source,roles:[]});const e=evidence.get(id);if(!e.roles.includes(role))e.roles.push(role);roleScope.record(id,role);return id;};
 const scopeSource=FEIXING_PARTNERSHIP_SOURCES.scope,scopeRef=()=>add('feixing:business:scope','课件将少数人共同经营的合伙，与上市证券投资分开；子女作合伙入口，交友作股东入口。',{scope:'feixing-partnership-scope',applicable:'small-team',excluded:['independent','securities'],roles:{partnership:'子女',shareholder:'交友'}},scopeSource,'本题合伙条文的适用范围，尚未经用户确认');
 if(r.status==='held'){push({id:'source:business:scope',title:'合伙范围与原位先核对',status:'held',source:scopeSource,text:r.reason,refs:[],coverageKind:'topic-specific',qualification:boundary});return {findings,evidence:[]};}
 for(const row of r.rows){
  const refs=[scopeRef()];
  if(row.edge){const e=row.edge;refs.push(add('feixing:'+e.id,`${e.from}${e.stem}干 → ${e.star}化${e.kind} → ${e.to}（${e.toBranch}）`,{scope:e.from==='生年'?'natal-year-reference':'natal-palace-reference',...e},FEIXING_SOURCES[0],'本条按网页表另算的原始飞化'));
   refs.push(add('feixing:business:position:'+row.id,row.text,{scope:'feixing-partnership-position',ruleId:row.id,edgeId:e.id,matched:row.matched,target:row.target,requirements:row.requirements},row.source,'本条原位及尚待核定的附加条件'));
  }
  push({id:'source:business:'+row.id,title:row.title+'：位置与前提分开',status:row.positionStatus==='ready'?'ready':'held',source:row.source,text:(row.edge?`${row.edge.star}化${row.edge.kind}由${row.edge.from}联系${row.edge.to}。`:'')+row.text,refs,coverageKind:'topic-specific',condition:{ruleId:row.id,positionStatus:row.positionStatus,matched:row.matched,interpretation:row.interpretation,requirements:row.requirements},checks:row.requirements.map(x=>({id:x.id,text:x.text})),qualification:boundary+' 本项只报告原位能否核对；经营范围、原文串连前提及具体事件判断未由“位置可核对”解除。'});
 }
 push({id:'source:business:scope',title:'经营范围与综合前提仍待确认',status:'held',source:scopeSource,text:r.reason,refs:[scopeRef()],condition:{scope:'unknown',rows:r.rows.map(x=>({id:x.id,positionStatus:x.positionStatus,matched:x.matched,requirements:x.requirements}))},coverageKind:'topic-specific',qualification:boundary});
 return {findings,evidence:[...evidence.values()],basis:graph.basis};
}
