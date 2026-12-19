import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods,buildTopicReading} from '../src/ziweiProfessional.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'};
const candidate=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
function synthesis(c,topicId='career',date='2026-11-30'){const periods=professionalPeriods(c,date);return synthesizeZiweiTopic(buildTopicReading(c,topicId,periods,{date,timeIndex:0}),analyzeZiweiLayers(c,topicId,periods,fixtureLayerQuery(periods)));}
const question=(text,criterion='',extra={})=>interpretZiweiQuestion({question:text,criterion,referenceDate:'2026-11-30',...extra});

test('原位与引用可核对不升级成事件已区分，两份资料和共同盘面分别追溯',()=>{
 const s=synthesis(candidate()),before=JSON.stringify(s),r=reviewZiweiEventEvidence({interpretation:question('2027年能正式晋升吗？','2027年收到正式晋升书面通知'),synthesis:s,topicId:'career',date:'2026-11-30',candidateCount:2});
 assert.equal(r.status,'ready');assert.deepEqual(r.methods.map(m=>m.id),['shared','wang-reference','zhang-reference']);
 assert.equal(r.events[0].outcomeStatus,'unresolved');assert.equal(r.events[0].definitionStatus,'corresponding');
 assert.ok(r.events[0].alternatives.includes('平级调岗'));assert.match(r.events[0].reason,/尚未提供/);assert.match(r.candidateNote,/其余出生候选须另作综合比较/);
 const own=r.methods.flatMap(m=>m.findings);for(const f of own){const original=s.findings.find(x=>x.id===f.id);assert.deepEqual(f.evidence,evidenceForZiweiFinding(s,original));}
 assert.equal(JSON.stringify(s),before);assert.equal(r.score,undefined);assert.equal(r.events[0].probability,undefined);
});

test('已发生及现实背景不混入盘面事实，也不作为本次推断所得',()=>{
 const r=reviewZiweiEventEvidence({interpretation:question('2026年已经入职，2027年能晋升吗？','2027年收到正式晋升通知',{realContext:'绩效获经理认可'}),synthesis:synthesis(candidate()),topicId:'career',date:'2026-11-30'});
 assert.deepEqual(r.events.map(e=>e.id),['promotion']);assert.match(r.knownBackground,/不加入下面的命盘事实/);
 assert.ok(!JSON.stringify(r.methods).includes('绩效获经理认可'));assert.ok(!JSON.stringify(r.methods).includes('2026年已经入职'));
});

test('复合事件按各自主题入口分流，不以事业条件代答恋爱或考试',()=>{
 const r=reviewZiweiEventEvidence({interpretation:question('2027年能晋升并确认恋爱关系吗？','2027年正式晋升，并由双方确认恋爱关系'),synthesis:synthesis(candidate()),topicId:'career',date:'2026-11-30'});
 const career=r.events.find(e=>e.id==='promotion'),romance=r.events.find(e=>e.id==='relationship');assert.equal(career.topicStatus,'corresponding');assert.ok(career.methodIds.length);
 assert.equal(romance.topicStatus,'mismatch');assert.deepEqual(romance.methodIds,[]);assert.deepEqual(romance.suggestedTopics.map(x=>x.id),['romance']);
 assert.ok(romance.blockers.some(x=>x.includes('不借用当前主题')));assert.equal(romance.outcomeStatus,'unresolved');
});

test('标准、期限与当前浏览日独立保留，改正标准不解除事件区分缺口',()=>{
 const s=synthesis(candidate(),'business'),bad=question('2027年净利润能转正吗？','2027年营业收入达到目标');
 let r=reviewZiweiEventEvidence({interpretation:bad,synthesis:s,topicId:'business',date:'2026-11-30'});
 assert.equal(r.events[0].definitionStatus,'stage-mismatch');assert.ok(r.events[0].blockers.some(x=>x.includes('当前浏览日不在所问年份')));assert.equal(r.currentDate,'2026-11-30');
 r=reviewZiweiEventEvidence({interpretation:question('2027年净利润能转正吗？','2027年净利润转正'),synthesis:s,topicId:'business',date:'2027-11-30'});
 assert.equal(r.events[0].definitionStatus,'corresponding');assert.equal(r.events[0].outcomeStatus,'unresolved');assert.ok(!r.events[0].blockers.some(x=>x.includes('当前浏览日不在所问年份')));
 const invalid=reviewZiweiEventEvidence({interpretation:bad,synthesis:s,topicId:'business',date:'invalid'});assert.ok(invalid.events[0].blockers.some(x=>x.includes('当前浏览日期无效')));
});

