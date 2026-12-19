import test from 'node:test';import assert from 'node:assert/strict';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';import {reviewZiweiQuestionContext} from '../src/ziweiQuestionContext.js';import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessionalChart.js';import {buildTopicReading} from '../src/ziweiTopicReading.js';import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';import {ziweiQuestionPeriodTargets,buildZiweiQuestionPeriodReading} from '../src/ziweiQuestionPeriodReading.js';
const read=(question,criterion='')=>interpretZiweiQuestion({question,criterion,referenceDate:'2026-12-15',task:'event'}),ids=r=>r.requestedEvents.map(e=>e.id),candidate=()=>buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'}).candidates[0];

test('实际支付与到账阶段分别核对，其他款项通知不混进工资阶段',()=>{
 for(const [q,c] of [['2027年工资能实际到账吗？','2027年单位实际支付工资'],['2027年工资能实际支付吗？','2027年工资实际到账']])assert.equal(read(q,c).definitionReview.rows[0].status,'stage-mismatch');
 const taken=read('2027年工资能拿到吗？','2027年实际拿到工资');assert.deepEqual(ids(taken),['salary-payment']);assert.equal(taken.definitionReview.status,'corresponding');
 const multi=read('2027年工资能实际到账，2027年客户回款能收到发放通知吗？','2027年工资实际到账，2027年收到客户回款发放通知'),salary=multi.definitionReview.rows.find(r=>r.id==='salary-payment');assert.deepEqual(salary.questionStages,['薪酬实际到账或收到']);assert.deepEqual(salary.criterionStages,['薪酬实际到账或收到']);assert.equal(salary.status,'corresponding');
 const excluded=read('2027年工资能实际到账吗？','2027年客户款到账不算');assert.notEqual(excluded.definitionReview.rows[0].status,'excluded');
});

test('工资奖金实际收付只属于薪酬领取，不重复成为薪酬调整或客户回款',()=>{
 for(const [q,c] of [['2027年奖金能实际到账吗？','2027年奖金实际到账'],['2027年工资能按时到账吗？','2027年工资按时到账'],['2027年能收到拖欠工资吗？','2027年拖欠工资实际到账'],['2027年年终奖能领到吗？','2027年实际领到年终奖'],['2027年能讨回拖欠工资吗？','2027年工资足额实际到账']]){
  const r=read(q,c);assert.deepEqual(ids(r),['salary-payment'],q);assert.equal(r.definitionReview.status,'corresponding',q);assert.equal(r.requestedEvents[0].label,'薪酬发放与领取');assert.deepEqual(r.eventTimes,[]);assert.match(r.requestedEvents[0].criterionExample,/工资.*实际到账/);
 }
 for(const q of ['2027年能加薪吗？','2027年工资能提高吗？','2027年奖金金额会增加吗？'])assert.ok(ids(read(q)).includes('raise'),q);
});

test('调薪、奖金领取与客户回款的不同月份和标准分别绑定，不把同一工资再借给回款',()=>{
 const q='2027年3月工资能提高，2027年4月奖金能到账，2027年5月客户货款能回款吗？',c='2027年3月固定工资正式提高，2027年4月奖金实际到账，2027年5月客户货款全额实际到账',r=read(q,c);
 assert.deepEqual(ids(r),['raise','salary-payment','payment']);assert.deepEqual(r.eventTimes.map(t=>[t.id,t.time.months,t.status]),[['raise',[3],'bound'],['salary-payment',[4],'bound'],['payment',[5],'bound']]);
 const payment=r.eventTimes.find(t=>t.id==='payment');assert.ok(payment.questionClauses.every(s=>!s.includes('工资')&&!s.includes('奖金')));assert.ok(payment.criterionClauses.every(s=>!s.includes('工资')&&!s.includes('奖金')));
 const context=reviewZiweiQuestionContext({result:r,topicId:'money',date:'2027-04-15'});assert.equal(context.eventContexts.find(e=>e.id==='salary-payment').context.window.status,'inside');assert.equal(context.eventContexts.find(e=>e.id==='payment').context.window.status,'outside');
});

test('共同到账谓语保留明确的两类款项，但工资调整不能借邻句客户到账变成工资领取',()=>{
 for(const q of ['2027年工资和客户款能到账吗？','2027年客户货款与工资能实际到账吗？','2027年工资到账与客户欠款回款吗？'])assert.deepEqual(ids(read(q)).sort(),['payment','salary-payment'],q);
 for(const q of ['2027年工资调整，客户款到账吗？','2027年工资调整与客户款到账吗？','2027年工资调整后能收到客户款吗？']){const r=read(q);assert.ok(ids(r).includes('payment'));assert.ok(!ids(r).includes('salary-payment'),q);}
});

