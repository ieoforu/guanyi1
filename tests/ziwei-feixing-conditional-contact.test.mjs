import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods,buildTopicReading} from '../src/ziweiProfessional.js';
import {buildFeixingGraph} from '../src/ziweiFeixing.js';
import {analyzeFeixingRoles} from '../src/ziweiFeixingRoles.js';
import {reviewFeixingConditionalContact} from '../src/ziweiFeixingConditionalContact.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
import {compareZiweiSynthesis} from '../src/ziweiSynthesisSensitivity.js';
const input={date:'1990-06-15',time:'14:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'};
const candidate=extra=>buildProfessionalChart({...input,...extra}).candidates[0],graph=()=>buildFeixingGraph(candidate());
const ji=(g,name)=>g.edges.find(e=>e.kind==='忌'&&e.from===name),roles=(g,body='父母',uses=['田宅','福德'])=>analyzeFeixingRoles(g,ji(g,body).fromBranchIndex,uses.map(n=>ji(g,n).fromBranchIndex));
function moveStar(g,star,to){const p=ji(g,to),move=e=>e.star===star?{...e,to,toBranch:p.fromBranch,toBranchIndex:p.fromBranchIndex,self:e.fromBranchIndex===p.fromBranchIndex}:e;return {...g,edges:g.edges.map(move),natal:g.natal.map(move)};}
const row=(r,name)=>r.rows.find(x=>x.name===name);

test('条件停止以后的图上入体不算实际入体，停止以前的同宫位置仍保留',()=>{
 const g=graph(),before=JSON.stringify(g),r=reviewFeixingConditionalContact(g,roles(g)),t=row(r,'田宅');
 assert.equal(r.status,'ready');assert.equal(t.path.stop,'no-donor');
 assert.deepEqual(t.path.edges.map(e=>e.from),['田宅','财帛']);
 assert.ok(!t.matches.some(x=>x.type==='enters-body'));
 assert.ok(t.matches.some(x=>x.type==='same-landing'));
 assert.ok(t.unadoptedMatches.some(x=>x.type==='enters-body'&&x.useEntry.from==='兄弟'&&x.useEntry.to==='父母'));
 assert.ok(t.path.unadopted.some(e=>e.from==='兄弟'));assert.equal(JSON.stringify(g),before);assert.equal(r.score,undefined);
});

test('新增范围内直接来忌后可以采用下一段，范围外来忌不能绕过停止条件',()=>{
 const g=moveStar(graph(),ji(graph(),'福德').star,'兄弟');
 const excluded=reviewFeixingConditionalContact(g,roles(g,'父母',['田宅'])),included=reviewFeixingConditionalContact(g,roles(g));
 assert.equal(row(excluded,'田宅').path.stop,'outside-scope');assert.ok(!row(excluded,'田宅').matches.some(m=>m.type==='enters-body'));
 assert.ok(row(included,'田宅').matches.some(m=>m.type==='enters-body'&&m.useEntry.from==='兄弟'));
 assert.ok(row(included,'田宅').path.edges.some(e=>e.from==='兄弟'));
});

test('同宫及相对两侧只用实际到达前缀，共用关系不伪装成两路新增入边',()=>{
 for(const [body,uses] of [['父母',['田宅','福德']],['财帛',['田宅','迁移']],['官禄',['福德','命宫']]]){
  const g=graph(),r=reviewFeixingConditionalContact(g,roles(g,body,uses));
  for(const u of r.rows){assert.equal(new Set(u.path.edges.map(e=>e.id)).size,u.path.edges.length);for(const c of u.matches){assert.ok(c.usePrefix.every(id=>u.path.edges.some(e=>e.id===id)));if(c.bodyEntry){assert.ok(c.bodyPrefix.every(id=>r.bodyPath.edges.some(e=>e.id===id)));assert.notEqual(c.useEntry.id,c.bodyEntry.id);assert.ok(!c.usePrefix.some(id=>c.bodyPrefix.includes(id)));}}
   for(const e of u.sharedEdges)assert.ok(u.path.edges.some(x=>x.id===e.id)&&r.bodyPath.edges.some(x=>x.id===e.id));
  }
 }
});

