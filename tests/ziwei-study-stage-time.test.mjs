import test from 'node:test';
import assert from 'node:assert/strict';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {reviewZiweiQuestionContext} from '../src/ziweiQuestionContext.js';
import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';
import {readZiweiQuestionWindow} from '../src/ziweiQuestionWindow.js';
const question='2027年3月初试能过线，2027年6月能正式录取吗？',criterion='2027年3月初试过线，2027年6月收到正式录取通知书',read=(q=question,c=criterion,extra={})=>interpretZiweiQuestion({question:q,criterion:c,referenceDate:'2026-12-01',...extra}),context=(r,date='2027-03-15')=>reviewZiweiQuestionContext({result:r,topicId:'study',date}),stage=(c,key)=>c.studyStageContexts.find(s=>s.key===key),synthesis={status:'ready',findings:[],evidence:[]};

test('同一考试下初试与录取分别关联月份，不以三月盘代答六月期限',()=>{
 const r=read(),before=JSON.stringify(r),c=context(r),a=stage(c,'prelim'),b=stage(c,'admission');assert.equal(r.studyStageTimes.length,2);assert.equal(a.status,'bound');assert.equal(a.context.window.status,'inside');assert.equal(b.status,'bound');assert.equal(b.context.window.status,'outside');assert.ok(a.context.targets.some(t=>t.date==='2027-03-01'&&!t.disabled));assert.ok(!a.context.targets.some(t=>t.date==='2027-06-01'));assert.ok(b.context.targets.some(t=>t.date==='2027-06-01'&&!t.disabled));assert.ok(b.context.targets.filter(t=>t.date<'2027-06-01').every(t=>t.disabled));assert.ok(c.targets.every(t=>t.disabled));assert.match(c.caption,/按阶段明细/);assert.equal(JSON.stringify(r),before);
});

test('月份并集相同但阶段日期交换仍冲突，两阶段的浏览入口分别暂停',()=>{
 const r=read(question,'2027年6月初试过线，2027年3月收到正式录取通知书'),c=context(r);assert.equal(r.time.issues.length,0);assert.equal(r.definitionReview.status,'corresponding');assert.ok(c.studyStageContexts.every(s=>s.status==='held'&&s.context.window.status==='conflict'&&s.context.targets.every(t=>t.disabled)));assert.equal(c.blocked,true);assert.match(r.answer,/学业各阶段/);assert.ok(r.missing.some(s=>s.includes('初试')&&s.includes('没有交集')));
});

test('缺第二阶段标准只暂停该阶段，已明确初试继续保留自己的范围',()=>{
 const r=read(question,'2027年3月初试过线'),c=context(r);assert.equal(r.definitionReview.status,'needs-review');assert.equal(stage(c,'prelim').status,'bound');assert.equal(stage(c,'prelim').context.blocked,false);assert.ok(stage(c,'prelim').context.targets.some(t=>!t.disabled));assert.equal(stage(c,'admission').status,'held');assert.ok(stage(c,'admission').reasons.some(s=>s.includes('正向发生标准')));assert.ok(stage(c,'admission').context.targets.every(t=>t.disabled));
});

test('未写年份或完全未写期限的后续阶段不借前阶段年份，已核阶段不受牵连',()=>{
 for(const q of ['2027年3月初试能过，6月能正式录取吗？','2027年3月初试能过，能正式录取吗？']){const r=read(q,'初试过线，收到正式录取通知书'),c=context(r);assert.equal(stage(c,'prelim').status,'bound');assert.equal(stage(c,'admission').status,'held');assert.ok(stage(c,'admission').context.targets.every(t=>t.disabled));assert.ok(!stage(c,'admission').context.targets.some(t=>t.date==='2027-06-01'));}
});

