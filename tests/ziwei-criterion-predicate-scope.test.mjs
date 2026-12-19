import test from 'node:test';import assert from 'node:assert/strict';import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';import {reviewZiweiQuestionContext} from '../src/ziweiQuestionContext.js';import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';
const question='2027年3月能开业吗？',read=(criterion,q=question)=>interpretZiweiQuestion({question:q,criterion,task:'event',referenceDate:'2026-12-19'}),own=r=>r.definitionReview.rows.find(s=>s.id==='business-start'),context=r=>reviewZiweiQuestionContext({result:r,topicId:'business',date:'2027-03-15'});
test('正式或实际修饰开业计划，不把计划执行、批准或签署当作开业动作',()=>{
 for(const c of ['2027年3月正式开业计划将执行','2027年3月实际开业计划已执行','2027年3月正式开业方案已批准','2027年3月实际开业意向已签署']){const r=read(c),row=own(r);assert.equal(row.status,'result-mismatch',c);assert.ok(row.criterionScope.nonActualFragments.some(s=>s.includes('开业')),c);assert.deepEqual(row.criterionScope.targetFragments,[]);assert.equal(context(r).blocked,true);assert.equal(r.criterion,c);}
});
test('目标后另一状态不抹去已列目标，也不把附加条件默认为已对应',()=>{
 for(const c of ['2027年3月实际开业后没有财务计划','2027年3月实际开业，且没有财务计划','2027年3月实际开业，没有财务计划','2027年3月实际开业符合既定财务计划']){const r=read(c),before=JSON.stringify(r),row=own(r);assert.equal(row.status,'additional-condition-unclassified',c);assert.ok(row.criterionScope.targetFragments.some(s=>s.includes('实际开业')));assert.ok(row.criterionScope.pendingFragments.some(s=>s.includes('财务计划')));assert.ok(!row.reason.includes('只明确'));assert.match(row.reason,/附加/);assert.equal(context(r).blocked,true);assert.ok(context(r).targets.every(t=>t.disabled));assert.equal(JSON.stringify(r),before);}
});
test('对同一目标另列否定状态时保留正向动作和需分清的时点对象，不自动反转结果',()=>{
 const r=read('2027年3月实际开业，但尚未实际营业'),row=own(r);assert.equal(row.status,'additional-condition-unclassified');assert.ok(row.criterionScope.targetFragments.some(s=>s.includes('实际开业')));assert.ok(row.criterionScope.pendingFragments.some(s=>s.includes('尚未实际营业')));assert.match(row.reason,/对象|时点/);
});
test('实际动作按计划执行、计划机构名称及前置准备不被计划名词误判',()=>{
 for(const c of ['2027年3月按计划实际开业','2027年3月按照早前反复核对形成的全部经营安排与场地准备计划实际开业','2027年3月计划部确认实际开业','2027年3月准备材料后实际开业','2027年3月准备材料后开业','2027年3月计划开业并实际开业','2027年3月不是开业计划而是实际开业'])assert.equal(own(read(c)).status,'corresponding',c);
});
test('照护计划与发放计划通知可以是所问的可观察阶段，不泛化成实际执行或到账',()=>{
 const cases=[['2027年3月能确认家庭照护计划吗？','2027年3月确认家庭照护计划','family-care'],['2027年3月能收到工资发放通知吗？','2027年3月收到工资发放计划通知','salary-payment']];for(const [q,c,id]of cases){const r=read(c,q);assert.equal(r.definitionReview.rows.find(s=>s.id===id).status,'corresponding');}
 const pending=read('2027年3月考虑确认家庭照护计划','2027年3月能确认家庭照护计划吗？');assert.equal(pending.definitionReview.rows.find(s=>s.id==='family-care').status,'result-mismatch');
});
test('明确另问的事件或阶段保持独立，未问的附加目标不偷偷丢掉',()=>{
 const q='2027年3月能开业，2027年3月工资能实际到账吗？',c='2027年3月实际开业后工资实际到账',r=read(c,q);assert.equal(own(r).status,'corresponding');assert.equal(r.definitionReview.rows.find(s=>s.id==='salary-payment').status,'corresponding');
 const extra=read(c);assert.equal(own(extra).status,'additional-condition-unclassified');assert.ok(own(extra).criterionScope.pendingFragments.some(s=>s.includes('工资实际到账')));
 const different=read('2027年3月计划房屋签约并实际签署合伙协议','2027年3月房屋能签约，2027年3月能签署合伙协议吗？');assert.equal(different.definitionReview.rows.find(s=>s.id==='home').status,'result-mismatch');assert.equal(different.definitionReview.rows.find(s=>s.id==='partnership').status,'corresponding');
});
test('多阶段只把后续未知条件留在其对应目标，保留已知日期但不放行待核阶段',()=>{
 const q='2027年3月能注册公司，2027年5月能开业吗？',r=read('2027年3月完成注册公司，2027年5月实际开业后没有财务计划',q),ctx=context(r),rows=ctx.productStageContexts;assert.equal(rows.length,2);assert.equal(rows[0].status,'bound');assert.equal(rows[1].status,'held');assert.equal(rows[1].timeBindingStatus,'bound');assert.equal(rows[1].definition.status,'additional-condition-unclassified');assert.ok(rows[1].definition.criterionScope.targetFragments.some(s=>s.includes('实际开业')));assert.ok(rows[1].definition.criterionScope.pendingFragments.some(s=>s.includes('财务计划')));assert.ok(rows[0].context.targets.some(t=>!t.disabled));assert.ok(rows[1].context.targets.every(t=>t.disabled));
});
test('专属本人收件和金额完成检查仍优先，文本片段不成为命盘事实或已决事件',()=>{
 const receipt=read('2027年3月学校计划发放正式录取通知书','2027年3月能实际收到正式录取通知书吗？');assert.match(receipt.definitionReview.rows[0].reason,/本人收到/);
 const r=read('2027年3月实际开业后没有财务计划'),e=reviewZiweiEventEvidence({interpretation:r,synthesis:{status:'ready',findings:[],evidence:[]},topicId:'business',date:'2027-03-15'}).events.find(s=>s.id==='business-start');assert.equal(e.outcomeStatus,'unresolved');assert.ok(e.blockers.some(s=>s.includes('附加')));assert.match(own(r).criterionScope.boundary,/文字|片段/);
});

