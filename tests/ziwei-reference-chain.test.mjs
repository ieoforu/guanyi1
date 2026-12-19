import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,buildTopicReading,professionalPeriods} from '../src/ziweiProfessional.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';
import {createZiweiExplanationReviewDraft,reviewZiweiExplanationRevision} from '../src/ziweiExplanationReview.js';
import {reviewZiweiFindingReferences} from '../src/ziweiFindingReferences.js';
import {ziweiSourceSafeUrl} from '../src/ziweiSourceIdentity.js';

const date='2027-06-15',query={date,timeIndex:0},id='source:wang:reading:context';
const c=buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'}).candidates[0],p=professionalPeriods(c,date);
const seed=synthesizeZiweiTopic(buildTopicReading(c,'career',p,query),analyzeZiweiLayers(c,'career',p,query));
const question=interpretZiweiQuestion({question:'2027年能正式晋升吗？',criterion:'2027年正式职级提升，仅加薪或代理职责不算',referenceDate:'2026-12-02'});
const review=s=>reviewZiweiEventEvidence({interpretation:question,synthesis:s,topicId:'career',date});
const entry=(r,key=id)=>r.methods.flatMap(m=>m.findings).find(f=>f.id===key);
const oldReview=(s,key=id)=>reviewZiweiExplanationRevision({...createZiweiExplanationReviewDraft(),findingId:key},{date,version:'test',topic:'事业'},s);

test('条目哈希无效时，清单、事件论证、资料分支及解释复查共同保持待核，其他资料独立保留',()=>{
 const s=structuredClone(seed),f=s.findings.find(f=>f.id===id);f.source.sha256='broken';const before=JSON.stringify(s),r=review(s),a=r.events[0].argument,t=entry(r);
 assert.equal(t.referenceStatus,'held');assert.equal(t.missingRefs.length,0);assert.ok(t.evidence.length);assert.ok(t.sourceChecks.some(c=>c.via==='finding'&&c.issues.some(i=>i.includes('SHA-256'))));
 assert.equal(a.steps[0].entries.find(e=>e.id===id).status,'held');assert.equal(a.applicationStatus,'partial');
 assert.equal(a.methodArguments.find(m=>m.id==='wang-reference').status,'partial');assert.equal(a.methodArguments.find(m=>m.id==='zhang-reference').status,'limited');
 assert.equal(entry(r,'source:career:power').referenceStatus,'ready');assert.equal(oldReview(s).basis.status,'held');assert.deepEqual(oldReview(s).basis.sourceChecks,t.sourceChecks);
 assert.equal(a.outcomeStatus,'unresolved');assert.equal(JSON.stringify(s),before);
});

test('同文件一处缺哈希或已登记版本，不借其他条目补全；保留可定位原位，不撤回另一完整引用',()=>{
 for(const field of ['sha256','version']){
  const s=structuredClone(seed),f=s.findings.find(f=>f.id===id),peer=s.findings.find(f=>f.id==='source:wang:reading:paired');
  if(field==='version')peer.source.version='registered-transcription';delete f.source[field];
  const r=review(s),t=entry(r);assert.equal(t.referenceStatus,'held');assert.ok(t.evidence.length);assert.ok(t.sourceChecks.some(c=>c.via==='finding'&&c.issues.some(i=>i.includes(field==='sha256'?'SHA-256':'版本'))));
  if(field==='sha256')assert.equal(entry(r,peer.id).referenceStatus,'ready');
  assert.equal(oldReview(s).basis.status,'held');
 }
});

test('依据自己的哈希缺失也进入同一检查链，已知事实保留，引用角色不从全局串入',()=>{
 const s=structuredClone(seed),f=s.findings.find(f=>f.id===id),e=s.evidence.find(e=>e.id===f.refs[0]);delete e.source.sha256;e.roles.push('别处的角色');
 const r=review(s),t=entry(r);assert.equal(t.referenceStatus,'held');assert.ok(t.sourceChecks.some(c=>c.via==='evidence'&&c.referenceId===e.id));assert.ok(t.evidence.some(x=>x.id===e.id));
 assert.ok(t.evidence.every(x=>!x.roles.includes('别处的角色')));assert.equal(oldReview(s).basis.status,'held');
});

test('不以未引用资料或另一方法的已登记版本提高本方法所需身份条件',()=>{
 const s=structuredClone(seed),f=s.findings.find(f=>f.id===id);s.evidence.push({id:'unused-version',source:{...f.source,version:'unused'}});
 s.findings.push({id:'source:career:foreign-registration',status:'ready',title:'另一方法登记',text:'不迁移版本',refs:[],source:{...f.source,version:'other-method'}});
 const r=review(s);assert.equal(entry(r).referenceStatus,'ready');assert.deepEqual(entry(r).sourceChecks,[]);assert.equal(oldReview(s).basis.status,'ready');
});