test('明确共同期限或单句共同年份可共享，多阶段多日期未明确配对不猜',()=>{
 for(const q of ['共同期限：2027年3月至2027年6月，初试和正式录取能完成吗？','2027年初试和正式录取能完成吗？']){const r=read(q,'初试通过，收到正式录取通知书');assert.ok(r.studyStageTimes.every(s=>s.status==='bound'));}
 const r=read('2027年3月初试与2027年6月正式录取能成功吗？',criterion);assert.ok(r.studyStageTimes.every(s=>s.status==='held'&&s.reasons.some(s=>s.includes('一一对应'))));
 const overlapping=read('2027年5月能录取，2027年6月能正式录取吗？','2027年6月收到正式录取通知书');assert.equal(overlapping.studyStageTimes.find(s=>s.key==='admission-unspecified').status,'held');assert.ok(overlapping.studyStageTimes.find(s=>s.key==='admission-unspecified').reasons.some(s=>s.includes('同类具体阶段')));
});

test('初试不会被吞成月初或年初；真实模糊月段仍保留待核',()=>{
 for(const text of ['2027年3月初试能通过吗？','2027年初试能通过吗？'])assert.equal(readZiweiQuestionWindow(text).unresolved,false);
 for(const text of ['2027年3月初考试能通过吗？','2027年初复试能通过吗？'])assert.equal(readZiweiQuestionWindow(text).unresolved,true);
});

test('已知审核背景和排除的拟录取日期不混入两阶段的正向期限',()=>{
 const r=read('2026年已通过考试资格审核，'+question,criterion+'；2028年拟录取不算');assert.equal(r.knownEvents[0].eventId,'exam');assert.deepEqual(r.studyStageTimes.map(s=>s.key),['prelim','admission']);assert.ok(r.studyStageTimes.every(s=>s.time.years.every(y=>y===2027)&&!s.criterionClauses.some(c=>c.includes('2028'))));assert.ok(!r.years.includes(2028));
});

test('混合入职事件另有月份，学业阶段不吸收工作日期；同句跨类则保留待核',()=>{
 const r=read(question+'2027年9月能入职吗？',criterion+'，2027年9月实际入职'),c=context(r);assert.equal(r.studyStageTimes.length,2);assert.ok(r.studyStageTimes.every(s=>s.status==='bound'&&!s.questionClauses.some(c=>c.includes('入职'))));assert.equal(c.eventContexts.length,2);assert.equal(c.eventContexts.find(e=>e.id==='exam').context.studyStageContexts.length,2);assert.deepEqual(c.eventContexts.find(e=>e.id==='onboard').context.studyStageContexts,[]);
 const unclear=read('2027年初试和正式录取并到公司入职能完成吗？','初试通过，正式录取通知书并实际入职');assert.ok(unclear.studyStageTimes.some(s=>s.status==='held'&&s.reasons.some(s=>s.includes('其他类别事件'))));
});

test('各阶段事件依据独立说明当前日是否在范围，期限内仍不生成考试或录取结果',()=>{
 const r=read(),report=reviewZiweiEventEvidence({interpretation:r,synthesis,topicId:'study',date:'2027-03-15'}),e=report.events.find(e=>e.id==='exam'),a=e.studyStageContexts.find(s=>s.id==='exam:prelim'),b=e.studyStageContexts.find(s=>s.id==='exam:admission');assert.ok(!a.blockers.some(s=>s.includes('不在本阶段')));assert.ok(b.blockers.some(s=>s.includes('不在本阶段')));assert.ok(e.studyStageContexts.every(s=>s.outcomeStatus==='unresolved'));assert.equal(e.outcomeStatus,'unresolved');
 const boundary=read('2027年3月31日前初试能过，2027年6月1日能正式录取吗？','2027年3月31日前初试通过，2027年6月1日收到正式录取通知书'),c=context(boundary,'2027-03-31');assert.equal(stage(c,'prelim').context.window.status,'boundary');assert.ok(stage(c,'prelim').context.targets.every(t=>t.disabled));
});

test('单阶段与选择、动机或解释复查不被接管成多阶段期限，也不建立档案或分数',()=>{
 assert.deepEqual(read('2027年能正式录取吗？','收到正式录取通知书').studyStageTimes,[]);for(const task of ['decision','review','explanation-review'])assert.deepEqual(read(question,criterion,{task}).studyStageTimes,[]);const r=read();assert.equal(r.score,undefined);assert.equal(r.archive,undefined);assert.equal(r.predictedDate,undefined);
});
