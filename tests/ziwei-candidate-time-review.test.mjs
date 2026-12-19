import test from 'node:test';import assert from 'node:assert/strict';
import {buildProfessionalChart} from '../src/ziweiProfessionalChart.js';
import {reviewZiweiCandidateTime} from '../src/ziweiCandidateTimeReview.js';
const base={date:'1991-09-15',time:'01:30',gender:'女',recordBasis:'legal-clock',calculationBasis:'local-clock',dayBoundary:'compare'};
const build=extra=>buildProfessionalChart({...base,...extra});
test('相同当地钟表采用时间的两个回拨候选，原记录偏移和绝对时刻分别保留',()=>{
 const p=build(),before=JSON.stringify(p),[a,b]=p.candidates.map(c=>reviewZiweiCandidateTime(c,p.input));assert.equal(a.status,'ready');assert.equal(b.status,'ready');assert.equal(a.calculationTime,b.calculationTime);assert.equal(a.recordStart,b.recordStart);assert.equal(a.offset,'UTC+09:00');assert.equal(b.offset,'UTC+08:00');assert.equal(Date.parse(b.instant)-Date.parse(a.instant),3600000);assert.notEqual(a.standardTime,b.standardTime);assert.equal(a.recordTimeZone,'Asia/Shanghai');assert.equal(JSON.stringify(p),before);
});
test('四种基准各自核对所用时间，有太阳时对照不等于采用太阳时',()=>{
 for(const calculationBasis of ['standard-beijing','local-clock','mean-solar','true-solar']){const p=build({calculationBasis,longitude:120});for(const c of p.candidates){const r=reviewZiweiCandidateTime(c,p.input);assert.equal(r.status,'ready',JSON.stringify(r));assert.equal(r.calculationTime,c.time.calculationTime);assert.equal(r.solar.longitude,120);assert.equal(r.basis,{'standard-beijing':'北京时间','local-clock':'当地钟表时','mean-solar':'地方平太阳时','true-solar':'真太阳时'}[calculationBasis]);}}
});
test('真太阳时跨到前一日的晚子，两种换日分支分别展示且不改原钟表记录',()=>{
 const p=build({date:'2000-01-01',time:'00:20',recordBasis:'standard-beijing',calculationBasis:'true-solar',longitude:104.065735}),[a,b]=p.candidates.map(c=>reviewZiweiCandidateTime(c,p.input));assert.equal(p.candidates.length,2);assert.equal(a.status,'ready');assert.equal(b.status,'ready');assert.equal(a.recordStart,'2000-01-01T00:20:00');assert.match(a.calculationTime,/^1999-12-31T23:/);assert.equal(a.instant,b.instant);assert.equal(a.policy,'0点换日');assert.equal(b.policy,'23点换日');assert.notEqual(a.lunar,b.lunar);assert.ok(a.solar.longitudeCorrectionMinutes<0);assert.ok(a.solar.equationOfTimeMinutes<0);
});
test('范围分组及秒级额外末端分别对应本候选起止，UTC数值仅来自起点',()=>{
 for(const extra of [{date:'2000-01-01',time:'00:00',rangeEnd:'2000-01-02T00:00',recordBasis:'standard-beijing'},{date:'2000-01-01',time:'10:59:30',rangeEnd:'2000-01-01T11:00:40',recordBasis:'standard-beijing'},{date:'1991-04-14',time:'02:30',rangeEnd:'1991-04-14T03:15'}]){const p=build(extra);for(const c of p.candidates){const r=reviewZiweiCandidateTime(c,p.input);assert.equal(r.status,'ready',JSON.stringify(r));assert.equal(r.recordStart,c.recordRangeStart);assert.equal(r.recordEnd,c.recordRangeEnd);assert.equal(r.instant,c.time.instant);assert.equal(r.inputEnd,p.input.rangeEnd.length===16?p.input.rangeEnd+':00':p.input.rangeEnd);}}
});
test('农历原输入与折合记录分列；已存公历记录不对应时暂停',()=>{
 const p=build({calendarType:'lunar',lunarYear:2023,lunarMonth:2,lunarDay:16,isLeapMonth:true,time:'12:00',recordBasis:'standard-beijing',calculationBasis:'standard-beijing'}),r=reviewZiweiCandidateTime(p.candidates[0],p.input);assert.equal(r.status,'ready');assert.match(r.calendar.inputLabel,/闰2月16日/);assert.equal(r.recordStart,'2023-04-06T12:00:00');assert.equal(reviewZiweiCandidateTime(p.candidates[0],{...p.input,wallTime:'2023-04-07T12:00'}).status,'held');
});
test('缺项、陈旧范围、错误偏移/时刻/时辰及错置校正量保持待核，不用另一方资料填补',()=>{
 const mutations=[(c,i)=>{i.wallTime='1991-09-16T01:30';},c=>{c.recordRangeEnd='1991-09-15T02:30:00';},c=>{c.time.recordOffset='+07:00';},c=>{c.time.recordOffsetMinutes=420;},c=>{c.time.instant='1991-09-14T00:00:00.000Z';},c=>{c.time.standardTime='1991-09-15T07:30:00';},c=>{c.time.correctionMinutes=99;},c=>{c.time.calculationTime='1991-09-15T07:30:00';},c=>{c.time.hour='午时';},c=>{c.options.timeIndex=6;},c=>{c.options.config.dayDivide='forward';},c=>{c.time.policyLabel='23点换日';},(c,i)=>{i.recordBasis='unknown';},(c,i)=>{i.calculationBasis='standard-beijing';}];
 for(const mutate of mutations){const p=build(),c=p.candidates[0],i={...p.input};mutate(c,i);assert.equal(reviewZiweiCandidateTime(c,i).status,'held');}
 const p=build({date:'2000-01-01',time:'12:00',calculationBasis:'true-solar',longitude:120});for(const key of ['longitude','longitudeCorrectionMinutes','equationOfTimeMinutes','totalCorrectionMinutes','trueSolarTime','meanSolarTime','source']){const c=JSON.parse(JSON.stringify(p.candidates[0]));c.time.solar[key]=typeof c.time.solar[key]==='number'?99:'wrong';assert.equal(reviewZiweiCandidateTime(c,p.input).status,'held');}
 assert.equal(reviewZiweiCandidateTime(null,base).status,'held');assert.equal(reviewZiweiCandidateTime(build().candidates[0],null).status,'held');
});
test('未提供经度保持无太阳时，参考UTC或太阳时跨到1949不误作采用日期越界',()=>{
 const p=build({date:'1950-01-01',time:'00:00',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',longitude:-180}),r=reviewZiweiCandidateTime(p.candidates[0],p.input);assert.equal(r.status,'ready');assert.match(r.instant,/^1949-/);assert.match(r.solar.meanSolarTime,/^1949-/);assert.match(r.calculationTime,/^1950-/);const q=build();assert.equal(reviewZiweiCandidateTime(q.candidates[0],q.input).solar,null);
});
test('海外法定时区与已还原UTC+8口径分别保留，不把地区时区当成记录偏移',()=>{
 for(const recordBasis of ['legal-clock','standard-beijing']){const p=build({date:'2024-11-03',time:'01:30',timeZone:'America/New_York',recordBasis});for(const c of p.candidates){const r=reviewZiweiCandidateTime(c,p.input);assert.equal(r.status,'ready');assert.equal(r.recordTimeZone,'America/New_York');assert.equal(r.offset,'UTC'+c.time.recordOffset);if(recordBasis==='standard-beijing')assert.equal(r.offset,'UTC+08:00');}}
});
