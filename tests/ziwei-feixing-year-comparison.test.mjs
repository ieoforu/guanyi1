import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {buildFeixingYearSynthesis,compareFeixingYearReadings} from '../src/ziweiFeixingTimingSynthesis.js';
import {compareZiweiCandidates} from '../src/ziweiDynamics.js';
import {buildZiweiJointCalendar} from '../src/ziweiJointCalendar.js';
import {reviewFeixingYear} from '../src/ziweiFeixingYear.js';
const input={date:'1990-06-15',time:'14:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'};
const packet=()=>buildProfessionalChart({...input,time:'08:59',rangeEnd:'1990-06-15T09:01'}),date='2026-11-29',topic=PROFESSIONAL_TOPICS.find(t=>t.id==='career');
const c=()=>buildProfessionalChart(input).candidates[0];
const record=(a,id,periods=professionalPeriods(a,date))=>({candidateId:id,result:buildFeixingYearSynthesis(a,topic,periods,{date,timeIndex:0})});

test('年度候选比较分开年宫原位与论事宫四化，真实时辰差异各有依据',()=>{
 const p=packet(),before=JSON.stringify(p),r=compareZiweiCandidates(p,'career',date).sourceFeixingYear;
 assert.equal(r.status,'different');assert.equal(r.facets.length,2);assert.ok(r.facets.every(f=>f.status==='different'&&f.values.every(v=>v.available&&v.checks.length&&v.fact)));
 assert.equal(JSON.stringify(p),before);assert.equal(r.score,undefined);
 const same=compareFeixingYearReadings([record(c(),'a'),record(c(),'b')]);assert.equal(same.status,'same');assert.ok(same.facets.every(f=>!f.hasDifferences));
});

test('同样缺失、缺标识、重复候选及缺一项年度依据均不计一致',()=>{
 const a=record(c(),'a'),b=record(c(),'b');
 for(const records of [[],[a],[a,a],[a,{...b,candidateId:''}],[a,{...b,candidateId:undefined}],[{candidateId:'a'},{candidateId:'b'}]])assert.equal(compareFeixingYearReadings(records).status,'held');
 const missing=structuredClone(b);missing.result.findings=missing.result.findings.filter(f=>f.id.endsWith('yearly-frame'));
 const r=compareFeixingYearReadings([a,missing]);assert.equal(r.status,'held');assert.equal(r.facets[0].status,'same');assert.equal(r.facets[1].status,'held');assert.equal(r.facets[1].values[1].fact,null);
});

test('软件年度承星不足只暂停四化对照，已核年宫差异仍保留',()=>{
 const p=packet(),records=p.candidates.map(a=>{const h=professionalPeriods(a,date);h.yearly.mutagen[0]='假星';return record(a,a.id,h);});
 const r=compareFeixingYearReadings(records);assert.equal(r.status,'held');assert.equal(r.hasDifferences,true);assert.equal(r.facets[0].status,'different');assert.equal(r.facets[1].status,'held');assert.ok(r.facets[1].values.every(v=>!v.available&&v.text.includes('本节取')));
 const noSoftware=compareFeixingYearReadings(p.candidates.map(a=>({candidateId:a.id,result:buildFeixingYearSynthesis(a,topic,undefined,{date,timeIndex:0})})));
 assert.equal(noSoftware.status,'held');assert.ok(noSoftware.facets.every(f=>f.values.every(v=>!v.available&&v.text.includes('流年命宫'))));
});

test('查询闰月不遮住年度差异，十四主题分别比较本次入口不串用月层状态',()=>{
 const p=packet();for(const t of PROFESSIONAL_TOPICS){const r=compareZiweiCandidates(p,t.id,'2023-04-06');assert.equal(r.sourceFeixingMonth.status,'held');assert.equal(r.sourceFeixingYear.status,'different');assert.ok(r.sourceFeixingYear.facets.every(f=>f.values.every(v=>v.available)));}
 const career=compareZiweiCandidates(p,'career',date).sourceFeixingYear,study=compareZiweiCandidates(p,'study',date).sourceFeixingYear;
 assert.deepEqual(career.facets[0].values.map(v=>v.fact),study.facets[0].values.map(v=>v.fact));assert.notDeepEqual(career.facets[1].values.map(v=>v.fact),study.facets[1].values.map(v=>v.fact));
});

test('年度比较保留本条来源角色，不因月日时共用年宫而扩大引用',()=>{
 const r=compareFeixingYearReadings([record(c(),'a'),record(c(),'b')]);for(const f of r.facets)for(const v of f.values){assert.ok(v.fact.evidence.every(e=>e.roles.length&&e.roles.every(role=>!role.includes('本节流月')&&!role.includes('本节流日')&&!role.includes('本节流时'))));assert.ok(v.fact.evidence.every(e=>typeof e.source==='string'&&e.source.startsWith('https://')));}
});

test('共同日期段保留独立年度状态，闰月段仍可核对年宫及原位飞化，段末不换原位',async()=>{
 const p=packet(),r=await buildZiweiJointCalendar(p,'study',2023,0,{yieldControl:()=>Promise.resolve()});assert.equal(r.status,'ready');
 assert.ok(r.segments.some(s=>s.sourceFeixingMonth.status==='held'&&s.sourceFeixingYear.status==='different'));
 for(const s of r.segments){assert.equal(s.sourceFeixingYear.status,compareZiweiCandidates(p,'study',s.end).sourceFeixingYear.status);for(const a of p.candidates){const read=d=>reviewFeixingYear(a,d,0,professionalPeriods(a,d));const x=read(s.start),y=read(s.end);assert.deepEqual(x.frame,y.frame);assert.deepEqual(x.rows,y.rows);}}
});
