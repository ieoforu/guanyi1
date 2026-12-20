import {periodEngine} from './ziweiEngine.js';
import {Lunar,Solar} from 'lunar-javascript';
import {parseZiweiWallTime} from './ziweiTime.js';
import {reviewZiweiPeriodBasis,ziweiNominalAge,firstZiweiQueryDate} from './ziweiPeriodBasis.js';
import {ZIWEI_BRANCHES,ZIWEI_PALACE_NAMES} from './ziweiBase.js';

const nameOf=n=>n==='仆役'?'交友':n;
const frame=p=>p&&JSON.stringify([p.name,p.index,p.heavenlyStem,p.earthlyBranch,p.palaceNames?.map(nameOf)]);
const lunarIdentity=d=>JSON.stringify([d?.lunarYear,d?.lunarMonth,d?.lunarDay,d?.isLeap]);
const boundary='各入口只打开所列公历日，并沿用当前查询时辰；临界公历年可能只有部分日期属于本大限。按当前软件的虚岁与换日口径核对，不表示整年已核、传统作者规则相同或事件发生。';

export function buildZiweiDecadeYearNavigation(candidate,date,timeIndex,periods,{includePeriods=false}={}){
 return decadeNavigation(candidate,date,timeIndex,periods,{includePeriods});
}

// Explicitly selecting a natal decade must work even when the current query
// is invalid or still in childhood. It needs one checked date, not a query
// from another decade and not a render-time scan of all twelve buttons.
export function resolveZiweiDecadeTarget(candidate,index,timeIndex=0){
 if(!Number.isInteger(index)||index<0||index>11||!Number.isInteger(timeIndex)||timeIndex<0||timeIndex>12)return {status:'held',entry:null,reason:'请选择有效的大限及查询时辰。',boundary};
 const r=decadeNavigation(candidate,null,timeIndex,null,{targetIndex:index,firstOnly:true});
 return r.status==='ready'?{status:'ready',entry:r.entries[0],decade:r.decade,boundary:r.boundary}:{status:'held',entry:null,reason:r.reason,boundary:r.boundary};
}

