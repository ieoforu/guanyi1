import test from 'node:test';import assert from 'node:assert/strict';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';
import {compareZiweiCandidates} from '../src/ziweiDynamics.js';
import {buildZiweiJointCalendar} from '../src/ziweiJointCalendar.js';
const base={date:'1990-06-15',time:'08:59',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'};
const make=extra=>buildProfessionalChart({...base,...extra}).candidates[0];
const packet=()=>({candidates:[make(),make({time:'09:01'}),make({date:'2029-01-01',time:'12:00'})]});

test('实际比较入口拒绝缺失或重复身份，不让查询缓存覆盖另一候选',()=>{
 const c=make();for(const id of [c.id,'',' '])assert.throws(()=>compareZiweiCandidates({candidates:[c,{...c,id}]},'career','2028-06-15'),/身份缺失或重复/);
});

test('第三份查询不成立不遮住前两份已知月年差异，整项待核仍保留',()=>{
 const p=packet(),before=JSON.stringify(p),r=compareZiweiCandidates(p,'career','2028-06-15',0,{includeShortPeriods:true});
 for(const row of r.rows){
  assert.equal(row.status,'held');assert.equal(row.consistent,false);assert.equal(row.hasDifferences,true);
  for(const key of ['decadal','yearly','monthly','daily','hourly']){
   const f=row.facets.find(f=>f.key===key);assert.equal(f.status,'held');assert.equal(f.hasDifferences,true);
   assert.deepEqual(f.differencePairs,[{leftId:p.candidates[0].id,rightId:p.candidates[1].id}]);
   assert.deepEqual(f.values.map(v=>v.available),[true,true,false]);assert.match(f.values[2].text,/出生/);
  }
 }
 assert.equal(JSON.stringify(p),before);
});

test('已知事实相同加一份待核，不误报差异或整组一致',()=>{
 const p=packet();p.candidates[1]=make();p.candidates[1].id='independent-copy';
 const r=compareZiweiCandidates(p,'career','2028-06-15');
 for(const row of r.rows){assert.equal(row.status,'held');for(const f of row.facets.slice(2)){assert.equal(f.hasDifferences,false);assert.deepEqual(f.differencePairs,[]);assert.equal(f.status,'held');}}
});

test('全年分段摘要保留部分已核候选差异，未知候选仍不可用且不混入日时',async()=>{
 const p=packet(),r=await buildZiweiJointCalendar(p,'career',2028,0,{yieldControl:()=>Promise.resolve()});
 assert.ok(r.segments.length>10);
 for(const s of r.segments){
  assert.equal(s.status,'held');assert.equal(s.hasDifferences,true);assert.equal(s.states[2].available,false);
  const known=s.rows.flatMap(row=>row.facets.filter(f=>f.status==='held'&&f.hasDifferences));assert.ok(known.length);
  assert.ok(known.every(f=>f.differencePairs.some(pair=>pair.leftId===p.candidates[0].id&&pair.rightId===p.candidates[1].id)));
  assert.ok(s.rows.every(row=>row.facets.every(f=>!['daily','hourly'].includes(f.key))));
 }
});
