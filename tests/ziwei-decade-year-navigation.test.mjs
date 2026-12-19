import test from 'node:test';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
import {astro} from 'iztro';import {Solar} from 'lunar-javascript';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessional.js';
import {buildZiweiDecadeYearNavigation as navigate} from '../src/ziweiDecadeYearNavigation.js';
import {periodEngine} from '../src/ziweiEngine.js';
import {ziweiNominalAge} from '../src/ziweiPeriodBasis.js';
const make=extra=>buildProfessionalChart({date:'1990-12-31',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight',...extra}).candidates[0];
const query='2027-07-01';
const read=(c,date=query,timeIndex=0)=>navigate(c,date,timeIndex,professionalPeriods(c,date,timeIndex));
const indexes=r=>r.entries.map(e=>e.year);
// Candidate decade lists contain functional library star instances. Snapshot
// their public JSON for mutation fixtures, not their runtime methods.
const snapshot=value=>JSON.parse(JSON.stringify(value));

test('生日分界下原7月1日会跳到上一大限，年份入口改用已核实际日期而非加一年度猜测',()=>{
 const c=make({ageDivide:'birthday'}),p=professionalPeriods(c,query),r=read(c);assert.notEqual(professionalPeriods(c,'2022-07-01').decadal.index,p.decadal.index);
 assert.equal(r.status,'ready');const first=r.entries.find(e=>e.year===2022);assert.equal(first.date,'2022-12-09');assert.equal(first.usedJuly,false);assert.equal(professionalPeriods(c,first.date).decadal.index,p.decadal.index);assert.ok(r.entries.some(e=>e.year===2032));assert.match(r.boundary,/临界公历年可能只有部分日期/);
});

test('正月初一加岁保留末端公历年的实际片段，不把十个参考年份当成全部公历范围',()=>{
 const c=make(),p=professionalPeriods(c,query),r=read(c);assert.equal(r.status,'ready');assert.deepEqual(indexes(r),Array.from({length:11},(_,i)=>2022+i));const last=r.entries.at(-1);assert.equal(last.date,'2032-01-01');assert.equal(professionalPeriods(c,last.date).decadal.index,p.decadal.index);assert.notEqual(professionalPeriods(c,'2032-07-01').decadal.index,p.decadal.index);
});

test('男女顺逆、生日与正月初一、年界和节气月设置下，每个按钮实际仍在当前大限',()=>{
 for(const gender of ['男','女'])for(const ageDivide of ['normal','birthday'])for(const exact of [false,true]){
  const c=make({gender,ageDivide,algorithm:exact?'default':'zhongzhou',transformationTable:exact?'transcription':'software',yearDivide:exact?'exact':'normal',horoscopeDivide:exact?'exact':'normal'}),p=professionalPeriods(c,query),before=JSON.stringify([c,p]),r=navigate(c,query,0,p);
  assert.equal(r.status,'ready');assert.equal(new Set(indexes(r)).size,r.entries.length);
  for(const e of r.entries){const actual=professionalPeriods(c,e.date,0);assert.equal(actual.decadal.index,p.decadal.index);assert.equal(actual.decadal.heavenlyStem,p.decadal.heavenlyStem);assert.equal(actual.age.nominalAge,e.age);assert.equal(e.date.slice(0,4),String(e.year));}
  assert.equal(JSON.stringify([c,p]),before);
 }
});

test('晚子进日只前移一次入口钟表日，保留当前查询时辰与采用日的区别',()=>{
 const a=make({ageDivide:'birthday'}),b=make({ageDivide:'birthday',dayBoundary:'zi-start'}),early=read(a),late=read(b,query,12);
 assert.equal(late.status,'ready');assert.equal(early.entries[0].date,'2022-12-09');assert.equal(late.entries[0].date,'2022-12-08');assert.equal(late.entries[0].effectiveDate,'2022-12-09');
 const p=professionalPeriods(b,query,12);for(const e of late.entries)assert.equal(professionalPeriods(b,e.date,12).decadal.index,p.decadal.index);
});

test('闰月重复月日时，原库会退回一岁，修正后逐日年龄连续且大限年份入口吻合',()=>{
 const c=make({date:'1990-03-20',ageDivide:'birthday'}),date='2023-04-01',p=professionalPeriods(c,date),r=read(c,date);
 const raw=astro.withOptions(c.options),engine=periodEngine(c.options),seen=new Set(),ages=[];
 assert.equal(r.status,'ready');
 assert.equal(raw.horoscope('2023-03-21',0).age.nominalAge-raw.horoscope('2023-03-22',0).age.nominalAge,1);
 for(let d=Solar.fromYmd(2023,1,1);d.toYmd()<='2023-12-31';d=d.next(1)){
  const actual=engine.periods(d.toYmd(),0);
  ages.push(actual.age.nominalAge);
  if(actual.decadal.name==='大限'&&actual.decadal.index===p.decadal.index)seen.add(2023);
 }
 assert.ok(ages.every((a,i)=>!i||a>=ages[i-1]));
 assert.equal(ages.at(-1)-ages[0],1);
 assert.equal(indexes(r).includes(2023),seen.has(2023));
 for(const e of r.entries)assert.equal(engine.periods(e.date,0).decadal.index,p.decadal.index);
 const leap=make({date:'2023-03-25',ageDivide:'birthday'});assert.equal(leap.chart.rawDates.lunarDate.isLeap,true);assert.equal(read(leap,'2045-07-01').status,'ready');
});

test('1950下界、出生前和2099晚子上界不生成越界入口，真实童限单独保留',()=>{
 const low=make({date:'1950-01-01',time:'00:00'}),r=read(low,'1955-07-01');assert.equal(r.status,'ready');assert.ok(r.entries.every(e=>e.date>='1950-01-01'&&e.date>=low.options.dateStr));
 const high=make({date:'2090-06-15',dayBoundary:'zi-start'}),p=professionalPeriods(high,'2099-12-30',12),last=navigate(high,'2099-12-30',12,p);assert.equal(last.status,'ready');assert.ok(last.entries.every(e=>e.date<='2099-12-30'&&e.effectiveDate<='2099-12-31'));assert.equal(navigate(high,'2099-12-31',12,p).status,'held');
 const child=make({date:'2020-06-15'}),h=professionalPeriods(child,'2021-06-15');assert.equal(navigate(child,'2021-06-15',0,h).status,'not-started');assert.deepEqual(navigate(child,'2021-06-15',0,h).entries,[]);
});

test('旧出生设置、陈旧查询及完整但属于另一候选的大限不借年份列表放行',()=>{
 const c=make(),p=professionalPeriods(c,query),cases=[d=>d.options.dateStr='1990-12-30',d=>d.chart.rawDates.lunarDate.lunarDay--,d=>d.chart.palaces[0].name='坏宫',d=>d.chart.palaces[0].branchIndex=99,d=>d.chart.gender='女'];
 for(const change of cases){const d=snapshot(c);change(d);assert.equal(navigate(d,query,0,p).status,'held');}
 const stale=structuredClone(p);stale.decadal.index=(stale.decadal.index+1)%12;assert.equal(navigate(c,query,0,stale).status,'held');assert.equal(navigate(c,'2027-07-02',0,p).status,'held');stale.decadal.name='童限';assert.equal(navigate(c,query,0,stale).status,'held');
});

test('同次只重算一份本命并核入口，不逐日全扫；新调用不复用旧输入，配置不被改写',()=>{
 const c=make({ageDivide:'birthday'}),p=professionalPeriods(c,query),saved=astro.getConfig(),engine=createRequire(import.meta.url)('iztro/lib/astro/astro.js'),original=engine.withOptions;let natalCalls=0,queryCalls=0;
 engine.withOptions=(...args)=>{natalCalls++;const value=original(...args),horoscope=value.horoscope;value.horoscope=(...params)=>{queryCalls++;return horoscope.apply(value,params);};return value;};
 try{const r=navigate(c,query,0,p);assert.equal(r.status,'ready');assert.equal(natalCalls,1);assert.ok(queryCalls<=r.entries.length+1);const changed=snapshot(c);changed.options.timeIndex++;assert.equal(navigate(changed,query,0,p).status,'held');assert.equal(natalCalls,2);}finally{engine.withOptions=original;}
 assert.deepEqual(astro.getConfig(),saved);
});

test('共用虚岁核对保持固定库的严格生日比较，未知口径不自动默认',()=>{
 const birth={lunarYear:1990,lunarMonth:2,lunarDay:24};assert.deepEqual(ziweiNominalAge(birth,{year:2023,month:2,day:24},'birthday'),{increment:0,expected:33});assert.deepEqual(ziweiNominalAge(birth,{year:2023,month:2,day:25},'birthday'),{increment:1,expected:34});assert.deepEqual(ziweiNominalAge(birth,{year:2023,month:2,day:1},'birthday'),{increment:0,expected:33});assert.deepEqual(ziweiNominalAge(birth,{year:2023,month:1,day:1},'normal'),{increment:1,expected:34});assert.throws(()=>ziweiNominalAge(birth,{year:2023,month:1,day:1},'unknown'));
});
