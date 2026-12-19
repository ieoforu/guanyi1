import test from 'node:test';import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessional.js';
import {compareZiweiCandidates} from '../src/ziweiDynamics.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'};
const make=()=>buildProfessionalChart(input).candidates[0],date='2028-06-15';
const packet=()=>({candidates:[make(),{...make(),id:'independent-copy'}]});
const run=p=>compareZiweiCandidates(p,'career',date,0,{includeShortPeriods:true});
function remove(c,name){for(const p of c.chart.palaces)for(const k of ['majorStars','supportStars','minorStars'])p[k]=p[k].filter(s=>s.name!==name);}

test('流年右弼承星缺失不能过滤成未见，其他完整天干层次继续可核对',()=>{
 const p=packet();remove(p.candidates[1],'右弼');const r=run(p);
 for(const row of r.rows){
  const f=row.facets.find(f=>f.key==='yearly');assert.equal(f.status,'held');assert.deepEqual(f.values.map(v=>v.available),[true,false]);assert.equal(f.values[1].fact,null);assert.match(f.values[1].text,/承化星|承星/);assert.ok(!f.values[1].text.includes('本层四化在此范围：未见'));
  assert.ok(row.facets.find(f=>f.key==='decadal').values.every(v=>v.available));
 }
});
test('原位重复或星曜与所在宫位不对应，不任取第一处年层落点',()=>{
 for(const mode of ['duplicate','wrong-position']){
  const p=packet(),c=p.candidates[1],a=c.chart.palaces.find(p=>p.supportStars.some(s=>s.name==='右弼')),s=a.supportStars.find(s=>s.name==='右弼');
  if(mode==='duplicate')a.supportStars.push({...s});else s.branchIndex=(s.branchIndex+1)%12;
  for(const row of run(p).rows){const v=row.facets.find(f=>f.key==='yearly').values[1];assert.equal(v.available,false);assert.equal(v.fact,null);assert.match(v.text,/承化星|承星|原位/);}
 }
});
test('生年标记缺失、重复或与当前表不符时不显示生年未入本宫',()=>{
 for(const mode of ['missing','duplicate','wrong-kind']){
  const p=packet(),c=p.candidates[1],all=c.chart.palaces.flatMap(p=>[...p.majorStars,...p.supportStars]),s=all.find(s=>s.mutagen==='科');
  if(mode==='missing')s.mutagen='';else if(mode==='duplicate')all.find(s=>!s.mutagen).mutagen='科';else s.mutagen='禄';
  for(const row of run(p).rows){const f=row.facets.find(f=>f.key==='origin');assert.equal(f.status,'held');assert.equal(f.values[1].available,false);assert.equal(f.values[1].fact,null);assert.match(f.values[1].text,/生年四化/);assert.ok(!row.values[1].text.includes('四化未入本宫'));}
 }
});
test('完整表的已核不入宫仍是确定空集合，不能把真实未见全部改成待核',()=>{
 const p=packet(),r=run(p);assert.ok(r.rows.every(row=>row.facets.every(f=>f.status==='same')));
 const empty=r.rows.flatMap(row=>row.facets.find(f=>f.key==='origin').values).filter(v=>!v.fact.length);assert.ok(empty.length);assert.ok(empty.every(v=>v.available&&v.text==='生年四化未入本宫'));
});