test('自化只作停止出口，不以体宫出发点补造坐忌或两路相迫',()=>{
 const g=graph(),r=reviewFeixingConditionalContact(g,roles(g,'命宫',['福德'])),u=row(r,'福德');
 assert.equal(r.bodyPath.edges.length,1);assert.equal(r.bodyPath.edges[0].self,true);assert.equal(r.bodyPath.arrivals.length,0);
 assert.ok(u.matches.some(m=>m.type==='enters-body'));assert.ok(!u.matches.some(m=>m.type==='same-landing'||m.type==='opposite-landings'));
 assert.ok(u.path.edges.at(-1).self);assert.equal(u.path.stop,'self');
});

test('生年不足仍保留已核位置，未列出联系的完整范围保持待核',()=>{
 const g={...graph(),natal:[]},r=reviewFeixingConditionalContact(g,roles(g));assert.equal(r.status,'partial');
 assert.equal(row(r,'田宅').state,'met');assert.ok(row(r,'田宅').matches.some(m=>m.type==='same-landing'));
 assert.equal(row(r,'福德').state,'held');assert.equal(r.scope.natalStatus,'held');assert.ok(!r.checkedEdges.some(e=>e.from==='生年'));
});

test('体用顺序和陈旧路径不控制本次结果，损坏图和重复选宫暂停',()=>{
 const g=graph(),rr=roles(g),a=reviewFeixingConditionalContact(g,rr);rr.rows.reverse();rr.rows.forEach(r=>{r.path.steps=[];r.hasContact=false;r.name='陈旧'});rr.body.name='旧体';assert.deepEqual(reviewFeixingConditionalContact(g,rr),a);
 const bad=structuredClone(g);bad.edges.pop();assert.equal(reviewFeixingConditionalContact(bad,rr).status,'held');assert.equal(reviewFeixingConditionalContact(null,null).status,'held');
 rr.rows[0].index=rr.body.index;assert.equal(reviewFeixingConditionalContact(g,rr).status,'held');
 const other=buildFeixingGraph(candidate({transformationTable:'transcription'}));assert.deepEqual(reviewFeixingConditionalContact(other,roles(other)),a);
});

test('事业学业置产各自绑定选宫、继续、停止、归属与原始边出处，不把本节升级为回溯通则',async()=>{
 const c=candidate(),date='2026-11-30',h=professionalPeriods(c,date),packet=buildProfessionalChart({...input,time:'08:59',rangeEnd:'1990-06-15T09:01'});
 for(const topic of ['career','study','home']){
  const s=synthesizeZiweiTopic(buildTopicReading(c,topic,h,{date,timeIndex:0}),analyzeZiweiLayers(c,topic,h,fixtureLayerQuery(h))),f=s.findings.find(x=>x.id===`source:${topic}:ji-conditional-contact`);
  assert.equal(f.status,'ready');assert.equal(f.coverageKind,'method-common');assert.match(f.qualification,/不泛化壬年回溯例/);
  const refs=evidenceForZiweiFinding(s,f);assert.ok(refs.every(e=>e.fact&&e.roles.length));
  assert.ok(refs.filter(e=>e.fact.scope==='natal-palace-reference'||e.fact.scope==='natal-year-reference').every(e=>e.source.url.endsWith('hot_117577.html')));
  assert.ok(refs.filter(e=>e.fact.scope==='feixing-conditional-contact-result').every(e=>e.source.url.endsWith('hot_234680.html')));
  assert.ok(refs.some(e=>e.fact.scope==='feixing-conditional-contact-gate'&&e.source.url.endsWith('hot_118554.html')));
  assert.ok(refs.some(e=>e.fact.scope==='feixing-conditional-contact-selection'&&!e.source.url.endsWith('hot_118554.html')&&!e.source.url.endsWith('hot_234680.html')));
  assert.equal(new Set(s.evidence.map(e=>e.id)).size,s.evidence.length);
  const cmp=await compareZiweiSynthesis(packet,topic,date,0,{yieldControl:()=>Promise.resolve()}),value=cmp.rows.find(x=>x.id===f.id);assert.equal(value.methodId,'zhang-reference');assert.equal(value.status,'different');
 }
});
