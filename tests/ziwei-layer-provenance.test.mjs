import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods,buildTopicReading} from '../src/ziweiProfessional.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'};
const chart=extra=>buildProfessionalChart({...input,...extra}).candidates[0],c=chart(),query={date:'2028-06-15',timeIndex:0};
const get=(r,key)=>r.scopes.find(s=>s.key===key);
test('没有当前查询时保留本命，旧运限不得形成跨层依据',()=>{
 const p=professionalPeriods(c,query.date),r=analyzeZiweiLayers(c,'career',p);
 assert.equal(get(r,'origin').status,'ready');assert.ok(r.scopes.slice(1).every(s=>s.status==='held'&&!s.rows.length));assert.deepEqual(r.interactions,[]);
});
test('旧日期暂缓全部时间层，查询与资料不被改写',()=>{
 const p=professionalPeriods(c,'2027-06-15'),before=JSON.stringify([c,p,query]),r=analyzeZiweiLayers(c,'career',p,query);
 assert.ok(r.scopes.slice(1).every(s=>s.status==='held'));assert.equal(get(r,'origin').status,'ready');assert.equal(JSON.stringify([c,p,query]),before);
});
test('同日同龄另一候选的流月不能沿用，其他匹配层仍保留',()=>{
 const other=chart({time:'16:00'}),p=professionalPeriods(c,query.date),foreign=professionalPeriods(other,query.date);
 p.monthly=foreign.monthly;const r=analyzeZiweiLayers(c,'career',p,query);
 assert.equal(get(r,'monthly').status,'held');assert.equal(get(r,'yearly').status,'ready');assert.equal(get(r,'decadal').status,'ready');assert.ok(r.interactions.every(i=>i.facts.every(f=>f.layerKey!=='monthly')));
});
test('完整但不属于当前所选表的流年四化保持待核',()=>{
 const p=professionalPeriods(c,query.date);p.yearly.mutagen=['贪狼','太阴','太阳','天机'];
 const r=analyzeZiweiLayers(c,'career',p,query);assert.equal(get(r,'yearly').status,'held');assert.equal(get(r,'monthly').status,'ready');
 const s=synthesizeZiweiTopic(buildTopicReading(c,'career',p,query),r);assert.equal(s.findings.find(f=>f.id==='layer:yearly').status,'held');assert.ok(!s.evidence.some(e=>e.id.startsWith('four:yearly:')));
});
test('本命四化标记与当前表不符时不冒充合法本命联系',()=>{
 const a={...c,chart:JSON.parse(JSON.stringify(c.chart))},stars=a.chart.palaces.flatMap(p=>[...p.majorStars,...p.supportStars]),lu=stars.find(s=>s.mutagen==='禄'),ke=stars.find(s=>s.mutagen==='科');[lu.mutagen,ke.mutagen]=[ke.mutagen,lu.mutagen];
 assert.equal(get(analyzeZiweiLayers(a,'career',professionalPeriods(c,query.date),query),'origin').status,'held');
});
test('真实童限与伪造未起运标签分开，只有重新核定的童限不生成大限四化',()=>{
 const q={date:'1991-07-01',timeIndex:0},p=professionalPeriods(c,q.date),r=analyzeZiweiLayers(c,'career',p,q);
 assert.equal(get(r,'decadal').status,'not-started');assert.equal(get(r,'yearly').status,'ready');
 const fake=professionalPeriods(c,query.date);fake.decadal.index=-1;fake.decadal.name='童限';assert.equal(get(analyzeZiweiLayers(c,'career',fake,query),'decadal').status,'held');
});
test('晚子时跨春节使用当前时辰核定采用日期，不能借早子运限',()=>{
 const a=chart({dayBoundary:'zi-start'}),q={date:'2024-02-09',timeIndex:12},p=professionalPeriods(a,q.date,12),r=analyzeZiweiLayers(a,'career',p,q);
 assert.equal(r.queryBasis.effectiveDate,'2024-02-10');assert.equal(get(r,'yearly').status,'ready');assert.equal(get(r,'yearly').timeIndex,12);
 const stale=analyzeZiweiLayers(a,'career',professionalPeriods(a,q.date,0),q);assert.ok(stale.scopes.slice(1).every(s=>s.status==='held'));
});
test('缺失流月仅暂缓该层，当前选择补注表时按该表核定',()=>{
 const a=chart({transformationTable:'transcription'}),p=professionalPeriods(a,query.date);delete p.monthly;const r=analyzeZiweiLayers(a,'career',p,query);
 assert.equal(get(r,'monthly').status,'held');assert.equal(get(r,'origin').status,'ready');assert.equal(get(r,'yearly').status,'ready');assert.equal(get(r,'yearly').rows.find(x=>x.kind==='科').star,'太阳');
});
