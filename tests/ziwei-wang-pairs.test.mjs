import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';
import {reviewWangPairs,WANG_STAR_PAIRS} from '../src/ziweiWangPairs.js';
import {ZIWEI_BRANCHES} from '../src/ziweiBase.js';
const chart=buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',dayBoundary:'midnight',calculationBasis:'standard-beijing'}).candidates[0].chart;
const fixture=(anchor,a,b)=>({palaces:Array.from({length:12},(_,i)=>({name:'宫'+i,branchIndex:i,branch:ZIWEI_BRANCHES[i],majorStars:[],supportStars:[...(i===(anchor+a)%12?[{name:'文昌'}]:[]),...(i===(anchor+b)%12?[{name:'文曲'}]:[])],adjectiveStars:[]}))});

test('文献17组对星均从主辅杂曜原位取得，不修改星盘或产生分数',()=>{
 const before=JSON.stringify(chart);assert.equal(WANG_STAR_PAIRS.length,17);
 for(let i=0;i<12;i++){
  const r=reviewWangPairs(chart,i);assert.equal(r.rows.length,17);assert.ok(r.rows.every(t=>t.status!=='held'));
  assert.equal(r.score,undefined);assert.equal(r.rank,undefined);
 }
 assert.equal(JSON.stringify(chart),before);
});

test('已核关系在十二地支轮转及两星交换后不变；本宫与三合会合不混称同宫',()=>{
 for(let anchor=0;anchor<12;anchor++)for(const [a,b,expected] of [[0,0,'same'],[0,6,'opposite'],[4,8,'balanced'],[4,6,'oblique'],[8,6,'oblique'],[0,4,'anchor-trine'],[0,8,'anchor-trine']]){
  for(const [x,y] of [[a,b],[b,a]]){
   const r=reviewWangPairs(fixture(anchor,x,y),anchor).rows.find(r=>r.id==='文昌-文曲');
   assert.equal(r.status,'matched');assert.equal(r.relation,expected);
  }
 }
 for(const [a,b,status] of [[4,4,'other-geometry'],[6,6,'other-geometry'],[1,6,'outside-scope']]){
  const r=reviewWangPairs(fixture(0,a,b),0).rows.find(r=>r.id==='文昌-文曲');assert.equal(r.status,status);assert.equal(r.relation,null);
 }
});

test('缺失和重复星曜保留资料不足，不当作未成立；宫位损坏直接暂停',()=>{
 const f=fixture(0,0,6);f.palaces[6].supportStars=[];
 assert.equal(reviewWangPairs(f,0).rows.find(r=>r.id==='文昌-文曲').status,'held');
 f.palaces[6].supportStars=[{name:'文曲'},{name:'文曲'}];
 assert.equal(reviewWangPairs(f,0).rows.find(r=>r.id==='文昌-文曲').status,'held');
 f.palaces[1].branchIndex=0;assert.equal(reviewWangPairs(f,0).status,'held');
 assert.equal(reviewWangPairs(chart,-1).status,'held');
});
