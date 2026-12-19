import test from 'node:test';import assert from 'node:assert/strict';
import {ZIWEI_REPRODUCTION_TRANSFORMATIONS as reproduction,ZIWEI_SOFTWARE_TRANSFORMATIONS as software} from '../src/data/ziweiTransformations.js';
import {LU_BODY_MUTAGENS,WANG_ANNOTATED_MUTAGENS} from '../src/data/ziweiLuMutagens.js';
import {chartOptions,buildProfessionalChart} from '../src/ziweiProfessional.js';import {compareZiweiTimeBases} from '../src/ziweiTimeBasisComparison.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},profiles=[['software',software,LU_BODY_MUTAGENS],['transcription',reproduction,WANG_ANNOTATED_MUTAGENS]];
const luStars=c=>c.chart.palaces.flatMap(p=>[...p.majorStars,...p.supportStars].filter(s=>s.mutagen==='禄').map(s=>s.name));

test('两份公共四化表连同行数组均不可改，十干四十项及指定来源的三项差异保留',()=>{
 for(const [,table,independent] of profiles){
  const before=JSON.stringify(table);assert.equal(Object.isFrozen(table),true);assert.equal(Object.keys(table).length,10);assert.deepEqual(table,independent);
  for(const stars of Object.values(table)){assert.equal(stars.length,4);assert.equal(Object.isFrozen(stars),true);assert.throws(()=>{stars[0]='probe-only';},TypeError);assert.throws(()=>stars.reverse(),TypeError);assert.throws(()=>stars.push('probe-only'),TypeError);}
  assert.equal(JSON.stringify(table),before);
 }
 const differences=Object.keys(reproduction).flatMap(stem=>reproduction[stem].flatMap((s,i)=>s===software[stem][i]?[]:[[stem,i,s,software[stem][i]]]));assert.deepEqual(differences,[['戊',2,'太阳','右弼'],['庚',2,'天府','太阴'],['壬',2,'天府','左辅']]);
});
test('每次生成采用配置都有独立表与独立行，保留值而不共用公共表或另一配置的数组',()=>{
 for(const [transformationTable,table] of profiles){
  const a=chartOptions({...input,transformationTable},'1990-06-15T12:00:00','midnight'),b=chartOptions({...input,transformationTable},'1990-06-15T12:00:00','midnight');
  assert.deepEqual(a.config.mutagens,table);assert.notEqual(a.config.mutagens,table);assert.notEqual(a.config.mutagens,b.config.mutagens);
  for(const stem of Object.keys(table)){assert.notEqual(a.config.mutagens[stem],table[stem]);assert.notEqual(a.config.mutagens[stem],b.config.mutagens[stem]);}
  a.config.mutagens.庚.reverse();assert.deepEqual(b.config.mutagens,table);assert.deepEqual(chartOptions(input,'1990-06-15T12:00:00','midnight').config.mutagens,software);
 }
});
test('同一范围与换日候选的采用表互不污染，后续提交仍有原值和完整生年四化',()=>{
 for(const [transformationTable,table] of profiles){
  const settings={...input,transformationTable,time:'22:59',rangeEnd:'1990-06-16T00:01',dayBoundary:'compare'},p=buildProfessionalChart(settings);assert.ok(p.candidates.length>=3);
  const adopted=p.candidates.map(c=>c.options.config.mutagens);assert.equal(new Set(adopted).size,adopted.length);for(const stem of Object.keys(table))assert.equal(new Set(adopted.map(t=>t[stem])).size,adopted.length);
  adopted[0].庚[0]='probe-only';for(const c of p.candidates.slice(1))assert.deepEqual(c.options.config.mutagens,table);assert.equal(table.庚[0],'太阳');
  const next=buildProfessionalChart({...input,transformationTable});assert.deepEqual(next.candidates[0].options.config.mutagens,table);assert.deepEqual(luStars(next.candidates[0]),['太阳']);
 }
});
test('原先单盘数组改动污染下一份盘的复现已修复，其他采用表和来源原文均不受影响',()=>{
 const a=buildProfessionalChart(input).candidates[0],other=buildProfessionalChart({...input,transformationTable:'transcription'}).candidates[0],before=JSON.stringify([software,reproduction]);a.options.config.mutagens.庚[0]='probe-only';
 const b=buildProfessionalChart(input).candidates[0];assert.equal(a.options.config.mutagens.庚[0],'probe-only');assert.equal(b.options.config.mutagens.庚[0],'太阳');assert.deepEqual(luStars(b),['太阳']);assert.deepEqual(other.options.config.mutagens,reproduction);assert.equal(JSON.stringify([software,reproduction]),before);
});
test('四种时间基准与换日候选各有独立采用表，改变一份不串到其他基准',async()=>{
 const r=await compareZiweiTimeBases({...input,time:'00:20',longitude:104.065735,dayBoundary:'compare'},{yieldControl:()=>Promise.resolve()});assert.equal(r.groups.length,4);assert.ok(r.packet.candidates.length>4);
 const tables=r.packet.candidates.map(c=>c.options.config.mutagens);assert.equal(new Set(tables).size,tables.length);for(const stem of Object.keys(software))assert.equal(new Set(tables.map(t=>t[stem])).size,tables.length);
 tables[0].庚[0]='probe-only';for(const t of tables.slice(1))assert.deepEqual(t,software);assert.equal(software.庚[0],'太阳');
});