function decadeNavigation(candidate,date,timeIndex,periods,{targetIndex=null,firstOnly=false,includePeriods=false}={}){
 const held=reason=>({status:'held',reason,entries:[],boundary});
 try{
  const options=candidate?.options,config=options?.config;
  if(options?.type!=='solar'||!Number.isInteger(options.timeIndex)||options.timeIndex<0||options.timeIndex>12||!['男','女'].includes(options.gender)||typeof options.fixLeap!=='boolean'||!['zhongzhou','default'].includes(config?.algorithm)||!['normal','exact'].includes(config.yearDivide)||!['normal','exact'].includes(config.horoscopeDivide)||!['normal','birthday'].includes(config.ageDivide)||!['current','forward'].includes(config.dayDivide))return held('出生采用日期或排盘口径不足，先重新排盘。');
  parseZiweiWallTime(options.dateStr+'T12:00');
  const basis=targetIndex===null?reviewZiweiPeriodBasis(candidate,date,timeIndex,periods,{requireMonthly:false}):null;
  if(basis&&basis.status!=='ready')return held(basis.reason||'当前查询与虚岁不对应，先重新计算。');
  const engine=periodEngine(options),raw=engine.frame,ps=candidate?.chart?.palaces;
  if(!Array.isArray(ps)||ps.length!==12||new Set(ps.map(p=>p?.index)).size!==12||raw.palaces.some(p=>{const a=ps.find(a=>a?.index===p.index);return !a||a.name!==nameOf(p.name)||a.branch!==p.earthlyBranch||a.branchIndex!==ZIWEI_BRANCHES.indexOf(p.earthlyBranch)||a.heavenlyStem!==p.heavenlyStem||a.ganzhi!==p.heavenlyStem+p.earthlyBranch;})||candidate.chart.gender!==raw.gender||lunarIdentity(raw.rawDates.lunarDate)!==lunarIdentity(candidate.chart.rawDates?.lunarDate))return held('本命宫位或出生农历日期与当前采用设置不对应，先重新排盘。');
  const current=targetIndex===null?engine.periods(date,timeIndex):null;
  if(current&&(frame(current.decadal)!==frame(periods.decadal)||current.age.nominalAge!==basis.age.expected))return held('大限宫位或虚岁与当前候选、日期及时辰不对应，暂缓年份入口。');
  if(current?.decadal.name==='童限')return {status:'not-started',reason:'当前尚未进入大限。',entries:[],boundary};
  const palace=raw.palaces.find(p=>p.index===(targetIndex??current.decadal.index)),decade=palace?{index:palace.index,ageRange:palace.decadal?.range}:null,birth=raw.rawDates.lunarDate;
  if(current&&current.decadal.name!=='大限'||!decade||!Array.isArray(decade.ageRange)||decade.ageRange.length!==2||decade.ageRange.some(a=>!Number.isInteger(a))||decade.ageRange[1]-decade.ageRange[0]!==9)return held('当前大限年龄范围不足，先重新核对。');
  const expectedFrame=frame({name:'大限',index:decade.index,heavenlyStem:palace.decadal.heavenlyStem,earthlyBranch:palace.decadal.earthlyBranch,palaceNames:ZIWEI_PALACE_NAMES.map((_,i)=>ZIWEI_PALACE_NAMES[(decade.index-i+12)%12])});
  const [minAge,maxAge]=decade.ageRange,minLunarYear=birth.lunarYear+minAge-1,maxLunarYear=birth.lunarYear+maxAge-(config.ageDivide==='normal'?1:0);
  const late=timeIndex===12&&config.dayDivide==='forward',lower=[firstZiweiQueryDate(options,timeIndex),'1950-01-01',`${minLunarYear}-01-01`].sort().at(-1),upper=[late?'2099-12-30':'2099-12-31',`${maxLunarYear+1}-12-31`].sort()[0];
  if(lower>upper)return held('本大限与1950—2099可查询范围没有交集。');
  const cuts=new Set([lower]);
  const add=solar=>{const day=solar.next(late?-1:0).toYmd();if(day>=lower&&day<=upper)cuts.add(day);};
  for(let y=Math.max(1949,minLunarYear-1);y<=Math.min(2100,maxLunarYear+1);y++){
   // Only these month starts and the day after each birthday can change the
   // supported nominal-age comparison. Include ordinary and leap months;
   // the applicable anniversary depends on the birth month's leap flag.
   const months=config.ageDivide==='normal'?[1]:[...new Set([1,birth.lunarMonth,birth.lunarMonth%12+1])];
   for(const m of months)for(const sign of [1,-1])try{const l=Lunar.fromYmd(y,m*sign,1);if(l.getYear()===y&&l.getMonth()===m*sign)add(l.getSolar());}catch{}
   if(config.ageDivide==='birthday')for(const sign of [1,-1])try{const l=Lunar.fromYmd(y,birth.lunarMonth*sign,birth.lunarDay);if(l.getYear()===y&&l.getMonth()===birth.lunarMonth*sign&&l.getDay()===birth.lunarDay)add(l.getSolar().next(1));}catch{}
  }
  const entries=[],ready=()=>({status:'ready',entries,decade:{index:decade.index,ageRange:[...decade.ageRange]},boundary});
  for(let year=Number(lower.slice(0,4));year<=Number(upper.slice(0,4));year++){
   const first=[`${year}-01-01`,lower].sort().at(-1),last=[`${year}-12-31`,upper].sort()[0];
   cuts.add(first);
   const july=`${year}-07-01`,dates=[...new Set([...(july>=first&&july<=last?[july]:[]),...[...cuts].filter(d=>d>=first&&d<=last).sort()])];
   for(const target of dates){
    const effective=Solar.fromYmd(...target.split('-').map(Number)).next(late?1:0),q=effective.getLunar(),age=ziweiNominalAge(birth,{year:q.getYear(),month:Math.abs(q.getMonth()),day:q.getDay(),leap:q.getMonth()<0},config.ageDivide).expected;
    if(age<minAge||age>maxAge)continue;
    const actual=target===date?current:engine.periods(target,timeIndex);
    if(frame(actual.decadal)!==expectedFrame||actual.age.nominalAge!==age)return held('某个年份入口与实际大限定位不对应，先复核当前日期及口径。');
    entries.push({year,date:target,effectiveDate:effective.toYmd(),age,index:actual.decadal.index,usedJuly:target===july,...(includePeriods?{periods:actual}:{})});if(firstOnly)return ready();break;
   }
  }
  return entries.length?ready():held('当前范围内没有已核对的大限日期入口。');
 }catch(e){return held(e.message||'大限年份入口无法核对，请重新排盘。');}
}
