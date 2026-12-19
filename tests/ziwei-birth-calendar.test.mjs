import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {resolveZiweiLunarInput,reviewZiweiBirthCalendar} from '../src/ziweiBirthCalendar.js';
import {birthWallTime,buildProfessionalChart,buildProfessionalChartAsync} from '../src/ziweiProfessional.js';
const input={calendarType:'lunar',lunarYear:2023,lunarMonth:2,lunarDay:16,isLeapMonth:true,time:'00:30',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'};
const fixture=JSON.parse(readFileSync(new URL('./fixtures/ziwei-hko-calendar-2023.json',import.meta.url),'utf8'));
test('所核七个普通月与闰月日期对应香港天文台外部样例，不以库自身反算作为期望值',()=>{
 assert.equal(fixture.cases.length,7);assert.match(fixture.source.url,/data\.weather\.gov\.hk/);
 for(const c of fixture.cases){const i={...input,lunarYear:c.year,lunarMonth:c.month,lunarDay:c.day,isLeapMonth:c.leap},before=JSON.stringify(i),r=resolveZiweiLunarInput(i);assert.equal(r.wallTime,c.solar+'T00:30',c.locator);assert.equal(birthWallTime(i),r.wallTime);assert.equal(buildProfessionalChart(i).candidates[0].options.dateStr,c.solar);assert.equal(JSON.stringify(i),before);}
 assert.equal(resolveZiweiLunarInput({...input,lunarYear:'2023',lunarMonth:'2',lunarDay:'16'}).wallTime,'2023-04-06T00:30');
 assert.equal(resolveZiweiLunarInput({...input,isLeapMonth:undefined,lunarDay:1}).wallTime,'2023-02-20T00:30');
});
test('非法月份符号、未明确闰标及不存在的日数分别拒绝，不翻转成另一种月份',async()=>{
 for(const i of [{lunarMonth:-2,isLeapMonth:false},{lunarMonth:-2,isLeapMonth:true},{lunarMonth:0},{lunarMonth:13},{lunarMonth:2.5},{lunarMonth:true},{isLeapMonth:'false'},{isLeapMonth:null},{lunarDay:0},{lunarDay:1.5},{lunarYear:1949},{lunarYear:2100}])assert.throws(()=>birthWallTime({...input,...i}));
 assert.throws(()=>birthWallTime({...input,lunarDay:30}),/2023年闰2月共29天.*1—29日/);
 assert.throws(()=>birthWallTime({...input,lunarYear:2024}),/没有闰2月.*核对/);
 assert.throws(()=>buildProfessionalChart({...input,rangeEnd:'2023-04-06T01:00'}),/时间范围比较请先切换为公历输入/);
 const r=await buildProfessionalChartAsync({...input,lunarDay:30},{yieldControl:()=>Promise.resolve()});assert.equal(r.status,'failed');assert.equal(r.packet,null);assert.match(r.error.message,/共29天/);
});
test('原农历、折合公历和太阳时跨日分别保留，晚子换日不反写原输入',()=>{
 const p=buildProfessionalChart({...input,time:'01:30',longitude:90,calculationBasis:'mean-solar',dayBoundary:'compare'}),before=JSON.stringify(p),review=reviewZiweiBirthCalendar(p);
 assert.equal(review.status,'ready');assert.equal(review.inputLabel,'农历 2023年闰2月16日 · 01:30:00');assert.equal(review.gregorianRecord,'2023-04-06 01:30:00');assert.equal(p.candidates.length,2);
 assert.ok(p.candidates.every(c=>c.time.calculationTime==='2023-04-05T23:30:00'));assert.deepEqual(p.candidates.map(c=>c.chart.rawDates.lunarDate.lunarDay),[15,16]);assert.deepEqual(p.candidates.map(c=>c.options.config.dayDivide),['current','forward']);assert.equal(JSON.stringify(p),before);
 const next=buildProfessionalChart({...input,time:'23:30',longitude:150,calculationBasis:'mean-solar'});assert.equal(next.candidates[0].time.calculationTime,'2023-04-07T01:30:00');assert.equal(next.candidates[0].chart.rawDates.lunarDate.lunarDay,17);assert.equal(reviewZiweiBirthCalendar(next).day,16);
});
test('原始农历与提交记录身份不符时明确待核，不以当前表单或重新换算值悄悄覆盖',()=>{
 const p=buildProfessionalChart(input);p.input.wallTime='2023-04-05T00:30';const before=JSON.stringify(p),r=reviewZiweiBirthCalendar(p);assert.equal(r.status,'held');assert.match(r.reason,/不对应/);assert.equal(JSON.stringify(p),before);assert.equal(reviewZiweiBirthCalendar(null),null);assert.equal(reviewZiweiBirthCalendar({input:{calendarType:'solar'}}),null);
 delete p.input.wallTime;assert.equal(reviewZiweiBirthCalendar(p).status,'held');
});
