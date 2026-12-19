import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,buildTopicReading,professionalPeriods} from '../src/ziweiProfessional.js';
import {buildFeixingGraph} from '../src/ziweiFeixing.js';
import {readFeixingMigration,FEIXING_MIGRATION_RULES} from '../src/ziweiFeixingMigration.js';
import {buildZiweiMigrationSynthesis} from '../src/ziweiMigrationSynthesis.js';
import {traceFeixingLu} from '../src/ziweiFeixingLu.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {compareZiweiSynthesis,compareSynthesizedReadings} from '../src/ziweiSynthesisSensitivity.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},c=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
function moveStar(g,star,to){const p=g.edges.find(e=>e.from===to),move=e=>e.star===star?{...e,to,toBranch:p.fromBranch,toBranchIndex:p.fromBranchIndex,self:e.fromBranchIndex===p.fromBranchIndex}:e;return {...g,edges:g.edges.map(move),natal:g.natal.map(move)};}
const by=(r,key)=>r.findings.find(f=>f.id==='source:move:'+key);

test('按正文各十一落点独立核对迁移禄忌，不把遗漏自化补成已核条件',()=>{
 const g=buildFeixingGraph(c()),before=JSON.stringify(g),targets=['命宫','兄弟','夫妻','子女','财帛','疾厄','交友','官禄','田宅','福德','父母'];
 for(const kind of ['禄','忌']){
  assert.deepEqual(FEIXING_MIGRATION_RULES[kind].map(r=>r.to),targets);const star=g.edges.find(e=>e.from==='迁移'&&e.kind===kind).star;
  for(const to of targets){const r=readFeixingMigration(moveStar(g,star,to),kind);assert.equal(r.status,'ready');assert.equal(r.edge.from,'迁移');assert.equal(r.rule.to,to);assert.equal(r.rule.kind,kind);assert.match(r.source.url,/hot_118555/);assert.match(r.additional,/附加条件/);assert.equal(r.exits.opposite,to==='命宫');}
  const self=readFeixingMigration(moveStar(g,star,'迁移'),kind);assert.equal(self.status,'partial');assert.equal(self.rule,undefined);assert.equal(self.edge.self,true);assert.match(self.reason,/未单列迁移自化/);
 }
 assert.equal(JSON.stringify(g),before);
});

test('不合法关系和不支持四化暂停，生年缺失不撤回已核宫干落点',()=>{
 const g=buildFeixingGraph(c());for(const kind of ['禄','忌']){
  assert.equal(readFeixingMigration({...g,edges:g.edges.slice(1)},kind).status,'held');const broken=structuredClone(g);broken.edges[0].star='不存在';assert.equal(readFeixingMigration(broken,kind).status,'held');const r=readFeixingMigration({...g,natal:[]},kind);assert.equal(r.status,'ready');assert.equal(r.natal.status,'held');
 }
 assert.equal(readFeixingMigration(g,'权').status,'held');assert.equal(readFeixingMigration(null,'禄').status,'held');
});

test('迁移独立文献视图引用直接禄忌、一般转运和生年原位，各自保留角色',()=>{
 const a=c(),before=JSON.stringify(a),g=buildFeixingGraph(a),r=buildZiweiMigrationSynthesis(a),t=traceFeixingLu(g,'迁移');
 for(const key of ['lu','ji','birth-positions','lu-transport']){const f=by(r,key);assert.equal(f.status,'ready');assert.ok(f.refs.length);assert.ok(f.refs.every(id=>f.referenceRoles[id]?.length));assert.ok(evidenceForZiweiFinding(r,f).every(e=>e?.fact));}
 assert.equal(by(r,'lu').checks.length,11);assert.equal(by(r,'ji').checks.length,11);assert.equal(by(r,'lu-transport').condition.steps.length,t.steps.length);assert.ok(evidenceForZiweiFinding(r,by(r,'birth-positions')).every(e=>e.fact.scope==='natal-year-reference'));assert.match(by(r,'birth-positions').text,/不套作迁移宫干/);assert.match(by(r,'lu').qualification,/不把迁移宫等同签证/);assert.equal(new Set(r.evidence.map(e=>e.id)).size,r.evidence.length);assert.equal(JSON.stringify(a),before);
 const h=professionalPeriods(a,'2026-11-29'),full=synthesizeZiweiTopic(buildTopicReading(a,'move',h,{date:'2026-11-29',timeIndex:0}),analyzeZiweiLayers(a,'move',h,fixtureLayerQuery(h)));assert.ok(full.methods.find(m=>m.id==='zhang-reference').findingIds.includes('source:move:lu-transport'));assert.ok(!buildTopicReading(a,'study',h).sourceReview.findings.some(f=>f.id.startsWith('source:move:')));
});

