import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessional.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {buildZiweiQuestionPeriodReading} from '../src/ziweiQuestionPeriodReading.js';
import {buildZiweiQuestionPeriodComparison,compareZiweiQuestionPeriodRecords} from '../src/ziweiQuestionPeriodComparison.js';
const input={date:'1990-06-15',time:'23:30',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'compare'},packet=()=>buildProfessionalChart(input),date='2027-06-15',fast={yieldControl:()=>Promise.resolve()};
const ask=(range='2027年3月1日至2027年3月3日')=>interpretZiweiQuestion({question:range+'能正式晋升吗？',criterion:range+'正式职级提高',referenceDate:'2026-12-03'});
const run=(p=packet(),i=ask(),year=2027,hour=0,options=fast)=>buildZiweiQuestionPeriodComparison(p,i,'career','promotion',year,hour,date,options);
const individual=async(c,i=ask(),year=2027,hour=0)=>buildZiweiQuestionPeriodReading(c,i,'career','promotion',year,hour,date,fast);
test('逐候选独立计算同一闭合期限，联合段中的四化仍对应各自实际原位',async()=>{
 const p=packet(),i=ask(),before=JSON.stringify([p,i]),r=await run(p,i);assert.equal(r.status,'ready');assert.ok(r.segments.every(s=>s.status==='different'));assert.equal(r.segments[0].start,'2027-03-01');assert.equal(r.segments.at(-1).end,'2027-03-03');
 for(const s of r.segments)for(const f of s.facets)for(const v of f.values){const c=p.candidates.find(c=>c.id===v.candidateId),actual=analyzeZiweiLayers(c,'career',professionalPeriods(c,s.start),{date:s.start,timeIndex:0}).scopes.find(s=>s.key===f.key);assert.deepEqual(v.scope.rows.map(r=>[r.star,r.kind,r.branchIndex,r.layerPalace]),actual.rows.map(r=>[r.star,r.kind,r.branchIndex,r.layerPalace]));}
 assert.equal(JSON.stringify([p,i]),before);assert.equal(r.score,undefined);assert.equal(r.archive,undefined);
});
test('两种晚子换日的春节边界取并集，不按各自段号错位比较',async()=>{
 const r=await run(packet(),ask('2024年2月8日至2024年2月11日'),2024,12),starts=r.segments.map(s=>s.start);assert.ok(starts.includes('2024-02-09'));assert.ok(starts.includes('2024-02-10'));assert.equal(r.segments[0].start,'2024-02-08');assert.equal(r.segments.at(-1).end,'2024-02-11');
});
test('相同结构不因段首查询日期或展示顺序不同伪造差异',async()=>{
 const a=await individual(packet().candidates[0]),b=structuredClone(a);for(const s of b.segments){s.scopes.reverse();for(const l of s.scopes){l.queryDate='不同显示日期';l.rows.reverse();}}
 const r=compareZiweiQuestionPeriodRecords([{id:'a',label:'a',result:a},{id:'b',label:'b',result:b}]);assert.ok(r.segments.every(s=>s.status==='same'));assert.ok(r.segments.every(s=>s.facets.every(f=>!f.hasDifferences)));
});
test('第三份资料不足使整项待核，前两份已知差异继续保留',async()=>{
 const p=packet(),a=await individual(p.candidates[0]),b=await individual(p.candidates[1]),r=compareZiweiQuestionPeriodRecords([{id:'a',result:a},{id:'b',result:b},{id:'missing',reason:'本候选缺少本层资料',result:null}]);assert.ok(r.segments.every(s=>s.status==='held'));assert.ok(r.segments.some(s=>s.hasDifferences));assert.ok(r.segments.every(s=>s.facets.every(f=>f.values[2].status==='held')));
 const both=compareZiweiQuestionPeriodRecords([{id:'a',reason:'相同报错'},{id:'b',reason:'相同报错'}]);assert.equal(both.status,'held');assert.deepEqual(both.segments,[]);
});
test('真实未起大限与缺资料不同；重复或损坏层次也不当作已核',async()=>{
 const c=buildProfessionalChart({...input,date:'2024-06-15',time:'12:00',dayBoundary:'midnight'}).candidates[0],i=ask('2024年7月1日至2024年7月2日'),a=await individual(c,i,2024),b=structuredClone(a);assert.equal(a.segments[0].scopes.find(s=>s.key==='decadal').status,'not-started');let r=compareZiweiQuestionPeriodRecords([{id:'a',result:a},{id:'b',result:b}]);assert.equal(r.segments[0].facets.find(f=>f.key==='decadal').status,'same');
 b.segments[0].scopes.find(s=>s.key==='decadal').status='held';r=compareZiweiQuestionPeriodRecords([{id:'a',result:a},{id:'b',result:b}]);assert.equal(r.segments[0].facets.find(f=>f.key==='decadal').status,'held');assert.equal(r.segments[0].facets.find(f=>f.key==='decadal').values[0].status,'not-started');
 b.segments[0].scopes.push(b.segments[0].scopes.find(s=>s.key==='monthly'));assert.equal(compareZiweiQuestionPeriodRecords([{id:'a',result:a},{id:'b',result:b}]).segments[0].facets.find(f=>f.key==='monthly').status,'held');
});
test('候选日期空档不被补成覆盖，共同段外的某份候选保持待核',async()=>{
 const raw=await individual(packet().candidates[0]),a=structuredClone(raw),b=structuredClone(raw);a.segments=[{...a.segments[0],start:'2027-03-01',end:'2027-03-02'},{...a.segments[0],start:'2027-03-05',end:'2027-03-06'}];b.segments=[{...b.segments[0],start:'2027-03-02',end:'2027-03-02'},{...b.segments[0],start:'2027-03-05',end:'2027-03-06'}];const r=compareZiweiQuestionPeriodRecords([{id:'a',result:a},{id:'b',result:b}]);assert.equal(r.segments[0].status,'held');assert.ok(!r.segments.some(s=>s.start==='2027-03-03'));assert.equal(r.segments.at(-1).status,'same');
});
test('取消后不交付已算部分，错误候选身份直接拒绝',async()=>{
 let cancel=false;const r=await run(packet(),ask(),2027,0,{...fast,onProgress:p=>{if(p.candidate===1&&p.done===p.total)cancel=true;},shouldCancel:()=>cancel});assert.equal(r.status,'cancelled');assert.deepEqual(r.segments,[]);const p=packet();p.candidates[1].id=p.candidates[0].id;await assert.rejects(run(p),/标识独立/);assert.throws(()=>compareZiweiQuestionPeriodRecords([{id:'same'},{id:'same'}]),/标识独立/);
});
