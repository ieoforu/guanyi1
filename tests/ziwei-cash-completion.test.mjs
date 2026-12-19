import test from 'node:test';import assert from 'node:assert/strict';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';import {reviewZiweiQuestionContext} from '../src/ziweiQuestionContext.js';
import {ziweiCashAmountWording} from '../src/ziweiCashCompletion.js';
import {buildProfessionalChart} from '../src/ziweiProfessionalChart.js';import {ziweiQuestionPeriodTargets} from '../src/ziweiQuestionPeriodReading.js';
const read=(question,criterion)=>interpretZiweiQuestion({question,criterion,task:'event',referenceDate:'2026-12-17'}),row=(r,id='salary-payment')=>r.definitionReview.rows.find(e=>e.id===id);

test('足额、全额、结清与首笔、部分按同一资金完成程度核对，双向不互相替代',()=>{
 for(const [q,c] of [['2027年工资能足额实际到账吗？','2027年首笔工资实际到账'],['2027年工资能首笔实际到账吗？','2027年工资足额实际到账'],['2027年工资能结清吗？','2027年工资部分到账'],['2027年工资能收齐吗？','2027年第一笔工资到账']]){
  const r=read(q,c);assert.equal(row(r).status,'result-mismatch',q);assert.match(r.answer,/尚未对应/);assert.equal(r.criterion,c);
  const context=reviewZiweiQuestionContext({result:r,topicId:'money',date:'2027-03-01'});assert.equal(context.blocked,true);assert.ok(context.targets.every(t=>t.disabled));
 }
 const settled=read('2027年工资能结清吗？','2027年工资足额实际到账');assert.equal(row(settled).status,'corresponding');assert.deepEqual(row(settled).questionStages,['薪酬实际到账或收到']);
});

test('明确问足额或首笔，标准只写到账时要求补齐完成程度；宽泛问题仍允许明确标准',()=>{
 for(const q of ['2027年工资能足额到账吗？','2027年首笔工资能到账吗？']){const r=read(q,'2027年工资实际到账');assert.equal(row(r).status,'result-unspecified');assert.match(row(r).reason,/尚未说明/);}
 for(const c of ['2027年工资足额实际到账','2027年首笔工资实际到账'])assert.equal(row(read('2027年工资能实际到账吗？',c)).status,'corresponding');
 // A different stage must not become a mere missing-amount warning.
 assert.equal(row(read('2027年工资能足额实际到账吗？','2027年单位实际支付工资')).status,'stage-mismatch');
});

test('不要求、无需、不是、不只是等限定不会反向增加足额或部分要求',()=>{
 assert.deepEqual(ziweiCashAmountWording('不要求足额，只要首笔工资到账'),{full:false,partial:true,alternative:false});
 assert.deepEqual(ziweiCashAmountWording('不只是部分工资到账，工资足额到账'),{full:true,partial:false,alternative:false});
 for(const c of ['2027年工资无需全额到账，首笔工资实际到账','2027年工资不是足额到账，只收到首笔工资'])assert.equal(row(read('2027年工资能全额到账吗？',c)).status,'result-mismatch');
 const r=read('2027年工资不要求足额，只要首笔工资到账吗？','2027年首笔工资到账');assert.equal(row(r).status,'corresponding');
});

test('部分或足额的备选条件保留待明确，分批到齐不被当成部分完成',()=>{
 for(const c of ['2027年工资部分或足额实际到账','2027年工资全额还是首笔到账'])assert.equal(row(read('2027年工资能足额到账吗？',c)).status,'result-unspecified');
 for(const c of ['2027年工资分批足额实际到账','2027年先收到首笔工资，期内工资足额实际到账'])assert.equal(row(read('2027年工资能足额到账吗？',c)).status,'corresponding');
});

test('承诺中的实际到账及到账通知不会升级成已独立定义资金完成',()=>{
 for(const c of ['2027年单位承诺工资足额实际到账','2027年收到工资实际到账通知','2027年单位答应工资实际到账']){
  const r=read('2027年工资能实际到账吗？',c);assert.equal(row(r).status,'result-mismatch',c);assert.deepEqual(row(r).criterionStages,['发放通知或承诺']);
 }
 const notice=read('2027年能收到工资实际到账通知吗？','2027年收到工资实际到账通知');assert.equal(row(notice).status,'corresponding');assert.deepEqual(row(notice).questionStages,['发放通知或承诺']);
});

test('独立的实际到账条件可与承诺并列，排除承诺的标准继续有效',()=>{
 for(const c of ['2027年单位承诺发放工资，工资足额实际到账','2027年单位承诺发放工资，并且实际收到足额工资','2027年工资足额实际到账；只有工资发放承诺不算']){
  const r=read('2027年工资能足额到账吗？',c);assert.equal(row(r).status,'corresponding',c);
 }
});

test('承诺或通知里的足额不能补齐另一句的部分或未细分到账',()=>{
 for(const c of ['2027年单位承诺足额发放工资，首笔工资实际到账','2027年收到工资全额到账通知，部分工资实际到账'])assert.equal(row(read('2027年工资能足额到账吗？',c)).status,'result-mismatch',c);
 assert.equal(row(read('2027年工资能足额到账吗？','2027年单位承诺足额发放工资，工资实际到账')).status,'result-unspecified');
 const r=read('单位承诺足额发放工资，2027年首笔工资能到账吗？','单位承诺发放工资，2027年首笔工资实际到账');assert.equal(row(r).status,'corresponding');
});

test('同类核对适用于回款、退出、出资与资助，不能由其他款项补齐本项完成程度',()=>{
 for(const [q,c,id] of [['2027年客户款能足额到账吗？','2027年客户款部分到账','payment'],['2027年退股款能足额到账吗？','2027年首笔退股款到账','business-exit'],['2027年首笔出资款能到账吗？','2027年出资款足额到账','partnership'],['2027年父母资助款能足额到账吗？','2027年父母资助款部分到账','family-support']])assert.equal(row(read(q,c),id).status,'result-mismatch',id);
 const r=read('2027年3月工资能足额到账，2027年4月客户款能首笔到账吗？','2027年3月工资实际到账，2027年4月首笔客户款实际到账');assert.equal(row(r).status,'result-unspecified');assert.equal(row(r,'payment').status,'corresponding');
 const contexts=reviewZiweiQuestionContext({result:r,topicId:'money',date:'2027-04-01'}).eventContexts;assert.equal(contexts.find(e=>e.id==='salary-payment').context.blocked,true);assert.equal(contexts.find(e=>e.id==='payment').context.blocked,false);
});

test('未明确完成程度不能启动期限阅读，修正标准后恢复且不修改原始资料',()=>{
 const c=buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'}).candidates[0],r=read('2027年3月工资能足额到账吗？','2027年3月工资实际到账'),before=JSON.stringify([c,r]),targets=ziweiQuestionPeriodTargets(c,r,'money','2027-03-15');
 assert.equal(targets.length,1);assert.notEqual(targets[0].status,'ready');assert.equal(JSON.stringify([c,r]),before);
 const fixed=read(r.text,'2027年3月工资足额实际到账');assert.equal(ziweiQuestionPeriodTargets(c,fixed,'money','2027-03-15')[0].status,'ready');assert.match(fixed.answer,/尚不足以单独确认事件会发生/);
});
