import test from 'node:test';
import assert from 'node:assert/strict';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {reviewZiweiQuestionContext} from '../src/ziweiQuestionContext.js';
import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';
const read=(question,criterion='',extra={})=>interpretZiweiQuestion({question,criterion,referenceDate:'2026-11-30',...extra});
const context=r=>reviewZiweiQuestionContext({result:r,topicId:'career',date:'2027-03-15'}),own=(r,id)=>context(r).eventContexts.find(e=>e.id===id);
const q='2027年3月能晋升，2027年4月能买房吗？',c='2027年3月收到正式晋升通知，2027年4月购房合同签约';
test('复合事件期限按分句绑定，三月职业与四月房产不共用时间结论',()=>{
 const r=read(q,c),before=JSON.stringify(r),a=own(r,'promotion'),b=own(r,'home');assert.equal(a.status,'bound');assert.equal(a.context.window.status,'inside');assert.equal(b.status,'bound');assert.equal(b.context.window.status,'outside');assert.ok(a.context.targets.some(t=>t.date==='2027-03-01'));assert.ok(!a.context.targets.some(t=>t.date==='2027-04-01'));assert.ok(b.context.targets.some(t=>t.date==='2027-04-01'));assert.match(context(r).caption,/不代表每项事件/);assert.equal(JSON.stringify(r),before);
});
test('全部月份并集相同仍识别单项标准交叉，不能互换事件期限',()=>{
 const r=read(q,'2027年4月收到正式晋升通知，2027年3月购房合同签约');assert.equal(r.time.issues.length,0);for(const e of context(r).eventContexts){assert.equal(e.status,'held');assert.equal(e.context.window.status,'conflict');assert.ok(e.context.targets.every(t=>t.disabled));}
});
test('未写期限的第二件事不借第一件日期，月无年仍待明确',()=>{
 const r=read('2027年3月能晋升，能买房吗？','正式晋升通知，购房合同签约');assert.equal(own(r,'promotion').status,'bound');assert.equal(own(r,'home').status,'held');assert.deepEqual(own(r,'home').context.targets,[]);
 const incomplete=read('2027年3月能晋升，4月能买房吗？',c);assert.equal(own(incomplete,'home').status,'held');assert.ok(own(incomplete,'home').context.targets.every(t=>t.disabled));
});
test('明说的共同期限与单句共同年份可以共享，未指向的日期不擅自共享',()=>{
 for(const text of ['共同期限：2027年，能晋升并买房吗？','2027年能晋升并买房吗？'])assert.ok(read(text,'正式晋升通知，购房合同签约').eventTimes.every(t=>t.status==='bound'&&t.time.years.includes(2027)));
 assert.ok(read('2027年，能晋升并买房吗？','正式晋升通知，购房合同签约').eventTimes.every(t=>t.status==='held'));
});
test('连接词后完整年月可分句，多事件多日期未明确配对时不猜',()=>{
 const good=read('2027年3月能晋升并2027年4月能买房吗？',c);assert.equal(own(good,'promotion').context.window.status,'inside');assert.equal(own(good,'home').context.window.status,'outside');
 const unclear=read('2027年3月晋升与2027年4月买房能实现吗？',c);assert.ok(unclear.eventTimes.every(t=>t.status==='held'&&t.reasons.some(s=>s.includes('一一对应'))));
});
test('已知背景和排除条款日期不混入事件自己的未来期限',()=>{
 const r=read('2026年已经入职，'+q,c+'；2028年口头晋升不算');assert.equal(r.knownEvents[0].eventId,'onboard');assert.ok(r.eventTimes.every(t=>t.time.years.every(y=>y===2027)));assert.ok(r.eventTimes.every(t=>!t.criterionClauses.some(s=>s.includes('2028'))));
});
test('逐事件依据分别保留时间范围外和主题不符，期限内也不确定事件成立',()=>{
 const interpretation=read(q,c),synthesis={status:'ready',findings:[],evidence:[]},r=reviewZiweiEventEvidence({interpretation,synthesis,topicId:'career',date:'2027-03-15'}),career=r.events.find(e=>e.id==='promotion'),home=r.events.find(e=>e.id==='home');
 assert.ok(!career.blockers.some(s=>s.includes('不在所写的具体时间范围')));assert.ok(home.blockers.some(s=>s.includes('不在所写的具体时间范围')));assert.equal(home.topicStatus,'mismatch');assert.deepEqual(home.methodIds,[]);assert.equal(career.outcomeStatus,'unresolved');assert.equal(home.outcomeStatus,'unresolved');assert.match(home.timingCaption,/不在所写/);assert.equal(home.criterion,'2027年4月购房合同签约');assert.equal(career.criterion,'2027年3月收到正式晋升通知');
});
test('单事件、选择、他人动机及排盘复查保持任务身份，不接管为复合期限',()=>{
 assert.deepEqual(read('2027年能晋升吗？').eventTimes,[]);for(const extra of [{task:'review'},{task:'decision'}])assert.deepEqual(read(q,c,extra).eventTimes,[]);assert.deepEqual(read('对方故意拖延录用和买房吗？',c).eventTimes,[]);
});
