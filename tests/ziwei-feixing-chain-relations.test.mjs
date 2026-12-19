import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods,buildTopicReading,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {buildFeixingGraph} from '../src/ziweiFeixing.js';
import {reviewFeixingChainRelations,buildFeixingChainSynthesis} from '../src/ziweiFeixingChainRelations.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
import {compareZiweiSynthesis} from '../src/ziweiSynthesisSensitivity.js';
const input={date:'1990-06-15',time:'14:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},c=extra=>buildProfessionalChart({...input,...extra}).candidates[0],graph=()=>buildFeixingGraph(c());
function moveStar(g,star,to){const p=g.edges.find(e=>e.from===to),move=e=>e.star===star?{...e,to,toBranch:p.fromBranch,toBranchIndex:p.fromBranchIndex,self:e.fromBranchIndex===p.fromBranchIndex}:e;return {...g,edges:g.edges.map(move),natal:g.natal.map(move)};}
const ji=(g,name)=>g.edges.find(e=>e.from===name&&e.kind==='忌');
function fixture(){let g=graph();const stars=['田宅','福德','迁移'].map(n=>ji(g,n).star);assert.equal(new Set(stars).size,3);for(const [i,to] of ['福德','迁移','迁移'].entries())g=moveStar(g,stars[i],to);return g;}

test('原文抽象A入B再到C四式：直接边与派生关系各列依据，第二第四式共享身份',()=>{
 const g=fixture(),before=JSON.stringify(g),r=reviewFeixingChainRelations(g,'田宅');assert.equal(r.status,'ready');assert.equal(r.pairs.length,1);const p=r.pairs[0];assert.equal(p.a.name,'田宅');assert.equal(p.b.name,'福德');assert.equal(p.c.name,'迁移');assert.equal(p.views.length,4);assert.deepEqual(p.views.map(v=>v.basisType),['direct','derived','direct','derived']);assert.equal(p.views[1].factId,p.views[3].factId);assert.deepEqual(p.views[0].edgeIds,[p.first.id]);assert.deepEqual(p.views[2].edgeIds,[p.second.id]);assert.deepEqual(p.views[1].edgeIds,[p.first.id,p.second.id]);assert.ok(p.views[2].caveat.includes('适用条件未核齐'));assert.equal(JSON.stringify(g),before);assert.equal(r.score,undefined);
});

test('起点自化或到达自化出口时不拼出跨出口的两段关系',()=>{
 let g=graph();g=moveStar(g,ji(g,'田宅').star,'田宅');const first=reviewFeixingChainRelations(g,'田宅');assert.equal(first.pairs.length,0);assert.equal(first.terminal.kind,'self-start');assert.equal(first.edges.length,1);
 g=graph();g=moveStar(g,ji(g,'田宅').star,'福德');g=moveStar(g,ji(g,'福德').star,'福德');const end=reviewFeixingChainRelations(g,'田宅');assert.equal(end.pairs.length,0);assert.equal(end.terminal.kind,'reached-self');assert.equal(end.terminal.entry.id,ji(g,'田宅').id);assert.equal(end.terminal.edge.id,ji(g,'福德').id);assert.equal(end.edges.length,2);
 const full=reviewFeixingChainRelations(fixture(),'田宅');assert.ok(full.pairs.every(p=>!p.first.self&&!p.second.self));assert.equal(full.terminal.edge.id,ji(fixture(),'迁移').id);
});

test('两条边返回起点仍保留原始身份，不造自化边或冒充作者回溯',()=>{
 let g=graph();g=moveStar(g,ji(g,'田宅').star,'福德');g=moveStar(g,ji(g,'福德').star,'田宅');const r=reviewFeixingChainRelations(g,'田宅');assert.equal(r.stop,'repeated');assert.equal(r.pairs.length,1);assert.equal(r.pairs[0].returnsToStart,true);assert.equal(r.terminal,null);assert.ok(r.edges.every(e=>!e.self));assert.match(r.pairs[0].views[1].text,/经福德回到田宅/);assert.match(r.boundary,/不等于作者串连回溯/);assert.equal(new Set(r.edges.map(e=>e.id)).size,2);
});

test('完整参考表及当前路径重新核对，坏图与未知起点暂停；不依赖无关生年资料',()=>{
 for(const mutate of [g=>g.edges.pop(),g=>g.edges[0].star='假星',g=>g.edges[0].fromBranchIndex=99]){const g=fixture();mutate(g);assert.equal(reviewFeixingChainRelations(g,'田宅').status,'held');}
 assert.equal(reviewFeixingChainRelations(fixture(),'未知').status,'held');assert.equal(reviewFeixingChainRelations(fixture(),99).status,'held');assert.equal(reviewFeixingChainRelations(null,'命宫').status,'held');const g=fixture(),r=reviewFeixingChainRelations(g,'田宅');g.natal=[];assert.deepEqual(reviewFeixingChainRelations(g,'田宅').pairs,r.pairs);g.cachedPairs=[{fake:true}];assert.deepEqual(reviewFeixingChainRelations(g,'田宅').pairs,r.pairs);
});

test('网页表的两段关系不被软件所选四化表覆盖，构造后不改动候选',()=>{
 const a=c(),b=c({transformationTable:'transcription'}),topic=PROFESSIONAL_TOPICS.find(t=>t.id==='home'),before=JSON.stringify(a),x=buildFeixingChainSynthesis(a,topic),y=buildFeixingChainSynthesis(b,topic);assert.deepEqual(x,y);assert.equal(JSON.stringify(a),before);assert.equal(x.findings[0].coverageKind,'method-common');assert.ok(x.evidence.some(e=>e.fact.scope==='feixing-chain-pair'||e.fact.scope==='feixing-chain-self-stop'));
});

test('十四主题保留通用链关系来源与每条引用角色，实体边及派生关系分别去重',()=>{
 const a=c(),date='2026-11-29',h=professionalPeriods(a,date);for(const t of PROFESSIONAL_TOPICS){const r=synthesizeZiweiTopic(buildTopicReading(a,t.id,h,{date,timeIndex:0}),analyzeZiweiLayers(a,t.id,h,fixtureLayerQuery(h))),f=r.findings.find(f=>f.id==='source:feixing:relation:chain');assert.equal(f.status,'ready');assert.ok(f.source.url.endsWith('hot_234680.html'));assert.ok(r.methods.find(m=>m.id==='zhang-reference').findingIds.includes(f.id));const own=evidenceForZiweiFinding(r,f);assert.ok(own.length);assert.ok(own.every(e=>e.fact&&e.roles.length));assert.ok(own.filter(e=>e.fact.scope==='natal-palace-reference').every(e=>e.source.url.endsWith('hot_117577.html')));assert.ok(own.filter(e=>e.fact.scope.startsWith('feixing-chain-')).every(e=>e.source.url.endsWith('hot_234680.html')));assert.equal(new Set(r.evidence.map(e=>e.id)).size,r.evidence.length);assert.equal(new Set(f.refs).size,f.refs.length);}
});

test('只接入通用关系的主题不提升为专属主题判法，通用年月条件也不解除此范围',()=>{
 const a=c(),date='2026-11-29',h=professionalPeriods(a,date);for(const id of ['self','business','money','relationship','family','health','dispute','review']){for(const query of [undefined,{date,timeIndex:0}]){const r=synthesizeZiweiTopic(buildTopicReading(a,id,h,query),analyzeZiweiLayers(a,id,h,fixtureLayerQuery(h))),m=r.methods.find(m=>m.id==='zhang-reference');
  if(id==='money'){assert.equal(m.status,'partial');assert.equal(m.onlyCommon,false);assert.equal(r.findings.find(f=>f.id==='source:money:temperament').status,'held');assert.deepEqual(r.findings.filter(f=>f.id.startsWith('source:money:')&&f.coverageKind==='topic-specific').map(f=>f.id),['source:money:scope','source:money:roles','source:money:profile-lu','source:money:temperament']);if(query){const own=r.findings.filter(f=>f.coverageKind==='topic-specific'&&f.source.url.endsWith('hot_243371.html'));assert.equal(own.length,2);assert.ok(own.every(f=>f.condition.finance));assert.ok(own.some(f=>f.condition.rows.some(row=>['collection-direction','outflow-direction'].includes(row.ruleId))));assert.ok(own.every(f=>f.qualification.includes('不推出获利')));}}
  else if(id==='self'){assert.equal(m.status,'partial');assert.equal(m.onlyCommon,false);assert.equal(r.findings.find(f=>f.id==='source:self:talent:integration').status,'held');assert.deepEqual(r.findings.filter(f=>f.id.startsWith('source:self:')&&f.coverageKind==='topic-specific').map(f=>f.id),['source:self:talent:scope','source:self:talent:roles','source:self:talent:integration']);assert.ok(r.findings.filter(f=>f.id.startsWith('source:self:')).every(f=>f.qualification.includes('不等于已实现原文三体的联合取舍')));}
  else if(id==='family'){assert.equal(m.status,'limited-ready');assert.equal(m.onlyCommon,false);assert.deepEqual(r.findings.filter(f=>f.id.startsWith('source:family:')&&f.coverageKind==='topic-specific').map(f=>f.id),['source:family:scope','source:family:roles','source:family:profile-lu']);assert.ok(r.findings.filter(f=>f.id.startsWith('source:family:')).every(f=>f.qualification.includes('不代表已核定完整家庭与亲子判法')));}
  else if(id==='business'){assert.equal(m.status,'partial');assert.equal(m.onlyCommon,false);const own=r.findings.filter(f=>f.id.startsWith('source:business:'));assert.equal(own.length,4);assert.equal(own.find(f=>f.id==='source:business:scope').status,'held');assert.ok(own.every(f=>f.qualification.includes('不推出开业')));}
  else{assert.equal(m.status,'shared-only');assert.equal(m.onlyCommon,true);assert.match(m.summary,/专属组合取舍与事件规则待核/);assert.ok(r.findings.filter(f=>m.findingIds.includes(f.id)).every(f=>f.coverageKind==='method-common'));}
 }}
});

test('真实出生时辰候选的原始边与中间联系差异进入来源独立的比较',async()=>{
 const p=buildProfessionalChart({...input,time:'08:59',rangeEnd:'1990-06-15T09:01'}),r=await compareZiweiSynthesis(p,'home','2026-11-29',0,{yieldControl:()=>Promise.resolve()}),row=r.rows.find(r=>r.id==='source:feixing:relation:chain');assert.equal(row.status,'different');assert.equal(row.methodId,'zhang-reference');
});
