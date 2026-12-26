import test from 'node:test';
import assert from 'node:assert/strict';
import {astro} from 'iztro';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessionalChart.js';
import {calculateZiweiNatal,calculateZiweiHoroscope,withZiweiCalculationScope} from '../src/ziweiCalculationScope.js';
import {natalEngine,periodEngine} from '../src/ziweiEngine.js';
import {reviewZiweiNatalMetadata} from '../src/ziweiNatalMetadata.js';
import {reviewZiweiPeriodBasis} from '../src/ziweiPeriodBasis.js';
import {reviewZiweiTransformationScopes} from '../src/ziweiTransformationScopes.js';
import {buildZiweiMonthCalendar} from '../src/ziweiMonthCalendar.js';

const base={date:'1990-06-15',time:'23:30',gender:'男',recordBasis:'standard-beijing',
  calculationBasis:'standard-beijing',dayBoundary:'midnight',yearDivide:'exact',horoscopeDivide:'exact'};
const candidate=extra=>buildProfessionalChart({...base,...extra}).candidates[0];
const pillar=m=>m.heavenlyStem+m.earthlyBranch;
const monthlyFields=({heavenlyStem,earthlyBranch,mutagen,stars})=>({heavenlyStem,earthlyBranch,mutagen,stars});

// Beijing time, representative slot at 23:30. Check terms on either side
// of midnight and a term immediately preceding the lunar new year.
const terms=[
 ['2019-02-04','丙寅','2019-02-05'], // 立春 11:14, 腊月三十
 ['2024-02-04','丙寅','2024-02-05'], // 立春 16:27
 ['2025-02-03','戊寅','2025-02-04'], // 立春 22:10
 ['2020-12-06','丁亥','2020-12-06'], // 大雪次日 00:09
 ['2026-06-05','癸巳','2026-06-05'], // 芒种当日 23:48
];

test('节气月柱按晚子原时段，出生四柱、重算与运限框架一致，不改变命盘或日时柱',()=>{
 for(const dayBoundary of ['midnight','zi-start'])for(const [date,expected] of terms){
  const c=candidate({date,dayBoundary}),raw=astro.withOptions(c.options).toJSON();
  const fixed=calculateZiweiNatal(c.options);
  assert.equal(c.chart.rawDates.chineseDate.monthly.join(''),expected);
  assert.equal(c.chart.chineseDate.split(' ')[1],expected);
  assert.equal(natalEngine(c.options).rawDates.chineseDate.toString(),c.chart.chineseDate);
  assert.deepEqual(periodEngine(c.options).frame,fixed);
  assert.equal(reviewZiweiNatalMetadata(c).status,'ready');
  raw.rawDates.chineseDate.monthly=[...expected];
  raw.chineseDate=raw.chineseDate.split(' ').map((p,i)=>i===1?expected:p).join(' ');
  assert.deepEqual(fixed,raw);
 }
});

test('流月四化与流曜依当前配置同步换干，保留本次流月宫位、农历日和其他运限',()=>{
 for(const dayBoundary of ['midnight','zi-start'])for(const transformationTable of ['software','transcription']){
  const c=candidate({dayBoundary,transformationTable}),original=astro.withOptions(c.options),e=periodEngine(c.options);
  for(const [date,expected,anchorDate] of terms){
   const p=e.periods(date,12),raw=original.horoscope(date,12).toJSON();
   const anchor=original.horoscope(anchorDate,6).toJSON().monthly;
   assert.equal(pillar(p.monthly),expected);
   assert.deepEqual(p.monthly.mutagen,c.options.config.mutagens[expected[0]]);
   Object.assign(raw.monthly,monthlyFields(anchor));
   assert.deepEqual(p,raw,date);
   const basis=reviewZiweiPeriodBasis(c,date,12,p);
   assert.equal(basis.status,'ready');
   assert.equal(basis.monthGanzhi,expected);
   assert.match(basis.yearRule,/23:30/);
   const layer=reviewZiweiTransformationScopes(c,p,{date,timeIndex:12}).layers.find(x=>x.key==='monthly');
   assert.equal(layer.stem,expected[0]);
   assert.deepEqual(layer.rows.map(r=>r.values.find(v=>v.id==='active').star),p.monthly.mutagen);
  }
 }
});

test('晚子流月年历跨节日分段，早子和晚子缓存独立，切换本命与运限年界互不串用',()=>{
 for(const [dayBoundary,date,expected] of [['midnight','2024-02-04','丙寅'],['zi-start','2020-12-06','丁亥']]){
  const c=candidate({dayBoundary,yearDivide:'normal'}),raw=astro.withOptions({...c.options,config:{...c.options.config,horoscopeDivide:'normal'}}).toJSON();
  assert.deepEqual(periodEngine(c.options).frame,raw);
  const calendar=buildZiweiMonthCalendar(c,+date.slice(0,4),12);
  const segment=calendar.segments.find(s=>s.start<=date&&date<=s.end);
  assert.equal(segment.ganzhi,expected);
  assert.deepEqual(segment.periods.monthly,professionalPeriods(c,date,12).monthly);
  withZiweiCalculationScope(()=>{
   const before=calculateZiweiHoroscope(c.options,date,0);
   const late=calculateZiweiHoroscope(c.options,date,12);
   assert.equal(pillar(late.monthly),expected);
   late.monthly.mutagen[0]='错';
   assert.deepEqual(calculateZiweiHoroscope(c.options,date,12).monthly,segment.periods.monthly);
   assert.deepEqual(calculateZiweiHoroscope(c.options,date,0),before);
  });
 }
});

test('农历月界不改，单独切换本命年界不改变流月设置',()=>{
 for(const dayBoundary of ['midnight','zi-start'])for(const yearDivide of ['normal','exact']){
  const c=candidate({date:'2024-02-04',dayBoundary,yearDivide,horoscopeDivide:'normal'});
  const original=astro.withOptions(c.options);
  if(yearDivide==='normal')assert.deepEqual(calculateZiweiNatal(c.options),original.toJSON());
  else assert.equal(c.chart.rawDates.chineseDate.monthly.join(''),'丙寅');
  assert.deepEqual(professionalPeriods(c,'2025-02-03',12),original.horoscope('2025-02-03',12).toJSON());
 }
});
