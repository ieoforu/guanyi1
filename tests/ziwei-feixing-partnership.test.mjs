import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods,buildTopicReading} from '../src/ziweiProfessional.js';
import {buildFeixingGraph} from '../src/ziweiFeixing.js';
import {reviewFeixingPartnership,buildZiweiBusinessSynthesis} from '../src/ziweiFeixingPartnership.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
import {compareZiweiSynthesis} from '../src/ziweiSynthesisSensitivity.js';
const input={date:'1990-06-15',time:'18:30',gender:'男',calculationBasis:'standard-beijing',recordBasis:'standard-beijing',dayBoundary:'midnight'};
const candidate=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
function moveStar(g,star,to){const p=g.edges.find(e=>e.from===to),move=e=>e.star===star?{...e,to,toBranch:p.fromBranch,toBranchIndex:p.fromBranchIndex,self:e.fromBranchIndex===p.fromBranchIndex}:e;return {...g,edges:g.edges.map(move),natal:g.natal.map(move)};}
function fixture(){let g=buildFeixingGraph(candidate());g=moveStar(g,g.edges.find(e=>e.from==='子女'&&e.kind==='权').star,'命宫');g=moveStar(g,g.natal.find(e=>e.kind==='权').star,'子女');g=moveStar(g,g.natal.find(e=>e.kind==='忌').star,'子女');return g;}

test('合伙的三种原位分开，权的完整串连前提缺失时不会变为成事结论',()=>{
 const g=fixture(),before=JSON.stringify(g),r=reviewFeixingPartnership(g,{scope:'small-team'});
 assert.equal(r.status,'ready');assert.equal(r.scopeStatus,'specified');assert.ok(r.rows.every(x=>x.matched));
 const [birth,direct,ji]=r.rows;
 assert.equal(birth.interpretation,'conditions-held');assert.equal(direct.interpretation,'conditions-held');
 assert.deepEqual(birth.requirements.map(x=>x.id),['lu-strength']);assert.deepEqual(direct.requirements.map(x=>x.id),['lu-strength','ji-countercondition']);
 assert.ok(direct.requirements.every(x=>x.status==='held'));assert.equal(ji.interpretation,'limited-caution');
 assert.equal(birth.edge.from,'生年');assert.equal(direct.edge.from,'子女');assert.notEqual(birth.edge.id,direct.edge.id);
 assert.equal(JSON.stringify(g),before);assert.equal(r.score,undefined);
});

test('未知经营范围不由主题名称补齐，独立经营与证券范围不套用合伙条文',()=>{
 const g=fixture(),unknown=reviewFeixingPartnership(g);
 assert.equal(unknown.scopeStatus,'held');assert.ok(unknown.rows.every(x=>x.interpretation==='scope-held'));
 for(const scope of ['independent','securities']){const r=reviewFeixingPartnership(g,{scope});assert.equal(r.scopeStatus,'not-applicable');assert.ok(r.rows.every(x=>x.interpretation==='outside-scope'));assert.deepEqual(r.rows.map(x=>x.edge),unknown.rows.map(x=>x.edge));}
 assert.equal(reviewFeixingPartnership(g,{scope:'anything'}).status,'held');
});

test('未形成原位只报告未形成，不视为合伙顺利或不利，陈旧缓存不改变本次核对',()=>{
 const g=buildFeixingGraph(candidate()),r=reviewFeixingPartnership(g,{scope:'small-team'});
 assert.ok(r.rows.every(x=>!x.matched&&x.interpretation==='position-not-formed'));
 g.cachedPartnership={matched:true,status:'success'};
 assert.deepEqual(reviewFeixingPartnership(g,{scope:'small-team'}),r);
 assert.ok(r.rows.every(x=>x.requirements.length===0));
});

test('缺生年仍保留宫干原位，损坏宫干参考图不继续套用条件',()=>{
 const g=fixture();g.natal=[];const r=reviewFeixingPartnership(g,{scope:'small-team'});
 assert.equal(r.status,'partial');assert.equal(r.rows[0].matched,null);assert.equal(r.rows[2].matched,null);
 assert.equal(r.rows[1].positionStatus,'ready');assert.equal(r.rows[1].matched,true);
 g.edges.pop();assert.equal(reviewFeixingPartnership(g).status,'held');assert.equal(reviewFeixingPartnership(null).status,'held');
});

test('网页参考与软件所选四化表分别保留，查询时间不会改写本命合伙条件',()=>{
 const a=candidate(),before=JSON.stringify(a),b=candidate({transformationTable:'transcription'});
 assert.deepEqual(buildZiweiBusinessSynthesis(a),buildZiweiBusinessSynthesis(b));assert.equal(JSON.stringify(a),before);
 const reviews=['2026-11-30','2030-06-15'].map(date=>{const h=professionalPeriods(a,date),t=buildTopicReading(a,'business',h,{date,timeIndex:0});return t.sourceReview.findings.filter(x=>x.id.startsWith('source:business:'));});
 assert.deepEqual(reviews[0],reviews[1]);
});

test('创业主题有限原位与未确认范围分项显示，原始飞化和两份课件各有自身引用角色',()=>{
 const a=candidate(),date='2026-11-30',h=professionalPeriods(a,date),r=synthesizeZiweiTopic(buildTopicReading(a,'business',h,{date,timeIndex:0}),analyzeZiweiLayers(a,'business',h,fixtureLayerQuery(h)));
 const own=r.findings.filter(x=>x.id.startsWith('source:business:'));assert.equal(own.length,4);
 const method=r.methods.find(x=>x.id==='zhang-reference');assert.equal(method.status,'partial');assert.equal(method.onlyCommon,false);
 assert.equal(own.find(x=>x.id==='source:business:scope').status,'held');
 for(const f of own){assert.ok(method.findingIds.includes(f.id));const refs=evidenceForZiweiFinding(r,f);assert.ok(refs.length&&refs.every(e=>e.fact&&e.roles.length));for(const e of refs){assert.equal(e.source.url.endsWith('hot_117577.html'),['natal-year-reference','natal-palace-reference'].includes(e.fact.scope));}}
 assert.equal(new Set(r.evidence.map(e=>e.id)).size,r.evidence.length);
 assert.ok(own.every(x=>x.qualification.includes('不推出开业')));
 const career=buildTopicReading(a,'career',h,{date,timeIndex:0});assert.ok(career.sourceReview.findings.every(x=>!x.id.startsWith('source:business:')));
});

test('真实时辰候选比较保留子女权原位差异，不因同为范围待核遮住已核位置',async()=>{
 const p=buildProfessionalChart({...input,time:'08:59',rangeEnd:'1990-06-15T09:01'}),r=await compareZiweiSynthesis(p,'business','2026-11-30',0,{yieldControl:()=>Promise.resolve()});
 const row=r.rows.find(x=>x.id==='source:business:child-power-life');assert.equal(row.status,'different');assert.equal(row.methodId,'zhang-reference');
 assert.equal(r.rows.find(x=>x.id==='source:business:scope').status,'held');
});
