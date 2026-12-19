import test from 'node:test';import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods,buildTopicReading} from '../src/ziweiProfessional.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {buildZiweiMethodViews} from '../src/ziweiMethodViews.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';
import {buildZiweiEventArgument} from '../src/ziweiEventArgument.js';
import {isZiweiProductOrganization} from '../src/ziweiReadingAttribution.js';
import {reviewZiweiStructureReadings} from '../src/ziweiStructureReview.js';
import {compareSynthesizedReadings} from '../src/ziweiSynthesisSensitivity.js';
const date='2027-06-15',c=buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'}).candidates[0],p=professionalPeriods(c,date),query={date,timeIndex:0};
const synthesis=topic=>synthesizeZiweiTopic(buildTopicReading(c,topic,p,query),analyzeZiweiLayers(c,topic,p,query));

test('实际事业衔接不能单独成为作者专属主题条件，引用和原位仍完整保留',()=>{
 const s=synthesis('career'),f=s.findings.find(f=>f.id==='source:career:integration');assert.equal(f.condition.framework,'guanyi-source-separated');
 const before=JSON.stringify({f,e:s.evidence}),m=buildZiweiMethodViews([f],s.evidence).find(m=>m.id==='zhang-reference');
 assert.equal(m.onlyCommon,true);assert.equal(m.status,'shared-only');assert.deepEqual(m.findingIds,[f.id]);assert.ok(m.evidenceIds.length);assert.equal(JSON.stringify({f,e:s.evidence}),before);
});

test('事件链只剩观易衔接时保持共享范围，不能凭事业ID前缀补成作者主题规则',()=>{
 const s=synthesis('career'),interpretation=interpretZiweiQuestion({question:'2027年能正式晋升吗？',criterion:'2027年收到正式职级提升的书面通知',referenceDate:'2026-12-10',task:'event'});
 const r=reviewZiweiEventEvidence({interpretation,synthesis:s,topicId:'career',date}),method=r.methods.find(m=>m.id==='zhang-reference'),f=method.findings.find(f=>f.id==='source:career:integration');
 const a=buildZiweiEventArgument({event:r.events[0],topicId:'career',methods:[{...method,findings:[f]}],date});
 assert.equal(a.sourceCoverage,'shared-only');assert.equal(a.applicationStatus,'held');assert.equal(a.methodArguments[0].sourceCoverage,'shared-only');assert.equal(a.outcomeStatus,'unresolved');
 assert.equal(a.methodArguments[0].status,'not-covered');assert.ok(a.methodArguments[0].steps.every(s=>s.status==='not-covered'&&!s.entries.length));
 assert.equal(a.methodArguments[0].organizationEntries[0].id,f.id);assert.ok(a.steps.some(s=>s.entries.some(e=>e.id===f.id&&e.facts.length)));
});

test('实际事业、恋爱和婚姻只有明确的观易衔接被标识，作者条目和来源目录继续保留',()=>{
 for(const topic of ['career','romance','marriage']){
  const s=synthesis(topic),before=JSON.stringify(s),products=s.findings.filter(isZiweiProductOrganization),m=s.methods.find(m=>m.id==='zhang-reference');
  assert.equal(products.length,1);assert.equal(products[0].coverageKind,'product-organization');assert.deepEqual(m.organizationFindingIds,[products[0].id]);assert.ok(!m.sourceFindingIds.includes(products[0].id));
  assert.ok(m.sourceFindingIds.length);assert.equal(m.onlyCommon,false);assert.equal(m.status,'limited-ready');
  const uses=m.sources.flatMap(s=>s.citations.flatMap(c=>c.uses));assert.ok(uses.some(u=>u.findingId===products[0].id));assert.ok(uses.filter(u=>u.findingId===products[0].id).every(u=>u.productOrganization));assert.ok(uses.filter(u=>u.findingId!==products[0].id).every(u=>!u.productOrganization));assert.ok(products[0].refs.length);
  const r=reviewZiweiStructureReadings(s).find(r=>r.findingId===products[0].id);assert.ok(r.badges.some(b=>b.kind==='product-organization'));assert.ok(r.badges.some(b=>b.kind==='references-ready'));assert.equal(JSON.stringify(s),before);
 }
});

