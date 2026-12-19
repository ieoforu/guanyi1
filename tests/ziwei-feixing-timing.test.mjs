import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {Solar} from 'lunar-javascript';
import {ZIWEI_PALACE_NAMES} from '../src/ziweiBase.js';
import {buildProfessionalChart,professionalPeriods,buildTopicReading,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {locateFeixingFlowPositions,reviewFeixingTiming} from '../src/ziweiFeixingTiming.js';
import {buildFeixingTimingSynthesis,compareFeixingMonthReadings} from '../src/ziweiFeixingTimingSynthesis.js';
import {buildWangTimingSynthesis} from '../src/ziweiWangTimingSynthesis.js';
import {reviewZiweiPeriodBasis} from '../src/ziweiPeriodBasis.js';
import {analyzeZiweiLayers,compareZiweiCandidates} from '../src/ziweiDynamics.js';
import {buildZiweiJointCalendar} from '../src/ziweiJointCalendar.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {compareZiweiSynthesis} from '../src/ziweiSynthesisSensitivity.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
const mod=n=>(n%12+12)%12,ring=index=>Array.from({length:12},(_,i)=>ZIWEI_PALACE_NAMES[mod(index-i)]);
const input={date:'1990-06-15',time:'14:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},c=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
const examine=(a,date='2026-11-29',timeIndex=0)=>reviewFeixingTiming(a,date,timeIndex,professionalPeriods(a,date,timeIndex));

test('P130的寅宫事业例仅按已给宫名结构复核：三年正月依次丑寅卯，逐月顺排',()=>{
 // Structural vectors only: no claimed reconstruction of the original person.
 for(const [yearIndex,branch] of [[7,1],[8,2],[9,3]]){
  const r=locateFeixingFlowPositions({tigerPalace:'官禄',yearPalaceNames:ring(yearIndex),month:1,day:1,timeIndex:0});assert.equal(r.firstMonth,branch);assert.equal(r.monthly,branch);assert.equal(r.daily,mod(branch+1));assert.equal(r.hourly,r.daily);
  const seen=[];for(let month=1;month<=12;month++)seen.push(locateFeixingFlowPositions({tigerPalace:'官禄',yearPalaceNames:ring(yearIndex),month,day:1,timeIndex:0}).monthly);assert.deepEqual(seen,Array.from({length:12},(_,i)=>mod(branch+i)));
 }
});

test('流日下一宫起初一，月底跨支与十二时支独立核对，不借软件或王氏同宫起日',()=>{
 const base={tigerPalace:'官禄',yearPalaceNames:ring(7),month:12};
 for(const day of [1,15,29,30])for(let timeIndex=0;timeIndex<=12;timeIndex++){const r=locateFeixingFlowPositions({...base,day,timeIndex});assert.equal(r.monthly,0);assert.equal(r.daily,day%12);assert.equal(r.hourly,mod(day+timeIndex%12));}
 const a=c(),r=examine(a),monthly=r.rows[0].referenceLanding.branchIndex,daily=r.rows[1].referenceLanding.branchIndex;assert.equal(daily,mod(monthly+r.scope.day));
});

test('当前本命寅宫经独立流年同名宫起正月，日期、原位及两份出处均可追溯',()=>{
 const a=c(),before=JSON.stringify(a),date='2026-11-29',h=professionalPeriods(a,date),r=reviewFeixingTiming(a,date,0,h);assert.equal(r.status,'review');assert.ok(r.rows.every(x=>x.referenceStatus==='ready'&&x.comparisonStatus==='ready'));assert.equal(r.scope.tiger.branch,'寅');assert.equal(h.yearly.palaceNames[r.scope.firstMonth.index],r.scope.tiger.name);assert.equal(r.scope.month,Solar.fromYmd(2026,11,29).getLunar().getMonth());assert.match(r.scope.yearBoundary,/沿所选/);assert.equal(r.scope.yearReference,'independent-selected-boundary');assert.notEqual(r.rows[0].source.url,r.rows[2].source.url);assert.equal(JSON.stringify(a),before);
 const out=buildFeixingTimingSynthesis(a,h,{date,timeIndex:0});assert.equal(out.findings.length,3);for(const f of out.findings){assert.equal(f.status,'ready');assert.ok(f.checks.length>=5);const own=evidenceForZiweiFinding(out,f);assert.ok(own.every(e=>['feixing-source-flow-position','feixing-year-frame'].includes(e.fact.scope)&&e.roles.length));assert.ok(own.some(e=>e.fact.scope==='feixing-year-frame'&&e.source.url.endsWith('hot_223981.html')));assert.match(f.qualification,/不宣称作者完整年盘/);}
});

test('查询闰月暂停本资料月日时，但保留正月起点，不能用王氏分半或软件填补',()=>{
 const a=c();for(const date of ['2023-03-22','2023-04-06','2023-04-19']){const h=professionalPeriods(a,date),r=reviewFeixingTiming(a,date,0,h),out=buildFeixingTimingSynthesis(a,h,{date,timeIndex:0});assert.equal(r.status,'review');assert.equal(r.scope.leap,true);assert.ok(r.scope.firstMonth);assert.ok(r.rows.every(x=>x.referenceStatus==='held'&&x.referenceLanding===null&&x.agrees===null));assert.ok(out.findings.every(f=>f.status==='held'));assert.equal(buildWangTimingSynthesis(a,h,{date,timeIndex:0}).findings[0].status,'ready');}
 const ordinary=examine(a,'2023-04-20');assert.equal(ordinary.scope.leap,false);assert.equal(ordinary.scope.month,3);assert.ok(ordinary.rows.every(x=>x.referenceStatus==='ready'));assert.equal(ordinary.rows[0].referenceLanding.branchIndex,mod(ordinary.scope.firstMonth.branchIndex+2));
 const bornLeap=c({date:'2023-03-25'});assert.equal(bornLeap.chart.rawDates.lunarDate.isLeap,true);assert.ok(examine(bornLeap).rows.every(x=>x.referenceStatus==='ready'));
});

test('晚子仅按所选换日推进一次，春节前后正月起点与月日时都使用采用日',()=>{
 const a=c({time:'23:30',dayBoundary:'zi-start'}),date='2024-02-09',r=examine(a,date,12);assert.equal(r.scope.effectiveDate,'2024-02-10');assert.equal(r.scope.month,1);assert.equal(r.scope.day,1);assert.equal(r.scope.advanced,true);assert.equal(r.rows[1].referenceLanding.branchIndex,mod(r.scope.firstMonth.branchIndex+1));assert.equal(r.rows[2].referenceLanding.branchIndex,r.rows[1].referenceLanding.branchIndex);
 const current=examine(c(),date,12);assert.equal(current.scope.effectiveDate,date);assert.equal(current.scope.month,12);assert.equal(current.scope.day,30);
});

test('农历月序不借节气月，流年年界明确沿所选设置，陈旧软件年盘仅令对照待核',()=>{
 for(const horoscopeDivide of ['normal','exact']){const a=c({horoscopeDivide}),date='2024-02-05',r=examine(a,date);assert.equal(r.status,'review');assert.equal(r.scope.month,12);assert.equal(r.scope.yearGanzhi,horoscopeDivide==='normal'?'癸卯':'甲辰');assert.match(r.scope.yearBoundary,horoscopeDivide==='normal'?/农历/:/立春/);}
 const a=c(),date='2026-11-29',h=professionalPeriods(a,date),original=reviewFeixingTiming(a,date,0,h);h.yearly.palaceNames=ring(mod(h.yearly.index+1));const changed=reviewFeixingTiming(a,date,0,h);assert.equal(changed.status,'review');assert.ok(changed.rows.every(x=>x.referenceStatus==='ready'&&x.comparisonStatus==='held'));assert.deepEqual(changed.scope,original.scope);
});

test('软件月日时缺失、错层或日期年龄错配只令对照待核，不污染独立公式',()=>{
 const a=c(),date='2026-11-29',h=professionalPeriods(a,date);delete h.monthly;delete h.daily;delete h.hourly;const r=reviewFeixingTiming(a,date,0,h);assert.equal(r.status,'review');assert.ok(r.rows.every(x=>x.referenceStatus==='ready'&&x.comparisonStatus==='held'&&x.referenceLanding&&x.softwareLanding===null&&x.agrees===null));assert.equal(reviewZiweiPeriodBasis(a,date,0,h).status,'held');assert.equal(reviewZiweiPeriodBasis(a,date,0,h,{requireMonthly:false}).status,'ready');assert.equal(reviewZiweiPeriodBasis(a,date,0,h,{requireMonthly:false}).monthGanzhi,null);
 for(const mutate of [h=>h.monthly.name='流日',h=>h.monthly.index=12,h=>h.monthly.palaceNames=ring(mod(h.monthly.index+1))]){const h=professionalPeriods(a,date);mutate(h);assert.equal(reviewFeixingTiming(a,date,0,h).rows[0].comparisonStatus,'held');}
 for(const mutate of [h=>h.solarDate='2026-11-28',h=>h.age.nominalAge++,h=>h.yearly.heavenlyStem='甲']){const h=professionalPeriods(a,date),original=reviewFeixingTiming(a,date,0,h);mutate(h);const changed=reviewFeixingTiming(a,date,0,h);assert.equal(changed.status,'review');assert.ok(changed.rows.every(x=>x.referenceStatus==='ready'&&x.comparisonStatus==='held'));assert.deepEqual(changed.scope,original.scope);}
 assert.equal(reviewFeixingTiming(a,'1989-01-01',0,{...h,solarDate:'1989-01-01'}).status,'held');const late=c({time:'23:30',dayBoundary:'zi-start'});assert.equal(reviewFeixingTiming(late,'2099-12-31',12,professionalPeriods(late,'2099-12-31',0)).status,'held');
});

test('坏本命索引、宫序、宫干与非法公式输入明确暂停，不据缓存补齐',()=>{
 for(const change of [a=>a.chart.palaces[0].index=12,a=>a.chart.palaces[0].ganzhi='甲子',a=>a.chart.palaces[0].name='错宫']){const a=c(),h=professionalPeriods(a,'2026-11-29');change(a);assert.equal(reviewFeixingTiming(a,'2026-11-29',0,h).status,'held');}
 for(const change of [{month:0},{day:31},{timeIndex:13},{tigerPalace:'未知'},{yearPalaceNames:ring(7).slice(1)}])assert.throws(()=>locateFeixingFlowPositions({tigerPalace:'官禄',yearPalaceNames:ring(7),month:1,day:1,timeIndex:0,...change}));assert.equal(reviewFeixingTiming(null,'2026-11-29',0,null).status,'held');
});

test('十四主题归入独立飞星资料视图，三条公式与本命宫干、王氏公式不混为同一事实',()=>{
 const a=c(),date='2026-11-29',h=professionalPeriods(a,date);for(const topic of PROFESSIONAL_TOPICS){const r=synthesizeZiweiTopic(buildTopicReading(a,topic.id,h,{date,timeIndex:0}),analyzeZiweiLayers(a,topic.id,h,fixtureLayerQuery(h))),ff=r.findings.filter(f=>['monthly','daily','hourly'].some(key=>f.id==='source:feixing:timing:'+key));assert.equal(ff.length,3);assert.ok(ff.every(f=>r.methods.find(m=>m.id==='zhang-reference').findingIds.includes(f.id)));assert.ok(ff.every(f=>f.refs.every(id=>id.startsWith('feixing:timing:'))));assert.equal(new Set(r.evidence.map(e=>e.id)).size,r.evidence.length);}
 assert.deepEqual(buildFeixingTimingSynthesis(a,h),{findings:[],evidence:[]});
});

test('候选比较独立列飞星流月，真实时段差异保留；相同闰月待核不计一致',async()=>{
 const packet=buildProfessionalChart({...input,time:'08:59',rangeEnd:'1990-06-15T09:01'}),date='2026-11-29',comparison=compareZiweiCandidates(packet,'career',date);assert.equal(comparison.sourceFeixingMonth.status,'different');assert.ok(comparison.sourceFeixingMonth.values.every(v=>v.available));
 const synth=await compareZiweiSynthesis(packet,'career',date,0,{yieldControl:()=>Promise.resolve()});for(const key of ['monthly','daily','hourly'])assert.equal(synth.rows.find(r=>r.id==='source:feixing:timing:'+key).methodId,'zhang-reference');
 const same=[c(),c()].map((a,i)=>({candidateId:String(i),result:buildFeixingTimingSynthesis(a,professionalPeriods(a,date),{date,timeIndex:0})}));assert.equal(compareFeixingMonthReadings(same).status,'same');assert.equal(compareFeixingMonthReadings([...same,{...same[0]}]).status,'held');assert.equal(compareFeixingMonthReadings([]).status,'held');
 const leap=compareZiweiCandidates(packet,'career','2023-04-06');assert.equal(leap.sourceMonth.status,'different');assert.equal(leap.sourceFeixingMonth.status,'held');assert.ok(leap.sourceFeixingMonth.values.every(v=>!v.available));
});

test('共同年历分别保留软件、王氏与飞星状态，段末的飞星流月仍对应同一原位',async()=>{
 const packet=buildProfessionalChart({...input,time:'08:59',rangeEnd:'1990-06-15T09:01'}),r=await buildZiweiJointCalendar(packet,'study',2023,0,{yieldControl:()=>Promise.resolve()});assert.equal(r.status,'ready');assert.ok(r.segments.length);
 for(const s of r.segments){assert.ok(s.sourceMonth&&s.sourceFeixingMonth);for(const [i,a] of packet.candidates.entries()){
  const atStart=examine(a,s.start),atEnd=examine(a,s.end);assert.equal(atStart.status,'review');assert.equal(atEnd.status,'review');assert.equal(atStart.scope.leap,atEnd.scope.leap);assert.equal(atStart.rows[0].referenceStatus,atEnd.rows[0].referenceStatus);assert.deepEqual(atStart.rows[0].referenceLanding,atEnd.rows[0].referenceLanding);assert.equal(s.sourceFeixingMonth.values[i].available,atStart.rows[0].referenceStatus==='ready');
 }}
 assert.ok(r.segments.some(s=>s.sourceMonth.status==='different'&&s.sourceFeixingMonth.status==='held'));
});
