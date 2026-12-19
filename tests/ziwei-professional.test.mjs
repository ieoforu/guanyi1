import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods,palaceFlights,compareProfessionalMethods,buildTopicReading} from '../src/ziweiProfessional.js';
import {resolveBirthTime,solarTimes,equationOfTime} from '../src/ziweiSolarTime.js';
import {buildZiweiChart} from '../src/ziweiChart.js';
const base={date:'2000-01-01',time:'12:00',gender:'女',recordBasis:'standard-beijing',dayBoundary:'compare',calculationBasis:'standard-beijing'};
const first=input=>buildProfessionalChart({...base,...input}).candidates[0];
test('范围起点落在夏令时跳时内时，仍排出后续有效时段；全段无效则暂缓',()=>{
  const input={...base,date:'1991-04-14',time:'02:30',recordBasis:'legal-clock'};
  const partial=buildProfessionalChart({...input,rangeEnd:'1991-04-14T03:15'});
  assert.equal(partial.status,'ready');assert.equal(partial.candidates.length,1);
  assert.equal(partial.invalidSamples,30);assert.equal(partial.candidates[0].recordRangeStart,'1991-04-14T03:00:00');
  const held=buildProfessionalChart({...input,rangeEnd:'1991-04-14T02:59'});
  assert.equal(held.status,'held');assert.equal(held.candidates.length,0);assert.equal(held.invalidSamples,30);
  assert.throws(()=>buildProfessionalChart({...input,rangeEnd:'1991-04-13T03:00'}),/24小时/);
  assert.equal(buildProfessionalChart({...input,recordBasis:'unknown',rangeEnd:'1991-04-14T03:15'}).status,'held');
});
test('经度独立校正、均时差符号与NOAA J2000数值',()=>{
  const instant=Date.parse('2000-01-01T12:00:00Z');
  assert.ok(Math.abs(equationOfTime(instant)-(-3.30125880236))<1e-8);
  const a=solarTimes(instant,120),b=solarTimes(instant,105);
  assert.equal(a.longitudeCorrectionMinutes,0);assert.equal(b.longitudeCorrectionMinutes,-60);
  assert.equal(Date.parse(a.meanSolarTime)-Date.parse(b.meanSolarTime),3600000);
  assert.ok(Date.parse(a.trueSolarTime)<Date.parse(a.meanSolarTime));
  assert.throws(()=>solarTimes(instant,''));assert.throws(()=>solarTimes(instant,181));
});
test('真太阳时先校正再换日：成都午夜成为前一日子时，两种日界独立',()=>{
  const p=buildProfessionalChart({...base,time:'00:20',longitude:104.065735,calculationBasis:'true-solar'});
  assert.equal(p.candidates.length,2);const [a,b]=p.candidates;
  assert.match(a.time.calculationTime,/^1999-12-31T23:/);
  assert.equal(a.chart.rawDates.lunarDate.lunarDay,24);assert.equal(b.chart.rawDates.lunarDate.lunarDay,25);
  // These adjacent days happen to share major-star positions in 水二局.
  // Keep the two dates as separate candidates rather than deduplicating on stars.
  assert.notEqual(a.id,b.id);assert.notEqual(a.chart.chineseDate,b.chart.chineseDate);
  assert.equal(a.time.standardTime,'2000-01-01T00:20:00');
});
test('UTC+8原记录不重复扣夏令时；原始钟表记录先扣再校正太阳时',()=>{
  const input={...base,date:'1990-06-15',time:'12:00',longitude:120,calculationBasis:'mean-solar'};
  const legal=buildProfessionalChart({...input,recordBasis:'legal-clock'}).candidates[0];
  const standard=buildProfessionalChart(input).candidates[0];
  assert.equal(legal.time.calculationTime,'1990-06-15T11:00:00');
  assert.equal(standard.time.calculationTime,'1990-06-15T12:00:00');
  const repeated=buildProfessionalChart({...base,date:'1991-09-15',time:'01:30',recordBasis:'legal-clock'});
  assert.equal(repeated.candidates.length,2);assert.notEqual(repeated.candidates[0].time.instant,repeated.candidates[1].time.instant);
  assert.equal(buildProfessionalChart({...base,date:'1991-04-14',time:'02:30',recordBasis:'legal-clock'}).status,'held');
});
test('海外IANA时区识别纽约夏令时重复与缺失时刻，保留两个绝对时刻',()=>{
  const input={recordBasis:'legal-clock',timeZone:'America/New_York'};
  const overlap=resolveBirthTime({...input,wallTime:'2024-11-03T01:30'});
  assert.equal(overlap.candidates.length,2);
  assert.equal(Date.parse(overlap.candidates[1].instant)-Date.parse(overlap.candidates[0].instant),3600000);
  assert.equal(resolveBirthTime({...input,wallTime:'2024-03-10T02:30'}).candidates.length,0);
  const tokyo=resolveBirthTime({...input,timeZone:'Asia/Tokyo',wallTime:'2024-01-01T00:30'});
  assert.equal(tokyo.candidates[0].standardTime,'2023-12-31T23:30:00');
  assert.throws(()=>resolveBirthTime({...input,timeZone:'invalid-zone',wallTime:'2024-01-01T00:30'}));
});
test('公历农历同一生辰等价，闰月中下旬口径有差异，拒绝不存在的闰月',()=>{
  const lunar=first({calendarType:'lunar',lunarYear:2023,lunarMonth:2,lunarDay:16,isLeapMonth:true});
  const solar=first({date:'2023-04-06'});
  assert.deepEqual(lunar.chart,solar.chart);
  const same=first({date:'2023-04-06',leapRule:'same-month'});
  assert.notEqual(same.chart.life,solar.chart.life);
  assert.throws(()=>first({calendarType:'lunar',lunarYear:2024,lunarMonth:2,lunarDay:1,isLeapMonth:true}));
  assert.throws(()=>first({calendarType:'lunar',lunarYear:2023,lunarMonth:2,lunarDay:30,isLeapMonth:true}));
});
test('跨农历新年的晚子时，日月年与四化一起推进；配置不污染前盘',()=>{
  const p=buildProfessionalChart({...base,date:'2024-02-09',time:'23:30'});
  assert.equal(p.candidates.length,2);assert.deepEqual(p.candidates.map(c=>c.chart.rawDates.lunarDate.lunarYear),[2023,2024]);
  const before=professionalPeriods(p.candidates[0],'2026-11-27');
  first({date:'2008-05-01',transformationTable:'transcription',algorithm:'default',yearDivide:'exact'});
  assert.deepEqual(professionalPeriods(p.candidates[0],'2026-11-27'),before);
  const edge=buildProfessionalChart({...base,date:'2099-12-31',time:'23:30'});
  assert.equal(edge.status,'ready');
  assert.deepEqual(edge.candidates.map(c=>c.time.policy),['midnight']);
  assert.match(edge.unavailableCandidates[0].reason,/2100/);
  const forward=buildProfessionalChart({...base,date:'2099-12-31',time:'23:30',dayBoundary:'zi-start'});
  assert.equal(forward.status,'held');assert.match(forward.reason,/2100/);
});
test('同一 UTC+8 出生记录按当地法定钟表时换算后才取时辰和日期',()=>{
  const input={...base,date:'2024-01-01',time:'00:30',timeZone:'Asia/Tokyo',calculationBasis:'local-clock'};
  const a=first(input);assert.equal(a.time.calculationTime,'2024-01-01T01:30:00');assert.equal(a.time.hour,'丑时');
  const b=first({...input,time:'23:30'});assert.equal(b.options.dateStr,'2024-01-02');assert.equal(b.time.hour,'早子时');
  const local=first({...input,recordBasis:'legal-clock'});assert.equal(local.time.calculationTime,'2024-01-01T00:30:00');
});
test('立春当日分年干支，同日交节前后与上一公历日分别校验',()=>{
  const exact={yearDivide:'exact',date:'2024-02-04'};
  const get=(extra)=>first({...exact,...extra}).chart.rawDates.chineseDate.yearly.join('');
  assert.equal(get({time:'16:20'}),'甲辰');
  assert.equal(get({time:'16:40'}),'甲辰');
  assert.equal(get({date:'2024-02-03'}),'癸卯');
  assert.equal(get({yearDivide:'normal',time:'16:40'}),'癸卯');
});
test('完整盘十四主星与既有独立实现跨年代一致',()=>{
  for(const date of ['1950-01-01','1980-02-14','1990-06-15','2000-01-01','2024-02-10']){
    const a=first({date,dayBoundary:'midnight'}).chart;
    const b=buildZiweiChart({...base,wallTime:date+'T12:00',dayBoundary:'midnight'}).candidates[0].chart;
    assert.equal(a.life,b.life);assert.equal(a.body,b.body);assert.equal(a.majorStars.length,14);
    for(const s of a.majorStars)assert.equal(s.branch,b.majorStars.find(t=>t.name===s.name).branch);
    assert.equal(new Set(a.palaces.map(p=>p.branchIndex)).size,12);
  }
});
test('不确定出生范围捕获时辰和换日分歧，拒绝倒序和超过24小时',()=>{
  const p=buildProfessionalChart({...base,date:'2024-02-09',time:'22:59',rangeEnd:'2024-02-10T01:01'});
  assert.equal(new Set(p.candidates.map(c=>c.id)).size,p.candidates.length);
  assert.ok(p.candidates.some(c=>c.time.hour==='亥时'));assert.ok(p.candidates.some(c=>c.time.hour==='丑时'));
  assert.ok(p.candidates.some(c=>c.options.config.dayDivide==='forward'));
  assert.throws(()=>first({rangeEnd:'1999-12-31T12:00'}));assert.throws(()=>first({rangeEnd:'2000-01-02T12:01'}));
});
test('四化表戊干化科切换同时作用于生年与宫干飞化，宫干自化按同宫判断',()=>{
  const a=first({date:'2008-05-01',transformationTable:'software'}),b=first({date:'2008-05-01',transformationTable:'transcription'});
  const locate=c=>c.chart.palaces.flatMap(p=>[...p.majorStars,...p.supportStars]).find(s=>s.mutagen==='科')?.name;
  assert.equal(locate(a),'右弼');assert.equal(locate(b),'太阳');
  for(const p of b.chart.palaces){
    const rows=palaceFlights(b,p.branchIndex);assert.equal(rows.length,4);
    for(const r of rows){assert.ok(r.to);assert.equal(r.self,p.branchIndex===r.toBranchIndex);}
    if(p.heavenlyStem==='戊')assert.equal(rows[2].star,'太阳');
  }
});
test('大限、流年宫位索引使用寅起坐标；主题只列真实宫位，差异文本无undefined',()=>{
  const c=first({date:'1980-02-14',time:'00:00',gender:'男'});
  const h=professionalPeriods(c,'1990-02-14');assert.equal(h.age.nominalAge,12);assert.equal(h.decadal.index,10);
  for(const key of ['decadal','age','yearly','monthly','daily','hourly'])assert.equal(h[key].palaceNames.length,12);
  assert.throws(()=>professionalPeriods(c,'1979-01-01'));
  const r=buildTopicReading(c,'career',h);assert.deepEqual(r.facts.map(p=>p.name),['官禄','命宫','财帛','迁移']);
  assert.ok(!JSON.stringify(compareProfessionalMethods(c)).includes('undefined'));
});

test('春节前晚子时的运限出生年校验使用实际进日，早子时仍保留出生前暂缓',()=>{
 const p=buildProfessionalChart({...base,date:'2024-02-09',time:'23:30',dayBoundary:'compare'});
 const late=p.candidates.find(c=>c.options.config.dayDivide==='forward'),midnight=p.candidates.find(c=>c.options.config.dayDivide==='current');
 assert.equal(professionalPeriods(late,'2024-02-09',12).yearly.heavenlyStem,'甲');
 assert.equal(professionalPeriods(midnight,'2024-02-09',12).yearly.heavenlyStem,'癸');
 assert.throws(()=>professionalPeriods(late,'2024-02-09',0),/早于出生/);assert.throws(()=>professionalPeriods(late,'2024-02-09',13),/时辰/);
});
