import {Solar,LunarYear} from 'lunar-javascript';
import {ZIWEI_BRANCHES} from './ziweiBase.js';
import {WANG_BOOK_CATALOGUE} from './data/ziweiResearch.js';
import {reviewZiweiPeriodBasis} from './ziweiPeriodBasis.js';
import {luMonthGanzhi as monthGanzhi,luHourGanzhi as hourGanzhi,LU_FLOW_STEMS_SOURCE} from './ziweiLuFlowStems.js';
import {reviewZiweiCurrentFlowFrame} from './ziweiCurrentFlowFrame.js';
const mod=n=>(n%12+12)%12;
export const WANG_TIMING_SOURCE={title:'《安星法及推断实例》指定网络重排本',url:'https://vr-d.com/pdf-file/紫微斗数/安星法及推断实例_王亭之.pdf',sha256:'a9a559b395f2074acdadf141ed451329708b898a0b7f0b287259ef0cdcc5ea8d',pages:[81,82,83,84,85,86,87],catalogue:WANG_BOOK_CATALOGUE,identity:'文件标注王亭之著；网络重排本与印本的版次对应未核。以下只复现已核页中的有限计算。'};
export const WANG_FLOW_CHANG=Object.freeze(['巳','午','申','酉','申','酉','亥','子','寅','卯']);
export const WANG_FLOW_QU=Object.freeze(['酉','申','午','巳','午','巳','卯','寅','子','亥']);
const stems=['甲','乙','丙','丁','戊','己','庚','辛','壬','癸'];
export function reviewWangTiming(candidate,date,timeIndex,periods){
 const held=reason=>({status:'held',reason,rows:[],flowRows:[],source:WANG_TIMING_SOURCE});
 const basis=reviewZiweiPeriodBasis(candidate,date,timeIndex,periods);
 if(basis.status!=='ready')return held(basis.reason||'当前查询虚岁与独立核算不同，先核对日期及年龄。');
 const birth=candidate.chart.rawDates.lunarDate;
 if(birth.isLeap)return held('出生于闰月时，本节未单独核定斗君采用月份，暂不补猜。');
 if(!Number.isInteger(candidate.options.timeIndex)||candidate.options.timeIndex<0||candidate.options.timeIndex>12)return held('出生时辰索引无效，暂缓斗君定位。');
 const queryDate=basis.effectiveDate;
 const lunar=Solar.fromYmd(...queryDate.split('-').map(Number)).getLunar();
 const dayGanzhi=lunar.getDayInGanZhi(),timeGanzhi=hourGanzhi(dayGanzhi[0],timeIndex);
 const expectedYear=candidate.options.config.horoscopeDivide==='exact'?lunar.getYearInGanZhiByLiChun():lunar.getYearInGanZhi();
 if(periods.yearly.name!=='流年'||periods.yearly.heavenlyStem+periods.yearly.earthlyBranch!==expectedYear||periods.yearly.index!==mod(ZIWEI_BRANCHES.indexOf(expectedYear[1])-2))return held('流年干支、命宫索引与当前所选年界不对应，先重新计算运限。');
 const yearBranch=ZIWEI_BRANCHES.indexOf(periods.yearly.earthlyBranch);
 const birthHour=candidate.options.timeIndex%12;
 const doujun=mod(yearBranch-(birth.lunarMonth-1)+birthHour);
 const month=Math.abs(lunar.getMonth()),leap=lunar.getMonth()<0,day=lunar.getDay(),leapMonth=LunarYear.fromYear(lunar.getYear()).getLeapMonth();
 const monthly=mod(doujun+month-1+(leap&&day>15?1:0));
 const scope={yearBranch:periods.yearly.earthlyBranch,birthMonth:birth.lunarMonth,birthHour,doujun:ZIWEI_BRANCHES[doujun],effectiveDate:queryDate,lunar:`${lunar.getYear()}年${leap?'闰':''}${month}月${day}日`,month,day,leap,leapMonth,
  yearBoundary:candidate.options.config.horoscopeDivide==='exact'?'沿用当前软件立春年界':'沿用当前软件农历年界',dayGanzhi,timeGanzhi,advanced:basis.advanced};
 const currentFrame=reviewZiweiCurrentFlowFrame(candidate,date,timeIndex,periods);
 const row=(key,label,index,rule)=>{
  const p=periods[key],softwareValid=currentFrame.layers[key]?.status==='ready';
  const softwareBranch=softwareValid?ZIWEI_BRANCHES[(p.index+2)%12]:null;
  return {key,label,branch:ZIWEI_BRANCHES[index],referenceStatus:'ready',softwareBranch,softwareStatus:softwareValid?'ready':'held',softwareReason:currentFrame.layers[key]?.reason||'',status:softwareValid?'ready':'held',agrees:softwareValid?ZIWEI_BRANCHES[index]===softwareBranch:null,rule};
 };
 const rows=[row('monthly','流月命宫',monthly,'当年斗君起正月，逐月顺行；闰月前后半分别采用本月与下一月。')];
 // The reproduced leap-day accumulation passage needs another independent
 // collation after the actual leap month begins. The ordinary namesake month
 // precedes it and still uses the explicitly stated ordinary-day formula.
 const dayHeld=leapMonth>0&&(leap||month>leapMonth);
 const calendarNote=!leapMonth?'':leap?`本日处于闰${month}月，本节流日累计和闰月月干衔接仍待核。`:dayHeld?`本日处于普通${month}月，月干按本月月数另算；流日宫位涉及已经经过的闰${leapMonth}月累计，仍待核。`:`本日处于普通${month}月，尚未进入闰${leapMonth}月，流日宫位按普通月起初一核对。`;
 const hourPositionReason='流时命宫起点待核：指定重排本第87页的“流日子宫”与陆著王注第79页区分的两种起法须分别校对；本节不把流日命宫起子时的计算候选称为已核王氏流时公式。';
 if(!dayHeld){
  const daily=mod(monthly+day-1),hourly=mod(daily+timeIndex%12);
  rows.push(row('daily','流日命宫',daily,'流月命宫起初一，按日顺数。'));
  rows.push({...row('hourly','流时命宫',hourly,'暂列两种起法的计算候选，天干核对不解除流时命宫选法待核。'),referenceStatus:'held',status:'held',agrees:null,reason:hourPositionReason,
   alternatives:[{id:'day-life-start',branch:ZIWEI_BRANCHES[hourly],text:'从流日命宫起子时顺数'},{id:'fixed-hour-branch',branch:ZIWEI_BRANCHES[timeIndex%12],text:'子时看子宫，按时支对应地支宫'}],
   sources:[{...WANG_TIMING_SOURCE,pages:[87]},{...LU_FLOW_STEMS_SOURCE,reviewedPages:[79]}]});
 }
 const flowRows=['decadal','yearly','monthly','daily','hourly'].flatMap(key=>{
  const p=periods[key],scopeName={decadal:'大限',yearly:'流年',monthly:'流月',daily:'流日',hourly:'流时'}[key];
  if(key==='decadal'&&(p?.name==='童限'||p?.index===-1))return [];
  const independent=['monthly','daily','hourly'].includes(key),softwareStem=p?.heavenlyStem||null,softwareFrameValid=stems.includes(softwareStem)&&p?.name===scopeName&&(!independent||currentFrame.layers[key]?.status==='ready');
  // Page 86 derives the month stem from the adopted year stem and ordinary
  // lunar month. A software solar-term month is a comparator, not this input.
  const monthlyHeld=key==='monthly'&&leap,referenceGanzhi=key==='monthly'&&!monthlyHeld?monthGanzhi(expectedYear[0],month):key==='daily'?dayGanzhi:key==='hourly'?timeGanzhi:null;
  const referenceStem=independent?referenceGanzhi?.[0]||null:softwareFrameValid?softwareStem:null,stemIndex=stems.indexOf(referenceStem);
  const stemRule=key==='monthly'?'指定文件第86页：沿已采用流年干，以五虎遁起普通农历正月，再按月数顺排。':key==='daily'?`指定文件第86页要求用当日干支；本节以采用日${queryDate}，由 lunar-javascript 1.7.8 独立计算日干支${dayGanzhi}。`:key==='hourly'?`陆著王注指定扫描第79—80页五鼠遁：以采用日${queryDate}的${dayGanzhi}日干起子时，顺数所选时支得${timeGanzhi}；晚子进日已在采用日处理，不重复推进。`:'本层天干借用当前软件配置，只以文献昌曲表查位置，未独立核定本层全部起干规则。';
  const stemSource=key==='monthly'||key==='daily'?{...WANG_TIMING_SOURCE,pages:[86]}:key==='hourly'?{...LU_FLOW_STEMS_SOURCE,reviewedPages:[79,80]}:null;
  const reason=monthlyHeld?'查询采用日正处实际闰月；第86页月干在闰月前后半的衔接尚待独立校勘，不以软件月干补齐。':stemIndex<0?'本层采用天干仍待核。':!softwareFrameValid?'软件本层名称、干支或宫序与当前查询不对应；独立计算的天干与查表位置保留，对照待核。':'';
  return [['昌',WANG_FLOW_CHANG[stemIndex]],['曲',WANG_FLOW_QU[stemIndex]]].map(([star,branch])=>{
   const validStars=Array.isArray(p?.stars)&&p.stars.length===12&&p.stars.every(s=>Array.isArray(s)&&s.every(t=>typeof t?.name==='string'));
   const hits=validStars?p.stars.flatMap((stars,index)=>stars.filter(s=>s.name.endsWith(star)).map(s=>({name:s.name,branch:ZIWEI_BRANCHES[(index+2)%12]}))):[];
   const comparable=stemIndex>=0&&softwareFrameValid&&hits.length===1;
   return {scope:scopeName,stem:referenceStem||'待核',softwareStem,referenceGanzhi,stemRule,stemSource,reason,referenceStatus:stemIndex>=0?'ready':'held',star,branch:branch||null,softwareBranch:softwareFrameValid&&hits.length===1?hits[0].branch:null,status:comparable?'ready':'held',agrees:comparable?hits[0].branch===branch:null};
  });
 });
 return {status:'review',scope,rows,flowRows,dayHeld,calendarNote,source:WANG_TIMING_SOURCE,
  reason:dayHeld?'查询采用日已进入实际闰月或其后的月份。原文关于闰月流日累计日数尚待独立校勘，当前不输出本节流日、流时命宫位置；另列的干支及昌曲查表不解除这项待核。':hourPositionReason,
  boundary:'这是指定资料的有限公式与软件结果对照，不修改盘面。月干依指定重排本第86页，日干支由现有日历引擎计算，时干另据陆著王注五鼠遁；流昌曲位置仍查第81—82页表。各项出处及借用条件分别保留，不能据此认定两书完整流日流时规则已统一。年界与出生资料沿用当前候选，不能把一致视为整套中州推断已核定。'};
}
