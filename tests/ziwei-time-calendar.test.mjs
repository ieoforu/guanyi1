import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolveZiweiCivilTime,parseZiweiWallTime} from '../src/ziweiTime.js';
import {ziweiLunarDate,buildZiweiCalendar} from '../src/ziweiCalendar.js';
import {ZIWEI_PRC_DST} from '../src/data/ziweiTime.js';
const input=(wallTime,extra={})=>({wallTime,recordBasis:'legal-clock',dayBoundary:'compare',calculationBasis:'standard-beijing',...extra});
const epoch=date=>Date.parse(date+'T00:00:00Z');

test('历史时间严格拒绝不可能日期、24点、无效秒和隐含其他时区',()=>{
  for(const value of ['2023-02-29T12:00','2024-04-31T12:00','2024-02-10T24:00','2024-02-10T12:60','2024-02-10T12:00:60','2024-02-10T12:00Z','2024-02-10T12:00+08:00','1949-12-31T12:00','2100-01-01T12:00','2024-2-1T12:00'])assert.throws(()=>parseZiweiWallTime(value),value);
  assert.equal(parseZiweiWallTime('2024-02-29T00:00').normalized,'2024-02-29T00:00:00');
  assert.equal(parseZiweiWallTime('2024-02-29T00:00:59').precision,'second');
});
test('普通北京时间、法定夏令时与已还原标准时分别处理，避免重复扣除',()=>{
  const a=resolveZiweiCivilTime(input('2024-02-10T12:00'));assert.equal(a.candidates[0].instant,'2024-02-10T04:00:00.000Z');assert.equal(a.candidates[0].standardTime,'2024-02-10T12:00:00');
  const summer=resolveZiweiCivilTime(input('1990-06-01T12:30'));assert.equal(summer.candidates[0].recordOffset,'+09:00');assert.equal(summer.candidates[0].standardTime,'1990-06-01T11:30:00');
  const corrected=resolveZiweiCivilTime(input('1990-06-01T11:30',{recordBasis:'standard-beijing'}));assert.equal(corrected.candidates[0].instant,summer.candidates[0].instant);assert.equal(corrected.candidates[0].correctionMinutes,0);
});
test('记录口径不明时暂缓，不由常见时间口径猜填',()=>{
  const r=buildZiweiCalendar(input('2024-02-10T12:00',{recordBasis:'unknown'}));assert.equal(r.status,'held');assert.deepEqual(r.candidates,[]);assert.match(r.reason,/确认记录/);
});
test('六年夏令时日期逐项符合IANA的五月四日与四月/九月Sun>=11规则',()=>{
  const sunday=(year,month)=>{for(let day=11;day<=17;day++)if(new Date(Date.UTC(year,month-1,day)).getUTCDay()===0)return `${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;};
  for(const row of ZIWEI_PRC_DST){assert.equal(row.start,row.year===1986?'1986-05-04':sunday(row.year,4));assert.equal(row.end,sunday(row.year,9));}
});
test('六年夏令时切换周边共2880个钟表分钟完整保留缺口和重复小时',()=>{
  let gaps=0,repeats=0,checked=0;
  for(const row of ZIWEI_PRC_DST)for(const [kind,date] of [['start',row.start],['end',row.end]])for(let minute=0;minute<240;minute++){
    const hour=Math.floor(minute/60),value=`${date}T${String(hour).padStart(2,'0')}:${String(minute%60).padStart(2,'0')}`;
    const r=resolveZiweiCivilTime(input(value));checked++;
    if(kind==='start'&&hour===2){assert.equal(r.status,'nonexistent-clock-time');assert.equal(r.candidates.length,0);gaps++;}
    else if(kind==='end'&&hour===1){assert.equal(r.status,'ambiguous-clock-time');assert.equal(r.candidates.length,2);assert.equal(Date.parse(r.candidates[1].instant)-Date.parse(r.candidates[0].instant),3600000);repeats++;}
    else assert.equal(r.candidates.length,1,value);
  }
  assert.equal(checked,2880);assert.equal(gaps,360);assert.equal(repeats,360);
});
test('夏令时开始和结束的秒级边界按原规则处理',()=>{
  const before=resolveZiweiCivilTime(input('1986-05-04T01:59:59'));assert.equal(before.candidates[0].recordOffset,'+08:00');
  assert.equal(resolveZiweiCivilTime(input('1986-05-04T02:00:00')).candidates.length,0);
  const after=resolveZiweiCivilTime(input('1986-05-04T03:00:00'));assert.equal(after.candidates[0].instant,'1986-05-03T18:00:00.000Z');
  assert.equal(resolveZiweiCivilTime(input('1990-09-16T00:59:59')).candidates.length,1);
  assert.equal(resolveZiweiCivilTime(input('1990-09-16T01:00:00')).candidates.length,2);
  assert.equal(resolveZiweiCivilTime(input('1990-09-16T01:59:59')).candidates.length,2);
  assert.equal(resolveZiweiCivilTime(input('1990-09-16T02:00:00')).candidates.length,1);
});
test('天文台独立月首锚点核对2023及2024全部731天，含闰月与春节',()=>{
  const fixture=JSON.parse(readFileSync(new URL('./fixtures/ziwei-hko-2023-2024.json',import.meta.url),'utf8'));
  const anchors=fixture.anchors.map(x=>({...x,epoch:epoch(x.solar)}));let index=0,checked=0;
  for(let time=epoch(fixture.start);time<=epoch(fixture.end);time+=86400000){
    while(index+1<anchors.length&&time>=anchors[index+1].epoch)index++;
    const a=anchors[index],date=new Date(time).toISOString().slice(0,10),expected={year:a.year,month:a.month,day:a.day+(time-a.epoch)/86400000,leap:a.leap};
    assert.ok(expected.day>=1&&expected.day<=30,date+' fixture range');assert.deepEqual(ziweiLunarDate(date),expected,date);checked++;
  }
  assert.equal(checked,731);
});
test('春节前23点：公历原记录不变，两种日界导致不同农历年、月和命宫',()=>{
  const r=buildZiweiCalendar(input('2024-02-09T23:30'));
  assert.equal(r.candidates.length,2);assert.equal(r.input.wallTime,'2024-02-09T23:30');
  assert.deepEqual(r.candidates.map(c=>[c.policy,c.recordSolarDate,c.standardSolarDate,c.calculationDate,c.lunar.year,c.lunar.month,c.lunar.day,c.baseTrial.candidates[0].life]),[
    ['midnight','2024-02-09','2024-02-09','2024-02-09',2023,12,30,'丑'],
    ['zi-start','2024-02-09','2024-02-09','2024-02-10',2024,1,1,'寅'],
  ]);
  assert.ok(r.candidates.every(c=>c.hour==='子'));assert.equal(r.formalEligible,false);
});
test('夏令时还原跨日时，原记录日、标准日期和采用日界三层不能覆盖',()=>{
  const r=buildZiweiCalendar(input('1990-06-01T00:30'));assert.equal(r.candidates.length,2);
  for(const c of r.candidates){assert.equal(c.recordSolarDate,'1990-06-01');assert.equal(c.standardSolarDate,'1990-05-31');assert.equal(c.standardTime,'1990-05-31T23:30:00');}
  assert.deepEqual(r.candidates.map(c=>c.calculationDate),['1990-05-31','1990-06-01']);
});
test('重复小时形成不同绝对时刻及子丑候选，不偷选一种',()=>{
  const r=buildZiweiCalendar(input('1990-09-16T01:30'));assert.equal(r.candidates.length,2);
  assert.deepEqual(r.candidates.map(c=>[c.recordOffset,c.standardTime,c.hour]),[['+09:00','1990-09-16T00:30:00','子'],['+08:00','1990-09-16T01:30:00','丑']]);
});
test('闰二月农历转换与基础排宫采用分开，闰月不会偷偷作为普通月传入',()=>{
  const r=buildZiweiCalendar(input('2023-03-22T12:00'));assert.equal(r.candidates[0].lunar.leap,true);assert.equal(r.candidates[0].lunar.month,2);assert.equal(r.candidates[0].baseTrial.status,'held');assert.deepEqual(r.candidates[0].baseTrial.candidates,[]);
});
test('真太阳时未核时保留绝对时刻，停止以标准时替代排宫',()=>{
  const r=buildZiweiCalendar(input('2024-02-10T12:00',{calculationBasis:'true-solar'}));assert.equal(r.status,'held');assert.equal(r.civil.candidates.length,1);assert.equal(r.candidates.length,0);assert.match(r.reason,/经度及均时差/);
});
test('所有时辰交界按明确标准时划分，不依赖宿主机时区',()=>{
  const fixtures=[['00:59:59','子'],['01:00:00','丑'],['02:59:59','丑'],['03:00:00','寅'],['10:59:59','巳'],['11:00:00','午'],['20:59:59','戌'],['21:00:00','亥'],['22:59:59','亥'],['23:00:00','子']];
  for(const [time,hour] of fixtures){const r=buildZiweiCalendar(input('2024-02-10T'+time,{dayBoundary:'midnight'}));assert.equal(r.candidates[0].hour,hour,time);}
});
test('范围上界不丢弃越界口径后伪装成唯一结果',()=>{
  const r=buildZiweiCalendar(input('2099-12-31T23:30'));assert.equal(r.status,'held');assert.match(r.reason,/2100/);assert.equal(r.candidates.length,0);
  assert.equal(buildZiweiCalendar(input('2099-12-31T23:30',{dayBoundary:'midnight'})).candidates.length,1);
});
test('换日策略不猜填，0点外两种日界相同时只显示一个结果并保留说明',()=>{
  assert.throws(()=>buildZiweiCalendar(input('2024-02-10T12:00',{dayBoundary:'unknown'})));
  const r=buildZiweiCalendar(input('2024-02-10T12:00'));assert.equal(r.candidates.length,1);assert.equal(r.candidates[0].policiesEquivalent,true);
});
test('在两个不同宿主时区中得到相同的时间、农历和换日候选',()=>{
  const url=new URL('../src/ziweiCalendar.js',import.meta.url).href;
  const script=`import {buildZiweiCalendar} from ${JSON.stringify(url)};console.log(JSON.stringify(buildZiweiCalendar(${JSON.stringify(input('1990-06-01T00:30'))})));`;
  const outputs=['UTC','Pacific/Honolulu'].map(TZ=>execFileSync(process.execPath,['--input-type=module','-e',script],{env:{...process.env,TZ},encoding:'utf8'}).trim());
  assert.equal(outputs[0],outputs[1]);
});