test('四种阶段入口都保留逗号后的附加条件，其他阶段仍可按自己的日期核对',()=>{
 const cases=[['2027年3月房贷能获批，2027年5月房贷能放款吗？','2027年3月房贷审批通过，2027年5月房贷实际放款','home','homeStageContexts'],['2027年3月能进入复试，2027年5月能正式录取吗？','2027年3月进入复试，2027年5月正式录取','study','studyStageContexts'],['2027年3月签证能获批，2027年5月能实际出发吗？','2027年3月签证获批，2027年5月实际出发','move','moveStageContexts'],['2027年3月能注册公司，2027年5月能开业吗？','2027年3月完成注册公司，2027年5月实际开业','business','productStageContexts']];
 for(const [q,c,topicId,field]of cases)for(const tail of ['，没有财务计划','后没有财务计划']){const r=read(c+tail,q),ctx=reviewZiweiQuestionContext({result:r,topicId,date:'2027-05-15'}),rows=ctx[field];assert.equal(rows.length,2,q);assert.equal(rows[0].status,'bound',q+tail);assert.equal(rows[1].status,'held',q+tail);assert.equal(rows[1].timeBindingStatus,'bound');assert.equal(rows[1].definition.status,'additional-condition-unclassified');assert.ok(rows[1].definition.criterionScope.pendingFragments.some(s=>s.includes('财务计划')));assert.ok(!rows[0].definition.criterionScope);}
});
