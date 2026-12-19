import test from 'node:test';
import assert from 'node:assert/strict';
import {LU_BODY_MUTAGENS,WANG_ANNOTATED_MUTAGENS,LU_WANG_MUTAGEN_SOURCES} from '../src/data/ziweiLuMutagens.js';
import {ZIWEI_REPRODUCTION_TRANSFORMATIONS,ZIWEI_SOFTWARE_TRANSFORMATIONS} from '../src/data/ziweiTransformations.js';
import {buildProfessionalChart,palaceFlights,professionalPeriods} from '../src/ziweiProfessional.js';
import {reviewLuMutagens} from '../src/ziweiLuMutagens.js';
const candidate=(extra={})=>buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',dayBoundary:'midnight',calculationBasis:'standard-beijing',...extra}).candidates[0];
test('扫描正文40项独立转录与软件表一致；王注仅戊庚壬科的三项改变',()=>{
 assert.deepEqual(LU_BODY_MUTAGENS,ZIWEI_SOFTWARE_TRANSFORMATIONS);assert.deepEqual(WANG_ANNOTATED_MUTAGENS,ZIWEI_REPRODUCTION_TRANSFORMATIONS);
 const diffs=Object.keys(LU_BODY_MUTAGENS).flatMap(k=>LU_BODY_MUTAGENS[k].flatMap((s,i)=>s===WANG_ANNOTATED_MUTAGENS[k][i]?[]:[[k,i,WANG_ANNOTATED_MUTAGENS[k][i]]]));assert.deepEqual(diffs,[['戊',2,'太阳'],['庚',2,'天府'],['壬',2,'天府']]);
 assert.match(LU_WANG_MUTAGEN_SOURCES.annotation.locator,/83页/);assert.match(LU_WANG_MUTAGEN_SOURCES.body.locator,/79—81页/);
});
test('十干均以当前实际承化星定位，两个配置分别对应不同来源',()=>{
 for(let year=1984;year<1994;year++)for(const transformationTable of ['software','transcription']){
  const c=candidate({date:year+'-06-15',transformationTable}),r=reviewLuMutagens(c);assert.equal(r.status,'ready');assert.equal(r.rows.length,4);assert.equal(r.activeMatchesBody,transformationTable==='software');assert.equal(r.activeMatchesAnnotation,transformationTable==='transcription');
  for(const row of r.rows)for(const key of ['body','annotation','active'])assert.ok(c.chart.palaces.some(p=>p.branch===row[key].branch&&[...p.majorStars,...p.supportStars].some(s=>s.name===row[key].star)));
 }
});
test('庚干太阴科与天府科分别保留，复查不改盘或其他层统一口径',()=>{
 const c=candidate({transformationTable:'transcription'}),before=JSON.stringify(c),r=reviewLuMutagens(c),row=r.rows.find(r=>r.kind==='科');assert.equal(row.body.star,'太阴');assert.equal(row.annotation.star,'天府');assert.equal(row.active.star,'天府');
 const palace=c.chart.palaces.find(p=>p.heavenlyStem==='庚');assert.equal(palaceFlights(c,palace.branchIndex).find(f=>f.kind==='科').star,'天府');
 professionalPeriods(c,'2030-07-01');assert.equal(JSON.stringify(c),before);
});
test('承化原位重复、年干缺失及当前完整表不足暂停，不用猜测替代',()=>{
 assert.equal(reviewLuMutagens().status,'held');const c=candidate();delete c.chart.rawDates.chineseDate.yearly;assert.equal(reviewLuMutagens(c).status,'held');
 const d=candidate();d.options.config.mutagens={};assert.equal(reviewLuMutagens(d).status,'held');
 const e=candidate(),p=e.chart.palaces.find(p=>p.majorStars.some(s=>s.name==='太阴'));p.majorStars.push({...p.majorStars.find(s=>s.name==='太阴')});assert.equal(reviewLuMutagens(e).status,'held');
});
