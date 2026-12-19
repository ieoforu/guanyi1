import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,buildTopicReading,professionalPeriods} from '../src/ziweiProfessional.js';
import {buildZiweiRomanceSynthesis} from '../src/ziweiRomanceSynthesis.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {compareZiweiSynthesis} from '../src/ziweiSynthesisSensitivity.js';
const input={date:'1990-06-15',time:'14:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'};
const c=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
const read=(a,topic='romance')=>{const h=professionalPeriods(a,'2026-11-29');return synthesizeZiweiTopic(buildTopicReading(a,topic,h),analyzeZiweiLayers(a,topic,h,fixtureLayerQuery(h)));};
const f=(r,id)=>r.findings.find(f=>f.id==='source:romance:'+id);

test('真实命禄入夫妻条件与夫妻禄起点分开，两主题综合均接入出处及主宫原位',()=>{
 const a=c(),before=JSON.stringify(a);
 for(const topic of ['romance','marriage']){const r=read(a,topic);assert.equal(r.status,'ready');assert.equal(f(r,'life').condition.lifeToSpouse,true);assert.match(f(r,'life').text,/命宫化禄入夫妻/);assert.match(f(r,'spouse').text,/夫妻化禄入财帛/);assert.notEqual(f(r,'life').source.url,f(r,'spouse').source.url);
  for(const x of r.findings)for(const id of x.refs)assert.ok(r.evidence.some(e=>e.id===id&&e.fact));
  assert.ok(f(r,'integration').refs.some(id=>id.startsWith('natal:')));assert.match(f(r,'integration').qualification,/不是新增的作者组合规则/);
 }assert.equal(JSON.stringify(a),before);
});

test('命禄未直接入夫妻是已核条件不相合，不作资料不足或无感情结论',()=>{
 const r=read(c({time:'12:00'}));assert.equal(f(r,'life').status,'ready');assert.equal(f(r,'life').condition.lifeToSpouse,false);assert.match(f(r,'life').text,/未直接入夫妻，不套用/);assert.equal(f(r,'spouse').status,'ready');
});

test('共用承星与路段只建一份边依据，两个起点角色分别保留',()=>{
 const r=buildZiweiRomanceSynthesis(c({time:'08:00'}));assert.equal(new Set(r.evidence.map(e=>e.id)).size,r.evidence.length);
 const a=f(r,'life-transport'),b=f(r,'spouse-transport'),shared=a.refs.filter(id=>b.refs.includes(id));assert.ok(shared.length);
 assert.ok(shared.some(id=>{const roles=r.evidence.find(e=>e.id===id).roles;return roles.some(v=>v.includes('命宫'))&&roles.some(v=>v.includes('夫妻'));}));
 for(const x of [a,b]){assert.equal(new Set(x.refs).size,x.refs.length);assert.equal(new Set(x.condition.origins).size,x.condition.origins.length);}
 assert.match(f(r,'integration').text,/不合成两份独立事件证据/);
});

test('生年缺失仅暂停生年与完整运输汇集，已知两宫禄保留',()=>{
 const a=c();a.chart.rawDates.chineseDate.yearly=[];const r=read(a);assert.equal(r.status,'partial');for(const id of ['life','spouse'])assert.equal(f(r,id).status,'ready');for(const id of ['birth','life-transport','spouse-transport'])assert.equal(f(r,id).status,'held');assert.ok(f(r,'life-transport').refs.length);assert.ok(!r.evidence.some(e=>e.fact?.from==='生年'));
});

test('网页表不继承软件覆盖；非法宫干星曜保持待核；其他主题不借用关系课件',()=>{
 const a=c(),b=c({transformationTable:'transcription'});assert.deepEqual(buildZiweiRomanceSynthesis(a),buildZiweiRomanceSynthesis(b));
 const bad={...a,chart:{...a.chart,palaces:[]}},r=buildZiweiRomanceSynthesis(bad);assert.ok(r.findings.every(f=>f.status==='held'));assert.deepEqual(r.evidence,[]);
 for(const topic of ['career','family','relationship'])assert.ok(!read(a,topic).findings.some(f=>f.id.startsWith('source:romance:')));
});

test('候选综合比较包含两种起点与运输，顺序无关且相同缺失不算一致',async()=>{
 const a=c(),b={...c(),id:'second'};b.chart.palaces.reverse();const immediate={yieldControl:()=>Promise.resolve()},same=await compareZiweiSynthesis({candidates:[a,b]},'romance','2026-11-29',0,immediate);assert.ok(same.rows.every(r=>r.status==='same'));
 const p=buildProfessionalChart({...input,date:'2024-02-09',time:'23:30',dayBoundary:'compare'}),different=await compareZiweiSynthesis(p,'marriage','2026-11-29',0,immediate);assert.equal(different.rows.find(r=>r.id==='source:romance:life').status,'different');assert.equal(different.rows.find(r=>r.id==='source:romance:spouse-transport').status,'different');
 for(const x of [a,b])x.chart.rawDates.chineseDate.yearly=[];const missing=await compareZiweiSynthesis({candidates:[a,b]},'romance','2026-11-29',0,immediate);assert.equal(missing.rows.find(r=>r.id==='source:romance:birth').status,'held');assert.equal(missing.rows.find(r=>r.id==='source:romance:life').status,'same');
});
