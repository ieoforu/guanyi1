import test from 'node:test';
import assert from 'node:assert/strict';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {reviewZiweiQuestionContext} from '../src/ziweiQuestionContext.js';
const read=(question,extra={})=>interpretZiweiQuestion({question,referenceDate:'2026-11-29',...extra});

test('已获录用与待问晋升分别处理，原问题完整保留',()=>{
 const question='我已经收到offer，但2027年能正式晋升吗？',r=read(question);assert.equal(r.text,question);assert.deepEqual(r.knownEvents.map(e=>[e.eventId,e.status]),[['offer','reported-occurred']]);assert.deepEqual(r.requestedEvents.map(e=>e.id),['promotion']);assert.deepEqual(r.years,[2027]);assert.match(r.answer,/待回答的是正式晋升/);assert.match(r.answer,/背景另列/);
});
test('已经安排出国属于用户说明的计划，后续顺利需另定具体标准',()=>{
 const r=read('我已经安排出国交换，明年会顺利吗？');assert.equal(r.knownEvents[0].status,'reported-planned');assert.equal(r.knownEvents[0].eventId,'move');assert.equal(r.requestedEvents.length,0);assert.equal(r.followUp,true);assert.equal(r.taskLabel,'后续过程');assert.deepEqual(r.years,[2027]);assert.ok(r.missing.some(s=>s.includes('具体完成标准')));assert.match(r.backgroundBoundary,/已安排不等于已发生/);
 assert.equal(r.needsEventDefinition,true);
});
test('过去入职年份不是新问题期限，不生成历史年快捷入口',()=>{
 const r=read('2020年我入职了，什么时候晋升？');assert.equal(r.knownEvents[0].eventId,'onboard');assert.deepEqual(r.years,[]);assert.equal(r.time.state,'missing');assert.ok(r.missing.some(s=>s.includes('观察期限')));assert.deepEqual(reviewZiweiQuestionContext({result:r,topicId:'career',date:'2026-11-29'}).targets,[]);
 const explicit=read('2020年我入职了，2027年能晋升吗？');assert.deepEqual(explicit.years,[2027]);assert.equal(explicit.time.sources[0].label,'待回答部分');
});
test('否定、假设、疑问和转述不被识别为已发生事实',()=>{
 for(const q of ['还没收到offer，明年能拿到吗？','如果已经收到offer，2027年能入职吗？','我是否已经被录用了？','已经收到offer？','听说他已经结婚，我能复合吗？','我希望明年已经考上了']){const r=read(q);assert.equal(r.knownEvents.length,0,q);assert.ok(r.inquiryText,q);}
});
test('同一句的未来动作拆出，安排和实际发生不互换',()=>{
 const r=read('我已经拿到offer并将在2027年入职，什么时候晋升？');assert.deepEqual(r.knownEvents.map(e=>e.eventId),['offer']);assert.ok(r.requestedEvents.some(e=>e.id==='onboard'));assert.deepEqual(r.years,[2027]);
 const second=read('已经收到offer和明年买房，能顺利吗？');assert.deepEqual(second.knownEvents.map(e=>e.eventId),['offer']);assert.ok(second.requestedEvents.some(e=>e.id==='home'));
});
test('考试前后阶段可共享事件类别，但已通过初试不代替复试问题',()=>{
 const r=read('已经通过初试，2027年复试能否通过？');assert.deepEqual(r.knownEvents.map(e=>e.eventId),['exam']);assert.deepEqual(r.requestedEvents.map(e=>e.id),['exam']);assert.match(r.knownEvents[0].text,/初试/);assert.match(r.inquiryText,/复试/);assert.deepEqual(r.years,[2027]);
});
test('已知背景不把现实选择变成事件预测，纯背景请用户补充本次问题',()=>{
 const r=read('已经收到offer，要不要入职？',{task:'decision',realContext:'A需搬家，B可远程'});assert.equal(r.taskLabel,'现实选择');assert.ok(!r.missing.some(s=>s.includes('观察期限')||s.includes('结果算发生')));assert.equal(r.knownEvents.length,1);
 assert.equal(r.needsEventDefinition,false);assert.equal(read('要不要入职？').realDecision,true);
 const only=read('我已经领证了');assert.equal(only.taskLabel,'背景说明');assert.equal(only.requestedEvents.length,0);assert.ok(only.missing.some(s=>s.includes('这次想问')));
 for(const q of ['我们已经确定关系，明年领证吗？','我们已经确定恋爱关系，明年领证吗？']){const r=read(q);assert.equal(r.knownEvents[0].status,'reported-occurred');assert.deepEqual(r.requestedEvents.map(e=>e.id),['marry']);}
 const review=read('已经晋升了，为什么上次没算中？',{task:'review'});assert.equal(review.taskLabel,'排盘复查');assert.ok(!review.missing.some(s=>s.includes('具体完成标准')));
});
test('安排日期不自动成为后续期限，发生标准仍可明确给出所需年份',()=>{
 const r=read('已经安排2027年出国，之后会顺利吗？');assert.deepEqual(r.years,[]);assert.ok(r.missing.some(s=>s.includes('观察期限')));
 const defined=read('已经安排2027年出国，之后会顺利吗？',{criterion:'2027年12月前完成约定交换课程并取得成绩单'});assert.deepEqual(defined.years,[2027]);assert.equal(defined.criterion,'2027年12月前完成约定交换课程并取得成绩单');assert.ok(!defined.missing.some(s=>s.includes('观察期限')));
 assert.ok(!defined.missing.some(s=>s.includes('具体完成标准')));assert.match(defined.answer,/按你填写的标准/);
});
