import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';
import {compareZiweiPeople} from '../src/ziweiRelationship.js';
const base={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',dayBoundary:'midnight',calculationBasis:'standard-beijing'};
const chart=x=>buildProfessionalChart({...base,...x}).candidates[0];
test('双方盘面独立绑定各自宫位，不以同宫名或同地支替换星曜',()=>{
 const a=chart({}),b=chart({date:'1991-08-20',gender:'女'}),before=JSON.stringify([a,b]);
 const result=compareZiweiPeople(a,b,'2026-11-28');
 assert.equal(result.rows.length,4);assert.equal(result.sameRules,true);
 for(const row of result.rows)for(const [key,c] of [['a',a],['b',b]]){
  const p=c.chart.palaces.find(p=>p.name===row.name);
  assert.deepEqual(row[key].majorStars,p.majorStars.map(s=>s.name));assert.equal(row[key].ganzhi,p.ganzhi);
 }
 assert.ok(result.rows.some(r=>r.a.ganzhi!==r.b.ganzhi));assert.equal(JSON.stringify([a,b]),before);
});
test('双方性别不构成限制，日期早于其中一方出生只暂缓该方运限',()=>{
 const a=chart({}),b=chart({date:'2000-01-01',gender:'男'}),result=compareZiweiPeople(a,b,'1995-01-01');
 assert.equal(result.periods[0].status,'ready');assert.equal(result.periods[1].status,'held');assert.match(result.periods[1].reason,/出生/);
 assert.equal(result.a.gender,'男');assert.equal(result.b.gender,'男');
});
test('必须分别选定候选；换日或四化配置不同不能冒称一致',()=>{
 const a=chart({}),b=chart({dayBoundary:'zi-start',transformationTable:'transcription'});
 assert.equal(compareZiweiPeople(a,b).sameRules,false);assert.throws(()=>compareZiweiPeople(a,null));
 assert.equal(compareZiweiPeople(a,b).periods[0].status,'not-selected');
});
