import test from 'node:test';
import assert from 'node:assert/strict';
import {Solar} from 'lunar-javascript';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessional.js';
import {buildZiweiJointCalendar} from '../src/ziweiJointCalendar.js';
import {compareZiweiCandidates} from '../src/ziweiDynamics.js';
import {buildWangTimingSynthesis,compareWangMonthReadings} from '../src/ziweiWangTimingSynthesis.js';
const input={date:'1990-06-15',time:'08:59',rangeEnd:'1990-06-15T09:01',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'};
const immediate={yieldControl:()=>Promise.resolve()},packet=extra=>buildProfessionalChart({...input,...extra});
const source=(c,date,timeIndex=0)=>buildWangTimingSynthesis(c,professionalPeriods(c,date,timeIndex),{date,timeIndex});
const invariant=f=>{const {queryDate,effectiveDate,...rest}=f.condition;return rest;};

test('全年共同分段逐段保留独立文献状态，日期末端与段内历法输入均保持对应',async()=>{
 const p=packet(),before=JSON.stringify(p),r=await buildZiweiJointCalendar(p,'career',2023,0,immediate);
 assert.ok(r.segments.length>12);assert.ok(r.segments.every(s=>s.sourceMonth.status==='different'));assert.match(r.boundary,/不把软件已核当作文献已核/);
 for(const s of r.segments){
  assert.equal(s.sourceMonth.values.length,2);
  for(const [i,c] of p.candidates.entries()){
   const value=s.sourceMonth.values[i],actual=source(c,s.end).findings[0];assert.equal(value.candidateId,c.id);assert.equal(value.available,true);assert.deepEqual(invariant({condition:value.fact.condition}),invariant(actual));
   const start=Solar.fromYmd(...s.start.split('-').map(Number)),end=Solar.fromYmd(...s.end.split('-').map(Number));
   for(let d=start.toYmd();d<=end.toYmd();d=Solar.fromYmd(...d.split('-').map(Number)).next(1).toYmd()){
    const l=Solar.fromYmd(...d.split('-').map(Number)).getLunar(),f=value.fact.condition;
    assert.equal(Math.abs(l.getMonth()),f.month,d);assert.equal(l.getMonth()<0,f.leap,d);assert.equal(l.getMonth()<0?(l.getDay()>15?'后半':'前半'):null,f.leapHalf,d);assert.equal(l.getYearZhi(),f.yearBranch,d);
   }
  }
 }
 assert.ok(r.segments.some(s=>s.start==='2023-04-06'));assert.equal(JSON.stringify(p),before);
});

test('软件一致与文献待核各自保留，相同出生闰月错误不变成文献一致',async()=>{
 const c=packet({date:'2023-04-01',time:'12:00',rangeEnd:undefined}).candidates[0],p={candidates:[c,{...c,id:'same-leap'}]},r=await buildZiweiJointCalendar(p,'career',2026,0,immediate);
 assert.ok(r.segments.every(s=>s.status==='same'));assert.ok(r.segments.every(s=>s.sourceMonth.status==='held'));assert.ok(r.segments.every(s=>s.sourceMonth.values.every(v=>!v.available&&v.fact===null&&v.text.includes('闰月'))));
 const current=compareZiweiCandidates(p,'career','2026-11-29');assert.equal(current.sourceMonth.status,'held');assert.ok(current.rows.every(r=>r.consistent));
});

test('同一候选事实可一致，出生前和2099晚子越界的文献状态仍分别待核',async()=>{
 const c=packet({rangeEnd:undefined}).candidates[0],same={candidates:[c,{...c,id:'same'}]};
 let r=await buildZiweiJointCalendar(same,'study',2026,0,immediate);assert.ok(r.segments.every(s=>s.sourceMonth.status==='same'));
 r=await buildZiweiJointCalendar(same,'study',1989,0,immediate);assert.equal(r.segments.length,1);assert.equal(r.segments[0].sourceMonth.status,'held');
 const p=packet({date:'2024-02-09',time:'23:30',rangeEnd:undefined,dayBoundary:'compare'});r=await buildZiweiJointCalendar(p,'career',2099,12,immediate);const last=r.segments.at(-1);assert.equal(last.start,'2099-12-31');assert.equal(last.sourceMonth.status,'held');assert.deepEqual(last.sourceMonth.values.map(v=>v.available),[true,false]);
});

test('晚子与立春的实际共同边界不被文献状态覆盖，起日和末日各自核算',async()=>{
 const p=packet({date:'1990-06-15',time:'23:30',rangeEnd:undefined,dayBoundary:'compare',horoscopeDivide:'exact'}),r=await buildZiweiJointCalendar(p,'move',2026,12,immediate);
 assert.ok(r.segments.some(s=>s.start==='2026-02-03'));assert.ok(r.segments.some(s=>s.start==='2026-02-04'));
 for(const s of r.segments)for(const [i,c] of p.candidates.entries()){
  const end=source(c,s.end,12).findings[0];assert.deepEqual(invariant({condition:s.sourceMonth.values[i].fact.condition}),invariant(end));
 }
});

test('结构事实与引用齐备才可比较，部分已核差异在待核总状态中保留',()=>{
 const p=packet(),a=source(p.candidates[0],'2026-11-29'),b=source(p.candidates[1],'2026-11-29'),held=structuredClone(a);held.findings[0].status='held';
 let r=compareWangMonthReadings([{candidateId:'a',result:a},{candidateId:'b',result:b},{candidateId:'c',result:held}]);assert.equal(r.status,'held');assert.equal(r.hasDifferences,true);assert.equal(r.values[2].fact,null);
 const missing=structuredClone(a);missing.evidence=[];r=compareWangMonthReadings([{candidateId:'a',result:missing},{candidateId:'b',result:missing}]);assert.equal(r.status,'held');assert.equal(r.hasDifferences,false);
 assert.equal(compareWangMonthReadings([{candidateId:'a',result:a}]).status,'held');assert.equal(compareWangMonthReadings([{candidateId:'a',result:a},{candidateId:'a',result:a}]).status,'held');
 const words=structuredClone(a);words.findings[0].text='不同说明';r=compareWangMonthReadings([{candidateId:'a',result:a},{candidateId:'b',result:words}]);assert.equal(r.status,'same');
});

test('切换年份或时辰后取消，不交付已计算的文献部分段落',async()=>{
 let cancel=false;const r=await buildZiweiJointCalendar(packet(),'career',2026,0,{...immediate,shouldCancel:()=>cancel,onProgress:p=>{if(p.phase==='segments')cancel=true;}});assert.equal(r.status,'cancelled');assert.deepEqual(r.segments,[]);
});
