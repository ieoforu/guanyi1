import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessional.js';
import {buildZiweiJointCalendar} from '../src/ziweiJointCalendar.js';
import {compareZiweiCandidates} from '../src/ziweiDynamics.js';
const input={date:'2024-02-09',time:'23:30',gender:'男',recordBasis:'standard-beijing',dayBoundary:'compare',calculationBasis:'standard-beijing'};
const late=()=>buildProfessionalChart(input);
const immediate={yieldControl:()=>Promise.resolve()};
const next=d=>new Date(Date.parse(d+'T00:00:00Z')+86400000).toISOString().slice(0,10);

test('全年共同边界覆盖整年，出生前待核；晚子时两种春节日期均保留',async()=>{
 const p=late(),before=JSON.stringify(p),r=await buildZiweiJointCalendar(p,'career',2024,12,immediate);
 assert.equal(r.status,'ready');assert.equal(r.segments[0].start,'2024-01-01');assert.equal(r.segments.at(-1).end,'2024-12-31');
 for(let i=1;i<r.segments.length;i++)assert.equal(r.segments[i].start,next(r.segments[i-1].end));
 const pre=r.segments[0];assert.equal(pre.status,'held');assert.ok(pre.states.every(s=>!s.available));
 assert.ok(r.segments.some(s=>s.start==='2024-02-09'));assert.ok(r.segments.some(s=>s.start==='2024-02-10'));
 for(const s of r.segments)for(let i=0;i<p.candidates.length;i++)if(s.states[i].available){
  const actual=professionalPeriods(p.candidates[i],s.end,12),stored=JSON.parse(s.states[i].signature).scopes;
  for(const [j,key] of ['decadal','age','yearly','monthly'].entries())assert.equal(actual[key].index,stored[j].index,`${s.end} ${key}`);
 }
 assert.equal(JSON.stringify(p),before);
});

test('相同事实候选可一致；相同查询错误单列待核，2099末不偷算2100',async()=>{
 const c=buildProfessionalChart({...input,date:'1990-06-15',time:'12:00',dayBoundary:'midnight'}).candidates[0],same={candidates:[c,{...c,id:'identical-facts'}]};
 const r=await buildZiweiJointCalendar(same,'career',2026,0,immediate);assert.ok(r.segments.every(s=>s.status==='same'));
 // Compare adopted decade frames and all independent source readings with
 // the original functional candidates, not only the joint software label.
 for(const s of [r.segments[0],r.segments[Math.floor(r.segments.length/2)],r.segments.at(-1)]){
  const direct=compareZiweiCandidates(same,'career',s.start,0);
  for(const key of ['sourceMonth','sourceFeixingMonth','sourceFeixingYear','sourceFeixingLayers'])assert.deepEqual(s[key],direct[key]);
 }
 const before=await buildZiweiJointCalendar(same,'career',1989,0,immediate);assert.equal(before.segments.length,1);assert.equal(before.segments[0].status,'held');
 const edge=await buildZiweiJointCalendar(late(),'career',2099,12,immediate),last=edge.segments.at(-1);
 assert.equal(last.start,'2099-12-31');assert.equal(last.end,'2099-12-31');assert.equal(last.status,'held');assert.equal(last.states[0].available,true);assert.equal(last.states[1].available,false);
});

test('取消后不交付部分旧结果，非法年份时辰及重复候选不进入计算',async()=>{
 const p=late();let cancel=false,progress=[];
 const r=await buildZiweiJointCalendar(p,'career',2024,0,{...immediate,onProgress:v=>{progress.push(v);cancel=true;},shouldCancel:()=>cancel});
 assert.equal(r.status,'cancelled');assert.deepEqual(r.segments,[]);assert.equal(progress.length,1);
 await assert.rejects(buildZiweiJointCalendar(p,'career',2100),/年份/);await assert.rejects(buildZiweiJointCalendar(p,'career',2024,13),/时辰/);
 await assert.rejects(buildZiweiJointCalendar({candidates:[p.candidates[0],p.candidates[0]]},'career',2024),/标识/);
});