test('旧显式framework继续识别，但不按integration名字、作者前缀或待核标题猜身份',()=>{
 assert.equal(isZiweiProductOrganization({condition:{framework:'guanyi-source-separated'}}),true);
 assert.equal(isZiweiProductOrganization({coverageKind:'topic-specific',condition:{framework:'guanyi-source-separated'}}),true);
 for(const f of [{id:'source:career:integration'},{id:'source:self:talent:integration',coverageKind:'topic-specific',condition:{organization:'guanyi-separate-body-review',jointRuleStatus:'held'}},{id:'source:wang:career:rules',status:'held'}])assert.equal(isZiweiProductOrganization(f),false);
 const s=synthesis('career'),f={...s.findings.find(f=>f.id==='source:career:integration')};delete f.coverageKind;
 const m=buildZiweiMethodViews([f],s.evidence).find(m=>m.id==='zhang-reference');assert.equal(m.onlyCommon,true);assert.deepEqual(m.organizationFindingIds,[f.id]);
});

const source={title:'合成资料定位',url:'https://example.org/reading'};
const fixture=product=>({status:'ready',findings:[{id:'source:career:integration',title:'合成衔接',status:'ready',text:'合成原位阅读',refs:['sun'],coverageKind:product?'product-organization':'topic-specific',condition:{scope:'natal'}}],evidence:[{id:'sun',text:'太阳原位',fact:{scope:'natal',star:'太阳',palace:'命宫'},roles:['本条原位'],source:{...source}}]});
const compare=(a,b)=>compareSynthesizedReadings([{id:'a',label:'候选A',result:a},{id:'b',label:'候选B',result:b}]).find(r=>r.id==='source:career:integration');

test('相同衔接可以比较引用，身份不同单独体现差异，不虚构星曜或文献差异',()=>{
 const a=fixture(true),b=fixture(true),before=JSON.stringify([a,b]);let r=compare(a,b);assert.equal(r.status,'same');assert.equal(r.hasProductOrganization,true);assert.ok(r.values.every(v=>v.productOrganization&&v.available));assert.equal(JSON.stringify([a,b]),before);
 b.findings[0].coverageKind='topic-specific';r=compare(a,b);assert.equal(r.status,'different');assert.equal(r.hasProductOrganization,true);assert.deepEqual(r.values.map(v=>v.productOrganization),[true,false]);assert.deepEqual(r.knownDifferences,[]);assert.deepEqual(r.sourceDifferences,[]);
});

test('产品身份不解除引用或前提待核，其他已知原位差异继续保留',()=>{
 const a=fixture(true),b=fixture(true);for(const s of [a,b])s.findings[0].condition.requirements=[{id:'premise',status:'held',text:'合成前提待核'}];
 b.evidence[0].fact.palace='官禄';let r=compare(a,b);assert.equal(r.status,'held');assert.equal(r.knownDifferences.length,1);assert.ok(r.values.every(v=>v.pending.length===1));
 const structure=reviewZiweiStructureReadings(a)[0];assert.ok(structure.badges.some(b=>b.kind==='product-organization'));assert.ok(structure.badges.some(b=>b.kind==='premises-held'));
 a.findings[0].refs.push('missing');r=compare(a,b);assert.equal(r.status,'held');assert.ok(r.values[0].sourceChecks.length);assert.equal(r.outcomeStatus,undefined);
});

test('真正作者主题条件不因旁边衔接待核而消失，作者步骤与产品整理分开返回',()=>{
 const s=synthesis('career'),interpretation=interpretZiweiQuestion({question:'2027年能正式晋升吗？',criterion:'2027年收到正式职级提升的书面通知',referenceDate:'2026-12-10',task:'event'}),r=reviewZiweiEventEvidence({interpretation,synthesis:s,topicId:'career',date});
 const m=r.methods.find(m=>m.id==='zhang-reference'),product={...m.findings.find(f=>f.id==='source:career:integration'),referenceStatus:'held'},real=m.findings.find(f=>f.id==='source:career:lu');
 const a=buildZiweiEventArgument({event:r.events[0],topicId:'career',methods:[{...m,findings:[real,product]}],date}),own=a.methodArguments[0];
 assert.equal(own.sourceCoverage,'limited-conditions');assert.equal(own.status,'limited');assert.ok(own.steps.flatMap(s=>s.entries).every(e=>e.id!==product.id));assert.equal(own.organizationEntries[0].status,'held');assert.equal(a.outcomeStatus,'unresolved');
});
