import test from 'node:test';import assert from 'node:assert/strict';
import {ZIWEI_PALACE_NAMES} from '../src/ziweiBase.js';import {buildProfessionalChart} from '../src/ziweiProfessional.js';
import {buildZiweiNatalPairComparison as compare} from '../src/ziweiNatalPairComparison.js';
import {createZiweiNatalPairNavigation as create,resolveZiweiNatalPairNavigation as resolve,canOpenZiweiNatalPairSide as canOpen} from '../src/ziweiNatalPairNavigation.js';
import {professionalLifecycle,setProfessionalInput} from './ziwei-professional-lifecycle-fixture.mjs';
const input={date:'2000-01-01',time:'10:59',rangeEnd:'2000-01-01T13:01',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'};
const packet=()=>buildProfessionalChart(input),pair=p=>compare(p,p.candidates[2].id,p.candidates[1].id,'palace');
test('同宫名对照列十二本命宫，明确保留两侧实际位置而没有共用地支索引',()=>{
 const p=packet(),before=JSON.stringify(p),r=pair(p);assert.equal(r.status,'ready');assert.equal(r.alignment,'palace');assert.deepEqual(r.rows.map(r=>r.palaceName),ZIWEI_PALACE_NAMES);assert.ok(r.rows.every(r=>r.branchIndex===undefined&&r.branch===undefined&&r.key.startsWith('palace:')));
 for(const row of r.rows){assert.equal(row.facets.length,8);for(let i=0;i<2;i++){const candidate=p.candidates[i?1:2],palace=candidate.chart.palaces.find(p=>p.name===row.palaceName),loc=row.locations[i];assert.equal(loc.available,true);assert.equal(loc.candidateId,candidate.id);assert.equal(loc.branchIndex,palace.branchIndex);assert.equal(loc.ganzhi,palace.ganzhi);assert.equal(loc.palaceName,row.palaceName);}}
 assert.notEqual(r.rows[0].locations[0].branchIndex,r.rows[0].locations[1].branchIndex);assert.equal(JSON.stringify(p),before);
});
test('同宫名各类星与神煞来自该侧该宫，原有同地支视角保持默认且位置相同',()=>{
 const p=packet(),r=pair(p),branch=compare(p,p.candidates[2].id,p.candidates[1].id);assert.equal(branch.alignment,'branch');assert.ok(branch.rows.every(r=>r.locations.every(loc=>loc.branchIndex===r.branchIndex)));
 for(const row of r.rows)for(let i=0;i<2;i++){const palace=p.candidates[i?1:2].chart.palaces.find(p=>p.name===row.palaceName);for(const key of ['majorStars','supportStars','adjectiveStars']){const value=row.facets.find(f=>f.key===key).values[i];assert.equal(value.available,true);assert.deepEqual(value.fact.value.map(s=>s.name).sort(),palace[key].map(s=>s.name).sort());}for(const key of ['changsheng12','boshi12','jiangqian12','suiqian12'])assert.equal(row.facets.find(f=>f.key===key).values[i].fact.value,palace[key]);}
 assert.ok(r.rows.every(r=>!branch.rows.some(b=>b.key===r.key)));
});
test('交换两侧与重排宫位清单不制造新差异，宫名对齐的各侧位置随候选一起交换',()=>{
 const p=packet(),r=pair(p),reverse=compare(p,p.candidates[1].id,p.candidates[2].id,'palace');
 for(let i=0;i<12;i++){assert.equal(r.rows[i].status,reverse.rows[i].status);assert.deepEqual(r.rows[i].locations,[...reverse.rows[i].locations].reverse());assert.deepEqual(r.rows[i].facets.map(f=>f.values.map(v=>v.text)),reverse.rows[i].facets.map(f=>f.values.map(v=>v.text).reverse()));}
 const q=JSON.parse(JSON.stringify(p));for(const c of q.candidates){c.chart.palaces.reverse();for(const p of c.chart.palaces)for(const key of ['majorStars','supportStars','adjectiveStars'])p[key].reverse();}assert.deepEqual(pair(q),r);
});
test('同名宫缺一类清单仍待核，已知位置与其他项目保留；坏原位不借重算结果补入',()=>{
 const p=packet(),name='官禄',left=p.candidates[2].chart.palaces.find(p=>p.name===name);delete left.adjectiveStars;let r=pair(p),row=r.rows.find(r=>r.palaceName===name);assert.equal(row.status,'held');assert.ok(row.locations.every(loc=>loc.available));assert.ok(row.facets.find(f=>f.key==='majorStars').values.every(v=>v.available));assert.equal(row.facets.find(f=>f.key==='adjectiveStars').values[0].available,false);assert.ok(r.rows.filter(r=>r.palaceName!==name).every(r=>r.status!=='held'));
 left.branchIndex=-1;r=pair(p);row=r.rows.find(r=>r.palaceName===name);assert.equal(row.locations[0].available,false);assert.equal(row.locations[0].branchIndex,undefined);assert.equal(row.locations[1].available,true);assert.ok(row.facets.every(f=>!f.values[0].available&&f.values[1].available));
});
test('未知对齐方式不落回默认，完整主盘入口也拒绝额外的非法宫位',()=>{
 const p=packet();for(const alignment of ['',null,'unknown',{}]){const r=compare(p,p.candidates[2].id,p.candidates[1].id,alignment);assert.equal(r.status,'held');assert.equal(r.rows.length,0);}
 p.candidates[2].chart.palaces.push({...p.candidates[2].chart.palaces[0],branchIndex:13});const request=create(p,p.candidates[2].id,p.candidates[1].id,'palace');assert.equal(canOpen(request,0),false);assert.equal(canOpen(request,1),true);
});
test('同名宫导航分别进入各侧的地支，不能换用另一视角条目或改写位置',()=>{
 const p=packet(),r=create(p,p.candidates[2].id,p.candidates[1].id,'palace'),row=r.review.rows.find(r=>r.palaceName==='官禄');assert.equal(r.alignment,'palace');const a=resolve(p,r,row,0),b=resolve(p,r,row,1);assert.equal(a.status,'ready');assert.equal(b.status,'ready');assert.notEqual(a.branchIndex,b.branchIndex);assert.equal(a.candidate.chart.palaces.find(p=>p.branchIndex===a.branchIndex).name,'官禄');assert.equal(b.candidate.chart.palaces.find(p=>p.branchIndex===b.branchIndex).name,'官禄');
 const other=create(p,p.candidates[2].id,p.candidates[1].id);assert.equal(resolve(p,other,row,0).status,'held');row.locations[0].branchIndex=row.locations[1].branchIndex;assert.equal(resolve(p,r,row,0).status,'held');
});
test('实际主盘从同宫名条目先后打开两侧各自官禄原位，并保留本次查询',async()=>{
 const h=professionalLifecycle(),s=h.state;try{
  await setProfessionalInput(s,input);s.periodDate.value='2027-06-15';s.periodTime.value=4;s.scope.value='yearly';s.palaceReadingElement.value={isConnected:true,focus(){},scrollIntoView(){}};const p=s.packet.value,r=create(p,p.candidates[2].id,p.candidates[1].id,'palace'),row=r.review.rows.find(r=>r.palaceName==='官禄');
  for(const index of [0,1]){await s.openNatalPairPalace({request:r,row,index,returnElement:{isConnected:true,matches:()=>true}});assert.equal(s.candidate.value,p.candidates[index?1:2]);assert.equal(s.selected.value.name,'官禄');assert.equal(s.selectedBranch.value,row.locations[index].branchIndex);assert.equal(s.periodDate.value,'2027-06-15');assert.equal(s.periodTime.value,4);assert.equal(s.scope.value,'yearly');}
 }finally{h.unmount();}
});