test('生年缺失时仅完整来源及生年位置待核，直接事实仍可比较',()=>{
 const a=c();a.chart.rawDates.chineseDate.yearly=[];const r=buildZiweiMigrationSynthesis(a);assert.equal(by(r,'lu').status,'ready');assert.equal(by(r,'ji').status,'ready');assert.equal(by(r,'birth-positions').status,'held');assert.equal(by(r,'lu-transport').status,'held');const rows=compareSynthesizedReadings([{id:'a',result:r},{id:'b',result:r}]);assert.equal(rows.find(r=>r.id==='source:move:lu').status,'same');assert.equal(rows.find(r=>r.id==='source:move:birth-positions').status,'held');assert.equal(rows.find(r=>r.id==='source:move:lu-transport').status,'held');
});

test('软件改选四化表不覆盖网页表，查询年月不被代入本命迁移起点',()=>{
 const a=c(),b=c({transformationTable:'transcription'});assert.deepEqual(buildZiweiMigrationSynthesis(a),buildZiweiMigrationSynthesis(b));
 const outputs=['2026-11-29','2027-11-29'].map(date=>{const h=professionalPeriods(a,date);return synthesizeZiweiTopic(buildTopicReading(a,'move',h,{date,timeIndex:0}),analyzeZiweiLayers(a,'move',h,fixtureLayerQuery(h)));});const rows=compareSynthesizedReadings(outputs.map((result,i)=>({id:String(i),result})));for(const key of ['lu','ji','birth-positions','lu-transport'])assert.equal(rows.find(r=>r.id==='source:move:'+key).status,'same');
});

test('真实出生时段候选纳入迁移专属比较，缺同一承星仍待核',async()=>{
 const p=buildProfessionalChart({...input,time:'08:59',rangeEnd:'1990-06-15T09:01'}),opts={yieldControl:()=>Promise.resolve()},r=await compareZiweiSynthesis(p,'move','2026-11-29',0,opts);assert.equal(r.rows.find(r=>r.id==='source:move:lu').status,'different');assert.equal(r.rows.find(r=>r.id==='source:move:lu').methodId,'zhang-reference');
 const a=c();for(const palace of a.chart.palaces)palace.supportStars=palace.supportStars.filter(s=>s.name!=='文曲');const broken=buildZiweiMigrationSynthesis(a),rows=compareSynthesizedReadings([{id:'a',result:broken},{id:'b',result:broken}]);assert.equal(rows.find(r=>r.id==='source:move:lu').status,'held');assert.equal(rows.find(r=>r.id==='source:move:ji').status,'held');
});

test('真实迁移自化保留计算事实但释象待核，晚子分歧另按独立候选比较',async()=>{
 for(const [date,time,key] of [['1990-06-01','13:30','lu'],['1990-06-02','03:30','ji']]){
  const r=buildZiweiMigrationSynthesis(c({date,time})),f=by(r,key);assert.equal(f.status,'held');assert.equal(f.condition.ruleId,null);assert.equal(f.condition.exits.self,true);assert.ok(f.refs.length);assert.match(f.text,/未单列迁移自化/);assert.ok(evidenceForZiweiFinding(r,f).every(e=>e.fact.from===e.fact.to));assert.equal(by(r,'lu-transport').status,'ready');
 }
 const packet=buildProfessionalChart({...input,date:'2024-02-09',time:'23:30',dayBoundary:'compare'}),r=await compareZiweiSynthesis(packet,'move','2026-11-29',0,{yieldControl:()=>Promise.resolve()});
 for(const key of ['lu','ji','birth-positions','lu-transport']){const row=r.rows.find(r=>r.id==='source:move:'+key);assert.equal(row.methodId,'zhang-reference');assert.equal(row.values.length,2);assert.ok(row.values.every(v=>v.text));}
});
