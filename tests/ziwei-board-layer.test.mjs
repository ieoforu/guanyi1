import test from 'node:test';import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessional.js';
import {reviewZiweiBoardLayer as review,describeZiweiBoardPalace as describe} from '../src/ziweiBoardLayer.js';
import {professionalLifecycle,setProfessionalInput} from './ziwei-professional-lifecycle-fixture.mjs';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'};
const c=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
test('本命与六层软件盘分别标识同一地支宫位的当前宫名和本命主星，不改原盘',()=>{
 const candidate=c(),periods=professionalPeriods(candidate,'2026-12-13',0),before=JSON.stringify([candidate,periods]);
 for(const scope of ['origin','decadal','age','yearly','monthly','daily','hourly']){
  const layer=review(scope,periods);assert.equal(layer.status,scope==='origin'?'origin':'ready');
  for(const p of candidate.chart.palaces){const r=describe(p,layer);assert.ok(r.context.endsWith('本命'+p.name));assert.ok(r.accessibleName.includes(p.ganzhi));
   assert.equal(r.displayName,scope==='origin'?p.name:periods[scope].palaceNames[p.index].replace('仆役','交友'));
   if(scope!=='origin')assert.ok(r.context.startsWith(layer.label+r.displayName+'／'));
   for(const s of p.majorStars)assert.ok(r.accessibleName.includes(s.name));
  }
 }
 assert.equal(JSON.stringify([candidate,periods]),before);
});
test('库在虚岁0返回的大小限占位宫序、干支和流曜不获准叠盘，真实童限仍保留身份',()=>{
 const candidate=c({date:'2020-06-01',ageDivide:'birthday'}),p=professionalPeriods(candidate,'2020-06-01',candidate.options.timeIndex),before=JSON.stringify(p);
 assert.ok(p.decadal.stars.flat().length);assert.ok(p.decadal.mutagen.length);assert.equal(p.decadal.index,-1);assert.equal(p.age.index,-1);
 for(const scope of ['decadal','age']){const r=review(scope,p);assert.equal(r.status,'not-started');assert.equal(r.palaceNames,null);assert.match(r.reason,/尚未进入/);assert.equal(describe(candidate.chart.palaces[0],r).displayName,candidate.chart.palaces[0].name);}
 assert.equal(JSON.stringify(p),before);
 const child=professionalPeriods(c({date:'2020-06-01'}),'2020-06-01',6);assert.equal(child.decadal.name,'童限');const r=review('decadal',child);assert.equal(r.status,'ready');assert.equal(r.label,'童限');
});
test('坏层次、索引、宫序与干支不补猜，交友仆役同义名和正常空主星按实际呈现',()=>{
 const candidate=c(),periods=professionalPeriods(candidate,'2026-12-13',0);
 for(const edit of [p=>delete p.yearly,p=>p.yearly.index=-1,p=>p.yearly.name='流月',p=>p.yearly.palaceNames.reverse(),p=>delete p.yearly.palaceNames[3],p=>p.yearly.heavenlyStem='jia',p=>p.yearly.earthlyBranch='zi']){const p=structuredClone(periods);edit(p);const before=JSON.stringify(p);assert.equal(review('yearly',p).status,'held');assert.equal(JSON.stringify(p),before);}
 assert.equal(review('unknown',periods).status,'held');assert.equal(review('yearly',null).status,'held');
 const layer=review('yearly',periods);assert.ok(layer.palaceNames.includes('交友'));assert.equal(describe(null,layer).context,'宫位资料待核');
 const p={...candidate.chart.palaces[0],majorStars:[]};assert.match(describe(p,layer).accessibleName,/本命无十四主星/);delete p.majorStars;assert.match(describe(p,layer).accessibleName,/主星资料待核/);
});
test('实际主盘切层与切日同步更新身份，大小限未进入时不显示占位四化或流曜',async()=>{
 const f=professionalLifecycle();try{
  const s=f.state;await setProfessionalInput(s,{date:'2020-06-01',ageDivide:'birthday'});s.periodDate.value='2020-06-01';s.periodTime.value=s.candidate.value.options.timeIndex;s.calculatePeriod();
  for(const scope of ['decadal','age']){s.scope.value=scope;assert.equal(s.boardLayer.value.status,'not-started');assert.equal(s.activePeriod.value,null);assert.deepEqual(s.transformations.value,[]);for(const p of s.palaces.value)assert.equal(s.displayedName(p),p.name);}
  s.scope.value='yearly';assert.equal(s.boardLayer.value.status,'ready');const before=s.palaces.value.map(p=>s.palaceIdentity(p).context);
  s.periodDate.value='2021-06-01';s.calculatePeriod();assert.equal(s.scope.value,'yearly');assert.notDeepEqual(s.palaces.value.map(p=>s.palaceIdentity(p).context),before);
  s.scope.value='origin';assert.equal(s.activePeriod.value,null);assert.ok(s.palaces.value.every(p=>s.palaceIdentity(p).context==='本命'+p.name));
 }finally{f.unmount();}
});
