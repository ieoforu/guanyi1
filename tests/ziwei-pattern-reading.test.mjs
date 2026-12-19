import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart} from '../src/ziweiProfessionalChart.js';
import {readPatternFrame} from '../src/ziweiPatternReading.js';
import {inspectZiweiStructures} from '../src/ziweiStructures.js';

const one=(date='1990-06-15')=>buildProfessionalChart({date,time:'12:00',gender:'男',recordBasis:'standard-beijing',
  calculationBasis:'standard-beijing',dayBoundary:'midnight'}).candidates[0].chart;
const c=one(),frame=name=>readPatternFrame(c,c.palaces.find(p=>p.name===name).branchIndex);

test('禄马同时符合夹宫条件时明确相关性，不把羊陀自己当作另外两条制约',()=>{
 const finance=frame('财帛');
 assert.ok(finance.linked);
 assert.deepEqual(finance.matches.map(m=>m.id),['luma','yangtuo']);
 assert.equal(finance.matches[0].status,'位置成立');
 assert.deepEqual(finance.matches[1].limits.map(x=>x.slice(3,5)),['火星','铃星']);
 assert.match(frame('命宫').unmet.find(m=>m.id==='luma').missing.join(''),/财帛/);
});

test('空宫有夹有制仍不借入主星，同宫助力和阻力分别保留',()=>{
 const empty=frame('疾厄');
 assert.equal(empty.primary,'无十四主星');
 assert.match(empty.condition,/父母/);
 assert.match(empty.joint,/帮助/);
 assert.ok(empty.matches.find(m=>m.id==='kuiyue').limits.length>0);
 assert.equal(frame('官禄').pair.includes('拍板'),true);
});

test('八项条件在多张真实盘上覆盖全宫，昌曲、机月同梁和辅弼与原有位置引擎一致',()=>{
 const seen=new Set();
 for(const year of [1980,1981,1984,1990,1996,2002,2018]){
  const chart=one(year+'-06-15');
  for(const p of chart.palaces){
   const view=readPatternFrame(chart,p.branchIndex);
   assert.equal(view.status,'ready');
   assert.equal(view.matches.length+view.unmet.length,8);
   const old=inspectZiweiStructures(chart,p.branchIndex);
   for(const [id,ref] of [['changqu','wenchang-wenqu'],['zuoyou','zuoyou-flank'],['jiyue','ji-yue-tong-liang']]){
    assert.equal(view.matches.some(m=>m.id===id),old.matches.some(m=>m.id===ref));
   }
   for(const m of view.matches){
    seen.add(m.id);
    assert.ok(m.facts.length&&m.counter&&m.application&&!m.missing.length);
   }
   assert.ok(view.unmet.every(m=>m.missing.length>0&&!m.limits.length));
  }
 }
 assert.equal(seen.size,8);
});

test('删掉一个辅星或更改星位清单时暂停，不误报未成',()=>{
 const chart=one();
 chart.palaces.find(p=>p.supportStars.length).supportStars.pop();
 assert.equal(readPatternFrame(chart,0).status,'held');
 assert.equal(readPatternFrame(c,12).status,'held');
});
