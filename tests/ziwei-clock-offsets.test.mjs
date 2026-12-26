import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,buildProfessionalChartAsync} from '../src/ziweiProfessionalChart.js';
import {reviewZiweiCandidateTime} from '../src/ziweiCandidateTimeReview.js';
import {reviewZiweiRangeCoverage} from '../src/ziweiRangeCoverage.js';
import {resolveBirthTime,solarTimes} from '../src/ziweiSolarTime.js';

// IANA tzdb africa: Africa/Monrovia used −00:44:30 from 1919 until
// 1972-01-07 00:00 local, then switched to UTC. The first UTC wall
// reading after the transition was 00:44:30, not 00:44:00.
const input={date:'1969-12-31',time:'16:15',timeZone:'Africa/Monrovia',gender:'男',
  recordBasis:'legal-clock',calculationBasis:'standard-beijing',dayBoundary:'compare'};

test('海外时区未填不回退到上海，未指定地区的老记录仍默认上海',()=>{
 const clock={wallTime:'2000-01-01T12:30',recordBasis:'legal-clock'};
 assert.equal(resolveBirthTime(clock).timeZone,'Asia/Shanghai');
 for(const timeZone of [undefined,'','   ',null,false]){
  assert.throws(()=>resolveBirthTime({...clock,timeZone,province:'overseas'}),/法定时区/);
 }
 assert.throws(()=>resolveBirthTime({...clock,timeZone:''}),/法定时区/);
 for(const value of ['  ',false,[],[120]])assert.throws(()=>solarTimes(0,value),/经度/);
 assert.equal(solarTimes(0,'0').longitude,0);
});

test('历史法定偏移按秒保留，UTC 与北京时间换算可逆，子丑分界不取整',()=>{
 const packet=buildProfessionalChart({...input,time:'16:15:30'}),c=packet.candidates[0];
 assert.equal(c.time.recordOffset,'−00:44:30');
 assert.equal(c.time.recordOffsetMinutes,-44.5);
 assert.equal(c.time.instant,'1969-12-31T17:00:00.000Z');
 assert.equal(c.time.standardTime,'1970-01-01T01:00:00');
 assert.equal(c.time.hour,'丑时');
 const direct=buildProfessionalChart({...input,date:'1970-01-01',time:'01:00:00',recordBasis:'standard-beijing'}).candidates[0];
 assert.equal(direct.time.localTime,'1969-12-31T16:15:30');
 assert.deepEqual(direct.chart,c.chart);
 assert.equal(reviewZiweiCandidateTime(c,packet.input).status,'ready');
});

test('偏移带秒而出生记录缺秒时保留换算前后两个时辰，不误拆当地钟表时',async()=>{
 const packet=buildProfessionalChart(input);
 assert.deepEqual(packet.candidates.map(c=>[c.recordRangeStart.slice(-2),c.recordRangeEnd.slice(-2),c.time.hour,c.chart.life]),
  [['00','29','早子时','子'],['30','59','丑时','亥']]);
 for(const c of packet.candidates)assert.equal(reviewZiweiCandidateTime(c,packet.input).status,'ready');
 const other=await buildProfessionalChartAsync(input,{yieldControl:()=>Promise.resolve()});
 assert.equal(JSON.stringify(other.packet),JSON.stringify(packet));
 assert.equal(buildProfessionalChart({...input,calculationBasis:'local-clock'}).candidates.length,1);
 const ranged=buildProfessionalChart({...input,rangeEnd:'1969-12-31T16:16'});
 assert.equal(reviewZiweiRangeCoverage(ranged.rangeCoverage).status,'ready');
 assert.deepEqual(ranged.rangeCoverage.clockSegments[0].recordOffsets,['−00:44:30']);
 ranged.rangeCoverage.clockSegments[0].recordOffsets=['−00:44:60'];
 assert.equal(reviewZiweiRangeCoverage(ranged.rangeCoverage).status,'held');
});

test('标准时变更只跳过半分钟时，起始秒无效不应丢掉后半分钟',()=>{
 const record={...input,date:'1972-01-07',time:'00:44'};
 assert.equal(buildProfessionalChart({...record,time:'00:44:29'}).status,'held');
 const packet=buildProfessionalChart(record),c=packet.candidates[0];
 assert.equal(packet.invalidSamples,30);
 assert.equal(c.recordRangeStart,'1972-01-07T00:44:30');
 assert.equal(c.recordRangeEnd,'1972-01-07T00:44:59');
 assert.equal(c.time.instant,'1972-01-07T00:44:30.000Z');
 assert.equal(reviewZiweiCandidateTime(c,packet.input).status,'ready');
});
