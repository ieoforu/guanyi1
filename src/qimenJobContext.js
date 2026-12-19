// Research layer, not yet adopted by the event forecast engine.
// SQ-2011 p.190 assigns roles; p.192 uses the year stem for school in
// a graduation case. That contextual assignment is not universal.
import {natalPositionStem} from './qimenNatal.js';
import {compareQimenElements} from './qimenStates.js';
export function analyzeJobContext(chart){
 const cells=Object.values(chart.cells).filter(c=>c.number!==5);
 const ref=pages=>({sourceId:'SQ-2011',printedPages:pages,pdfPages:pages.map(p=>p+18)});
 const roles=[];
 function locate(id,label,kind,symbol,predicate,extra={}){
  const found=cells.filter(predicate);
  if(found.length!==1)throw new Error('求职背景角色位置不唯一：'+id);
  const c=found[0];
  roles.push({id,label,kind,symbol,palace:c.number,palaceName:c.name,element:c.element,source:ref([190]),...extra});
 }
 function stem(id,label,gz){
  const positionStem=natalPositionStem(gz);
  if(!positionStem)throw new Error('求职背景角色缺少干支：'+id);
  locate(id,label,'stem',gz[0],c=>c.heaven===positionStem||c.heavenExtra===positionStem,
   {identityGz:gz,realStem:gz[0],positionStem,
    positionBasis:gz[0]==='甲'?'以该角色干支自身所遁仪作研究定位，采用仍待核':'可见天盘干',
    identityAdoption:gz[0]==='甲'?'pending':'visible-stem'});
  const role=roles.at(-1),c=chart.cells[role.palace];
  role.hosted=c.heaven!==positionStem;
  role.factKey=`${role.palace}/heaven/${role.hosted?'hosted':'main'}/${positionStem}`;
 }
 stem('self','求职本人',chart.dayGz);
 locate('work','文职工作及单位','door','开',c=>c.door==='开');
 stem('superior','上级领导观察点',chart.yearGz);
 locate('direct-superior','顶头上司观察点','chief-star',chart.chief.star,c=>c.number===chart.chief.starTarget);
 stem('colleagues','同事观察点',chart.monthGz);
 stem('subordinates','下级或职工群体观察点',chart.hourGz);
 const shared=new Map();
 for(const r of roles.filter(r=>r.factKey)){
  if(!shared.has(r.factKey))shared.set(r.factKey,[]);
  shared.get(r.factKey).push(r.id);
 }
 const relationFacts=new Map();
 const relations=roles.flatMap(from=>roles.filter(to=>to.id!==from.id).map(to=>{
  const kind=from.palace===to.palace?'same-palace':compareQimenElements(from.element,to.element);
  const verb={'same-palace':'同宫','same-element':'比和',generates:'生', 'generated-by':'受生于',controls:'克','controlled-by':'受克于'}[kind];
  const factKey=[from.palace,to.palace].sort((a,b)=>a-b).join('/');
  if(!relationFacts.has(factKey))relationFacts.set(factKey,{factKey,palaces:[...new Set([from.palace,to.palace])].sort((a,b)=>a-b),rolePairs:[]});
  relationFacts.get(factKey).rolePairs.push({from:from.id,to:to.id});
  return {from:from.id,to:to.id,kind,factKey,text:`${from.label}所在${from.palaceName}宫${verb}${to.label}所在${to.palaceName}宫`,
   identityPending:from.identityAdoption==='pending'||to.identityAdoption==='pending',
   interpretationAdopted:false,source:ref([146]),
   boundary:'此为宫位五行关系，不是人物行为；相生不能直接确认帮助，相克不能直接确认阻挠。'};
 }));
 const promotionRelations=['superior','direct-superior','work'].map(from=>relations.find(r=>r.from===from&&r.to==='self'));
 const sourceApplications=[
  {id:'job-acquisition',scope:'本人文职求职总体结果',source:ref([190]),
   roleIds:['self','work'],adoptedAsForecast:false,
   meaning:'正文分别列自身条件与工作宫相生、本人克工作宫经努力、自身不利并受工作宫冲克三条路径；新增背景角色不自动补足这些前提。'},
  {id:'promotion-support',scope:'晋升职务或职称',source:ref([190]),
   roleIds:['self','superior','direct-superior','work'],adoptedAsForecast:false,
   checks:promotionRelations.map(r=>({from:r.from,to:r.to,factKey:r.factKey,kind:r.kind,
    met:r.identityPending?null:r.kind==='generates'})),
   ownCondition:null,combinedConclusion:null,
   meaning:'本段除年干、值符、开门相生外，还要求自身条件好；不能仅核三项关系就断晋升，更不能直接代答获得新工作。'},
  {id:'personnel-constraints',scope:'降调及人事制约段落',source:ref([190]),
   roleIds:['self','superior','direct-superior','colleagues','subordinates'],adoptedAsForecast:false,
   meaning:'本段的人物态度及行为象意不能当作现实事实；向一般求职扩展的适用前提尚未核定，不因同页出现就用于录用结论。'},
  {id:'school-allocation',scope:'毕业分配原例',source:ref([191,192]),
   roleIds:['self','superior','work'],adoptedAsForecast:false,
   meaning:'年干在该例另取学校，并结合坐位和多层条件；这是实例中的解释路径，尚不是适用于全部毕业生的完整算法。'}
 ];
 return {version:'GY-QM-JOB-CONTEXT-0.3',status:'research-only',roles,relations,sourceApplications,
  relationFacts:[...relationFacts.values()],
  sharedFacts:[...shared].filter(([,ids])=>ids.length>1).map(([factKey,roleIds])=>({factKey,roleIds,
   meaning:'位置事实共用，但角色含义不同；不能改成同一个人，也不能增加独立支持票数。'})),
  contextualCandidates:[{id:'school',basedOn:'superior',source:ref([192]),adopted:false,
   prerequisite:'原例为毕业分配，年干另作学校观察；一般求职不得自动套用。'}],
  boundary:'只登记传统取用及位置，不证明现实中存在这些人员，不推断其态度、动机或录用决定；尚未加入成败预测和应期判断。'};
}
