import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods,buildTopicReading,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {reviewFeixingChildhood,buildFeixingChildhoodSynthesis} from '../src/ziweiFeixingChildhood.js';
import {FEIXING_REFERENCE_TABLE} from '../src/ziweiFeixing.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
import {compareZiweiSynthesis} from '../src/ziweiSynthesisSensitivity.js';
const input={date:'1990-06-15',time:'14:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},c=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
const read=(a,date='1991-07-01',ti=0)=>reviewFeixingChildhood(a,date,ti,professionalPeriods(a,date,ti));

test('第二限前包括起运前童限及命宫首限，均核夫妻原位与父母起点，第二限开始即停用',()=>{
 const a=c();for(const [date,status] of [['1990-07-01','ready'],['1993-07-01','ready'],['1994-07-01','ready'],['2003-07-01','ready'],['2004-07-01','not-applicable']]){const r=read(a,date);assert.equal(r.status,status);assert.equal(r.scope.firstAge,5);assert.equal(r.scope.secondAge,15);if(status==='ready'){assert.equal(r.spouse.name,'夫妻');assert.equal(r.parent.name,'父母');assert.equal(r.flights.length,4);assert.deepEqual(r.flights.map(e=>e.star),FEIXING_REFERENCE_TABLE[r.spouse.stem]);assert.ok(r.flights.every(e=>e.from==='夫妻'));}else assert.deepEqual(r.flights,[]);}
 assert.equal(read(a,'1991-07-01').software.name,'童限');assert.equal(read(a,'2000-07-01').software.name,'大限');assert.equal(read(a,'2000-07-01').software.palace.name,'命宫');
});

test('五局和男女顺逆的首两限门槛从当前候选核自洽，不把局数借成作者历法',()=>{
 const seen=new Set();for(const gender of ['男','女'])for(let hour=0;hour<24;hour+=2){const a=c({gender,time:String(hour).padStart(2,'0')+':30'}),v=a.decades[0].ageRange[0],r=read(a);seen.add(v);assert.equal(r.status,'ready');assert.equal(r.scope.firstAge,v);assert.equal(r.scope.secondAge,v+10);assert.deepEqual(r.scope.secondRange,a.decades[1].ageRange);assert.match(r.boundary,/年龄.*沿当前候选软件前提/);assert.equal(read(a,(1989+v+10)+'-07-01').status,'not-applicable');}assert.deepEqual([...seen].sort(),[2,3,4,5,6]);
});

test('软件缺童限或错误宫名、干支、承星只令对照待核，参考夫妻四化仍保留',()=>{
 const a=c(),date='1991-07-01',original=read(a,date);for(const mutate of [h=>delete h.decadal,h=>h.decadal.index=99,h=>h.decadal.name='大限',h=>h.decadal.heavenlyStem='坏',h=>h.decadal.mutagen[0]='假星']){const h=professionalPeriods(a,date);mutate(h);const r=reviewFeixingChildhood(a,date,0,h);assert.equal(r.status,'ready');assert.equal(r.software.status,'held');assert.deepEqual(r.flights,original.flights);assert.equal(r.software.samePalace,null);const s=buildFeixingChildhoodSynthesis(a,h,{date,timeIndex:0});assert.equal(s.findings[0].status,'held');assert.ok(s.evidence.some(e=>e.fact.scope==='natal-palace-reference'));}
 const h=professionalPeriods(a,date);delete h.monthly;assert.equal(reviewFeixingChildhood(a,date,0,h).status,'ready');
});

test('生日虚岁口径与晚子年界保留采用前提，软件零岁及日期年龄错配不套入少小限',()=>{
 const born=c({ageDivide:'birthday'});assert.equal(read(born,'1990-06-15',born.options.timeIndex).status,'held');const birthday=read(born,'2004-06-15'),normal=read(c(),'2004-06-15');assert.equal(birthday.status,'ready');assert.equal(normal.status,'not-applicable');assert.match(birthday.scope.ageRule,/生日/);
 const current=read(c(),'2004-01-21',12),forward=read(c({dayBoundary:'zi-start'}),'2004-01-21',12);assert.equal(current.status,'ready');assert.equal(forward.status,'not-applicable');assert.equal(forward.scope.effectiveDate,'2004-01-22');assert.equal(forward.scope.age,current.scope.age+1);
 const a=c(),date='1991-07-01';for(const mutate of [h=>h.age.nominalAge++,h=>h.solarDate='1991-07-02',h=>delete h.yearly]){const h=professionalPeriods(a,date);mutate(h);assert.equal(reviewFeixingChildhood(a,date,0,h).status,'held');}assert.equal(reviewFeixingChildhood(a,'1989-01-01',0,{}).status,'held');const late=c({dayBoundary:'zi-start'});assert.equal(reviewFeixingChildhood(late,'2099-12-31',12,professionalPeriods(late,'2099-12-31',0)).status,'held');
});

test('损坏候选局数、首限年龄、第二限宫序、性别、原位及生年时明确暂停',()=>{
 for(const mutate of [a=>a.chart.fiveElementsClass='水二局',a=>a.decades[0].ageRange[0]++,a=>a.decades[1].ageRange[0]++,a=>a.decades[1].index=99,a=>a.chart.gender='女',a=>a.chart.palaces[0].index=99,a=>a.chart.rawDates.chineseDate.yearly=[]]){const a=c(),h=professionalPeriods(a,'1991-07-01');mutate(a);assert.equal(reviewFeixingChildhood(a,'1991-07-01',0,h).status,'held');}assert.equal(reviewFeixingChildhood(null,'1991-07-01',0,null).status,'held');
});

test('成年第三限同到夫妻宫也不沿用少小限及父母起点，不把同宫等同同阶段',()=>{
 const a=c({gender:'女'}),date=(1989+a.decades[2].ageRange[0])+'-07-01',r=read(a,date);assert.equal(a.decades[2].palaceName,'夫妻');assert.equal(professionalPeriods(a,date).decadal.index,a.chart.palaces.find(p=>p.name==='夫妻').index);assert.equal(r.status,'not-applicable');assert.deepEqual(r.flights,[]);assert.match(r.reason,/不再将夫妻宫作为少小限/);const out=buildFeixingChildhoodSynthesis(a,professionalPeriods(a,date),{date,timeIndex:0});assert.equal(out.findings[0].status,'ready');assert.equal(out.findings[0].condition.reference,null);assert.ok(out.evidence.every(e=>e.id==='feixing:timing:childhood-scope'));
});

test('十四主题独立飞星视图接入少年条件，来源、门槛与软件对照分角色且物理事实去重',()=>{
 const a=c(),date='1991-07-01',h=professionalPeriods(a,date),before=JSON.stringify(a);for(const topic of PROFESSIONAL_TOPICS){const r=synthesizeZiweiTopic(buildTopicReading(a,topic.id,h,{date,timeIndex:0}),analyzeZiweiLayers(a,topic.id,h,fixtureLayerQuery(h))),f=r.findings.find(f=>f.id==='source:feixing:timing:childhood');assert.equal(f.status,'ready');assert.ok(f.source.url.endsWith('hot_189809.html'));assert.ok(r.methods.find(m=>m.id==='zhang-reference').findingIds.includes(f.id));const own=evidenceForZiweiFinding(r,f);assert.ok(own.every(e=>e.fact&&e.roles.length));assert.ok(own.some(e=>e.fact.scope==='feixing-childhood-adopted-scope'&&e.source.url.includes('iztro')));assert.ok(own.some(e=>e.fact.scope==='feixing-childhood-software-comparison'));assert.ok(own.some(e=>e.fact.scope==='feixing-childhood-observer'&&e.source.url.endsWith('hot_189809.html')));assert.equal(new Set(r.evidence.map(e=>e.id)).size,r.evidence.length);assert.equal(f.score,undefined);}assert.equal(JSON.stringify(a),before);assert.deepEqual(buildFeixingChildhoodSynthesis(a,h),{findings:[],evidence:[]});
});

test('真实出生时辰候选改变少小限原位、门槛或宫干承化，进入候选依据比较',async()=>{
 const p=buildProfessionalChart({...input,time:'08:59',rangeEnd:'1990-06-15T09:01'}),r=await compareZiweiSynthesis(p,'study','1991-07-01',0,{yieldControl:()=>Promise.resolve()}),row=r.rows.find(r=>r.id==='source:feixing:timing:childhood');assert.equal(row.status,'different');assert.equal(row.methodId,'zhang-reference');
});

