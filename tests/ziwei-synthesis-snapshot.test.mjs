import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import {createRequire} from 'node:module';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';import {compareZiweiSynthesis} from '../src/ziweiSynthesisSensitivity.js';
const baseline=JSON.parse(readFileSync(new URL('./fixtures/ziwei-synthesis-comparison-1.217.1.json',import.meta.url),'utf8'));
// Historical snapshots predate the supplemental table. Keep the original input convention.
const make=spec=>{const p=buildProfessionalChart({...baseline.syntheticBase,brightnessTable:'iztro',...spec.extra});p.candidates.forEach((c,i)=>c.comparisonLabel='合成候选'+(i+1));if(spec.missingDecades)delete p.candidates[1].decades;return p;};
const hash=r=>createHash('sha256').update(JSON.stringify(r)).digest('hex'),immediate={yieldControl:()=>Promise.resolve()};
test('综合比较首个让出前固定整组候选、配置、标签与大限，后续编辑不进入当前结果',async()=>{
 for(const editAt of ['first-yield','after-candidate']){
  const {spec,sha256}=baseline.records[0],p=make(spec);let edited=false;
  const edit=()=>{if(edited)return;edited=true;p.candidates.reverse();p.candidates[0].id='后续候选';p.candidates[0].comparisonLabel='后续名称';p.candidates[0].options.config.horoscopeDivide='exact';p.candidates[0].chart.palaces[0].supportStars=[];delete p.candidates[1].decades;};
  const r=await compareZiweiSynthesis(p,spec.topic,spec.date,spec.hour,{yieldControl:()=>{if(editAt==='first-yield')edit();return Promise.resolve();},onProgress:()=>{if(editAt==='after-candidate')edit();}});
  assert.equal(hash(r),sha256,editAt);assert.ok(r.rows.every(row=>row.values.every(v=>v.label!=='后续名称'&&v.candidateId!=='后续候选')));
  assert.notEqual(hash(await compareZiweiSynthesis(p,spec.topic,spec.date,spec.hour,immediate)),sha256);
 }
});
test('未编辑请求保持三组完整结果，含出生前查询、独立标签与一份大限待核',async()=>{
 for(const {spec,sha256}of baseline.records){const p=make(spec),before=JSON.stringify(p),r=await compareZiweiSynthesis(p,spec.topic,spec.date,spec.hour,immediate);
  if(spec.date<p.input.date){
   const layers=r.rows.filter(row=>row.id.startsWith('layer:'));
   assert.deepEqual(layers.map(row=>row.id),['layer:origin','layer:decadal','layer:yearly','layer:monthly']);
   for(const layer of layers)for(const v of layer.values){
    assert.equal(v.available,layer.id==='layer:origin');
    if(!v.available)assert.match(v.text,/早于出生日期/);
   }
  }
  assert.equal(hash(r),sha256);assert.equal(JSON.stringify(p),before);assert.ok(r.rows.every(row=>row.values.every(v=>v.label.startsWith('合成候选'))));}
});
test('已经取消的综合请求不克隆功能星、不排盘，也不再安排首次等待',async()=>{
 const {spec}=baseline.records[0],p=make(spec),engine=createRequire(import.meta.url)('iztro/lib/astro/astro.js'),original=engine.withOptions;let calls=0,yields=0;
 engine.withOptions=(...args)=>{calls++;return original(...args);};
 try{const r=await compareZiweiSynthesis(p,spec.topic,spec.date,spec.hour,{shouldCancel:()=>true,yieldControl:()=>{yields++;return Promise.resolve();}});assert.deepEqual(r,{status:'cancelled',rows:[]});assert.equal(calls,0);assert.equal(yields,0);}finally{engine.withOptions=original;}
});
test('两组配置的综合请求交错时，各自保留原来源、角色与完整结果',async()=>{
 const records=baseline.records.slice(0,2),results=await Promise.all(records.map(({spec})=>compareZiweiSynthesis(make(spec),spec.topic,spec.date,spec.hour,immediate)));
 results.forEach((r,i)=>assert.equal(hash(r),records[i].sha256));
});
