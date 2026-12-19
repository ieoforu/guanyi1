import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,buildTopicReading,professionalPeriods} from '../src/ziweiProfessional.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
import {compareSynthesizedReadings} from '../src/ziweiSynthesisSensitivity.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';
const c=buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'}).candidates[0],date='2027-06-15';
const report=(topic='health',d=date)=>{const h=professionalPeriods(c,d);return buildTopicReading(c,topic,h,{date:d,timeIndex:0});},synth=(r=report(),d=date)=>synthesizeZiweiTopic(r,analyzeZiweiLayers(c,r.topic.id,professionalPeriods(c,d),{date:d,timeIndex:0})),anchor=s=>s.findings.find(f=>f.id==='anchor');
test('空宫主宫采用本有辅杂曜与对宫完整星系，每项都回到原位及条文引用',()=>{
 const r=report(),before=JSON.stringify(r),s=synth(r),a=anchor(s),es=evidenceForZiweiFinding(s,a);assert.equal(a.status,'ready');assert.equal(a.condition.empty,true);assert.equal(a.condition.emptyReference.target.name,'疾厄');assert.equal(a.condition.emptyReference.reference.name,'父母');assert.ok(es.some(e=>e.id==='wang:star:7:火星'&&e.roles.includes('空宫主宫的本有条件')));assert.ok(es.some(e=>e.id==='wang:star:1:大耗'&&e.roles.includes('空宫主宫的对宫完整星系参照')));assert.ok(es.every(e=>e.fact&&e.source.url&&e.roles.length));assert.equal(new Set(s.evidence.map(e=>e.id)).size,s.evidence.length);assert.equal(JSON.stringify(r),before);
});
test('参照组合保留来源宫与成员事实，不把日月复制成疾厄本宫同宫',()=>{
 const s=synth(),a=anchor(s),e=evidenceForZiweiFinding(s,a).find(e=>e.fact.scope==='natal-reference-combination');assert.equal(e.fact.origin.name,'父母');assert.equal(e.fact.origin.branchIndex,1);assert.equal(e.fact.target.name,'疾厄');assert.equal(e.fact.relationship,'opposite-reference');assert.deepEqual(e.fact.memberIds,['wang:star:1:太阳','wang:star:1:太阴']);assert.match(a.text,/不改称疾厄原位同宫/);assert.ok(e.fact.memberIds.every(id=>s.evidence.some(e=>e.id===id&&e.fact.branchIndex===1)));assert.equal(a.condition.combination,null);
});
test('同一物理事实的兼容章节引用合并，章节顺序不改变本条依据与用途',()=>{
 const r=report(),before=synth(r),a=anchor(before);assert.ok(r.sourceReview.evidence.filter(e=>e.id==='wang:star:1:太阳').length>1);r.sourceReview.evidence.reverse();const after=synth(r),b=anchor(after);assert.equal(b.status,'ready');assert.deepEqual(a,b);assert.deepEqual(evidenceForZiweiFinding(before,a),evidenceForZiweiFinding(after,b));assert.deepEqual(evidenceForZiweiFinding(after,b).find(e=>e.id==='wang:star:1:太阳').source.pages,[116,117,118]);
});
test('缺少必需原位只暂停完整合读，保留其他事实并列出未核要求',()=>{
 const r=report();r.sourceReview.evidence=r.sourceReview.evidence.filter(e=>e.id!=='wang:star:1:太阳');const s=synth(r),a=anchor(s);assert.equal(a.status,'held');assert.ok(a.condition.emptyReference.requirements.some(r=>r.id.includes('wang:star:1:太阳')));assert.ok(a.refs.length);assert.ok(!a.refs.includes('wang:star:1:太阳'));assert.ok(!evidenceForZiweiFinding(s,a).some(e=>e.fact.scope==='natal-reference-combination'));assert.ok(a.refs.includes('wang:star:7:火星'));
});
test('同身份事实或文件版本冲突保持待核，不任选看起来有利的副本',()=>{
 for(const change of [e=>e.fact.brightness='庙',e=>e.source.sha256='different-file']){const r=report(),e=structuredClone(r.sourceReview.evidence.find(e=>e.id==='wang:star:1:太阳'));change(e);r.sourceReview.evidence.push(e);const a=anchor(synth(r));assert.equal(a.status,'held');assert.ok(a.condition.emptyReference.missingFacts.includes(e.id));}
});
test('缓存宫位、原星四化或组合来源不对应时不沿用旧解释',()=>{
 for(const mutate of [r=>r.reference.name='田宅',r=>r.borrowed[0].mutagen='忌',r=>r.borrowed[0].origin.ganzhi='辛丑']){const r=report(),e=r.structures.find(p=>p.name==='疾厄').emptyReading;mutate(e);const a=anchor(synth(r));assert.equal(a.status,'held');assert.match(a.text,/不对应/);assert.ok(a.condition.emptyReference.requirements.length);}
 const r=report();r.structures.find(p=>p.name==='疾厄').emptyReading.combinations[0].origin.branchIndex=3;const a=anchor(synth(r));assert.equal(a.status,'held');assert.ok(a.condition.emptyReference.requirements.some(r=>r.id.includes('combination:sun-moon')));
});
test('换查询年份不污染本命引用角色，候选比较仍按本条事实识别',()=>{
 const a=synth(report('family')),b=synth(report('family','2028-06-15'),'2028-06-15'),row=compareSynthesizedReadings([{id:'a',result:a},{id:'b',result:b}]).find(r=>r.id==='anchor');assert.equal(row.status,'same');assert.equal(anchor(a).condition.emptyReference.reference.name,'田宅');assert.equal(anchor(a).condition.emptyReference.target.name,'子女');const own=evidenceForZiweiFinding(a,anchor(a));assert.ok(own.every(e=>!e.roles.some(role=>role.includes('流年')||role.includes('文献背景'))));
});
test('家庭事件链接入空宫主宫说明，未核引用继续呈现为待核而非事件通过',()=>{
 const r=report('family');r.sourceReview.evidence=r.sourceReview.evidence.filter(e=>e.id!=='wang:star:3:天机');const s=synth(r),interpretation=interpretZiweiQuestion({question:'2027年能开始承担照护责任吗？',criterion:'2027年实际承担照护责任',referenceDate:'2026-12-03'}),v=reviewZiweiEventEvidence({interpretation,synthesis:s,topicId:'family',date}),a=v.events[0].argument,e=a.steps.find(s=>s.id==='theme').entries.find(e=>e.id==='anchor');assert.equal(e.status,'held');assert.ok(e.pending.some(p=>p.id.includes('wang:star:3:天机')));assert.ok(e.facts.length);assert.equal(a.outcomeStatus,'unresolved');assert.equal(a.score,undefined);assert.equal(a.archive,undefined);
});
