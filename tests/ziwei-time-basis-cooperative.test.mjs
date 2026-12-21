import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
import {buildProfessionalChart,buildProfessionalChartAsync} from '../src/ziweiProfessional.js';
import {compareZiweiTimeBases} from '../src/ziweiTimeBasisComparison.js';
const fixtures=JSON.parse(readFileSync(new URL('./fixtures/ziwei-time-bases-1.158.json',import.meta.url),'utf8'));
// Reproduce the original brightness convention and omit its new selector from this legacy snapshot.
for(const f of fixtures)f.input.brightnessTable='iztro';
const immediate={yieldControl:()=>Promise.resolve()},input=fixtures[0].input;
// Keep the pre-1.159 fixture's complete chart/period comparison unchanged.
// 1.184 adds clockSegments to group coverage; its contents have independent
// range-coverage tests, so exclude only that new field from the legacy hash.
// 1.217 exposes the derived local clock separately and updates the message
// for missing region coordinates. The original payload still has to match.
const hash=r=>{
 const legacy=JSON.parse(JSON.stringify(r),(key,value)=>{
  if(key==='localTime'||key==='brightnessTable')return undefined;
  if(value==='太阳时排盘需要出生地区提供代表经度。请选择具体地区，或改用钟表时间基准。')return '太阳时排盘需要出生地经度，请选择地区或手动填写。';
  return value;
 });
 for(const g of legacy.groups||[])if(g.rangeCoverage)delete g.rangeCoverage.clockSegments;
 return createHash('sha256').update(JSON.stringify(legacy)).digest('hex');
};

test('五组改动前完整对照输出保持逐字一致，含全天范围、夏令时空缺/回拨、农历与缺经度',async()=>{
 for(const f of fixtures){const r=await compareZiweiTimeBases(f.input,immediate);assert.equal(hash(r),f.sha256,f.name);assert.equal(r.packet.candidates.length,f.candidates,f.name);}
});
test('同一枚举器生成同步和异步盘；样本每批不超过32分钟，逐盘让出，秒级范围终点仍完整',async()=>{
 const submitted={...input,time:'08:59:30',rangeEnd:'2000-01-01T11:01:45'},progress=[];
 const sync=buildProfessionalChart(submitted),asyncResult=await buildProfessionalChartAsync(submitted,{...immediate,onProgress:p=>progress.push(p)});
 assert.equal(asyncResult.status,'ready');assert.equal(JSON.stringify(asyncResult.packet),JSON.stringify(sync));
 const samples=progress.filter(p=>p.phase==='samples'),charts=progress.filter(p=>p.phase==='charts');let last=0;
 for(const p of samples){assert.ok(p.processed-last>0&&p.processed-last<=32);last=p.processed;assert.equal(p.total,sync.rangeCoverage.samples);}
 assert.equal(last,sync.rangeCoverage.samples);assert.equal(charts.length,sync.candidates.length);assert.deepEqual(charts.map(p=>p.processed),charts.map((_,i)=>i+1));assert.equal(sync.rangeCoverage.end,'2000-01-01T11:01:45');
});
test('首个时间基准未算完即可取消，既不等四份基准完成，也不交付部分候选',async()=>{
 let cancel=false,done=0;const details=[];
 const r=await compareZiweiTimeBases(input,{...immediate,shouldCancel:()=>cancel,onProgress:()=>done++,onDetail:p=>{details.push(p);cancel=true;}});
 assert.equal(done,0);assert.equal(details.length,1);assert.equal(details[0].phase,'samples');assert.equal(details[0].processed,32);assert.equal(details[0].label,'北京时间');assert.deepEqual(r,{status:'cancelled',groups:[],natalGroups:[],packet:{candidates:[]}});
});
test('已算出部分候选或后续基准才取消，仍丢弃整轮结果；初始取消不碰输入或调度',async()=>{
 for(const stop of [p=>p.phase==='charts'&&p.processed===2,p=>p.basis==='local-clock'&&p.phase==='samples']){
  let cancel=false;const r=await compareZiweiTimeBases(input,{...immediate,shouldCancel:()=>cancel,onDetail:p=>{if(stop(p))cancel=true;}});assert.equal(r.status,'cancelled');assert.deepEqual(r.packet.candidates,[]);assert.deepEqual(r.groups,[]);
 }
 let yielded=0;assert.deepEqual(await buildProfessionalChartAsync(null,{shouldCancel:()=>true,yieldControl:async()=>yielded++}),{status:'cancelled',packet:null});assert.equal(yielded,0);
});
test('异步排盘在让出前固定完整出生输入，运行中改日期与口径不污染后续样本',async()=>{
 const submitted={...input,time:'08:59',rangeEnd:'2000-01-01T09:01'},expected=JSON.stringify(buildProfessionalChart(submitted));
 const r=await buildProfessionalChartAsync(submitted,{yieldControl:async()=>{submitted.date='2008-02-03';submitted.gender='男';submitted.rangeEnd='invalid';submitted.algorithm='default';submitted.longitude=120;}});
 assert.equal(r.status,'ready');assert.equal(JSON.stringify(r.packet),expected);
});
test('时间基准整组快照不被后续批次的外部修改替换',async()=>{
 const submitted=structuredClone(fixtures[1].input);let changed=false;
 const r=await compareZiweiTimeBases(submitted,{...immediate,onDetail:()=>{if(!changed){changed=true;submitted.date='2000-01-01';submitted.time='12:00';submitted.rangeEnd='';submitted.recordBasis='standard-beijing';}}});assert.equal(hash(r),fixtures[1].sha256);assert.equal(changed,true);
});
test('引擎输入错误与控制回调异常分开，不把调度或进度代码故障伪装成四份待核',async()=>{
 const bad=await buildProfessionalChartAsync({...input,gender:''},immediate);assert.equal(bad.status,'failed');assert.equal(bad.packet,null);assert.match(bad.error.message,/性别/);
 const boom=new Error('control failed');await assert.rejects(buildProfessionalChartAsync(input,{...immediate,onProgress:()=>{throw boom;}}),e=>e===boom);
 await assert.rejects(compareZiweiTimeBases(input,{...immediate,onDetail:()=>{throw boom;}}),e=>e===boom);
 let yields=0;await assert.rejects(compareZiweiTimeBases(input,{yieldControl:async()=>{if(++yields===3)throw boom;}}),e=>e===boom);
 const held=await compareZiweiTimeBases({...input,gender:''},immediate);assert.equal(held.status,'held');assert.ok(held.groups.every(g=>g.status==='held'&&/性别/.test(g.reason)));
});
test('不存在的钟表样本同样分批并保留覆盖信息，不能因无候选而跳过取消点',async()=>{
 const submitted={...input,date:'1991-04-14',time:'02:00',rangeEnd:'1991-04-14T02:59',recordBasis:'legal-clock'},progress=[];
 const r=await buildProfessionalChartAsync(submitted,{...immediate,onProgress:p=>progress.push(p)});assert.equal(r.status,'ready');assert.equal(r.packet.invalidSamples,60);assert.equal(r.packet.rangeCoverage.samples,60);assert.deepEqual(progress.map(p=>p.processed),[32,60]);assert.equal(r.packet.candidates.length,0);
});
