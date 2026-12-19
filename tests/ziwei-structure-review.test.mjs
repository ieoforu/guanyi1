import test from 'node:test';import assert from 'node:assert/strict';
import {reviewZiweiStructureReadings} from '../src/ziweiStructureReview.js';
import {reviewZiweiFindingReferences} from '../src/ziweiFindingReferences.js';
import {buildProfessionalChart,professionalPeriods,buildTopicReading,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
const source={title:'合成已定位出处',url:'https://example.org/reference',sha256:'a'.repeat(64)};
const fixture=()=>({findings:[{id:'source:business:example',title:'有限阅读',status:'ready',text:'原解释保留',source:{...source},refs:['sun'],referenceRoles:{sun:['本条原位']},referenceSources:{sun:{...source}}}],evidence:[{id:'sun',text:'太阳原位',roles:['注册原位'],source:{...source},fact:{scope:'natal',star:'太阳',palace:'命宫'}}]});
const one=s=>reviewZiweiStructureReadings(s)[0],kinds=r=>r.badges.map(b=>b.kind);

test('原位可读且登记必要前提待核时并列展示，不把原条目改为错误或宣告前提已齐',()=>{
 const s=fixture();s.findings[0].condition={requirements:[{id:'condition',status:'held',text:'本条采用前提仍待核'}],sourceRuleComplete:false};const before=JSON.stringify(s),r=one(s);assert.equal(r.readingStatus,'ready');assert.equal(r.referenceStatus,'ready');assert.equal(r.referenceState,'ready');assert.equal(r.premiseState,'held');assert.deepEqual(kinds(r),['references-ready','premises-held']);assert.equal(r.evidence.length,1);assert.equal(r.pending[0].text,'本条采用前提仍待核');assert.equal(JSON.stringify(s),before);
 delete s.findings[0].condition.requirements;const noDeclared=one(s);assert.equal(noDeclared.premiseState,'not-listed');assert.ok(noDeclared.badges.every(b=>!b.label.includes('前提已齐')));assert.equal(noDeclared.score,undefined);assert.equal(noDeclared.probability,undefined);
});

test('原条目暂停不擦除已列引用，原位核对与完整适用状态分别保留',()=>{
 const s=fixture();s.findings[0].status='held';const r=one(s);assert.equal(r.readingStatus,'held');assert.equal(r.referenceStatus,'held');assert.equal(r.referenceState,'ready');assert.deepEqual(kinds(r),['reading-held','references-ready']);assert.equal(r.evidence[0].text,'太阳原位');
});

test('未进入与前提/出处问题可并存，不把未进入归为没有资料',()=>{
 const s=fixture();s.findings[0].status='not-started';s.findings[0].condition={requirements:[{id:'later',status:'held',text:'本层另有采用前提待核'}]};delete s.findings[0].referenceSources.sun.sha256;const r=one(s);assert.equal(r.readingStatus,'not-started');assert.ok(kinds(r).includes('not-started'));assert.ok(kinds(r).includes('references-held'));assert.ok(kinds(r).includes('premises-held'));assert.ok(!r.badges.some(b=>b.label==='资料缺失'));assert.equal(r.evidence.length,1);
 const empty=fixture();empty.findings[0].status='not-started';empty.findings[0].refs=[];assert.deepEqual(kinds(one(empty)),['not-started']);
});

test('未列事实引用的有限结构说明保持原样，显示登记范围而不是编造缺少的输入',()=>{
 const s=fixture();s.findings[0].refs=[];s.findings[0].text='已检查的四化没有直接落入所列入口。';const before=JSON.stringify(s),r=one(s);assert.equal(r.readingStatus,'ready');assert.equal(r.referenceState,'unreferenced');assert.deepEqual(kinds(r),['unreferenced']);assert.equal(r.missingRefs.length,0);assert.equal(JSON.stringify(s),before);
});

test('只缺指纹时仍列可定位事实，空出处/非法角色则只保留其他合法独立依据',()=>{
 const s=fixture();delete s.findings[0].referenceSources.sun.sha256;let r=one(s);assert.equal(r.referenceState,'held');assert.equal(r.evidence.length,1);assert.ok(r.sourceChecks.length);
 for(const broken of ['source','role']){const s=fixture(),f=s.findings[0];f.refs.push('moon');f.referenceRoles.moon=['本条太阴'];f.referenceSources.moon={...source};s.evidence.push({id:'moon',text:'太阴原位',source:{...source},roles:['注册原位'],fact:{scope:'natal',star:'太阴',palace:'福德'}});if(broken==='source')f.referenceSources.sun=null;else f.referenceRoles.sun='不是角色数组';r=one(s);assert.equal(r.referenceState,'held');assert.deepEqual(r.evidence.map(e=>e.id),['moon']);assert.deepEqual(r.missingRefs,['sun']);assert.equal(f.status,'ready');}
});

test('同一注册事实的本条出处与角色继续按资料分别解析，不借另一资料解除问题',()=>{
 const s=fixture(),first=s.findings[0],second={...structuredClone(first),id:'source:wang:example',source:{...source,sha256:'b'.repeat(64)},referenceSources:{sun:{...source,sha256:'b'.repeat(64)}},referenceRoles:{sun:['王氏本条原位']}};delete first.referenceSources.sun.sha256;s.findings.push(second);const r=reviewZiweiStructureReadings(s);assert.equal(r[0].referenceState,'held');assert.equal(r[1].referenceState,'ready');assert.deepEqual(r[1].evidence[0].roles,['王氏本条原位']);assert.equal(r[1].evidence[0].source.sha256,'b'.repeat(64));
});

test('明确待核事实及未知条目状态有独立标签，现有公共引用复查结果不被重写',()=>{
 const s=fixture();s.evidence[0].fact.status='held';s.findings[0].status='unknown';const r=one(s),original=reviewZiweiFindingReferences(s,s.findings[0]);assert.equal(r.unresolvedFacts,true);assert.ok(kinds(r).includes('reading-unknown'));assert.ok(kinds(r).includes('references-held'));assert.deepEqual(r.evidence,original.evidence);assert.deepEqual(r.pending,original.pending);assert.equal(r.referenceStatus,original.referenceStatus);
});

test('十四主题真实阅读保留原条目及原位，复查显示与事件所用公共验证器一致',()=>{
 const c=buildProfessionalChart({date:'1981-06-15',time:'22:30',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'}).candidates[0],date='2027-06-15',p=professionalPeriods(c,date);
 for(const topic of PROFESSIONAL_TOPICS){const s=synthesizeZiweiTopic(buildTopicReading(c,topic.id,p,{date,timeIndex:0}),analyzeZiweiLayers(c,topic.id,p,{date,timeIndex:0})),before=JSON.stringify(s),rs=reviewZiweiStructureReadings(s);assert.equal(rs.length,s.findings.length);for(const r of rs){const f=s.findings.find(f=>f.id===r.findingId),expected=reviewZiweiFindingReferences(s,f);assert.equal(r.readingStatus,f.status);assert.deepEqual(r.evidence,expected.evidence);assert.deepEqual(r.pending,expected.pending);assert.deepEqual(r.sourceChecks,expected.sourceChecks);}assert.equal(JSON.stringify(s),before);}
});
