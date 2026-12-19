import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildZiweiChart} from '../src/ziweiChart.js';
import {reviewZiweiTransformations} from '../src/ziweiTransformationReview.js';
import {ZIWEI_REPRODUCTION_TRANSFORMATIONS as book,ZIWEI_SOFTWARE_TRANSFORMATIONS as software} from '../src/data/ziweiTransformations.js';
const ref=JSON.parse(readFileSync(new URL('./fixtures/ziwei-transform-reference.json',import.meta.url)));
const input={wallTime:'2024-02-10T12:00',recordBasis:'standard-beijing',dayBoundary:'midnight',calculationBasis:'standard-beijing'};
test('十干四十项：冻结软件默认表，并实核中州选项没有自动替换该表',()=>{
  assert.deepEqual(software,ref.configurations.default.tables);
  assert.deepEqual(ref.configurations.default.tables,ref.configurations.zhongzhou.tables);
  const differences=Object.keys(book).flatMap(stem=>book[stem].flatMap((name,i)=>name===software[stem][i]?[]:[{stem,index:i,book:name,software:software[stem][i]}]));
  assert.deepEqual(differences,[{stem:'戊',index:2,book:'太阳',software:'右弼'},{stem:'庚',index:2,book:'天府',software:'太阴'},{stem:'壬',index:2,book:'天府',software:'左辅'}]);
  assert.deepEqual(book.甲,['廉贞','破军','武曲','太阳']);assert.deepEqual(book.丙,['天同','天机','文昌','廉贞']);assert.deepEqual(book.辛,['巨门','太阳','文曲','文昌']);
});
test('204份实排对照：软件四化的目标星与地支逐项一致',()=>{
  assert.equal(ref.integrated.length,204);
  for(const sample of ref.integrated){
    const time=String(sample.hour*2).padStart(2,'0')+':30';
    const c=buildZiweiChart({...input,wallTime:sample.solarDate+'T'+time}).candidates[0],review=c.transformationReview;
    assert.equal(review.status,'research-comparison');assert.equal(review.yearStem,sample.yearStem);
    assert.equal(review.formalEligible,false);assert.equal(review.appliedToChart,false);
    for(const row of review.rows){const expected=sample.stars.find(s=>s.kind===row.name);assert.deepEqual([row.software.name,row.software.branch],[expected.name,expected.branch]);}
    assert.equal(c.chart.majorStars.some(s=>s.mutagen),false);assert.equal(c.chart.supportStars.some(s=>s.mutagen),false);
  }
});
test('异常盘面整份暂缓，不任选重复星位或用旧资料补齐',()=>{
  const chart=buildZiweiChart(input).candidates[0].chart;
  assert.equal(reviewZiweiTransformations(chart,'constructor').status,'held');
  assert.equal(reviewZiweiTransformations({...chart,supportStars:undefined},'甲').status,'held');
  for(const mutate of [c=>{c.majorStars[0].palace='未知';},c=>{c.majorStars[1]={...c.majorStars[0]};},c=>{c.palaces.find(p=>p.name==='命宫').majorStars=[];}]){
    const changed=structuredClone(chart);mutate(changed);const r=reviewZiweiTransformations(changed,'甲');assert.equal(r.status,'held');assert.equal(r.rows.length,0);
  }
});
test('不同候选分别按自身生年，闰月暂缓不附新四化，比较不改写原盘',()=>{
  const candidates=buildZiweiChart({...input,wallTime:'2024-02-09T23:30',dayBoundary:'compare'}).candidates;
  assert.deepEqual(candidates.map(c=>c.transformationReview.yearStem),['癸','甲']);
  const chart=candidates[0].chart,before=JSON.stringify(chart);reviewZiweiTransformations(chart,'戊');assert.equal(JSON.stringify(chart),before);
  const leap=buildZiweiChart({...input,wallTime:'2023-03-22T12:00'});assert.equal(leap.status,'held');assert.equal(leap.candidates[0].transformationReview,null);
});
