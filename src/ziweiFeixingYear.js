import {Solar} from 'lunar-javascript';
import {ZIWEI_BRANCHES,ZIWEI_PALACE_NAMES} from './ziweiBase.js';
import {parseZiweiWallTime} from './ziweiTime.js';
import {reviewFeixingFrame} from './ziweiFeixingFrame.js';
import {reviewZiweiPeriodBasis} from './ziweiPeriodBasis.js';
import {buildFeixingGraph} from './ziweiFeixing.js';
import {validateFeixingReference} from './ziweiFeixingReference.js';
const mod=n=>(n%12+12)%12,stems='甲乙丙丁戊己庚辛壬癸',kinds=['禄','权','科','忌'],nameOf=n=>n==='仆役'?'交友':n;
export const FEIXING_YEAR_SOURCES=Object.freeze([
 Object.freeze({id:'LIANG-P113-20051204',title:'梁氏网文转录 · P113流年取本命宫干',url:'https://www.transtar-csft-liang.url.tw/hot_223981.html',locator:'正文2005-12-04 P113：97年踏子宫取壬干，不取戊年干；宫干由出生年定',identity:'张世贤网站所载梁氏网文引述，转载2019-07-18；不是出版原页校勘，不采用原例的成败或遭遇断语。'}),
 Object.freeze({id:'LIANG-P42-20051017',title:'梁氏网文转录 · P42流年踏酉宫',url:'https://www.transtar-csft-liang.url.tw/hot_165380.html',locator:'正文P42：乙酉年取所踏酉宫的宫干；辨明本命、大限的宫名',identity:'以原文给出的年度地支和宫干关系交叉核对，不把例题结果迁移到当前盘。'}),
 Object.freeze({id:'LIANG-P133-20051215',title:'梁氏网文转录 · P133动盘论事宫',url:'https://www.transtar-csft-liang.url.tw/hot_243371.html',locator:'正文P133：动盘论事宫与本命宫位分别定位，仍以本命盘之体为准',identity:'仅用于动盘宫名与本命原位的区分，未在此执行原例的吉凶、财富或婚姻判断。'}),
]);
export const packFeixingPalace=p=>({name:p.name,branch:p.branch,branchIndex:p.branchIndex,index:p.index,ganzhi:p.ganzhi,stem:p.heavenlyStem});
export const validFeixingLayerFrame=(p,label)=>p?.name===label&&Number.isInteger(p.index)&&p.index>=0&&p.index<12&&Array.isArray(p.palaceNames)&&p.palaceNames.length===12&&p.palaceNames.every((n,i)=>nameOf(n)===ZIWEI_PALACE_NAMES[mod(p.index-i)]);
export const feixingYearFrameFact=r=>({scope:'feixing-year-frame',query:r.query,yearGanzhi:r.frame.yearGanzhi,index:r.frame.index,palaceNames:r.frame.palaceNames,palaces:r.rows.map(p=>({yearName:p.yearName,natal:p.natal}))});

export function calculateFeixingYearFrame(yearGanzhi){
 const si=typeof yearGanzhi==='string'&&yearGanzhi.length===2?stems.indexOf(yearGanzhi[0]):-1,branchIndex=typeof yearGanzhi==='string'?ZIWEI_BRANCHES.indexOf(yearGanzhi[1]):-1;
 if(si<0||branchIndex<0||si%2!==branchIndex%2)throw new Error('流年干支无效，不能据此安年盘。');
 const index=mod(branchIndex-2);
 return {name:'流年',yearGanzhi,yearStem:yearGanzhi[0],branch:yearGanzhi[1],branchIndex,index,palaceNames:Array.from({length:12},(_,i)=>ZIWEI_PALACE_NAMES[mod(index-i)])};
}