test('HTTP链接、标题和声明身份统一校验，坏链接不成为可操作来源',()=>{
 for(const change of [{url:'http://'},{url:'javascript:alert(1)'},{url:'file:///private.pdf'},{title:''},{sha256:123},{version:''}]){
  const s=structuredClone(seed),f=s.findings.find(f=>f.id===id);Object.assign(f.source,change);const r=review(s);assert.equal(entry(r).referenceStatus,'held');assert.ok(entry(r).sourceChecks.length);assert.equal(oldReview(s).basis.status,'held');
  if(change.url)assert.equal(ziweiSourceSafeUrl(f.source),null);
 }
 assert.equal(ziweiSourceSafeUrl({url:' https://example.org/book '}),'https://example.org/book');
});

test('同链接的已知不同内容和不同章节分别保留，不把标题差异当文件冲突，也不借版本确认事件',()=>{
 const s=structuredClone(seed),f=s.findings.find(f=>f.id===id);f.source={...f.source,sha256:'b'.repeat(64),title:'独立内容登记',pages:[3],locator:'另一章节'};
 const r=review(s);assert.equal(entry(r).referenceStatus,'ready');assert.deepEqual(entry(r).sourceChecks,[]);assert.equal(oldReview(s).basis.status,'ready');assert.equal(r.events[0].outcomeStatus,'unresolved');
});

test('事实明确待核、缺事实或缺角色不被出处完整掩盖；事件与复查使用同一原位核对状态',()=>{
 for(const mutate of [e=>e.fact.positionStatus='held',e=>e.fact=[],e=>e.roles=[]]){
  const s=structuredClone(seed),f=s.findings.find(f=>f.id===id),e=s.evidence.find(e=>e.id===f.refs[0]);mutate(e);
  if(!e.roles.length)f.referenceRoles[e.id]=[];
  const r=review(s);assert.equal(entry(r).referenceStatus,'held');assert.equal(oldReview(s).basis.status,'held');
 }
});

test('每份资料按自身背景、主题和运限分别整理；软件条目不充作文献缺失步骤，待核不能跨资料补齐',()=>{
 const s=structuredClone(seed),before=JSON.stringify(s),r=review(s),a=r.events[0].argument;
 assert.deepEqual(a.methodArguments.map(m=>m.id),['wang-reference','zhang-reference']);
 for(const m of a.methodArguments){assert.equal(m.sourceCoverage,'limited-conditions');assert.equal(m.outcomeStatus,'unresolved');for(const step of m.steps)for(const e of step.entries){assert.equal(e.methodId,m.id);assert.ok(!e.id.startsWith('layer:'));const original=a.steps.find(s=>s.id===step.id).entries.find(x=>x.id===e.id);assert.deepEqual(e,original);}}
 assert.equal(a.methodArguments.find(m=>m.id==='zhang-reference').steps[0].status,'not-covered');assert.equal(JSON.stringify(s),before);
 const power=s.findings.find(f=>f.id==='source:career:power');power.refs.push('missing-power');power.referenceRoles['missing-power']=['权条件'];
 const partial=review(s).events[0].argument;assert.equal(partial.methodArguments.find(m=>m.id==='zhang-reference').status,'partial');assert.equal(partial.methodArguments.find(m=>m.id==='wang-reference').status,'limited');
 assert.equal(partial.applicationStatus,'partial');assert.equal(partial.outcomeStatus,'unresolved');
});

test('整条引用检查不改源数据，也不把缺引用、未知条目状态和尚未进入混为通过',()=>{
 const source={title:'网页',url:'https://example.org'},e={id:'e',source,roles:['自身角色'],fact:{star:'太阳'}},f={id:'source:wang:test',status:'not-started',refs:['e']},s={findings:[f],evidence:[e]},before=JSON.stringify(s);
 assert.equal(reviewZiweiFindingReferences(s,f).referenceStatus,'not-started');assert.equal(JSON.stringify(s),before);
 assert.equal(reviewZiweiFindingReferences(s,{...f,status:'unknown'}).referenceStatus,'held');assert.equal(reviewZiweiFindingReferences(s,{...f,status:'ready',refs:[]}).referenceStatus,'unreferenced');
});

test('原位与来源可核对而必要前提待核时，解释复查也保留本条前提，不由历史反馈补齐',()=>{
 const s=structuredClone(seed),f=s.findings.find(f=>f.id===id);f.condition.requirements=[{id:'pending-prerequisite',status:'held',text:'合成必要前提尚未核定'}];
 const r=review(s),basis=oldReview(s).basis;assert.equal(entry(r).referenceStatus,'ready');assert.equal(basis.referenceStatus,'ready');assert.equal(basis.status,'held');assert.deepEqual(basis.pending,entry(r).pending);
 assert.ok(basis.evidence.length);assert.deepEqual(basis.sourceChecks,[]);assert.equal(r.events[0].argument.applicationStatus,'partial');
});
