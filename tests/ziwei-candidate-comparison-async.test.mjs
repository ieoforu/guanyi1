import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import {createRequire} from 'node:module';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';import {compareZiweiCandidates,compareZiweiCandidatesAsync} from '../src/ziweiDynamics.js';
const baseline=JSON.parse(readFileSync(new URL('./fixtures/ziwei-candidate-comparison-1.217.1.json',import.meta.url),'utf8'));
// Historical snapshots predate the supplemental table. Keep the original input convention.
const make=spec=>{const p=buildProfessionalChart({...baseline.syntheticBase,brightnessTable:'iztro',...spec.extra});if(spec.missingDecades)delete p.candidates[1].decades;return p;};
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),immediate={yieldControl:()=>Promise.resolve()};
test('同步及分批比较与四组完整结果一致，原始功能星对象不必整份克隆',async()=>{
 for(const {spec,sha256}of baseline.records){const p=make(spec),before=JSON.stringify(p),progress=[],r=await compareZiweiCandidatesAsync(p,spec.topic,spec.date,spec.hour,{...immediate,includeShortPeriods:spec.short,onProgress:x=>progress.push(x)});assert.equal(r.status,'ready');
  if(spec.date===p.input.date&&spec.hour===0){
   for(const row of r.comparison.rows)for(const facet of row.facets){
    const natal=['natal','origin'].includes(facet.key);
    assert.ok(facet.values.every(v=>v.available===natal&&(natal||v.text.includes('早于出生'))));
   }
  }
  assert.equal(hash(r.comparison),sha256);assert.equal(hash(compareZiweiCandidates(p,spec.topic,spec.date,spec.hour,{includeShortPeriods:spec.short})),sha256);assert.deepEqual([...new Set(progress.map(p=>p.phase))],['periods','native-palaces','sources']);assert.equal(JSON.stringify(p),before);}
});
test('第一次让出页面前固定所有候选和规则，后续编辑不能进入部分宫位或来源',async()=>{
 const {spec,sha256}=baseline.records[0],p=make(spec);let edited=false;
 const r=await compareZiweiCandidatesAsync(p,spec.topic,spec.date,spec.hour,{includeShortPeriods:spec.short,yieldControl:()=>{if(!edited){edited=true;p.candidates.reverse();p.input.rangeEnd='后续编辑';p.candidates[0].options.config.horoscopeDivide='exact';delete p.candidates[1].decades;}return Promise.resolve();}});
 assert.equal(hash(r.comparison),sha256);assert.notEqual(hash(compareZiweiCandidates(p,spec.topic,spec.date,spec.hour,{includeShortPeriods:spec.short})),sha256);
});
test('初始让出前不排盘，首份候选后即可取消，不返回部分比较',async()=>{
 const {spec}=baseline.records[0],p=make(spec),engine=createRequire(import.meta.url)('iztro/lib/astro/astro.js'),original=engine.withOptions,seen=[],identity=o=>({dateStr:o.dateStr,timeIndex:o.timeIndex,gender:o.gender,dayDivide:o.config?.dayDivide,algorithm:o.config?.algorithm});let calls=0,cancel=false,yields=0;
 engine.withOptions=(...args)=>{calls++;seen.push(identity(args[0]));return original(...args);};
 try{const r=await compareZiweiCandidatesAsync(p,spec.topic,spec.date,spec.hour,{yieldControl:()=>{if(!yields++)assert.equal(calls,0);return Promise.resolve();},shouldCancel:()=>cancel,onProgress:x=>{if(x.phase==='periods'&&x.done===1)cancel=true;}});assert.deepEqual(r,{status:'cancelled',comparison:null});assert.equal(calls,2);assert.deepEqual(seen,[identity(p.candidates[0].options),identity(p.candidates[0].options)]);calls=0;assert.equal((await compareZiweiCandidatesAsync(p,spec.topic,spec.date,spec.hour,{shouldCancel:()=>true})).status,'cancelled');assert.equal(calls,0);assert.equal(seen.length,2);}finally{engine.withOptions=original;}
});
test('独立资料阶段及最后一次让出仍能取消，进度异常直接报错',async()=>{
 const {spec}=baseline.records[0];
 for(const stopAt of [1,2]){let stop=false;const r=await compareZiweiCandidatesAsync(make(spec),spec.topic,spec.date,spec.hour,{...immediate,shouldCancel:()=>stop,onProgress:p=>{if(p.phase==='sources'&&p.done===stopAt)stop=true;}});assert.deepEqual(r,{status:'cancelled',comparison:null});}
 await assert.rejects(compareZiweiCandidatesAsync(make(spec),spec.topic,spec.date,spec.hour,{...immediate,onProgress:()=>{throw new Error('合成进度错误');}}),/合成进度错误/);
});
test('两种设置请求交错时各自保持完整结果，不共享出生缓存',async()=>{
 const [a,b]=[baseline.records[0],baseline.records[2]],run=({spec})=>compareZiweiCandidatesAsync(make(spec),spec.topic,spec.date,spec.hour,{...immediate,includeShortPeriods:spec.short});
 const results=await Promise.all([run(a),run(b)]);assert.equal(hash(results[0].comparison),a.sha256);assert.equal(hash(results[1].comparison),b.sha256);
});
