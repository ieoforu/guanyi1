import test from 'node:test';
import assert from 'node:assert/strict';
import {bindZiweiReadingSources,combineZiweiReadingSources} from '../src/ziweiReadingSources.js';
import {createZiweiRoleScope,evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
import {reviewZiweiFindingReferences} from '../src/ziweiFindingReferences.js';
import {buildZiweiMethodSourceInventory} from '../src/ziweiMethodViews.js';
import {buildProfessionalChart,buildTopicReading,professionalPeriods,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {buildWangReadingSynthesis} from '../src/ziweiWangReadingSynthesis.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {compareSynthesizedReadings} from '../src/ziweiSynthesisSensitivity.js';

const source=label=>({title:label,url:'https://example.org/'+label}),finding=id=>({id,status:'ready',title:id,text:id,refs:['shared'],referenceRoles:{shared:['本条用途']}}),evidence=(label='a')=>({id:'shared',source:source(label),text:'原位',roles:['注册用途'],fact:{star:'太阴',scope:'natal'}});
const product=(id,label)=>({findings:[finding(id)],evidence:[evidence(label)]});

test('来源相同原位在不同生产器的本地出处先绑定，再合并；不让先后顺序替换本条来源',()=>{
 const a=product('source:wang:a','a'),b=product('source:wang:b','b'),before=JSON.stringify({a,b});
 for(const readings of [[a,b],[b,a]]){const merged=combineZiweiReadingSources(readings),firstRegistry={...merged,evidence:[merged.evidence[0]]};for(const f of merged.findings){const own=f.id.endsWith(':a')?'a':'b';assert.equal(evidenceForZiweiFinding(firstRegistry,f)[0].source.title,own);assert.deepEqual(evidenceForZiweiFinding(firstRegistry,f)[0].roles,['本条用途']);}}
 assert.equal(JSON.stringify({a,b}),before);
});

test('本地引用缺失，即使另一生产器存在同名依据也不能补齐；清单与复查保持具体缺口',()=>{
 const missing={findings:[finding('source:wang:missing')],evidence:[]},merged=combineZiweiReadingSources([product('source:wang:known','a'),missing]),f=merged.findings[1];assert.equal(f.referenceSources.shared,null);assert.match(f.referenceBindingIssues[0].reason,/本条所在阅读缺少/);
 const refs=reviewZiweiFindingReferences(merged,f);assert.equal(refs.referenceStatus,'held');assert.deepEqual(refs.missingRefs,['shared']);assert.deepEqual(refs.evidence,[]);assert.ok(refs.sourceChecks.some(c=>c.issues.some(s=>s.includes('不能借其他阅读'))));
 assert.deepEqual(evidenceForZiweiFinding(merged,f),[undefined]);const comparison=compareSynthesizedReadings([{id:'a',result:{...merged,status:'ready'}},{id:'b',result:{...merged,status:'ready'}}]).find(r=>r.id===f.id);assert.equal(comparison.status,'held');assert.equal(comparison.hasDifferences,false);assert.ok(comparison.values.every(v=>v.evidence.length===0));
 const inventory=buildZiweiMethodSourceInventory([f],merged.evidence);assert.equal(inventory.status,'held');assert.match(inventory.missing[0].reason,/本条所在阅读缺少/);
});

test('本地标识重复不能靠声明出处或其他生产器的单份记录选定物理事实',()=>{
 const a=product('source:wang:duplicate','a');a.evidence.push(evidence('b'));a.findings[0].referenceSources={shared:source('chosen')};const result=bindZiweiReadingSources(a),f=result.findings[0];assert.equal(f.referenceSources.shared,null);assert.match(f.referenceBindingIssues[0].reason,/依据标识重复/);
 const merged=combineZiweiReadingSources([product('source:wang:known','a'),a]),registry={...merged,evidence:[merged.evidence[0]]};assert.equal(reviewZiweiFindingReferences(registry,f).referenceStatus,'held');
 assert.deepEqual(evidenceForZiweiFinding(registry,f),[undefined]);
});

test('不以条目文献出处代替缺失的事实出处，显式空绑定也不回退到共享来源',()=>{
 const a=product('source:wang:a','a');a.findings[0].source=source('rule');delete a.evidence[0].source;assert.equal(bindZiweiReadingSources(a).findings[0].referenceSources.shared,null);
 const b=product('source:wang:b','b');b.findings[0].referenceSources={shared:null,unused:source('unused')};const f=bindZiweiReadingSources(b).findings[0];assert.equal(f.referenceSources.shared,null);assert.deepEqual(Object.keys(f.referenceSources),['shared']);assert.equal(reviewZiweiFindingReferences({...b,findings:[f]},f).referenceStatus,'held');
});

test('每条结束只带本条实际引用的来源，批量注册与废弃记录不进入第一条阅读',()=>{
 const scope=createZiweiRoleScope();scope.record('shared','本条',source('used'));scope.record('other','其他条目',source('other'));const f=scope.finish(finding('source:wang:a'));assert.deepEqual(Object.keys(f.referenceSources),['shared']);scope.record('shared','下一条');const next=scope.finish(finding('source:wang:b'));assert.equal(next.referenceSources,undefined);
 assert.deepEqual(scope.finish({id:'empty',refs:[],referenceSources:{unused:source('unused')}}).referenceSources,{});
});

const input={date:'1990-06-01',time:'10:30',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},date='2027-06-15',q={date,timeIndex:0};
test('十四主题的已有条目及共同盘面均绑定实际引用；独立生产器缺口没有被合并掩盖',()=>{
 const c=buildProfessionalChart(input).candidates[0],p=professionalPeriods(c,date),before=JSON.stringify({c,p});
 for(const t of PROFESSIONAL_TOPICS){const report=buildTopicReading(c,t.id,p,q),r=synthesizeZiweiTopic(report,analyzeZiweiLayers(c,t.id,p,q));for(const f of report.sourceReview.findings){assert.deepEqual(f.referenceBindingIssues||[],[],f.id);assert.ok(f.refs.every(id=>Object.hasOwn(f.referenceSources,id)),f.id);}for(const f of r.findings){assert.ok(f.refs.every(id=>Object.hasOwn(f.referenceSources||{},id)),f.id);assert.ok(evidenceForZiweiFinding(r,f).every(e=>e?.source?.url),f.id);}assert.equal(new Set(r.evidence.map(e=>e.id)).size,r.evidence.length);}
 assert.equal(JSON.stringify({c,p}),before);
});

test('王氏背景观察保留它本地产生的章节出处，而非四正或相夹先登记的同一原位出处',()=>{
 const c=buildProfessionalChart(input).candidates[0],p=professionalPeriods(c,date),topic=PROFESSIONAL_TOPICS.find(t=>t.id==='career'),independent=buildWangReadingSynthesis(c,topic,p,q),report=buildTopicReading(c,'career',p,q),r=synthesizeZiweiTopic(report,analyzeZiweiLayers(c,'career',p,q));
 for(const id of ['source:wang:reading:context','source:wang:reading:paired']){const f=r.findings.find(f=>f.id===id),own=independent.findings.find(f=>f.id===id),expected=evidenceForZiweiFinding(independent,own);assert.deepEqual(evidenceForZiweiFinding(r,f).map(e=>e.source),expected.map(e=>e.source));}
 const f=r.findings.find(f=>f.id==='source:wang:reading:career-authority'),nativeEvidence=evidenceForZiweiFinding(r,f);assert.ok(nativeEvidence.some(e=>e.source.pages.includes(125)));
});

test('关系链接主宫及事业衔接在显式新增引用时同步带入各自出处，不能由合并顺序猜来源',()=>{
 const c=buildProfessionalChart(input).candidates[0],p=professionalPeriods(c,date);
 for(const topic of ['career','romance']){const r=synthesizeZiweiTopic(buildTopicReading(c,topic,p,q),analyzeZiweiLayers(c,topic,p,q)),f=r.findings.find(f=>f.id===(topic==='career'?'source:career:integration':'source:romance:integration')),anchor=r.findings.find(f=>f.id==='anchor');assert.ok(f);for(const id of anchor.refs)assert.deepEqual(f.referenceSources[id],anchor.referenceSources[id]);assert.ok(evidenceForZiweiFinding(r,f).every(e=>e.source?.url));}
});
