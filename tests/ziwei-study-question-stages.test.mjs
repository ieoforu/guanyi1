import test from 'node:test';
import assert from 'node:assert/strict';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {reviewZiweiQuestionContext} from '../src/ziweiQuestionContext.js';
import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';
import {studyStageRows} from '../src/ziweiStudyQuestion.js';
const read=(question,criterion='',extra={})=>interpretZiweiQuestion({question,criterion,referenceDate:'2026-12-01',...extra}),definition=r=>r.definitionReview.rows.find(r=>r.id==='exam'),synthesis={status:'ready',findings:[],evidence:[]};

test('拟录取、预录取及拟予录取均不被正式通知书的子串冒充为正式录取',()=>{
 for(const provisional of ['拟录取通知书','预录取通知书','拟予录取通知','拟正式录取名单']){const r=read('2027年能正式录取吗？','2027年收到'+provisional);assert.deepEqual(r.requestedEvents.map(e=>e.id),['exam']);assert.equal(definition(r).status,'stage-mismatch');assert.deepEqual(definition(r).questionStages,['正式录取']);assert.deepEqual(definition(r).criterionStages,['拟录取']);}
 const reverse=read('2027年能进入拟录取名单吗？','2027年收到正式录取通知书');assert.equal(definition(reverse).status,'stage-mismatch');assert.deepEqual(definition(reverse).questionStages,['拟录取']);
});

test('具体录取阶段不能被笼统录取替代，宽泛问题可由用户标准明确阶段',()=>{
 for(const phase of ['拟录取','正式录取']){const r=read('2027年能'+phase+'吗？','2027年被录取');assert.equal(definition(r).status,'stage-unspecified');const context=reviewZiweiQuestionContext({result:r,topicId:'study',date:'2027-06-01'});assert.equal(context.blocked,true);assert.ok(context.targets.every(t=>t.disabled));}
 const broad=read('2027年能被录取吗？','2027年收到正式录取通知书');assert.equal(definition(broad).status,'corresponding');assert.deepEqual(definition(broad).questionStages,['录取（阶段未细分）']);assert.deepEqual(definition(broad).criterionStages,['正式录取']);
});

test('复试资格审核通过不等于复试结果，分数线也不等于进入名单',()=>{
 const audit=read('2027年复试资格审核能通过吗？','2027年复试资格审核通过');assert.equal(definition(audit).status,'corresponding');assert.deepEqual(definition(audit).questionStages,['资格审核']);assert.deepEqual(definition(audit).criterionStages,['资格审核']);
 assert.equal(definition(read('2027年复试能通过吗？','2027年复试资格审核通过')).status,'stage-mismatch');assert.equal(definition(read('2027年能进入复试名单吗？','2027年初试过复试线')).status,'stage-mismatch');assert.equal(definition(read('2027年复试能通过吗？','2027年复试完成')).status,'stage-unspecified');
});

test('入学报到归学业，教师到学校入职及普通工作报到保留职业事件',()=>{
 for(const question of ['2027年9月能入学报到吗？','孩子2027年能到小学报到吗？','2027年研究生能注册入学吗？']){const r=read(question,'2027年9月完成实际入学报到');assert.ok(r.requestedEvents.some(e=>e.id==='exam'));assert.ok(!r.requestedEvents.some(e=>e.id==='onboard'));}
 for(const question of ['2027年能到学校教师岗位入职报到吗？','2027年能到公司报到吗？','2027年能实际入职吗？']){const r=read(question,'2027年实际入职');assert.ok(r.requestedEvents.some(e=>e.id==='onboard'));assert.ok(!r.requestedEvents.some(e=>e.id==='exam'));}
});

test('已说明录取背景后的报到继承学业语境，不借用背景日期或重算为预测命中',()=>{
 const r=read('2026年已经被拟录取，2027年9月能报到吗？','2027年9月实际到校报到');assert.equal(r.knownEvents[0].eventId,'exam');assert.deepEqual(r.requestedEvents.map(e=>e.id),['exam']);assert.deepEqual(r.years,[2027]);assert.equal(definition(r).status,'corresponding');assert.ok(!r.inquiryText.includes('2026'));
 const hypothetical=read('如果已经被拟录取，2027年9月能入学吗？','2027年9月实际入学');assert.deepEqual(hypothetical.knownEvents,[]);
});

