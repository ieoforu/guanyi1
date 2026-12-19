import test from 'node:test';import assert from 'node:assert/strict';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';import {reviewZiweiQuestionContext} from '../src/ziweiQuestionContext.js';
const read=(question,criterion='')=>interpretZiweiQuestion({question,criterion,referenceDate:'2026-12-11',task:'event'});
const context=(result,topicId='home')=>reviewZiweiQuestionContext({result,topicId,date:'2027-01-15',birthDate:'1990-06-15'});
test('已知录用背景不重新生成事业建议，入住问题仅对应本次房产主题',()=>{
 const r=read('2026年已收到正式录用通知，2027年能实际入住新房吗？','2027年实际入住新房'),before=JSON.stringify(r),c=context(r);
 assert.deepEqual(r.knownEvents.map(e=>e.eventId),['offer']);assert.deepEqual(r.requestedEvents.map(e=>e.id),['home']);assert.deepEqual(c.suggestedTopics,[]);assert.deepEqual(c.unmatched,[]);
 assert.deepEqual(context(r,'money').suggestedTopics.map(t=>t.id),['home']);assert.ok(c.targets.every(t=>!t.date.startsWith('2026')));assert.equal(JSON.stringify(r),before);
});
test('本次与背景同属事业时，也只提示实际入职而非重复提示已知录用',()=>{
 const c=context(read('本月已收到正式录用通知，下个月能实际入职吗？','下个月完成实际入职'));
 assert.deepEqual(c.unmatched.map(e=>e.id),['onboard']);assert.deepEqual(c.suggestedTopics[0].events,['实际入职']);
});
test('只有背景或宽泛后续问题，不借背景事件猜一个待预测主题',()=>{
 for(const q of ['2026年已收到正式录用通知','2026年已收到正式录用通知，2027年后续顺利吗？']){const r=read(q),c=context(r);assert.equal(r.requestedEvents.length,0);assert.deepEqual(c.suggestedTopics,[]);assert.deepEqual(c.unmatched,[]);}
});
test('同类事件既有背景又有新问题时保留本次事件，不按背景身份一概删除',()=>{
 const r=read('2026年已收到A单位正式录用通知，2027年能收到B单位录用通知吗？','2027年实际收到B单位正式录用通知'),c=context(r);
 assert.ok(r.knownEvents.some(e=>e.eventId==='offer'));assert.deepEqual(r.requestedEvents.map(e=>e.id),['offer']);assert.deepEqual(c.unmatched.map(e=>e.id),['offer']);assert.deepEqual(c.suggestedTopics.map(t=>t.id),['career']);
});
test('复合事件分别缩小主题建议，不能把另一件事带到子项',()=>{
 const r=read('2026年已收到正式录用通知，2027年能买房并实际搬家吗？','2027年签订购房合同，2027年实际搬家'),c=context(r,'career');
 assert.deepEqual(c.suggestedTopics.map(t=>t.id).sort(),['home','move']);assert.equal(c.eventContexts.length,2);
 for(const e of c.eventContexts){assert.deepEqual(e.context.unmatched.map(x=>x.id),[e.id]);assert.deepEqual(e.context.suggestedTopics.map(x=>x.id),[e.id==='home'?'home':'move']);}
});
test('多学业阶段仅沿学业事件建议，缺requestedEvents的旧上下文仍兼容',()=>{
 const r=read('2027年3月初试能通过，2027年4月能收到正式录取通知书吗？','2027年3月初试通过，2027年4月实际收到正式录取通知书'),c=context(r);
 assert.ok(c.studyStageContexts.length>=2);for(const stage of c.studyStageContexts)assert.deepEqual(stage.context.suggestedTopics.map(t=>t.id),['study']);
 assert.deepEqual(context({events:[{id:'offer',label:'录用通知'}]}).suggestedTopics.map(t=>t.id),['career']);
 assert.deepEqual(context({events:[{id:'offer',label:'录用通知'}],requestedEvents:[]}).suggestedTopics,[]);
});