test('缺引用、事实或本条角色时逐项待核，身份重复时整份暂停',()=>{
 const s=synthesis(candidate()),i=question('2027年能晋升吗？','2027年正式晋升');
 const f=s.findings.find(x=>x.id==='source:career:lu');f.refs.push('missing');f.referenceRoles.missing=['不存在的本条角色'];
 let r=reviewZiweiEventEvidence({interpretation:i,synthesis:s,topicId:'career',date:'2026-11-30'}),rows=r.methods.flatMap(m=>m.findings);
 assert.equal(rows.find(x=>x.id===f.id).referenceStatus,'held');assert.deepEqual(rows.find(x=>x.id===f.id).missingRefs,['missing']);assert.equal(rows.find(x=>x.id==='source:career:power').referenceStatus,'ready');
 s.evidence.push({...s.evidence[0]});assert.equal(reviewZiweiEventEvidence({interpretation:i,synthesis:s}).status,'held');
 const e=synthesis(candidate());const role=e.findings.find(x=>x.id==='source:career:lu');role.referenceRoles[role.refs[0]]=[];
 r=reviewZiweiEventEvidence({interpretation:i,synthesis:e,topicId:'career'});assert.equal(r.methods.flatMap(m=>m.findings).find(x=>x.id===role.id).referenceStatus,'held');
});

test('合伙权的原位和禄忌附加前提分别展开，待核条件不会被本条ready掩盖',()=>{
 const s=synthesis(candidate({date:'1981-06-15',time:'22:30'}),'business'),r=reviewZiweiEventEvidence({interpretation:question('2027年能建立合伙吗？','2027年签署合伙协议并完成实缴出资'),synthesis:s,topicId:'business',date:'2026-11-30'});
 const rows=r.methods.find(m=>m.id==='zhang-reference').findings,direct=rows.find(f=>f.id==='source:business:child-power-life');
 assert.equal(direct.referenceStatus,'ready');assert.deepEqual(direct.pending.map(x=>x.id),['lu-strength','ji-countercondition']);assert.ok(direct.pending.every(x=>x.status==='held'));
 assert.equal(rows.find(f=>f.id==='source:business:scope').referenceStatus,'held');assert.equal(r.events[0].outcomeStatus,'unresolved');
});

test('其他条目全局角色不污染事件引用，同一事实的重复出现不增加独立身份',()=>{
 const s=synthesis(candidate(),'romance'),f=s.findings.find(x=>x.id==='source:romance:life'),ref=f.refs[0];s.evidence.find(e=>e.id===ref).roles.push('其他阅读专用角色');
 const r=reviewZiweiEventEvidence({interpretation:question('2027年能脱单吗？','2027年双方确认恋爱关系'),synthesis:s,topicId:'romance',date:'2026-11-30'}),trace=r.methods.flatMap(m=>m.findings).find(x=>x.id===f.id);
 assert.ok(!trace.evidence[0].roles.includes('其他阅读专用角色'));assert.deepEqual(trace.evidence[0].roles,f.referenceRoles[ref]);
 assert.equal(new Set(trace.evidence.map(e=>e.id)).size,trace.evidence.length);trace.evidence[0].roles.push('临时显示角色');assert.ok(!f.referenceRoles[ref].includes('临时显示角色'));
});

test('现实选择、复查、他人动机及纯结构任务不被事件依据视图接管',()=>{
 for(const interpretation of [question('要不要辞职？'),question('排盘为何不同？','',{task:'review'}),question('对方是不是喜欢我？'),question('我的事业结构如何？')])assert.equal(reviewZiweiEventEvidence({interpretation}).status,'not-applicable');
 const active=question('2027年能晋升吗？');assert.equal(reviewZiweiEventEvidence({interpretation:active,synthesis:{status:'held',reason:'盘面不足'}}).status,'held');
});

test('未明确的后续过程不选择作者条文，空引用不伪装成已排除事件',()=>{
 const s=synthesis(candidate()),i=question('已经安排出国交换，后续会顺利吗？');
 const r=reviewZiweiEventEvidence({interpretation:i,synthesis:s,topicId:'move',date:'2026-11-30'});assert.equal(r.events[0].id,'unclassified');assert.equal(r.events[0].topicStatus,'unknown');assert.deepEqual(r.events[0].methodIds,[]);assert.ok(r.events[0].blockers.length);
 const k=structuredClone(s);k.findings.push({id:'no-refs',status:'ready',title:'有限阅读',text:'仅位置条件',refs:[],qualification:'尚未给出事件条件'});
 const view=reviewZiweiEventEvidence({interpretation:question('2027年能晋升吗？'),synthesis:k,topicId:'career',date:'2026-11-30'});assert.equal(view.methods[0].findings.find(x=>x.id==='no-refs').referenceStatus,'unreferenced');assert.equal(view.events[0].outcomeStatus,'unresolved');
 const duplicate=question('2027年能晋升吗？');duplicate.requestedEvents.push({...duplicate.requestedEvents[0]});assert.equal(reviewZiweiEventEvidence({interpretation:duplicate,synthesis:s}).status,'held');
});
