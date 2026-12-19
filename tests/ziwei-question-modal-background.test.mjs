import test from 'node:test';import assert from 'node:assert/strict';import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';import {reviewZiweiQuestionContext} from '../src/ziweiQuestionContext.js';
const read=question=>interpretZiweiQuestion({question,referenceDate:'2026-12-11',task:'event'});
test('过去年份的会、能、将及能力语气仍是待回答内容，不转成已发生',()=>{
 for(const q of ['2025年会晋升','2025年能入职','2025年将搬家','2025年可以领证','2025年能够顺利入职','2025年有望实际收到录用通知','2025年有机会正式晋升','2025年要实际入住新房']){const r=read(q);assert.equal(r.knownEvents.length,0,q);assert.ok(r.requestedEvents.length,q);assert.ok(r.inquiryText.includes('2025'),q);assert.deepEqual(r.years,[2025]);}
});
test('预计、推测或转述的判断不因带过去年份就成为用户说明的已发生',()=>{
 for(const q of ['2025年预计结婚','2025年预期收到录用通知','2025年预测能入职','2025年估计已收到录用通知','2025年推测已结婚','听说2025年已结婚']){const r=read(q);assert.equal(r.knownEvents.length,0,q);assert.ok(r.inquiryText,q);}
});
test('能力和未来语气覆盖各类事件，不只是事业或婚姻',()=>{
 for(const q of ['2025年能正式开业','2025年会开始承担家庭照护','2025年能够开始家庭照护','2025年可以申请住房贷款','2025年能与父母恢复联系','2025年会收到父母资助款','2025年房贷会实际放款','2025年将通过初试']){const r=read(q);assert.equal(r.knownEvents.length,0,q);assert.ok(r.requestedEvents.length,q);}
});
test('明确完成与已安排保留各自身份，机构名称中的会或技能不被当成语气',()=>{
 for(const q of ['2025年已收到录用通知','2025年入职了','2025年公司协会已经收到录用通知','2025年我已通过技能考试']){const r=read(q);assert.ok(r.knownEvents.length,q);assert.ok(r.knownEvents.every(e=>e.status==='reported-occurred'),q);}
 const planned=read('已经计划好2027年出国');assert.equal(planned.knownEvents[0].status,'reported-planned');assert.deepEqual(planned.years,[]);
 for(const q of ['已经安排2027年将出国','已经安排2027年会出国']){const r=read(q);assert.equal(r.knownEvents[0].status,'reported-planned',q);}
});
test('完成背景和过去疑问分句独立，不把整段背景删掉或将问题期限吃掉',()=>{
 const q='2024年已收到正式录用通知，2025年能实际入职',r=read(q);assert.equal(r.text,q);assert.deepEqual(r.knownEvents.map(e=>e.eventId),['offer']);assert.deepEqual(r.requestedEvents.map(e=>e.id),['onboard']);assert.deepEqual(r.years,[2025]);
 const c=reviewZiweiQuestionContext({result:r,topicId:'home',date:'2026-01-15'});assert.deepEqual(c.unmatched.map(e=>e.id),['onboard']);assert.ok(c.targets.some(t=>t.date==='2025-01-15'));assert.ok(!c.targets.some(t=>t.date.startsWith('2024')));
});
