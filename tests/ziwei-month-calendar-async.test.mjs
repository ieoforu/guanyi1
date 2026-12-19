import test from 'node:test';import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';import {readFileSync} from 'node:fs';
import {astro} from 'iztro';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';
import {buildZiweiMonthNavigation} from '../src/ziweiMonthNavigation.js';
import {buildZiweiMonthCalendar,buildZiweiMonthCalendarAsync} from '../src/ziweiMonthCalendar.js';
const make=extra=>buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',dayBoundary:'midnight',calculationBasis:'standard-beijing',...extra}).candidates[0];
const engine=createRequire(import.meta.url)('iztro/lib/astro/astro.js');
const immediate={yieldControl:()=>Promise.resolve()};
function instrument(){
 const saved=engine.withOptions;let queries=0,natal=0;
 engine.withOptions=(...args)=>{natal++;const c=saved(...args),h=c.horoscope;c.horoscope=(...qs)=>{queries++;return h.apply(c,qs);};return c;};
 return {get queries(){return queries;},get natal(){return natal;},restore(){engine.withOptions=saved;}};
}

test('取消相邻流月计算时不再等到整年算完，且不交付部分旧结果',async()=>{
 const c=make(),calls=instrument();try{
  const r=await buildZiweiMonthNavigation(c,'2023-04-01',0,{...immediate,shouldCancel:()=>calls.queries>=9});
  assert.equal(r.status,'cancelled');assert.deepEqual(r.rows,[]);assert.ok(calls.queries<=9,'cancel must be checked within a year; actual calls: '+calls.queries);
 }finally{calls.restore();}
});

test('同步与分批年历的八组完整结果和三份相邻月段逐字节一致',async()=>{
 // Only the leap birthday and the earlier birth-day slot changed since 1.144.
 const baseline=JSON.parse(readFileSync(new URL('./fixtures/ziwei-month-calendar-1.217.1.json',import.meta.url),'utf8'));
 const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
 for(const {kind,spec,sha256}of baseline.records){
  const c=buildProfessionalChart({...baseline.syntheticBase,...spec.extra}).candidates[0];
  if(kind==='calendar'){
   const calendar=buildZiweiMonthCalendar(c,spec.year,spec.timeIndex);
   if(spec.extra?.ageDivide==='birthday'){
    const ages=calendar.segments.map(s=>s.periods.age.nominalAge);
    assert.deepEqual([...new Set(ages)],[33,34]);
    assert.ok(ages.every((n,i)=>!i||n>=ages[i-1]));
   }
   if(spec.year===1950)assert.equal(calendar.segments[0].start,'1950-01-02');
   assert.equal(hash(calendar),sha256,JSON.stringify(spec));
   assert.equal(hash(await buildZiweiMonthCalendarAsync(c,spec.year,spec.timeIndex,immediate)),sha256,JSON.stringify(spec));
  }else assert.equal(hash(await buildZiweiMonthNavigation(c,spec.date,spec.timeIndex,immediate)),sha256,JSON.stringify(spec));
 }
});

test('每批至多八个边界计算，单年只排一次本命，进度逐点连续且不修改候选',async()=>{
 const c=make(),before=JSON.stringify(c),calls=instrument(),progress=[];let previous=0,maxBatch=0;
 try{
  const r=await buildZiweiMonthCalendarAsync(c,2023,0,{onProgress:p=>progress.push(p),yieldControl:async()=>{maxBatch=Math.max(maxBatch,calls.queries-previous);previous=calls.queries;}});
  maxBatch=Math.max(maxBatch,calls.queries-previous);assert.equal(calls.natal,1);assert.ok(maxBatch<=8);assert.ok(progress.length>8);
  assert.deepEqual(progress.map(p=>p.done),Array.from({length:progress.at(-1).total+1},(_,i)=>i));assert.ok(progress.every(p=>p.year===2023&&p.total===progress[0].total));
  assert.ok(r.segments.length);assert.equal(JSON.stringify(c),before);
 }finally{calls.restore();}
});

test('首次让出界面时已取消不启动引擎；批次取消与进度回调报错不交付半份年历',async()=>{
 const c=make(),calls=instrument();try{
  let stopped=false,r=await buildZiweiMonthCalendarAsync(c,2023,0,{shouldCancel:()=>stopped,yieldControl:async()=>{stopped=true;}});
  assert.deepEqual(r,{status:'cancelled',segments:[]});assert.equal(calls.natal,0);assert.equal(calls.queries,0);
  stopped=false;r=await buildZiweiMonthCalendarAsync(c,2023,0,{shouldCancel:()=>stopped,yieldControl:async()=>{if(calls.queries>=8)stopped=true;}});
  assert.deepEqual(r,{status:'cancelled',segments:[]});assert.equal(calls.queries,8);
  await assert.rejects(buildZiweiMonthCalendarAsync(c,2023,0,{...immediate,onProgress:p=>{if(p.done===1)throw new Error('合成进度异常');}}),/合成进度异常/);
 }finally{calls.restore();}
 const recovered=await buildZiweiMonthCalendarAsync(c,2023,0,immediate);assert.deepEqual(recovered,buildZiweiMonthCalendar(c,2023,0));
});

test('计算开始后的输入修改不进入旧请求，下一次调用独立采用新输入',async()=>{
 const c=make(),expected=buildZiweiMonthCalendar(c,2023,0);let edited=false;
 const r=await buildZiweiMonthCalendarAsync(c,2023,0,{yieldControl:async()=>{if(!edited){edited=true;c.options.timeIndex=1;c.chart.palaces[0].name='本次临时修改';c.chart.rawDates.lunarDate.lunarDay=1;}}});
 assert.deepEqual(r,expected);assert.notDeepEqual(await buildZiweiMonthCalendarAsync(c,2023,0,immediate),expected);
});

test('不同出生设置与全局口径在批次之间交错，不改写已开始的年历配置',async()=>{
 const a=make({dayBoundary:'zi-start',horoscopeDivide:'exact',ageDivide:'birthday'}),b=make({date:'1987-03-22',gender:'女',algorithm:'default',transformationTable:'transcription'});
 const expectedA=buildZiweiMonthCalendar(a,2023,12),expectedB=buildZiweiMonthCalendar(b,2024,0),saved=astro.getConfig();let changed=false;
 try{
  const [left,right]=await Promise.all([
   buildZiweiMonthCalendarAsync(a,2023,12,{yieldControl:async()=>{if(!changed){changed=true;astro.config({dayDivide:'current',horoscopeDivide:'normal',ageDivide:'normal',language:'en-US'});}}}),
   buildZiweiMonthCalendarAsync(b,2024,0,immediate)
  ]);
  assert.deepEqual(left,expectedA);assert.deepEqual(right,expectedB);
 }finally{astro.resetConfig();astro.config(saved);}
 assert.deepEqual(astro.getConfig(),saved);
});
