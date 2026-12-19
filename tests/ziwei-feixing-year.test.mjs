import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods,buildTopicReading,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {calculateFeixingYearFrame,reviewFeixingYearFrame,reviewFeixingYear} from '../src/ziweiFeixingYear.js';
import {buildFeixingYearSynthesis} from '../src/ziweiFeixingTimingSynthesis.js';
import {reviewFeixingTiming} from '../src/ziweiFeixingTiming.js';
import {FEIXING_REFERENCE_TABLE} from '../src/ziweiFeixing.js';
import {ZIWEI_BRANCHES,ZIWEI_PALACE_NAMES} from '../src/ziweiBase.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {compareZiweiSynthesis} from '../src/ziweiSynthesisSensitivity.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
const input={date:'1990-06-15',time:'14:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},c=extra=>buildProfessionalChart({...input,...extra}).candidates[0],date='2026-11-29';
const mod=n=>(n%12+12)%12,read=(a,day=date,ti=0)=>reviewFeixingYear(a,day,ti,professionalPeriods(a,day,ti));

test('六十年干支的年命宫按年度地支定位，年宫十二名独立逆排',()=>{
 const stems='甲乙丙丁戊己庚辛壬癸';for(let i=0;i<60;i++){const gz=stems[i%10]+ZIWEI_BRANCHES[i%12],r=calculateFeixingYearFrame(gz);assert.equal(r.branchIndex,i%12);assert.equal(r.index,mod(i%12-2));assert.equal(r.palaceNames[r.index],'命宫');assert.equal(new Set(r.palaceNames).size,12);for(let n=0;n<12;n++)assert.equal(r.palaceNames[n],ZIWEI_PALACE_NAMES[mod(r.index-n)]);}
 for(const gz of [null,'甲','甲丑','癸午','甲子甲','错误',2008])assert.throws(()=>calculateFeixingYearFrame(gz));
});

test('P113戊子年取原子宫壬干及P42乙酉踏酉取丁干，只复核给定干支关系不冒充完整原命例',()=>{
 const a=c({date:'1967-06-15'}),r=read(a,'2008-06-15');assert.equal(r.frame.yearGanzhi,'戊子');assert.equal(r.life.natal.ganzhi,'壬子');assert.equal(r.softwareComparison.yearStem,'戊');assert.equal(r.softwareComparison.palaceStem,'壬');assert.deepEqual(r.life.flights.map(e=>e.star),FEIXING_REFERENCE_TABLE.壬);assert.notDeepEqual(r.life.flights.map(e=>e.star),FEIXING_REFERENCE_TABLE.戊);
 const b=c({date:'1991-06-15'}),s=read(b,'2005-10-17');assert.equal(s.frame.yearGanzhi,'乙酉');assert.equal(s.life.natal.ganzhi,'丁酉');assert.equal(s.life.flights.find(e=>e.kind==='忌').star,'巨门');assert.equal(s.softwareComparison.rows.find(e=>e.kind==='忌').star,'太阴');
});

test('十二年宫使用所踏本命宫干，四化每条保留本命与流年宫名，不因年干而改宫干表',()=>{
 const a=c(),before=JSON.stringify(a),r=read(a);assert.equal(r.status,'ready');assert.equal(r.rows.length,12);for(const p of r.rows){assert.equal(p.flights.length,4);assert.deepEqual(p.flights.map(e=>e.star),FEIXING_REFERENCE_TABLE[p.natal.stem]);for(const e of p.flights){assert.equal(e.from,p.natal.name);assert.equal(e.yearFrom,p.yearName);assert.equal(e.yearTo,r.frame.palaceNames[mod(e.toBranchIndex-2)]);assert.ok(a.chart.palaces.find(p=>p.branchIndex===e.toBranchIndex).name===e.to);}}
 assert.equal(r.softwareComparison.status,'ready');assert.equal(JSON.stringify(a),before);assert.equal(r.score,undefined);assert.equal(new Set(r.rows.flatMap(p=>p.flights.map(e=>e.id))).size,48);
});

test('无软件年盘或陈旧索引、日期、年龄不改变独立年宫及后续月日时，软件对照分别待核',()=>{
 const a=c(),h=professionalPeriods(a,date),original=reviewFeixingYear(a,date,0,h),month=reviewFeixingTiming(a,date,0,h);
 for(const bad of [undefined,{...h,yearly:undefined},{...h,solarDate:'2026-11-28'},{...h,age:{...h.age,nominalAge:99}},{...h,yearly:{...h.yearly,index:mod(h.yearly.index+1)}}]){
  const r=reviewFeixingYear(a,date,0,bad),m=reviewFeixingTiming(a,date,0,bad);assert.equal(r.status,'ready');assert.deepEqual(r.frame,original.frame);assert.deepEqual(r.rows,original.rows);assert.equal(r.softwareFrameStatus,'held');assert.equal(r.softwareComparison.status,'held');assert.equal(m.status,'review');assert.deepEqual(m.scope,month.scope);assert.ok(m.rows.every(p=>p.referenceStatus==='ready'&&p.comparisonStatus==='held'));
 }
});

test('年干四化缺星、错表不伪装为两法不同，原位宫干事实保持；同星也不声称同规则',()=>{
 const a=c(),h=professionalPeriods(a,date);h.yearly.mutagen[0]='假星';const r=reviewFeixingYear(a,date,0,h);assert.equal(r.status,'ready');assert.equal(r.softwareFrameStatus,'ready');assert.equal(r.softwareComparison.status,'held');assert.equal(r.softwareComparison.sameStars,null);assert.deepEqual(r.softwareComparison.rows,[]);
 const same=read(c({date:'1984-06-15'}),'1994-06-15');assert.equal(same.softwareComparison.palaceStem,'甲');assert.equal(same.frame.yearStem,'甲');assert.equal(same.softwareComparison.sameStars,true);assert.match(same.boundary,/相同星曜不表示两种规则相同/);
});

test('年界与晚子采用日独立处理，出生前与2099越界暂停；生日虚岁选择不重排年宫',()=>{
 for(const horoscopeDivide of ['normal','exact']){const a=c({horoscopeDivide}),r=read(a,'2024-02-05');assert.equal(r.frame.yearGanzhi,horoscopeDivide==='normal'?'癸卯':'甲辰');assert.match(r.query.yearBoundary,/所选/);}
 const late=c({time:'23:30',dayBoundary:'zi-start'}),r=read(late,'2024-02-09',12);assert.equal(r.query.effectiveDate,'2024-02-10');assert.equal(r.frame.yearGanzhi,'甲辰');assert.equal(r.query.advanced,true);assert.equal(reviewFeixingYearFrame(late,'2099-12-31',12).status,'held');assert.equal(reviewFeixingYearFrame(c(),'1989-12-31',0).status,'held');
 assert.deepEqual(read(c()).frame,read(c({ageDivide:'birthday'})).frame);
});

test('软件转录表与网页表各自保留，同一出生宫干不被软件年度四化覆盖',()=>{
 const a=read(c()),b=read(c({transformationTable:'transcription'}));assert.deepEqual(a.rows,b.rows);assert.equal(a.life.natal.ganzhi,b.life.natal.ganzhi);assert.equal(a.softwareComparison.palaceStem,b.softwareComparison.palaceStem);
 const x=c({date:'1985-06-15'}),u=read(x,'2030-06-15'),y=read(c({date:'1985-06-15',transformationTable:'transcription'}),'2030-06-15');assert.deepEqual(u.rows,y.rows);assert.notDeepEqual(u.softwareComparison.rows,y.softwareComparison.rows);
});

test('十四主题独立年度依据接入，命宫与主题入口去重，原位事实不带陈旧年度宫名',()=>{
 const a=c(),h=professionalPeriods(a,date);for(const topic of PROFESSIONAL_TOPICS){const own=buildFeixingYearSynthesis(a,topic,h,{date,timeIndex:0}),r=synthesizeZiweiTopic(buildTopicReading(a,topic.id,h,{date,timeIndex:0}),analyzeZiweiLayers(a,topic.id,h,fixtureLayerQuery(h))),f=r.findings.find(f=>f.id==='source:feixing:timing:yearly-flights');assert.equal(own.findings.length,2);assert.equal(f.status,'ready');assert.ok(r.methods.find(m=>m.id==='zhang-reference').findingIds.includes(f.id));assert.equal(new Set(f.refs).size,f.refs.length);assert.ok(evidenceForZiweiFinding(r,f).every(e=>e?.fact&&e.roles.length));assert.ok(own.evidence.filter(e=>e.id.startsWith('feixing:')&&!e.id.startsWith('feixing:timing:')).every(e=>!Object.hasOwn(e.fact,'yearFrom')&&!Object.hasOwn(e.fact,'yearTo')));assert.equal(new Set(r.evidence.map(e=>e.id)).size,r.evidence.length);}
});

test('候选年宫位置与宫干承星的真实差异进入比较，坏本命及同样缺对照不判一致',async()=>{
 const packet=buildProfessionalChart({...input,time:'08:59',rangeEnd:'1990-06-15T09:01'}),r=await compareZiweiSynthesis(packet,'career',date,0,{yieldControl:()=>Promise.resolve()});assert.equal(r.rows.find(r=>r.id==='source:feixing:timing:yearly-frame').status,'different');assert.equal(r.rows.find(r=>r.id==='source:feixing:timing:yearly-flights').status,'different');
 for(const mutate of [a=>a.chart.palaces[0].index=99,a=>a.chart.palaces[0].heavenlyStem='坏',a=>a.chart.palaces[0].ganzhi='甲子',a=>a.chart.rawDates.chineseDate.yearly=[]]){const a=c();mutate(a);assert.equal(reviewFeixingYear(a,date,0).status,'held');}
 assert.equal(reviewFeixingYear(null,date,0).status,'held');assert.equal(buildFeixingYearSynthesis(c(),{},undefined,{date,timeIndex:0}).findings[0].status,'held');
});