// The annual frame is calculated from the adopted date and configured year
// boundary. No horoscope result supplies its index or palace-name ring.
export function reviewFeixingYearFrame(candidate,date,timeIndex,periods){
 const sources=FEIXING_YEAR_SOURCES,held=reason=>({status:'held',reason,sources,rows:[]});
 try{parseZiweiWallTime(date+'T12:00');parseZiweiWallTime(candidate?.options?.dateStr+'T12:00');}catch(e){return held(e.message);}
 const config=candidate?.options?.config;
 if(!Number.isInteger(timeIndex)||timeIndex<0||timeIndex>12||!['current','forward'].includes(config?.dayDivide)||!['normal','exact'].includes(config?.horoscopeDivide))return held('查询时辰、换日或流年年界资料不足。');
 if(date<candidate.options.dateStr)return held('查询日期早于当前候选的出生采用日期。');
 const advanced=timeIndex===12&&config.dayDivide==='forward',effectiveDate=Solar.fromYmd(...date.split('-').map(Number)).next(advanced?1:0).toYmd();
 try{parseZiweiWallTime(effectiveDate+'T12:00');}catch(e){return held(e.message);}
 const ps=candidate?.chart?.palaces;
 if(!Array.isArray(ps)||ps.length!==12||ps.some(p=>!p||!Number.isInteger(p.index)||p.index<0||p.index>11||p.branchIndex!==mod(p.index+2)||p.ganzhi!==p.heavenlyStem+p.branch)||new Set(ps.map(p=>p.index)).size!==12)return held('本命原位、宫干或寅起索引不对应。');
 const natalFrame=reviewFeixingFrame(ps.map(p=>({name:p.name,branch:p.branch,branchIndex:p.branchIndex,stem:p.heavenlyStem})),candidate.chart.rawDates?.chineseDate?.yearly?.[0]);
 if(natalFrame.status!=='ready'||natalFrame.year.status!=='ready')return held(natalFrame.reason||natalFrame.year.reason);
 const lunar=Solar.fromYmd(...effectiveDate.split('-').map(Number)).getLunar(),yearGanzhi=config.horoscopeDivide==='exact'?lunar.getYearInGanZhiByLiChun():lunar.getYearInGanZhi(),frame=calculateFeixingYearFrame(yearGanzhi);
 const rows=ps.slice().sort((a,b)=>a.index-b.index).map(p=>({yearName:frame.palaceNames[p.index],natal:packFeixingPalace(p)}));
 const softwareBasis=reviewZiweiPeriodBasis(candidate,date,timeIndex,periods,{requireMonthly:false}),software=periods?.yearly;
 const softwareReady=softwareBasis.status==='ready'&&validFeixingLayerFrame(software,'流年')&&software.index===frame.index&&software.heavenlyStem+software.earthlyBranch===yearGanzhi;
 const query={date,effectiveDate,timeIndex,advanced,month:Math.abs(lunar.getMonth()),day:lunar.getDay(),leap:lunar.getMonth()<0,lunarYear:lunar.getYear(),yearBoundary:config.horoscopeDivide==='exact'?'沿所选立春年界独立排年宫':'沿所选农历年界独立排年宫',dayNote:advanced?'本候选采用23点换日，晚子先推进一天；后续定位不再推进。':timeIndex===12?'本候选采用0点换日，晚子保留所选公历日。':'查询时辰未触发晚子时进日。'};
 return {status:'ready',sources,frame,rows,query,palaces:ps,softwareFrameStatus:softwareReady?'ready':'held',softwareReason:softwareReady?'':softwareBasis.reason||(softwareBasis.status==='different'?'软件查询虚岁与当前采用日的核对不符，年度对照待核；独立年宫保留。':'软件流年干支、宫序或命宫索引与独立年宫不对应，对照待核。'),softwareBasis,
  boundary:'流年命宫据所选年界所得年度地支定位，十二宫名另按逆序独立排出；本命宫位及宫干仍沿当前候选。年界与换日沿用户设置，未核定为该资料作者完整历法，也未独立核定作者大限起运、岁数及事件契应。'};
}

export function reviewFeixingYear(candidate,date,timeIndex,periods){
 const base=reviewFeixingYearFrame(candidate,date,timeIndex,periods);if(base.status!=='ready')return base;
 const graph=buildFeixingGraph(candidate),ref=validateFeixingReference(graph);
 if(ref.status!=='ready')return {status:'held',reason:ref.reason,sources:FEIXING_YEAR_SOURCES,rows:[]};
 const rows=base.rows.map(p=>({...p,flights:ref.edges.filter(e=>e.fromBranchIndex===p.natal.branchIndex).map(e=>({...e,yearFrom:p.yearName,yearTo:base.frame.palaceNames[mod(e.toBranchIndex-2)]}))}));
 const life=rows.find(p=>p.yearName==='命宫'),software=periods?.yearly,expected=candidate.options.config.mutagens?.[base.frame.yearStem];
 const starsReady=base.softwareFrameStatus==='ready'&&Array.isArray(expected)&&expected.length===4&&Array.isArray(software?.mutagen)&&software.mutagen.length===4&&software.mutagen.every((s,i)=>s===expected[i])&&new Set(software.mutagen).size===4;
 const all=base.palaces.flatMap(p=>[...p.majorStars,...p.supportStars].map(s=>({star:s.name,p}))),softwareRows=starsReady?software.mutagen.map((star,i)=>{const hits=all.filter(s=>s.star===star);return hits.length===1?{kind:kinds[i],star,natal:packFeixingPalace(hits[0].p),yearPalace:base.frame.palaceNames[hits[0].p.index]}:null;}):[];
 const complete=softwareRows.length===4&&softwareRows.every(Boolean);
 return {...base,rows,life,softwareComparison:{status:complete?'ready':'held',reason:complete?'':base.softwareReason||'软件年度四化表、星曜或承化原位不足，对照待核。',yearStem:base.frame.yearStem,palaceStem:life.natal.stem,rows:complete?softwareRows:[],sameStars:complete?life.flights.every((e,i)=>e.star===softwareRows[i].star):null},graphBasis:graph.basis,
  boundary:base.boundary+' 年盘论事宫飞化使用其所踏本命宫的宫干及网页十干表；软件年度四化按其年干与所选表另列。相同星曜不表示两种规则相同，不叠加吉凶或概率，也不由此推出年度事件。'};
}
