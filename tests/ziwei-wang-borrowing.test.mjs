import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';
import {reviewWangBorrowing} from '../src/ziweiWangBorrowing.js';
const chart=buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',dayBoundary:'midnight',calculationBasis:'standard-beijing'}).candidates[0].chart;

test('所有宫位的四正均独立检查空宫；主辅杂曜完整保留原位置，借星不修改原盘',()=>{
 const before=JSON.stringify(chart);let borrowed=0;
 for(let b=0;b<12;b++){
  const r=reviewWangBorrowing(chart,b);assert.equal(r.status,'ready');assert.equal(r.rows.length,4);
  for(const row of r.rows){
   const own=chart.palaces.find(p=>p.branchIndex===row.target.branchIndex);
   assert.equal(row.own.length,own.majorStars.length+own.supportStars.length+own.adjectiveStars.length);
   assert.equal(row.empty,own.majorStars.length===0);
   if(!row.empty){assert.equal(row.reference,null);assert.equal(row.borrowed.length,0);continue;}
   borrowed++;
   const opposite=chart.palaces.find(p=>p.branchIndex===(row.target.branchIndex+6)%12);
   assert.equal(row.reference.name,opposite.name);
   assert.deepEqual(row.borrowed.map(s=>s.name),[...opposite.majorStars,...opposite.supportStars,...opposite.adjectiveStars].map(s=>s.name));
   assert.ok(row.borrowed.every(s=>s.sourceBranchIndex===opposite.branchIndex));
  }
 }
 assert.ok(borrowed>0);assert.equal(JSON.stringify(chart),before);
});

test('本宫直接路径和对宫借星路径共享同一份星曜事实，保留两条来源而不计两颗',()=>{
 const empty=chart.palaces.find(p=>!p.majorStars.length),r=reviewWangBorrowing(chart,empty.branchIndex);
 const opposite=chart.palaces.find(p=>p.branchIndex===(empty.branchIndex+6)%12);
 for(const star of [...opposite.majorStars,...opposite.supportStars,...opposite.adjectiveStars]){
  const hits=r.evidence.filter(s=>s.sourceBranchIndex===opposite.branchIndex&&s.name===star.name);
  assert.equal(hits.length,1);assert.equal(hits[0].routes.length,2);
  assert.deepEqual(hits[0].routes.map(t=>t.kind).sort(),['opposite-reference','own']);
 }
});

test('缺少杂曜资料或无效地支时暂停；双空宫不递归借入不存在的星系',()=>{
 const bad={...chart,palaces:chart.palaces.map(p=>({...p}))};bad.palaces[0].adjectiveStars=undefined;
 assert.equal(reviewWangBorrowing(bad,0).status,'held');assert.equal(reviewWangBorrowing(chart,12).status,'held');
 const ps=chart.palaces.map(p=>({...p}));ps[0].majorStars=[];const branch=ps[0].branchIndex;
 ps.find(p=>p.branchIndex===(branch+6)%12).majorStars=[];
 const r=reviewWangBorrowing({...chart,palaces:ps},branch);assert.equal(r.rows[0].status,'held');assert.equal(r.rows[0].borrowed.length,0);
});