test('入学或报到通知不代替实际完成，单纯入学通知书也不误记成已报到',()=>{
 for(const criterion of ['2027年收到正式录取通知书','2027年收到入学报到通知','2027年学校安排报到']){const r=read('2027年能实际入学报到吗？',criterion);assert.equal(definition(r).status,'result-mismatch');assert.match(definition(r).reason,/实际完成条件/);}
 const good=read('2027年能入学报到吗？','2027年收到正式录取通知书并完成实际报到');assert.equal(definition(good).status,'corresponding');assert.ok(!studyStageRows('2027年收到大学入学通知书').some(r=>r.key==='enrolment'));
});

test('排除拟录取的条款和日期不反向变成正式录取的正向完成阶段',()=>{
 const criterion='2027年收到正式录取通知书；2028年拟录取不算',r=read('2027年能正式录取吗？',criterion);assert.equal(definition(r).status,'corresponding');assert.deepEqual(definition(r).criterionStages,['正式录取']);assert.equal(r.criterion,criterion);assert.ok(!r.years.includes(2028));
 assert.ok(r.time.sources[1].excludedText.includes('2028年拟录取'));const contrast=read('2027年能正式录取吗？','不是2028年拟录取而是2027年收到正式录取通知书');assert.equal(definition(contrast).status,'corresponding');assert.deepEqual(contrast.years,[2027]);assert.ok(contrast.time.sources[1].excludedText.includes('2028'));
});

test('同题学校报到与工作入职分别绑定月份，不因报到同词共用主题和期限',()=>{
 const r=read('2027年9月能入学报到，2027年10月能入职吗？','2027年9月完成实际入学报到，2027年10月实际入职');assert.deepEqual(new Set(r.requestedEvents.map(e=>e.id)),new Set(['exam','onboard']));assert.ok(r.eventTimes.every(t=>t.status==='bound'));const report=reviewZiweiEventEvidence({interpretation:r,synthesis,topicId:'study',date:'2027-09-15'}),exam=report.events.find(e=>e.id==='exam'),onboard=report.events.find(e=>e.id==='onboard');assert.equal(exam.topicStatus,'corresponding');assert.equal(onboard.topicStatus,'mismatch');assert.ok(!exam.blockers.some(b=>b.includes('不在所写的具体时间范围')));assert.ok(onboard.blockers.some(b=>b.includes('不在所写的具体时间范围')));assert.deepEqual(onboard.methodIds,[]);
});

test('考试报名、高考、招生补录与调剂保留各自阶段，阶段核对不输出录取预测',()=>{
 for(const [question,criterion,stage] of [['2027年考试报名能成功吗？','2027年完成考试报名','考试报名'],['2027年招生补录能完成吗？','2027年完成招生补录','调剂／补录阶段'],['2027年研究生调剂能成功吗？','2027年调剂志愿完成','调剂／补录阶段']]){const r=read(question,criterion);assert.equal(definition(r).status,'corresponding');assert.ok(definition(r).questionStages.includes(stage));const e=reviewZiweiEventEvidence({interpretation:r,synthesis,topicId:'study',date:'2027-06-01'}).events.find(e=>e.id==='exam');assert.equal(e.outcomeStatus,'unresolved');assert.ok(e.alternatives.includes('拟录取')&&e.alternatives.includes('正式录取'));}
 assert.ok(read('2027年高考发挥如何？').requestedEvents.some(e=>e.id==='exam'));
});

test('现实选择、他人动机与解释复查保持原任务，不被阶段词接管为新事件判断',()=>{
 for(const extra of [{task:'decision'},{task:'review'},{task:'explanation-review'}]){const r=read('2027年要不要入学？','收到正式录取通知书',extra);assert.equal(reviewZiweiEventEvidence({interpretation:r,synthesis,topicId:'study',date:'2027-06-01'}).status,'not-applicable');}
 const mind=read('对方故意拖延我的正式录取吗？','收到正式录取通知书');assert.equal(mind.isMind,true);assert.equal(reviewZiweiEventEvidence({interpretation:mind,synthesis,topicId:'study'}).status,'not-applicable');
});
