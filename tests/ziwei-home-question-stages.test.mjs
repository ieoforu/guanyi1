import test from 'node:test';
import assert from 'node:assert/strict';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {reviewZiweiQuestionContext} from '../src/ziweiQuestionContext.js';
const read=(question,criterion='')=>interpretZiweiQuestion({question,criterion,referenceDate:'2026-11-29'});
const home=r=>r.definitionReview.rows.find(r=>r.id==='home');

test('房贷、房屋产权登记、过户及领证直接识别房产阶段，其他权证不借用',()=>{
 for(const q of ['2027年房贷能批准吗？','2027年住房贷款会放款吗？','2027年房屋所有权登记能完成吗？','2027年能办房屋过户吗？','2027年不动产证能领证吗？']){const r=read(q);assert.deepEqual(r.requestedEvents.map(e=>e.id),['home'],q);assert.equal(r.needsEventDefinition,true);assert.equal(r.criterion,'');}
 assert.ok(!read('2027年知识产权登记能完成吗？').events.some(e=>e.id==='home'));assert.ok(!read('2027年汽车按揭会批准吗？').events.some(e=>e.id==='home'));
});

test('审批、实际放款、登记、交付和入住互不替代，相符后恢复文字核对',()=>{
 for(const [q,c] of [['2027年房贷能放款吗？','2027年房贷审批通过'],['2027年房贷能批准吗？','2027年实际放款'],['2027年房屋产权登记能完成吗？','2027年交房'],['2027年能入住新房吗？','2027年完成不动产登记'],['2027年能交房吗？','2027年入住']]){const r=read(q,c);assert.equal(home(r).status,'stage-mismatch');assert.match(r.answer,/尚未对应/);assert.equal(r.criterion,c);}
 const yes=read('2027年房贷能放款吗？','2027年房贷实际发放');assert.equal(home(yes).status,'corresponding');assert.deepEqual(home(yes).questionStages,['实际放款']);assert.deepEqual(home(yes).criterionStages,['实际放款']);
 assert.equal(home(read('2027年房屋所有权登记能完成吗？','2027年完成房屋产权登记')).status,'corresponding');
});

test('明确放款问题不能用笼统贷款安排定义，多环节需分别覆盖',()=>{
 const unspecified=read('2027年房贷会放款吗？','2027年贷款办理顺利');assert.equal(home(unspecified).status,'stage-unspecified');assert.ok(unspecified.definitionReview.issues.some(m=>m.includes('明确是审批通过还是实际放款')));
 assert.equal(home(read('2027年房贷怎样？','2027年房贷审批通过')).status,'corresponding');
 const partial=read('2027年房贷能批准并放款吗？','2027年房贷审批通过');assert.equal(home(partial).status,'partial-stage');assert.ok(partial.definitionReview.issues.some(m=>m.includes('实际放款')));
 const both=read('2027年房贷能批准并放款吗？','2027年房贷审批通过并完成实际放款');assert.equal(home(both).status,'corresponding');
});

test('房贷到账不误收为实际回款，独立应收款仍保留为并列事件',()=>{
 const q='2027年房贷何时到账？',r=read(q,'2027年房贷实际到账');assert.deepEqual(r.events.map(e=>e.id),['home']);assert.deepEqual(r.requestedEvents.map(e=>e.id),['home']);assert.equal(home(r).status,'corresponding');
 const compound=read('2027年房贷会到账且客户货款到账吗？','2027年房贷放款，客户货款实际到账');assert.ok(compound.requestedEvents.some(e=>e.id==='home'));assert.ok(compound.requestedEvents.some(e=>e.id==='payment'));assert.equal(compound.definitionReview.rows.find(r=>r.id==='payment').status,'corresponding');
 assert.deepEqual(read('2027年项目款会到账吗？').requestedEvents.map(e=>e.id),['payment']);
 const known=read('房贷已经到账，2027年能入住吗？');assert.deepEqual(known.knownEvents.map(e=>e.eventId),['home']);assert.ok(!known.requestedEvents.some(e=>e.id==='payment'));
});

test('房屋领证不自动变成婚姻，明确的结婚并列问题仍独立保留',()=>{
 const r=read('2027年房产证能领证吗？','2027年拿到房产证');assert.deepEqual(r.requestedEvents.map(e=>e.id),['home']);assert.equal(home(r).status,'corresponding');
 const compound=read('2027年房产证能领证并结婚领证吗？','2027年拿到房产证，并完成结婚登记');assert.ok(compound.requestedEvents.some(e=>e.id==='home'));assert.ok(compound.requestedEvents.some(e=>e.id==='marry'));assert.equal(compound.definitionReview.rows.find(r=>r.id==='marry').status,'corresponding');
 assert.deepEqual(read('2027年能领证吗？').requestedEvents.map(e=>e.id),['marry']);
});

test('产权登记与权证领取分别定义，同类多阶段只覆盖一项仍提示缺项',()=>{
 const mismatch=read('2027年能拿到不动产证吗？','2027年完成不动产登记');assert.equal(home(mismatch).status,'stage-mismatch');assert.deepEqual(home(mismatch).questionStages,['权证领取']);assert.deepEqual(home(mismatch).criterionStages,['产权登记']);
 const both=read('2027年能完成产权登记并拿到房产证吗？','2027年完成产权登记');assert.equal(home(both).status,'partial-stage');assert.ok(both.definitionReview.issues.some(m=>m.includes('权证领取')));
 assert.equal(home(read('2027年能完成产权登记并拿到房产证吗？','2027年完成产权登记并实际领取房产证')).status,'corresponding');
});

test('已获批背景后的省略主语放款继承房产类别，既往年份不变成本次期限',()=>{
 const question='2026年房贷已经获批，2027年何时放款？',r=read(question,'2027年实际放款');assert.equal(r.text,question);assert.deepEqual(r.knownEvents.map(e=>e.eventId),['home']);assert.deepEqual(r.requestedEvents.map(e=>e.id),['home']);assert.match(r.inquiryText,/2027年何时放款/);assert.deepEqual(r.years,[2027]);assert.equal(home(r).status,'corresponding');assert.deepEqual(home(r).questionStages,['实际放款']);
 const bad=read(question,'2027年房贷审批通过');assert.equal(home(bad).status,'stage-mismatch');
 const uncertain=read('如果房贷已经获批，2027年何时放款？');assert.deepEqual(uncertain.knownEvents,[]);assert.match(uncertain.inquiryText,/如果/);
 const generic=read('2027年何时放款？');assert.ok(!generic.requestedEvents.some(e=>e.id==='home'));
});

test('标准未对应时停用年份快捷入口，改正后恢复并保持事件路由',()=>{
 const question='2027年房贷能放款吗？',bad=read(question,'2027年房贷审批通过'),a=reviewZiweiQuestionContext({result:bad,topicId:'career',date:'2026-11-29'});assert.equal(a.blocked,true);assert.ok(a.targets.every(t=>t.disabled));assert.deepEqual(a.suggestedTopics.map(t=>t.id),['home']);
 const good=read(question,'2027年完成实际放款'),b=reviewZiweiQuestionContext({result:good,topicId:'home',date:'2026-11-29'});assert.equal(b.blocked,false);assert.ok(b.targets.every(t=>!t.disabled));assert.deepEqual(b.targets.map(t=>t.date),['2027-11-29']);assert.deepEqual(b.suggestedTopics,[]);
});
