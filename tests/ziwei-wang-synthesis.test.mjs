import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,buildTopicReading,professionalPeriods,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {buildZiweiWangSynthesis} from '../src/ziweiWangSynthesis.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {compareZiweiSynthesis} from '../src/ziweiSynthesisSensitivity.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'};
const c=()=>buildProfessionalChart(input).candidates[0];
const find=(r,key)=>r.findings.find(f=>f.id==='source:wang:'+key);

test('十四主题按各自主宫接入四正与十七组原位核对，不互借主宫',()=>{
 const a=c(),h=professionalPeriods(a,'2026-11-29'),before=JSON.stringify(a);
 for(const t of PROFESSIONAL_TOPICS){const report=buildTopicReading(a,t.id,h),r=synthesizeZiweiTopic(report,analyzeZiweiLayers(a,t.id,h,fixtureLayerQuery(h)));for(const key of ['borrowing','pairs']){const f=find(r,key);assert.equal(f.status,'ready');assert.equal(f.condition.anchor,report.facts[0].branchIndex);for(const id of f.refs)assert.ok(r.evidence.some(e=>e.id===id&&e.fact));}assert.equal(find(r,'pairs').checks.length,17);assert.equal(find(r,'borrowing').checks.length,4);}
 assert.equal(JSON.stringify(a),before);
});

test('空宫对宫的主辅杂曜保留原位，多条观察路径共享一份星曜',()=>{
 const a=c(),empty=a.chart.palaces.find(p=>!p.majorStars.length),r=buildZiweiWangSynthesis(a,empty.branchIndex),opposite=a.chart.palaces.find(p=>p.branchIndex===(empty.branchIndex+6)%12),f=find(r,'borrowing');
 const row=f.condition.rows.find(r=>r.target.branchIndex===empty.branchIndex);assert.equal(row.reference.branchIndex,opposite.branchIndex);assert.equal(row.borrowed.length,opposite.majorStars.length+opposite.supportStars.length+opposite.adjectiveStars.length);
 for(const s of row.borrowed){const es=r.evidence.filter(e=>e.fact.name===s.name&&e.fact.branchIndex===s.branchIndex);assert.equal(es.length,1);assert.ok(es[0].roles.some(v=>v.includes('对宫参照')));assert.ok(es[0].roles.some(v=>v.includes('本宫原位')));}
 assert.equal(new Set(f.refs).size,f.refs.length);assert.match(f.qualification,/不据参照次数增加强弱或评分/);
});

test('对星的已核其他几何与范围之外均保留实际两星位置和原因',()=>{
 const a=c(),r=buildZiweiWangSynthesis(a,a.chart.palaces.find(p=>p.name==='官禄').branchIndex),f=find(r,'pairs');assert.ok(f.condition.rows.some(r=>r.status==='outside-scope'));assert.ok(f.condition.rows.every(r=>r.members.length===2));assert.ok(f.checks.every(r=>r.text.includes('在')));assert.match(f.qualification,/未把对宫参照当成新增同宫/);
});

test('缺星及缺杂曜不作为未成立，双空不递归借星，完整来源保持待核',()=>{
 const a=c(),anchor=a.chart.palaces.find(p=>p.name==='官禄').branchIndex;
 a.chart.palaces.forEach(p=>{p.supportStars=p.supportStars.filter(s=>s.name!=='文曲');});let r=buildZiweiWangSynthesis(a,anchor);assert.equal(find(r,'pairs').status,'held');assert.equal(find(r,'pairs').condition.rows.find(r=>r.id==='文昌-文曲').status,'held');assert.equal(find(r,'borrowing').status,'ready');
 a.chart.palaces[0].adjectiveStars=undefined;r=buildZiweiWangSynthesis(a,anchor);assert.ok(r.findings.every(f=>f.status==='held'));assert.deepEqual(find(r,'borrowing').refs,[]);assert.ok(find(r,'flanking').refs.length);assert.ok(r.evidence.every(e=>e.roles.some(role=>role.startsWith('相夹观察'))));
 const b=c();for(const p of b.chart.palaces)if([anchor,(anchor+6)%12].includes(p.branchIndex))p.majorStars=[];r=buildZiweiWangSynthesis(b,anchor);assert.equal(find(r,'borrowing').status,'held');assert.equal(find(r,'borrowing').condition.rows[0].borrowed.length,0);
});

test('候选综合比较携带逐项依据，顺序无关；同样缺文曲仍待核',async()=>{
 const a=c(),b={...c(),id:'b'},p={candidates:[a,b]},opts={yieldControl:()=>Promise.resolve()};b.chart.palaces.reverse();b.chart.palaces.forEach(p=>{p.majorStars.reverse();p.supportStars.reverse();p.adjectiveStars.reverse();});let r=await compareZiweiSynthesis(p,'home','2026-11-29',0,opts);
 for(const key of ['borrowing','pairs']){const row=r.rows.find(r=>r.id==='source:wang:'+key);assert.equal(row.status,'same');assert.ok(row.values.every(v=>v.checks.length));}
 for(const x of [a,b])x.chart.palaces.forEach(p=>{p.supportStars=p.supportStars.filter(s=>s.name!=='文曲');});r=await compareZiweiSynthesis(p,'home','2026-11-29',0,opts);const row=r.rows.find(r=>r.id==='source:wang:pairs');assert.equal(row.status,'held');assert.ok(row.values.every(v=>!v.available));assert.equal(r.rows.find(r=>r.id==='source:wang:borrowing').status,'same');
});
