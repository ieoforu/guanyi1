import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createZiweiExplanationReviewDraft,reviewZiweiExplanationRevision,ZIWEI_EXPLANATION_CHECKS} from '../src/ziweiExplanationReview.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {reviewZiweiQuestionContext} from '../src/ziweiQuestionContext.js';
import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';
import {buildProfessionalChart,buildTopicReading,professionalPeriods,PROFESSIONAL_VERSION} from '../src/ziweiProfessional.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
const current={version:PROFESSIONAL_VERSION,date:'2027-03-15',topic:'求职与事业'};
const f={id:'source:career:lu',title:'宫干禄',text:'仅核当前落宫。',status:'ready',refs:['x'],referenceRoles:{x:['本条原位']},qualification:'不确定晋升结果。'},e={id:'x',text:'天机在财帛',fact:{scope:'natal',star:'天机',branchIndex:3},roles:['其他条目角色'],source:{title:'测试出处',url:'https://example.com/source'}},synthesis={status:'ready',findings:[f],evidence:[e]};
const draft=extra=>({...createZiweiExplanationReviewDraft(),originalQuestion:'2027年能晋升吗',originalStatement:'2027年一定晋升',originalCriterion:'2027年收到正式晋升通知',reportedOutcome:'只调整职责，职级未变',priorVersion:PROFESSIONAL_VERSION,priorMethod:'zhang-reference',priorInput:'按原始钟表和0点换日',priorBasis:'原条目引用',findingId:f.id,...extra});
test('上次解释失准进入复查，不把原话里的事件、动机和月份当作新预测',()=>{
 for(const question of ['为什么上次没算中晋升？','之前说2027年3月复合却没应验','上次说她喜欢我，为什么不准？','回看上次的解释']){const r=interpretZiweiQuestion({question,criterion:'2027年3月正式复合',task:'event'});assert.equal(r.taskLabel,'解释复查');assert.equal(r.isExplanationReview,true);assert.equal(r.needsEventDefinition,false);assert.equal(r.criterionActive,false);assert.equal(r.isMind,false);assert.equal(r.realDecision,false);assert.equal(r.asksExact,false);assert.deepEqual(r.eventTimes,[]);assert.deepEqual(r.definitionReview.rows,[]);const context=reviewZiweiQuestionContext({result:r,topicId:'career',date:current.date});assert.deepEqual(context.targets,[]);assert.deepEqual(context.eventContexts,[]);assert.equal(reviewZiweiEventEvidence({interpretation:r,synthesis,topicId:'career'}).status,'not-applicable');}
});
test('可明确选择解释复查，排盘复查和现实选择保持显式任务',()=>{
 assert.equal(interpretZiweiQuestion({question:'请核对这段话',task:'explanation-review'}).taskLabel,'解释复查');assert.equal(interpretZiweiQuestion({question:'上次没算中晋升',task:'review'}).taskLabel,'排盘复查');assert.equal(interpretZiweiQuestion({question:'上次没算中，现在要不要跳槽',task:'decision'}).taskLabel,'现实选择');
 for(const question of ['明年能晋升吗','他是不是喜欢我','算法排出的时间是否算错','上次换岗已经结束，请解释今年是否晋升'])assert.equal(interpretZiweiQuestion({question}).isExplanationReview,false);
});
test('原话、标准与本人反馈分别保留，当前条目只用本条自己的依据角色',()=>{
 const d=draft(),before=JSON.stringify({d,synthesis}),r=reviewZiweiExplanationRevision(d,current,synthesis);assert.equal(r.basis.status,'ready');assert.equal(r.basis.methodId,'zhang-reference');assert.deepEqual(r.basis.evidence[0].roles,['本条原位']);assert.equal(r.original.statement,d.originalStatement);assert.equal(r.original.outcome,d.reportedOutcome);assert.equal(r.original.criterion,d.originalCriterion);assert.equal(r.conclusionStatus,'unresolved');assert.match(r.conclusion,/不能用反馈倒写原判断/);assert.equal(JSON.stringify({d,synthesis}),before);assert.equal(r.score,undefined);assert.equal(r.accuracy,undefined);
});
test('相同版本和资料标签不证明复现，未知与不同身份分别列出',()=>{
 const same=reviewZiweiExplanationRevision(draft(),current,synthesis);assert.equal(same.versionStatus,'same-label');assert.equal(same.methodStatus,'same-label');assert.match(same.boundary,/同名版本或同名资料不证明/);
 const different=reviewZiweiExplanationRevision(draft({priorVersion:'旧版',priorMethod:'wang-reference'}),current,synthesis);assert.equal(different.versionStatus,'different-label');assert.equal(different.methodStatus,'different-label');assert.ok(different.issues.some(s=>s.includes('版本标签不同')));assert.ok(different.issues.some(s=>s.includes('资料与当前条目身份不同')));
 const missing=reviewZiweiExplanationRevision(draft({priorVersion:'',priorMethod:'unknown'}),current,synthesis);assert.equal(missing.versionStatus,'unknown');assert.equal(missing.methodStatus,'unknown');
});
test('上次的相对年份按当时参考日重读，不借当前浏览日期补齐',()=>{
 const d=draft({originalQuestion:'明年能晋升吗',originalCriterion:'明年正式晋升',priorReferenceDate:''}),r=reviewZiweiExplanationRevision(d,current,synthesis);assert.equal(r.time.referenceDate,null);assert.deepEqual(r.time.years,[]);assert.ok(r.issues.some(s=>s.includes('没有有效的参考日期')));
 const dated=reviewZiweiExplanationRevision({...d,priorReferenceDate:'2019-06-01'},current,synthesis);assert.deepEqual(dated.time.years,[2020]);assert.equal(dated.window.status,'outside');assert.equal(dated.current.date,'2027-03-15');
 const invalid=reviewZiweiExplanationRevision({...d,priorReferenceDate:'2019-02-30'},current,synthesis);assert.equal(invalid.time.referenceDate,null);
});
test('原话时间与原题期限分别保留，日期冲突不靠当前年月合并',()=>{
 const conflict=reviewZiweiExplanationRevision(draft({originalStatement:'2028年3月一定晋升'}),current,synthesis);assert.equal(conflict.statementComparison.status,'conflict');assert.deepEqual(conflict.time.years,[2027]);assert.deepEqual(conflict.statementTime.years,[2028]);assert.ok(conflict.issues.some(s=>s.includes('原话与当时问题、标准的时间文字没有交集')));
 const finer=reviewZiweiExplanationRevision(draft({originalStatement:'2027年3月15日一定晋升'}),current,synthesis);assert.notEqual(finer.statementComparison.status,'conflict');assert.equal(finer.conclusionStatus,'unresolved');assert.equal(finer.checks.find(c=>c.id==='granularity').status,'unknown');
 const incomplete=reviewZiweiExplanationRevision(draft({originalStatement:'3月一定晋升'}),current,synthesis);assert.equal(incomplete.statementComparison.status,'held');
});
test('排除条款保留原文但不进入原期限，后补反馈的年份也不改写期限',()=>{
 const criterion='2027年正式晋升；2028年口头晋升不算',r=reviewZiweiExplanationRevision(draft({originalCriterion:criterion,originalStatement:'2027年会晋升',reportedOutcome:'2029年才有变化'}),current,synthesis);assert.equal(r.original.criterion,criterion);assert.match(r.excludedCriterion,/2028年/);assert.deepEqual(r.time.years,[2027]);assert.equal(r.statementComparison.status,'inside');assert.equal(r.original.outcome,'2029年才有变化');
});
test('后补现实信息不混入原判断依据，缺补充时间不默认已知',()=>{
 const d=draft({addedContext:'部门后来撤销岗位',informationTiming:'after'}),r=reviewZiweiExplanationRevision(d,current,synthesis);assert.match(r.informationNote,/之后补充/);assert.equal(r.original.addedContext,d.addedContext);assert.deepEqual(r.basis.evidence,synthesis.evidence.map(e=>({...e,roles:['本条原位']})));const unknown=reviewZiweiExplanationRevision({...d,informationTiming:'unknown'},current,synthesis);assert.ok(unknown.issues.some(s=>s.includes('补充现实资料的时间')));assert.match(unknown.informationNote,/不默认/);
});
test('手动六环节标注需说明，填写说明仍不自动变成原因核定',()=>{
 const d=draft({checks:{input:{status:'same',basis:''},source:{status:'difference',basis:'原文页码不同'},conditions:{status:'not-applicable',basis:''},granularity:{status:'same',basis:'本人对照原话'}}}),r=reviewZiweiExplanationRevision(d,current,synthesis);assert.equal(r.checks.length,6);assert.deepEqual(r.checks.map(c=>c.id),ZIWEI_EXPLANATION_CHECKS.map(c=>c.id));assert.equal(r.checks.find(c=>c.id==='input').status,'basis-missing');assert.equal(r.checks.find(c=>c.id==='source').status,'reported-difference');assert.equal(r.checks.find(c=>c.id==='conditions').status,'basis-missing');assert.equal(r.checks.find(c=>c.id==='granularity').status,'reported-no-difference');assert.equal(r.conclusionStatus,'unresolved');
});
test('坏引用、空引用、条目待核与尚未进入分别保留状态和已知事实',()=>{
 for(const change of [s=>s.findings[0].refs.push('missing'),s=>s.evidence[0].fact.status='held',s=>s.findings[0].status='held',s=>s.evidence[0].source.url='',s=>s.findings.push({...s.findings[0]})]){const s=structuredClone(synthesis);change(s);assert.equal(reviewZiweiExplanationRevision(draft(),current,s).basis.status,'held');}
 const missing=structuredClone(synthesis);missing.findings[0].refs.push('missing');const r=reviewZiweiExplanationRevision(draft(),current,missing);assert.deepEqual(r.basis.missingRefs,['missing']);assert.equal(r.basis.evidence.length,1);
 const noRefs=structuredClone(synthesis);noRefs.findings[0].refs=[];assert.equal(reviewZiweiExplanationRevision(draft(),current,noRefs).basis.status,'unreferenced');const notStarted=structuredClone(synthesis);notStarted.findings[0].status='not-started';assert.equal(reviewZiweiExplanationRevision(draft(),current,notStarted).basis.status,'not-started');
});
test('没有历史资料不编造旧输入，切到不含所选条目的主题暂停对照',()=>{
 const empty=reviewZiweiExplanationRevision(createZiweiExplanationReviewDraft(),current,synthesis);assert.equal(empty.original.statement,'');assert.equal(empty.versionStatus,'unknown');assert.equal(empty.methodStatus,'unknown');assert.equal(empty.conclusionStatus,'unresolved');assert.ok(empty.issues.some(s=>s.includes('上次解释原话')));assert.equal(reviewZiweiExplanationRevision(draft({findingId:'不属于本主题'}),current,synthesis).basis.status,'held');
 for(const date of ['', '2027-02-30','1949-12-31','2100-01-01']){const r=reviewZiweiExplanationRevision(draft(),{...current,date},synthesis);assert.equal(r.currentDateValid,false);assert.equal(r.window.status,'held');assert.ok(r.issues.some(s=>s.includes('当前浏览日无效')));assert.equal(r.basis.status,'ready');}
});
test('真实命盘的专属条目及待核联合取舍分别接入，不从反馈补齐传统规则',()=>{
 const c=buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'}).candidates[0],p=professionalPeriods(c,current.date),read=id=>synthesizeZiweiTopic(buildTopicReading(c,id,p),analyzeZiweiLayers(c,id,p,fixtureLayerQuery(p)));
 assert.equal(reviewZiweiExplanationRevision(draft(),current,read('career')).basis.status,'ready');const r=reviewZiweiExplanationRevision(draft({findingId:'source:self:talent:integration'}),current,read('self'));assert.equal(r.basis.status,'held');assert.ok(r.basis.evidence.length);assert.equal(r.conclusionStatus,'unresolved');
});
