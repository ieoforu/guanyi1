import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {compareZiweiCandidates} from '../src/ziweiDynamics.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing'};
const packet=()=>({candidates:['midnight','zi-start'].map(dayBoundary=>buildProfessionalChart({...input,dayBoundary}).candidates[0])});
const date='2028-06-15',point={includeShortPeriods:true};
const short=(p,topic='career',d=date,h=12)=>compareZiweiCandidates(p,topic,d,h,point);

test('同本命和年月但晚子采用日不同，当前查询点单列日时差异',()=>{
 const p=packet(),before=JSON.stringify(p),r=short(p);
 assert.equal(r.periodDepth,'hourly');
 for(const row of r.rows){
  assert.deepEqual(row.facets.map(f=>f.key),['natal','origin','decadal','yearly','monthly','daily','hourly']);
  assert.ok(row.facets.slice(0,5).every(f=>f.status==='same'));
  for(const key of ['daily','hourly']){
   const f=row.facets.find(f=>f.key===key);assert.equal(f.status,'different');
   assert.deepEqual(f.values.map(v=>v.query.effectiveDate),[date,'2028-06-16']);
   for(const [i,v] of f.values.entries()){
    const c=p.candidates[i],h=professionalPeriods(c,date,12)[key];assert.equal(v.query.hour,'晚子时');assert.match(v.text,/采用日/);
    assert.equal(v.fact.ganzhi,h.heavenlyStem+h.earthlyBranch);assert.equal(v.fact.surrounding.length,4);
    for(const t of v.fact.transforms)assert.equal(t.star,h.mutagen[['禄','权','科','忌'].indexOf(t.kind)]);
   }
  }
 }
 assert.match(r.boundary,/当前查询点/);assert.match(r.boundary,/文献/);assert.equal(JSON.stringify(p),before);
});

test('十三个时段独立重算，早子同事实一致；所有主题均可查询软件日时层',()=>{
 const p=packet();
 for(let hour=0;hour<=12;hour++){
  const r=short(p,'career',date,hour);assert.ok(r.rows.every(row=>row.facets.slice(-2).every(f=>f.values.every(v=>v.available))));
  if(hour!==12)assert.ok(r.rows.every(row=>row.facets.slice(-2).every(f=>f.status==='same')));
 }
 for(const t of PROFESSIONAL_TOPICS){const r=short(p,t.id,date,0);assert.equal(r.rows.length,t.palaces.length);assert.ok(r.rows.every(row=>row.facets.slice(-2).every(f=>f.status==='same')));}
});

test('默认月段比较不混入日时，显式查询点的来源月年结论保持原样',()=>{
 const p=packet(),months=compareZiweiCandidates(p,'career',date,12),r=short(p);
 assert.ok(months.rows.every(row=>row.facets.length===5&&row.consistent));
 assert.deepEqual(r.rows.map(row=>row.facets.slice(0,5)),months.rows.map(row=>row.facets));
 for(const key of ['sourceMonth','sourceFeixingMonth','sourceFeixingYear','sourceFeixingLayers'])assert.deepEqual(r[key],months[key]);
});

test('缺失本命承化星只暂停受影响的日时项，不把少一颗星算作没有四化',()=>{
 const p=packet(),c=p.candidates[1],h=professionalPeriods(c,date,12),star=h.hourly.mutagen[0];
 for(const palace of c.chart.palaces){palace.majorStars=palace.majorStars.filter(s=>s.name!==star);palace.supportStars=palace.supportStars.filter(s=>s.name!==star);}
 const r=short(p);assert.ok(r.rows.every(row=>row.facets.find(f=>f.key==='hourly').status==='held'));
 assert.ok(r.rows.every(row=>row.facets.find(f=>f.key==='hourly').values[1].available===false));
 assert.ok(r.rows.every(row=>row.facets.find(f=>f.key==='hourly').values[0].available));
});

test('早于出生、无日期及晚子2100越界保留各候选未核原因，不能计同错一致',()=>{
 const p=packet();
 for(const d of ['1980-01-01',undefined,'2099-12-31']){
  const r=compareZiweiCandidates(p,'career',d,12,point);
  assert.ok(r.rows.every(row=>row.facets.slice(-2).every(f=>f.status==='held')));
  if(d==='2099-12-31'){assert.ok(r.rows.every(row=>row.facets.slice(-2).every(f=>f.values[0].available&&!f.values[1].available)));}
 }
});
