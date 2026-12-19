import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,buildTopicReading,professionalPeriods,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
const candidate=(date='1990-06-15',time='12:00')=>buildProfessionalChart({date,time,gender:'男',recordBasis:'standard-beijing',dayBoundary:'midnight',calculationBasis:'standard-beijing'}).candidates[0];
function synth(c,topic='career',h=professionalPeriods(c,'2026-11-28')){return synthesizeZiweiTopic(buildTopicReading(c,topic,h),analyzeZiweiLayers(c,topic,h,fixtureLayerQuery(h)));}

test('十四主题的综合依据均可回到实际原位或分层事实，不互借主题',()=>{
 const c=candidate(),h=professionalPeriods(c,'2026-11-28'),before=JSON.stringify(c.chart.palaces);
 for(const t of PROFESSIONAL_TOPICS){const r=synth(c,t.id,h);assert.equal(r.status,['business','money','self'].includes(t.id)?'partial':'ready');if(t.id==='business')assert.deepEqual(r.findings.filter(f=>f.status==='held').map(f=>f.id),['source:business:scope']);if(t.id==='self')assert.deepEqual(r.findings.filter(f=>f.status==='held').map(f=>f.id),['source:self:talent:integration']);assert.equal(new Set(r.evidence.map(e=>e.id)).size,r.evidence.length);
  for(const f of r.findings)for(const id of f.refs)assert.ok(r.evidence.some(e=>e.id===id));
  assert.ok(r.findings.some(f=>f.id==='layer:monthly'));assert.ok(!JSON.stringify(r).includes('undefined'));
 }
 assert.equal(JSON.stringify(c.chart.palaces),before);
 const wrong=synthesizeZiweiTopic(buildTopicReading(c,'career',h),analyzeZiweiLayers(c,'romance',h,fixtureLayerQuery(h)));assert.equal(wrong.status,'held');assert.equal(wrong.findings.length,0);
});

test('同一文曲有辅助性质与化忌时合为原位一条依据，保留两种角色',()=>{
 const r=synth(candidate('1989-06-15')),es=r.evidence.filter(e=>e.id==='natal:10:文曲');assert.equal(es.length,1);
 assert.ok(es[0].roles.includes('辅助或资源'));assert.ok(es[0].roles.includes('制约或牵挂'));assert.match(es[0].text,/夫妻.*对宫/);
 const balance=r.findings.find(f=>f.id==='balance');assert.equal(balance.refs.filter(id=>id==='natal:10:文曲').length,1);assert.match(balance.text,/不能.*数量相减/);
});

test('空宫参照保留星曜原位，不复制成主宫的同宫星系',()=>{
 const c=candidate('1990-06-15','10:00'),r=synth(c,'move'),a=r.findings.find(f=>f.id==='anchor'),p=c.chart.palaces.find(p=>p.name==='迁移');assert.equal(p.majorStars.length,0);
 assert.match(a.text,/参照对宫命宫/);assert.ok(a.refs.length);const es=a.refs.map(id=>r.evidence.find(e=>e.id===id));assert.ok(es.every(Boolean));assert.ok(es.filter(e=>e.fact.scope==='natal-source-review').every(e=>[p.branchIndex,1].includes(e.fact.branchIndex)));assert.ok(es.filter(e=>e.fact.scope==='natal-reference-combination').every(e=>e.fact.origin.branchIndex===1&&e.fact.target.branchIndex===p.branchIndex&&e.fact.relationship==='opposite-reference'));assert.match(a.qualification,/对宫参照不等于原位同宫/);
 assert.equal(p.majorStars.length,0);
});

test('缺失流年条件不生成无联系结论，其他层仍可阅读；尚未进入与缺资料分开',()=>{
 const c=candidate(),h=professionalPeriods(c,'2026-11-28');h.yearly.palaceNames[0]=h.yearly.palaceNames[1];h.decadal.index=-1;
 const r=synth(c,'career',h);assert.equal(r.status,'partial');const y=r.findings.find(f=>f.id==='layer:yearly');assert.equal(y.status,'held');assert.deepEqual(y.refs,[]);assert.match(y.text,/资料不足/);
 assert.equal(r.findings.find(f=>f.id==='layer:decadal').status,'held');assert.equal(r.findings.find(f=>f.id==='layer:monthly').status,'ready');
 const report=buildTopicReading(c,'career');report.surrounding=[];assert.equal(synthesizeZiweiTopic(report,analyzeZiweiLayers(c,'career')).status,'held');
});

test('本命、大限、流年及流月分别拥有本层摘要，流月不沿用年度摘要',()=>{
 const c=candidate(),a=analyzeZiweiLayers(c,'career',professionalPeriods(c,'2026-11-28'),fixtureLayerQuery(professionalPeriods(c,'2026-11-28')));
 assert.match(a.scopes.find(s=>s.key==='origin').summary,/^本命生年四化/);assert.match(a.scopes.find(s=>s.key==='yearly').summary,/丙午流年四化/);assert.match(a.scopes.find(s=>s.key==='monthly').summary,/己亥流月四化/);
 assert.ok(!a.scopes.find(s=>s.key==='monthly').summary.includes('丙午流年四化'));
 const no=analyzeZiweiLayers(c,'career');assert.equal(no.scopes.length,1);assert.ok(no.scopes[0].summary);
});

test('跨层并存保留两份层次身份，当前选中候选不替代其余候选',()=>{
 const c=candidate(),h=professionalPeriods(c,'2026-11-28'),r=synthesizeZiweiTopic(buildTopicReading(c,'self',h),analyzeZiweiLayers(c,'self',h,fixtureLayerQuery(h)),2);
 const interaction=r.findings.find(f=>f.id.startsWith('interaction:')&&f.refs.every(id=>id.endsWith(':天梁')));assert.ok(interaction);assert.equal(new Set(interaction.refs).size,2);
 assert.match(r.candidateNote,/其余候选须/);assert.match(r.boundary,/缺少区分规则/);
});
