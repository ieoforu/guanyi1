import {ZIWEI_BRANCHES,ZIWEI_PALACE_NAMES} from './ziweiBase.js';
import {reviewFeixingYearFrame,packFeixingPalace} from './ziweiFeixingYear.js';
import {reviewZiweiCurrentFlowFrame} from './ziweiCurrentFlowFrame.js';
const mod=n=>(n%12+12)%12,nameOf=n=>n==='仆役'?'交友':n;
export const FEIXING_TIMING_SOURCES=Object.freeze([
 Object.freeze({id:'ZHANG-LIANG-P130-20051213',title:'梁氏网文转录 · 2005-12-13 P130',url:'https://www.transtar-csft-liang.url.tw/hot_239585.html',locator:'正文P130：本命寅宫宫名定位流年正月、顺时针排月；流月下一宫起初一',identity:'张世贤网站所载梁若瑜网文引述，页面转载日期2019-07-18；未核为印本原页，也不采用该例的婚姻或医疗断语。'}),
 Object.freeze({id:'ZHANG-TERMS-TIMING-2019',title:'张世贤 · 名词解释的天地人三盘',url:'https://www.transtar-csft-liang.url.tw/hot_117577.html',locator:'正文天地人三盘第5—7项：流月、流日、流时',identity:'张世贤网页教学；不是梁若瑜出版著作全文。流年地支与十二宫名在所选年界下独立排出，本命位置沿当前候选；未核定作者完整历法。'}),
]);

export function locateFeixingFlowPositions({tigerPalace,yearPalaceNames,month,day,timeIndex}={}){
 const names=Array.isArray(yearPalaceNames)?yearPalaceNames.map(nameOf):[],life=names.indexOf('命宫');
 if(!ZIWEI_PALACE_NAMES.includes(tigerPalace)||names.length!==12||names.some((n,i)=>n!==ZIWEI_PALACE_NAMES[mod(life-i)]))throw new Error('流年十二宫名或本命寅宫宫名不完整。');
 if(!Number.isInteger(month)||month<1||month>12||!Number.isInteger(day)||day<1||day>30||!Number.isInteger(timeIndex)||timeIndex<0||timeIndex>12)throw new Error('请提供普通农历月、日与有效查询时辰。');
 const firstMonth=mod(names.indexOf(tigerPalace)+2),monthly=mod(firstMonth+month-1),daily=mod(monthly+day),hourly=mod(daily+timeIndex%12);
 return {firstMonth,monthly,daily,hourly};
}

export function reviewFeixingTiming(candidate,date,timeIndex,periods){
 const sources=FEIXING_TIMING_SOURCES,held=reason=>({status:'held',reason,sources,rows:[]});
 const year=reviewFeixingYearFrame(candidate,date,timeIndex,periods);
 if(year.status!=='ready')return held(year.reason);
 const ps=year.palaces,basis=year.query,{month,day,leap}=basis,yearGanzhi=year.frame.yearGanzhi,tiger=ps.find(p=>p.branchIndex===2),firstIndex=year.frame.palaceNames.indexOf(tiger.name),pack=packFeixingPalace;
 const first=ps.find(p=>p.index===firstIndex),positions=leap?null:locateFeixingFlowPositions({tigerPalace:tiger.name,yearPalaceNames:year.frame.palaceNames,month,day,timeIndex});
 const scope={queryDate:date,effectiveDate:basis.effectiveDate,timeIndex,advanced:basis.advanced,lunarYear:basis.lunarYear,month,day,leap,tiger:pack(tiger),firstMonth:pack(first),yearGanzhi,yearIndex:year.frame.index,yearPalaceNames:[...year.frame.palaceNames],yearBoundary:basis.yearBoundary,yearReference:'independent-selected-boundary'};
 const currentFrame=reviewZiweiCurrentFlowFrame(candidate,date,timeIndex,periods);
 const rows=[['monthly','流月','普通农历月从本年正月起点顺行（月数减一）。'],['daily','流日','本节以流月顺行下一宫起初一，因此加农历日数；不采用同宫起初一。'],['hourly','流时','本节以流日所在宫起子时，按时支顺行；晚子是否进日已在采用日处理一次。']].map(([key,label,rule],i)=>{
  const software=periods?.[key],softwareValid=year.softwareFrameStatus==='ready'&&currentFrame.layers[key]?.status==='ready',softwareLanding=softwareValid?pack(ps.find(p=>p.index===software.index)):null;
  const softwareReason=softwareValid?'':year.softwareReason||currentFrame.layers[key]?.reason||'软件本层资料不足，先重新计算。';
  const referenceLanding=positions?pack(ps.find(p=>p.branchIndex===positions[key])):null;
  return {key,label,source:sources[i===2?1:0],rule,referenceLanding,softwareLanding,referenceStatus:leap?'held':'ready',softwareStatus:softwareValid?'ready':'held',softwareReason,comparisonStatus:!leap&&softwareValid?'ready':'held',agrees:!leap&&softwareValid?referenceLanding.branchIndex===softwareLanding.branchIndex:null,reason:leap?'该资料尚未核定查询闰月的采用方式；正月起点保留，月、日、时位置暂停，不套用软件闰月分半或普通月结果。':softwareReason};
 });
 return {status:'review',sources,scope,rows,basis,yearFrame:year,
  boundary:'本项在所选年界与换日下独立排年宫，再按指定资料定位月、日、时；本命安星仍沿当前候选，未核定作者完整历法、岁数、月干四化或事件契应。普通农历月按月名数序定位，查询闰月暂停。软件年盘与本层结果只作对照，不作为本节公式的输入，也不由位置推定事件或发生日期。'};
}
