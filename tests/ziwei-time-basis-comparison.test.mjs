import test from 'node:test';
import assert from 'node:assert/strict';
import {compareZiweiTimeBases} from '../src/ziweiTimeBasisComparison.js';
import {buildProfessionalChart,BASIS_LABELS} from '../src/ziweiProfessional.js';
import {compareZiweiSynthesis} from '../src/ziweiSynthesisSensitivity.js';
const input={date:'2000-01-01',time:'12:00',gender:'女',recordBasis:'standard-beijing',dayBoundary:'compare',calculationBasis:'true-solar',longitude:104.065735},immediate={yieldControl:()=>Promise.resolve()};
const run=(extra={},options=immediate)=>compareZiweiTimeBases({...input,...extra},options);

test('同一记录仅切换时间基准，四份结果与独立排盘一致，保留算法四化等配置且不改输入',async()=>{
 const source={...input,algorithm:'default',transformationTable:'transcription',yearDivide:'exact',horoscopeDivide:'exact',ageDivide:'birthday',leapRule:'same-month'},before=JSON.stringify(source),r=await compareZiweiTimeBases(source,immediate);
 assert.equal(r.groups.length,4);assert.equal(new Set(r.packet.candidates.map(c=>c.id)).size,r.packet.candidates.length);
 for(const g of r.groups){const p=buildProfessionalChart({...source,calculationBasis:g.basis});assert.equal(g.status,'ready');assert.equal(g.candidates.length,p.candidates.length);for(let i=0;i<p.candidates.length;i++){assert.deepEqual(g.candidates[i].chart,p.candidates[i].chart);assert.deepEqual(g.candidates[i].options,p.candidates[i].options);assert.deepEqual(g.candidates[i].time,p.candidates[i].time);assert.ok(g.candidates[i].comparisonLabel.includes(BASIS_LABELS[g.basis]));}}
 assert.equal(JSON.stringify(source),before);assert.equal(r.score,undefined);
});
test('成都午时校正跨时辰，逐宫差异包括命身宫，未变化口径仍各自保留',async()=>{
 const r=await run();assert.equal(r.natalGroups.length,2);assert.deepEqual(r.natalGroups.map(g=>g.members.length),[2,2]);const d=r.natalGroups[1].differences;assert.ok(d.summary.some(d=>d.key==='life'&&d.left==='午'&&d.right==='未'));assert.ok(d.summary.some(d=>d.key==='body'));assert.equal(d.palaces.length,12);assert.equal(r.packet.candidates.length,4);
});
test('午夜校正到前日，0点和23点换日分别排出，不把校正时间再当作原记录',async()=>{
 const r=await run({time:'00:20'});for(const g of r.groups.filter(g=>['mean-solar','true-solar'].includes(g.basis))){assert.equal(g.candidates.length,2);assert.ok(g.candidates.every(c=>c.time.calculationTime.startsWith('1999-12-31T23:')));assert.ok(g.candidates.every(c=>c.time.standardTime==='2000-01-01T00:20:00'));assert.deepEqual(g.candidates.map(c=>c.time.policy),['midnight','zi-start']);}assert.equal(r.packet.candidates.length,6);
});
test('夏令时先还原UTC+8，当地钟表口径另保留原记录，太阳时不重复扣减',async()=>{
 const r=await run({date:'1990-06-15',recordBasis:'legal-clock',longitude:120}),by=k=>r.groups.find(g=>g.basis===k).candidates[0];assert.equal(by('standard-beijing').time.calculationTime,'1990-06-15T11:00:00');assert.equal(by('local-clock').time.calculationTime,'1990-06-15T12:00:00');assert.equal(by('mean-solar').time.calculationTime,'1990-06-15T11:00:00');assert.ok(by('true-solar').time.calculationTime.startsWith('1990-06-15T10:59:'));assert.ok(r.packet.candidates.every(c=>c.time.recordOffsetMinutes===540));
});
test('回拨的两个绝对时刻和范围跨时辰候选保留独立身份，同盘面不吞掉记录差别',async()=>{
 const r=await run({date:'1991-09-15',time:'01:30',recordBasis:'legal-clock',longitude:120});assert.ok(r.groups.every(g=>g.candidates.length===2));assert.equal(r.packet.candidates.length,8);assert.equal(new Set(r.packet.candidates.map(c=>c.id)).size,8);const local=r.groups.find(g=>g.basis==='local-clock');assert.equal(local.candidates[0].time.calculationTime,local.candidates[1].time.calculationTime);assert.notEqual(local.candidates[0].time.instant,local.candidates[1].time.instant);
 const range=await run({time:'08:59',rangeEnd:'2000-01-01T09:01'});assert.deepEqual(range.groups.map(g=>g.candidates.length),[2,2,1,1]);assert.equal(range.groups[2].candidates[0].recordRangeEnd,'2000-01-01T09:01:00');
});
test('经度缺失只暂缓太阳时，记录未知或不存在则不生成虚假的一致盘',async()=>{
 const missing=await run({longitude:''});assert.deepEqual(missing.groups.map(g=>g.status),['ready','ready','held','held']);assert.equal(missing.packet.candidates.length,2);assert.ok(missing.groups.slice(2).every(g=>/经度/.test(g.reason)));
 for(const extra of [{recordBasis:'unknown'},{date:'1991-04-14',time:'02:30',recordBasis:'legal-clock'}]){const r=await run(extra);assert.equal(r.status,'held');assert.deepEqual(r.packet.candidates,[]);assert.deepEqual(r.natalGroups,[]);assert.ok(r.groups.every(g=>g.status==='held'));}
});
test('提交快照在首个异步让出前固定，取消不返回半份对照',async()=>{
 const source={...input};let n=0;const r=await compareZiweiTimeBases(source,{yieldControl:async()=>{source.time='01:00';},onProgress:()=>n++});assert.equal(n,4);assert.equal(r.groups[0].candidates[0].time.calculationTime,'2000-01-01T12:00:00');let cancel=false;const stopped=await run({}, {...immediate,onProgress:()=>cancel=true,shouldCancel:()=>cancel});assert.equal(stopped.status,'cancelled');assert.deepEqual(stopped.groups,[]);assert.deepEqual(stopped.packet.candidates,[]);
});
test('跨基准候选接入主题论证，各自独立计算同一查询且标签和待核仍保留',async()=>{
 const r=await run(),before=JSON.stringify(r),s=await compareZiweiSynthesis(r.packet,'career','2027-06-15',0,immediate);assert.equal(s.status,'ready');const anchor=s.rows.find(r=>r.id==='anchor');assert.equal(anchor.values.length,4);assert.ok(anchor.values.every(v=>/北京时间|当地钟表时|地方平太阳时|真太阳时/.test(v.label)));assert.equal(anchor.hasDifferences,true);assert.ok(s.argumentSteps.length);const money=await compareZiweiSynthesis(r.packet,'money','2027-06-15',0,immediate);assert.equal(money.rows.find(r=>r.id==='source:money:temperament').status,'held');assert.equal(JSON.stringify(r),before);
});
