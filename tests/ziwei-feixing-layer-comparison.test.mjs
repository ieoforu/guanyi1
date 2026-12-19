import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {buildFeixingLayerComparisonReading,compareFeixingLayerReadings} from '../src/ziweiFeixingLayerComparison.js';
import {compareZiweiCandidates} from '../src/ziweiDynamics.js';
import {buildZiweiJointCalendar} from '../src/ziweiJointCalendar.js';
const input={date:'1990-06-15',time:'14:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},candidate=()=>buildProfessionalChart(input).candidates[0],packet=()=>buildProfessionalChart({...input,time:'08:59',rangeEnd:'1990-06-15T09:01'}),date='2026-11-30',topic=PROFESSIONAL_TOPICS.find(t=>t.id==='money');
const record=(c,id,day=date,h=professionalPeriods(c,day))=>({candidateId:id,result:buildFeixingLayerComparisonReading(c,topic,h,{date:day,timeIndex:0})});
test('四项分别比较原位、软件对照和跨层条文，真实候选差异与本条引用角色可展开',()=>{
 const p=packet(),before=JSON.stringify(p),r=compareZiweiCandidates(p,'money',date).sourceFeixingLayers;assert.equal(r.status,'different');assert.equal(r.facets.length,4);assert.ok(r.facets.every(f=>f.values.every(v=>v.available&&v.fact&&v.checks.length)));assert.ok(r.facets.some(f=>f.hasDifferences));for(const f of r.facets)for(const v of f.values)assert.ok(v.fact.evidence.every(e=>e.roles.length&&e.source.startsWith('https://')));assert.equal(JSON.stringify(p),before);assert.equal(compareFeixingLayerReadings([record(candidate(),'a'),record(candidate(),'b')]).status,'same');assert.equal(r.score,undefined);
});
test('缺失或重复候选不计一致；软件大限错承星只暂停对应项目，其他已核差异保留',()=>{
 const a=record(candidate(),'a');for(const rs of [[],[a],[a,a],[a,{...a,candidateId:''}],[{candidateId:'a'},{candidateId:'b'}]])assert.equal(compareFeixingLayerReadings(rs).status,'held');const p=packet(),rs=p.candidates.map(c=>{const h=professionalPeriods(c,date);h.decadal.mutagen[0]='假星';return record(c,c.id,date,h);}),r=compareFeixingLayerReadings(rs);assert.equal(r.status,'held');assert.equal(r.hasDifferences,true);assert.equal(r.facets.find(f=>f.key==='decadal-flights').status,'held');assert.ok(r.facets.filter(f=>f.key!=='decadal-flights').every(f=>f.values.every(v=>v.available)));assert.ok(r.facets.find(f=>f.key==='yearly-body').hasDifferences);
});
test('第二限前明确未进入仍核起运依据；财务条文与其他主题范围不同',()=>{
 const p=packet(),r=compareZiweiCandidates(p,'money','1991-07-01').sourceFeixingLayers;assert.ok(r.facets.filter(f=>f.key.startsWith('decadal')).every(f=>f.values.every(v=>v.available&&v.state==='not-started')));assert.equal(r.facets.find(f=>f.key==='yearly-body').status,'different');const a=compareZiweiCandidates(p,'money',date).sourceFeixingLayers,b=compareZiweiCandidates(p,'study',date).sourceFeixingLayers;assert.deepEqual(a.facets[0].values.map(v=>v.fact),b.facets[0].values.map(v=>v.fact));assert.notDeepEqual(a.facets[3].values.map(v=>v.fact),b.facets[3].values.map(v=>v.fact));
});
const withoutDates=v=>Array.isArray(v)?v.map(withoutDates):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).filter(([k])=>!['date','effectiveDate'].includes(k)).map(([k,x])=>[k,withoutDates(x)])):v;
test('共同年历每段附四项独立状态，段末仍保持同一大限原位与取舍条件',async()=>{
 const p=packet(),r=await buildZiweiJointCalendar(p,'money',2023,0,{yieldControl:()=>Promise.resolve()});assert.equal(r.status,'ready');assert.ok(r.segments.length>10);for(const s of r.segments){assert.ok(s.sourceFeixingLayers);const end=compareZiweiCandidates(p,'money',s.end).sourceFeixingLayers;assert.equal(s.sourceFeixingLayers.status,end.status);for(let i=0;i<4;i++){const a=s.sourceFeixingLayers.facets[i],b=end.facets[i];assert.equal(a.status,b.status);assert.deepEqual(a.values.map(v=>withoutDates(v.fact?.condition)),b.values.map(v=>withoutDates(v.fact?.condition)));}}
});
