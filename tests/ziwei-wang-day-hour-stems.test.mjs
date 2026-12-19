import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessional.js';
import {reviewWangTiming,WANG_TIMING_SOURCE} from '../src/ziweiWangTiming.js';
import {LU_FLOW_STEMS_SOURCE} from '../src/ziweiLuFlowStems.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},candidate=e=>buildProfessionalChart({...input,...e}).candidates[0],read=(c,date,timeIndex=0,p=professionalPeriods(c,date,timeIndex))=>reviewWangTiming(c,date,timeIndex,p),rows=(r,name)=>r.flowRows.filter(r=>r.scope===name),fact=r=>r.map(r=>[r.stem,r.referenceGanzhi,r.branch]);
test('两种流时命宫起点只列计算候选，独立时干已核不自动解除宫位选法待核',()=>{const r=read(candidate(),'2027-06-15',3),h=r.rows.find(r=>r.key==='hourly');assert.equal(h.referenceStatus,'held');assert.equal(h.status,'held');assert.equal(h.agrees,null);assert.equal(h.alternatives.length,2);assert.deepEqual(h.alternatives.map(a=>a.id),['day-life-start','fixed-hour-branch']);assert.equal(h.alternatives[1].branch,'卯');assert.equal(h.softwareStatus,'ready');assert.ok(rows(r,'流时').every(r=>r.referenceStatus==='ready'));});
test('日干和五鼠遁时干独立核算，十三个查询时辰与软件已列结果对照且不改输入',()=>{
 const c=candidate(),date='2027-06-15',before=JSON.stringify(c);for(let h=0;h<13;h++){const r=read(c,date,h);assert.ok(rows(r,'流日').every(r=>r.referenceStatus==='ready'&&r.status==='ready'&&r.agrees));assert.ok(rows(r,'流时').every(r=>r.referenceStatus==='ready'&&r.status==='ready'&&r.agrees));}assert.equal(JSON.stringify(c),before);
});
test('23点换日先推进一次采用日，日干和子时与次日早子一致，不重复进日',()=>{
 const c=candidate({dayBoundary:'zi-start'}),late=read(c,'2024-02-09',12),next=read(c,'2024-02-10',0),again=read(c,'2024-02-10',12);assert.equal(late.scope.effectiveDate,'2024-02-10');assert.equal(late.scope.advanced,true);assert.deepEqual(fact(rows(late,'流日')),fact(rows(next,'流日')));assert.deepEqual(fact(rows(late,'流时')),fact(rows(next,'流时')));assert.notDeepEqual(fact(rows(late,'流日')),fact(rows(again,'流日')));assert.ok(rows(late,'流时').every(r=>r.stemRule.includes('不重复推进')));
});
test('0点换日的晚子保留当日，不能用另一换日候选的日干和时干',()=>{
 const c=candidate(),late=read(c,'2024-02-09',12),early=read(c,'2024-02-09',0),other=read(candidate({dayBoundary:'zi-start'}),'2024-02-09',12);assert.equal(late.scope.effectiveDate,'2024-02-09');assert.equal(late.scope.advanced,false);assert.deepEqual(fact(rows(late,'流日')),fact(rows(early,'流日')));assert.deepEqual(fact(rows(late,'流时')),fact(rows(early,'流时')));assert.notDeepEqual(fact(rows(late,'流日')),fact(rows(other,'流日')));
});
test('软件日时宫序、干支被替换时不反向污染独立日干时干，软件对照单独暂停',()=>{
 const c=candidate(),date='2027-06-15',own=read(c,date,3);for(const key of ['daily','hourly'])for(const mutate of [p=>p.index=(p.index+1)%12,p=>p.heavenlyStem=p.heavenlyStem==='甲'?'乙':'甲']){const p=professionalPeriods(c,date,3);mutate(p[key]);const r=read(c,date,3,p),name=key==='daily'?'流日':'流时';assert.deepEqual(fact(rows(r,name)),fact(rows(own,name)));assert.ok(rows(r,name).every(r=>r.referenceStatus==='ready'&&r.status==='held'&&r.agrees===null&&r.softwareBranch===null));}
});
test('缺软件日时层或流曜清单仍保留可算干支和文献查表位置，不以缺失伪造差异',()=>{
 const c=candidate(),date='2027-06-15';for(const missing of ['daily','hourly']){const p=professionalPeriods(c,date);delete p[missing];const r=read(c,date,0,p),name=missing==='daily'?'流日':'流时';assert.ok(rows(r,name).every(r=>r.referenceStatus==='ready'&&r.referenceGanzhi&&r.branch&&r.status==='held'&&r.agrees===null));}
});
test('闰月命宫推法待核不阻止独立日时干支，各项出处保持分开而不解除待核',()=>{
 const r=read(candidate(),'2023-04-01',5);assert.equal(r.dayHeld,true);assert.equal(r.rows.length,1);assert.ok(rows(r,'流日').every(r=>r.stemSource.url===WANG_TIMING_SOURCE.url&&r.stemRule.includes('lunar-javascript 1.7.8')));assert.ok(rows(r,'流时').every(r=>r.stemSource.url===LU_FLOW_STEMS_SOURCE.url&&r.stemRule.includes('五鼠遁')&&r.referenceStatus==='ready'));assert.ok(rows(r,'流月').every(r=>r.referenceStatus==='held'));assert.match(r.reason,/不解除/);assert.match(r.boundary,/不能据此认定两书/);
});