test('家庭资助、房贷、出资与退出款既有身份保留，明确客户回款仍独立',()=>{
 for(const q of ['2027年父母资助款到账吗？','2027年房贷实际到账吗？','2027年出资款实际到账吗？','2027年退股款到账吗？'])assert.ok(!ids(read(q)).includes('salary-payment'),q);
 const r=read('2027年父母资助款到账，2027年工资能到账，2027年客户货款能到账吗？');assert.ok(ids(r).includes('family-support'));assert.ok(ids(r).includes('salary-payment'));assert.ok(ids(r).includes('payment'));
 const legal=read('2027年讨薪能胜诉吗？');assert.ok(!ids(legal).includes('salary-payment'));
});

test('薪酬的通知、实际到账及部分足额标准不替代；只问通知仍可核对应通知',()=>{
 for(const [q,c] of [['2027年工资能全额到账吗？','2027年首笔工资到账'],['2027年首笔工资能到账吗？','2027年工资全额到账'],['2027年工资能实际到账吗？','2027年收到工资发放通知'],['2027年工资能实际到账吗？','2027年单位承诺发放工资']]){
  const r=read(q,c);assert.equal(r.definitionReview.rows.find(x=>x.id==='salary-payment').status,'result-mismatch',q);assert.equal(reviewZiweiQuestionContext({result:r,topicId:'money',date:'2027-03-01'}).blocked,true);
 }
 const notice=read('2027年能收到工资发放通知吗？','2027年收到工资发放通知');assert.equal(notice.definitionReview.status,'corresponding');assert.deepEqual(notice.definitionReview.rows[0].questionStages,['发放通知或承诺']);
});

test('已结清是用户说明的收付背景，过去的能力或未来语气仍是问题，明确不问继续排除',()=>{
 const r=read('已经结清工资，2027年能加薪吗？','2027年固定工资正式提高');assert.deepEqual(r.knownEvents.map(e=>e.eventId),['salary-payment']);assert.deepEqual(ids(r),['raise']);assert.match(r.backgroundBoundary,/不计作命盘推断结果/);
 for(const q of ['2025年工资会结清','2025年会补发工资','2025年能领到工资','2025年会拖欠工资']){const r=read(q);assert.equal(r.knownEvents.length,0,q);assert.ok(ids(r).includes('salary-payment'),q);}
 const excluded=read('不问2028年工资到账，只问2027年客户回款吗？','2027年客户款实际到账');assert.deepEqual(ids(excluded),['payment']);assert.deepEqual(excluded.years,[2027]);
});

test('新薪酬收付进入现有主题与依据流程仍保留未决，不新增作者到账规则',()=>{
 const c=candidate(),date='2027-03-15',r=read('2027年3月工资能到账吗？','2027年3月工资实际到账'),p=professionalPeriods(c,date),s=synthesizeZiweiTopic(buildTopicReading(c,'money',p,{date,timeIndex:0}),analyzeZiweiLayers(c,'money',p,{date,timeIndex:0})),before=JSON.stringify(s),e=reviewZiweiEventEvidence({interpretation:r,synthesis:s,topicId:'money',date}).events[0];
 assert.equal(e.id,'salary-payment');assert.equal(e.topicStatus,'corresponding');assert.equal(e.outcomeStatus,'unresolved');assert.equal(e.argument.outcomeStatus,'unresolved');assert.match(e.argument.conclusion,/保留未决/);assert.ok(e.alternatives.includes('约定足额实际收到'));assert.equal(JSON.stringify(s),before);
});

test('工资期限能使用现有软件逐日阅读，但不扩大期限、不生成分数或事件窗口',async()=>{
 const c=candidate(),i=read('2027年3月1日至2027年3月3日工资能到账吗？','2027年3月1日至2027年3月3日工资足额实际到账'),before=JSON.stringify([c,i]),targets=ziweiQuestionPeriodTargets(c,i,'money','2027-03-02');
 assert.equal(targets.length,1);assert.equal(targets[0].id,'salary-payment');assert.equal(targets[0].status,'ready');
 const r=await buildZiweiQuestionPeriodReading(c,i,'money','salary-payment',2027,0,'2027-03-02',{yieldControl:()=>Promise.resolve()});assert.equal(r.requestedDays,3);assert.equal(r.availableDays,3);assert.equal(r.segments[0].start,'2027-03-01');assert.equal(r.segments.at(-1).end,'2027-03-03');assert.equal(r.probability,undefined);assert.equal(r.score,undefined);assert.match(r.boundary,/不作为事件结果、强弱或发生窗口/);assert.equal(JSON.stringify([c,i]),before);
});
