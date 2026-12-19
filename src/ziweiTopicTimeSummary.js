import {analyzeZiweiLayers} from './ziweiDynamics.js';
import {reviewZiweiCurrentFlowFrame} from './ziweiCurrentFlowFrame.js';
// Generic narrative uses the same current-query and physical-origin reviews as
// layered readings. Fresh calculation validates, never fills a missing layer.
export function buildZiweiTopicTimeSummary(candidate,topicId,periods,query){
 const analysis=analyzeZiweiLayers(candidate,topicId,periods,query),frames=reviewZiweiCurrentFlowFrame(candidate,query?.date,query?.timeIndex,periods,{keys:['decadal','yearly'],requireYearly:false});
 const checked=key=>analysis.scopes.find(s=>s.key===key),year=checked('yearly');
 const relevant=year?.status==='ready'?year.rows.filter(r=>r.natalRelevant).map(({kind,star,palace,branch})=>({kind,star,palace,branch})):[];
 const layers=['decadal','yearly'].map(key=>{
  const name=key==='decadal'?'大限':'流年',frame=frames.layers[key],scope=checked(key),p=periods?.[key];
  if(frame?.status!=='ready')return {key,name,status:'held',frameStatus:'held',text:name+'资料待核：'+(!query?.date?'请先选择当前运限日期与时辰；本命资料仍可查看。':frame?.reason||'本层资料不足，请重新计算。')};
  if(frame.notStarted)return {key,name:'童限',status:'not-started',frameStatus:'ready',text:'当前为童限，尚未进入十年运限；这里只保留本命观察，不使用占位宫名或四化。'};
  const status=scope?.status==='ready'?'ready':'held',reason=scope?.reason||'本层四化资料不足。',ganzhi=p.heavenlyStem+p.earthlyBranch;
  if(key==='decadal'){const matches=candidate.chart.palaces.filter(t=>t?.index===p.index);if(matches.length!==1||!matches[0].name)return {key,name,status:'held',frameStatus:'held',text:'大限承载的本命宫位资料待核，不能确认命宫落点；请重新排盘。'};const landing=matches[0];return {key,name,status,frameStatus:'ready',text:`${ganzhi}大限，命宫落本命${landing.name}；`+(status==='ready'?'其四化与本命分别查看。':'本层四化资料待核：'+reason)};}
  return {key,name,status,frameStatus:'ready',text:ganzhi+'年，'+(status==='ready'?(relevant.length?relevant.map(t=>t.star+'化'+t.kind+'入'+t.palace).join('，'):'本层四化未落入所列主题宫位')+'。':'本层四化资料待核：'+reason)};
 });
 return {relevant,layers,status:layers.some(l=>l.status==='held')?'partial':'ready',reasoning:layers.every(l=>l.status==='ready')?'本命、大限和流年四化分别计算；同名星曜在不同层次的化曜分别呈现。':layers.map(l=>l.name+'：'+(l.status==='ready'?'当前层次可分别核对':l.status==='not-started'?'尚未进入十年运限':'本层资料待核，保留其他已核层次')).join('；')+'。',query:query?{date:query.date,timeIndex:query.timeIndex,effectiveDate:frames.effectiveDate}:null};
}
