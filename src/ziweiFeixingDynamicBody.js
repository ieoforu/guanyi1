import {buildFeixingGraph,FEIXING_SOURCES} from './ziweiFeixing.js';
import {validateFeixingReference} from './ziweiFeixingReference.js';
import {reviewFeixingYear,feixingYearFrameFact,FEIXING_YEAR_SOURCES} from './ziweiFeixingYear.js';
import {reviewFeixingDecade,feixingDecadeFrameFact,FEIXING_DECADE_SOURCES} from './ziweiFeixingDecade.js';
import {createZiweiRoleScope} from './ziweiEvidenceRoles.js';
export const FEIXING_DYNAMIC_BODY_SOURCE=Object.freeze({title:'梁氏网文转录 · P133动盘与本命取舍',url:'https://www.transtar-csft-liang.url.tw/hot_243371.html',locator:'正文2005-12-15 P133后半问答：我/他宫、动盘化吉、本命财兄田的忌方向及交友先坐生年禄的但书',identity:'网页转载2019-07-18；核有限条文条件，不采用例题经历、人员评价、财富结果或应期，也不把末尾未答问题当作规则。'});
export const FEIXING_SELF_PALACES=Object.freeze(['命宫','财帛','官禄','田宅','兄弟','疾厄']);
const collectionPairs=new Set(['财帛>田宅','财帛>兄弟','兄弟>田宅']),outflowPairs=new Set(['田宅>财帛','兄弟>财帛','田宅>兄弟']);
const boundary='动盘论事宫取其所踏本命宫干；本命来路、落点及我/他宫分类不因动盘改名而改变。财务方向条文仅在明确启用财务范围时核对，未登记的关系不补成吉凶；交友忌但书只核生年禄，不以命禄或其他宫干禄替代。这里列有限传统取舍与例外，不推出获利、损失、买卖、人员意图或具体年份月份，不评分。';
function classify(ref,e,finance){
 const targetGroup=FEIXING_SELF_PALACES.includes(e.to)?'self':'other',groupLabel=targetGroup==='self'?'本命我宫':'本命他宫',base={edgeId:e.id,targetGroup,groupLabel,natalFrom:e.from,natalTo:e.to,finance,status:'ready',ruleId:'position-only',relatedEdges:[],qualification:'同一物理飞化只保留一份身份；条文位置成立不证明现实事件。'};
 if(e.kind!=='忌')return {...base,ruleId:targetGroup==='self'?'positive-to-self':'positive-to-other',text:targetGroup==='self'?`本条${e.kind}落本命${e.to}，属于原文“用归吉于体”的落点条件；仍需全盘及论事条件，不能据此认定本题成功。`:`本条${e.kind}落本命${e.to}，归本命他宫；本项只保留落点分类，不把原文单个过手例推广为所有关系的固定结论。`};
 if(!finance)return {...base,ruleId:'ji-finance-not-enabled',text:'本次只核通用动盘位置；未启用财务条文，不把忌入我宫一律概括为负面，也不将财务取舍套到当前其他主题。'};
 const pair=e.from+'>'+e.to;
 if(collectionPairs.has(pair))return {...base,ruleId:'collection-direction',text:`本命${e.from}忌入${e.to}，对应P133的收藏方向例条；原文未将这一类忌落点一律作为不利。这里只核本命来路与落点，不由动态宫名直接推出置产、储蓄增加或获利。`};
 if(outflowPairs.has(pair))return {...base,ruleId:'outflow-direction',text:`本命${e.from}忌入${e.to}，对应P133的收藏流出方向例条；保留此传统限制，与其他依据继续核对，不推定实际退财、金额或发生时间。`};
 if(e.from==='交友'){
  if(ref.natal.status!=='ready')return {...base,status:'held',ruleId:'friend-birth-lu-held',birthLuStatus:'held',text:'本命交友的财务忌条文须先核是否坐生年禄；当前生年参考不足，例外待核，不采用一般性不利概括。'};
  const born=ref.natal.rows.find(e=>e.kind==='禄'),excepted=born.toBranchIndex===e.fromBranchIndex;
  return {...base,ruleId:excepted?'friend-birth-lu-exception':'friend-ji-finance',birthLuStatus:excepted?'present':'absent',relatedEdges:[born],text:excepted?'本命交友先坐生年禄，触发P133的财务忌但书；停用本条一般性不利概括。此但书本身不证明获利，也不抵消其他未核条件。':'本命交友来忌，按P133列作财务观察中的限制；已核未见交友先坐生年禄。动态宫名改变不改写此本命来路，不据此认定他人恶意、欺骗或实际财产损失。'};
 }
 return {...base,ruleId:'ji-direction-not-covered',text:`本命${e.from}忌入${e.to}，本项未登记这一对宫位的财务取舍；保留${groupLabel}分类，不能仅按“忌”或动态宫名补写结果。`};
}
export function reviewFeixingBodyEdge(graph,edgeId,{finance=false}={}){
 const held=reason=>({status:'held',reason,source:FEIXING_DYNAMIC_BODY_SOURCE,boundary});
 if(typeof finance!=='boolean')return held('请明确是否启用财务条文范围。');
 const ref=validateFeixingReference(graph);if(ref.status!=='ready')return held(ref.reason);
 const e=ref.edges.find(e=>e.id===edgeId);if(!e)return held('请选择当前本命图中的宫干四化关系。');
 return {...classify(ref,e,finance),edge:e,source:FEIXING_DYNAMIC_BODY_SOURCE,boundary};
}
export function reviewFeixingDynamicBody(candidate,date,timeIndex,periods,{layer='yearly',finance=false}={}){
 const source=FEIXING_DYNAMIC_BODY_SOURCE,held=reason=>({status:'held',reason,source,sources:[source],rows:[],boundary});
 if(!['yearly','decadal'].includes(layer)||typeof finance!=='boolean')return held('请选择流年或大限，并明确条文范围。');
 const graph=buildFeixingGraph(candidate),ref=validateFeixingReference(graph);if(ref.status!=='ready')return held(ref.reason);
 const frameResult=layer==='yearly'?reviewFeixingYear(candidate,date,timeIndex,periods):reviewFeixingDecade(candidate,date,timeIndex,periods);
 const sources=[source,...(frameResult.sources||[])].filter((s,i,all)=>all.findIndex(t=>t.url===s.url)===i),label=layer==='yearly'?'流年':'大限';
 if(frameResult.status!=='ready')return {...held(frameResult.reason),status:frameResult.status==='not-applicable'?'not-applicable':'held',sources,layer,label,frameResult};
 const rows=frameResult.rows.map(p=>({dynamicName:layer==='yearly'?p.yearName:p.decadeName,natal:p.natal,flights:p.flights.map(projected=>{
  const e=ref.edges.find(e=>e.id===projected.id);return {edge:e,dynamicFrom:layer==='yearly'?projected.yearFrom:projected.decadeFrom,dynamicTo:layer==='yearly'?projected.yearTo:projected.decadeTo,reading:classify(ref,e,finance)};
 })}));
 return {status:rows.some(p=>p.flights.some(f=>f.reading.status==='held'))?'partial':'ready',source,sources,layer,label,finance,rows,frameResult,selfPalaces:FEIXING_SELF_PALACES,reason:'先保留本命来路和落点，再分别核动态宫名、条文范围与例外。',boundary};
}
export function buildFeixingDynamicBodySynthesis(candidate,topic,periods,query){
 if(!query)return {findings:[],evidence:[]};
 const source=FEIXING_DYNAMIC_BODY_SOURCE,evidence=new Map(),findings=[],roles=createZiweiRoleScope(),finance=['money','home'].includes(topic?.id),selected=[...new Set(['命宫',...(topic?.palaces||[])])];
 const add=(id,text,fact,src,role)=>{if(!evidence.has(id))evidence.set(id,{id,text,fact,source:src,roles:[]});const e=evidence.get(id);if(!e.roles.includes(role))e.roles.push(role);roles.record(id,role);return id;},push=f=>findings.push(roles.finish(f));
 for(const layer of ['decadal','yearly']){
  let r;try{r=reviewFeixingDynamicBody(candidate,query.date,query.timeIndex,periods,{layer,finance});}catch(e){r={status:'held',reason:e.message};}
  const label=layer==='yearly'?'流年':'大限',id='source:feixing:timing:'+layer+'-body',base={id,title:label+'宫名与本命取舍、例外分别核对',source,coverageKind:finance?'topic-specific':'method-common',qualification:boundary+' 本次主题入口及收入与财务／房产与居住默认启用财务条文，是观易的阅读组织；不称作者完整主题选宫。'};
  if(r.status==='held'){push({...base,status:'held',text:r.reason,refs:[]});continue;}
  const f=r.frameResult,refs=[],scopeId='feixing:timing:decade-adopted-scope';
  if(layer==='decadal')refs.push(add(scopeId,`采用虚岁${f.scope.age}，首限${f.scope.firstAge}岁、第二限${f.scope.secondAge}岁起；${f.scope.directionText}。`,{scope:'feixing-decade-adopted-scope',...f.scope},FEIXING_DECADE_SOURCES[3],'本条大限原位取舍所用年龄前提'));
  if(r.status==='not-applicable'){push({...base,status:'not-started',source:FEIXING_DECADE_SOURCES[2],text:r.reason,refs,condition:{state:'before-second-limit',scope:f.scope}});continue;}
  const frameId=layer==='yearly'?'feixing:timing:year-frame':'feixing:timing:decade-frame',frameFact=layer==='yearly'?feixingYearFrameFact(f):feixingDecadeFrameFact(f),frameSource=layer==='yearly'?FEIXING_YEAR_SOURCES[0]:FEIXING_DECADE_SOURCES[0];
  refs.push(add(frameId,layer==='yearly'?`按${f.frame.yearGanzhi}地支独立排流年宫名。`:f.reason,frameFact,frameSource,'本条动盘宫名与本命原位的对应'));
  const rows=r.rows.filter(p=>selected.includes(p.dynamicName)),flights=rows.flatMap(p=>p.flights);
  const edgeRef=(e,role)=>add('feixing:'+e.id,`${e.from}${e.stem}干 → ${e.star}化${e.kind} → ${e.to}（${e.toBranch}）`,{scope:e.from==='生年'?'natal-year-reference':'natal-palace-reference',...e},FEIXING_SOURCES[0],role);
  for(const flight of flights){const e=flight.edge,c=flight.reading;refs.push(edgeRef(e,'动盘取舍所用的本命原始飞化'));for(const other of c.relatedEdges)refs.push(edgeRef(other,'本命交友是否先坐生年禄的实际参考'));
   refs.push(add('feixing:dynamic-body:'+layer+':'+e.id,c.text,{scope:'feixing-dynamic-body-condition',frameId,edgeId:e.id,dynamicFrom:flight.dynamicFrom,dynamicTo:flight.dynamicTo,natalFrom:e.from,natalTo:e.to,targetGroup:c.targetGroup,finance,ruleId:c.ruleId,status:c.status,birthLuStatus:c.birthLuStatus||null,relatedIds:c.relatedEdges.map(x=>x.id)},source,'P133本命取舍与例外条件；动态宫名不改写本命身份'));
  }
  push({...base,status:flights.some(x=>x.reading.status==='held')?'held':'ready',text:`本次${label}分别核${rows.map(p=>p.dynamicName).join('、')}的本命来路与落点。${finance?'财务范围列收藏方向、流出方向及交友生年禄但书；未登记关系仍保留未决。':'本题未启用财务条文，仅列通用动态位置和我/他宫分类。'}`,refs:[...new Set(refs)],condition:{layer,finance,selected,rows:flights.map(x=>({edgeId:x.edge.id,dynamicFrom:x.dynamicFrom,dynamicTo:x.dynamicTo,ruleId:x.reading.ruleId,status:x.reading.status,birthLuStatus:x.reading.birthLuStatus||null}))},checks:flights.map(x=>({id:x.edge.id,text:`${label}${x.dynamicFrom}／本命${x.edge.from} → ${x.edge.star}化${x.edge.kind} → 本命${x.edge.to}／${label}${x.dynamicTo}。${x.reading.text}`})),qualification:base.qualification+' '+f.boundary});
 }
 return {findings,evidence:[...evidence.values()]};
}
