import test from 'node:test';
import assert from 'node:assert/strict';
import {buildZiweiChart} from '../src/ziweiChart.js';
import {readZiweiPalace} from '../src/ziweiPalaceReading.js';
const ordinary={wallTime:'2024-02-10T12:00',recordBasis:'legal-clock',dayBoundary:'compare',calculationBasis:'standard-beijing'};
test('排盘直达：所选历日、主星、宫位阅读绑定同一候选',()=>{
  const result=buildZiweiChart(ordinary),c=result.candidates[0];
  assert.equal(result.status,'ready');assert.equal(result.formalEligible,false);
  assert.deepEqual(c.time.lunar,{year:2024,month:1,day:1,leap:false});
  assert.equal(c.major.input.lunarDay,c.time.lunar.day);
  assert.equal(c.major.input.lunarYear,c.time.lunar.year);
  assert.equal(c.chart.majorStars.length,14);
  for(const p of c.chart.palaces){
    const reading=readZiweiPalace(c.chart,p.branchIndex);
    assert.equal(reading.palace.name,p.name);
    assert.equal(reading.opposite.branchIndex,(p.branchIndex+6)%12);
    assert.deepEqual(reading.related.map(x=>x.branchIndex),[4,8,6].map(x=>(p.branchIndex+x)%12));
    assert.deepEqual(reading.starNotes.map(s=>s.name),p.majorStars.map(s=>s.name));
    assert.equal(reading.theme.questions.length,2);
    assert.match(reading.facts,new RegExp(p.ganzhi));
  }
  assert.throws(()=>readZiweiPalace(null,0));assert.throws(()=>readZiweiPalace(c.chart,-1));
});
test('23点候选不合并，跨农历新年分别取生年干',()=>{
  const result=buildZiweiChart({...ordinary,wallTime:'2024-02-09T23:30'});
  assert.equal(result.status,'choose-candidate');assert.equal(result.candidates.length,2);
  assert.deepEqual(result.candidates.map(c=>c.major.input.yearStem),['癸','甲']);
  assert.notEqual(result.candidates[0].id,result.candidates[1].id);
  assert.deepEqual(result.candidates.map(c=>c.major.input.lunarDay),[30,1]);
});
test('跨入闰月的候选继续保留，不能只挑可生成的一份',()=>{
  const result=buildZiweiChart({...ordinary,wallTime:'2023-03-21T23:30'});
  assert.equal(result.candidates.length,2);assert.equal(result.status,'choose-candidate');
  assert.ok(result.candidates[0].chart);assert.equal(result.candidates[1].chart,null);
  assert.match(result.candidates[1].reason,/闰月/);
});
test('夏令时回拨保留两份、跳时和未知记录口径保持暂缓',()=>{
  const repeated=buildZiweiChart({...ordinary,wallTime:'1991-09-15T01:30'});
  assert.equal(repeated.candidates.length,2);assert.equal(repeated.status,'choose-candidate');
  assert.notEqual(repeated.candidates[0].time.instant,repeated.candidates[1].time.instant);
  for(const input of [{wallTime:'1991-04-14T02:30'},{recordBasis:'unknown'},{calculationBasis:'true-solar'}]){
    const held=buildZiweiChart({...ordinary,...input});assert.equal(held.status,'held');assert.equal(held.candidates.length,0);
  }
});
