import test from 'node:test';import assert from 'node:assert/strict';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';import {reviewZiweiQuestionContext} from '../src/ziweiQuestionContext.js';
import {moveStageRows} from '../src/ziweiMoveQuestion.js';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessionalChart.js';import {buildTopicReading} from '../src/ziweiTopicReading.js';import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';import {ziweiQuestionPeriodTargets,buildZiweiQuestionPeriodReading} from '../src/ziweiQuestionPeriodReading.js';
const read=(question,criterion='')=>interpretZiweiQuestion({question,criterion,task:'event',referenceDate:'2026-12-17'}),ids=r=>r.requestedEvents.map(e=>e.id),row=r=>r.definitionReview.rows.find(e=>e.id==='move');
const candidate=()=>buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'}).candidates[0];

test('迁移的递交、签证获批、实际领取与出发互不替代，许可不等于实际定居',()=>{
 for(const [q,c] of [['2027年签证能获批吗？','2027年提交签证申请'],['2027年出国签证能获批吗？','2027年实际出发'],['2027年能实际拿到签证吗？','2027年签证获批'],['2027年能实际出发吗？','2027年签证获批'],['2027年居留证能领取吗？','2027年居留许可获批'],['2027年能实际定居吗？','2027年永久居留申请获批']]){
  const r=read(q,c);assert.deepEqual(ids(r),['move'],q);assert.equal(row(r).status,'stage-mismatch',q);assert.match(r.answer,/尚未对应/);assert.equal(r.criterion,c);
 }
 assert.equal(row(read('2027年签证能获批吗？','2027年签证审批通过')).status,'corresponding');assert.equal(row(read('2027年能拿到签证吗？','2027年实际领取签证')).status,'corresponding');
});

test('外派安排、实际到岗、搬迁安排与实际迁居分开，宽泛问题可明确阶段',()=>{
 for(const [q,c] of [['2027年能实际外派吗？','2027年签订外派协议'],['2027年能完成搬迁吗？','2027年签订搬家合同'],['2027年能实际入境吗？','2027年实际离境出发']])assert.equal(row(read(q,c)).status,'stage-mismatch',q);
 assert.equal(row(read('2027年能实际外派吗？','2027年外派实际到岗工作')).status,'corresponding');assert.equal(row(read('2027年能实际搬家吗？','2027年完成搬迁')).status,'corresponding');
 assert.equal(row(read('2027年外派怎样？','2027年签订外派协议')).status,'corresponding');
 const vague=read('2027年签证能获批吗？','2027年出国顺利');assert.equal(row(vague).status,'stage-unspecified');
});

test('入境许可与实际入境分别核对，不把许可领取或申请当成抵达',()=>{
 for(const [q,c] of [['2027年入境许可能获批吗？','2027年实际入境'],['2027年能领取入境许可吗？','2027年入境许可获批'],['2027年能提交入境许可申请吗？','2027年入境许可获批']])assert.equal(row(read(q,c)).status,'stage-mismatch',q);
 assert.equal(row(read('2027年能领取入境许可吗？','2027年实际领取入境许可')).status,'corresponding');
});

test('同项多阶段需分别定义，签证申请获批不凭词形变成另一次递交',()=>{
 const r=read('2027年签证获批并实际出发吗？','2027年签证审批通过');assert.equal(row(r).status,'partial-stage');assert.match(row(r).reason,/实际出发/);
 assert.equal(row(read('2027年签证获批并实际出发吗？','2027年签证审批通过并实际出发')).status,'corresponding');
 const application=read('2027年签证申请能获批吗？','2027年签证获批');assert.deepEqual(row(application).questionStages,['签证获批']);assert.equal(row(application).status,'corresponding');
 assert.equal(row(read('2027年提交签证申请并获批吗？','2027年签证获批')).status,'partial-stage');
});

test('计划递交、出发通知和承诺实际外派不冒充实际完成，证件通知不当领取',()=>{
 for(const [q,c] of [['2027年能提交签证申请吗？','2027年计划提交签证申请'],['2027年能实际出发吗？','2027年收到出发通知'],['2027年能实际外派吗？','2027年单位承诺实际外派'],['2027年能拿到签证吗？','2027年收到签证获批通知']])assert.equal(row(read(q,c)).status,'stage-mismatch',c);
 const notification=read('2027年能收到出发通知吗？','2027年收到出发通知');assert.equal(row(notification).status,'corresponding');assert.deepEqual(row(notification).questionStages,['出行通知与安排']);
 assert.notEqual(row(read('2027年能实际出发吗？','2027年单位承诺签证获批并实际出发')).status,'corresponding');
 assert.equal(row(read('2027年能实际出发吗？','2027年收到出发通知，并且实际出发')).status,'corresponding');
});

test('纯留学录取只进入学业，明确出行或房产并列仍各自保留，签证领证不变婚姻',()=>{
 assert.deepEqual(ids(read('2027年出国留学能正式录取吗？')),['exam']);
 assert.deepEqual(ids(read('2027年出国留学录取后能实际出发吗？')),['exam','move']);
 assert.deepEqual(ids(read('2027年能出国留学吗？')),['move']);
 assert.deepEqual(ids(read('2027年签证能领证吗？')),['move']);
 const married=read('2027年签证能领取并结婚领证吗？');assert.ok(ids(married).includes('move'));assert.ok(ids(married).includes('marry'));
 const home=read('2027年能买房并实际搬家吗？','2027年签订购房合同，2027年实际搬家');assert.ok(ids(home).includes('home'));assert.ok(ids(home).includes('move'));assert.equal(row(home).status,'corresponding');
});

test('许可与录取不同月份和标准分别归属，排除与其他事项不补迁移阶段',()=>{
 const r=read('2027年3月签证能获批，2027年4月大学能正式录取吗？','2027年3月签证获批，2027年4月大学正式录取');assert.deepEqual(ids(r),['exam','move']);assert.deepEqual(r.eventTimes.find(e=>e.id==='move').time.months,[3]);assert.deepEqual(r.eventTimes.find(e=>e.id==='exam').time.months,[4]);assert.deepEqual(row(r).criterionStages,['签证获批']);assert.equal(row(r).status,'corresponding');
 const excluded=read('2027年能实际出发吗？','2027年签证获批，实际出发不算');assert.notEqual(row(excluded).status,'corresponding');
 const scope=read('不问2028年签证获批，只问2027年大学正式录取吗？','2027年正式录取');assert.deepEqual(ids(scope),['exam']);assert.deepEqual(scope.years,[2027]);
});

test('别的许可、房贷或录取通知的动作不被借作签证获批或签证领取',()=>{
 for(const s of ['签证材料递交后房贷获批','签证材料提交后居留许可获批'])assert.ok(!moveStageRows(s).some(r=>r.key==='visa-approval'),s);
 for(const s of ['拿到录取通知后签证能获批吗','签证获批后拿到房产证'])assert.ok(!moveStageRows(s).some(r=>r.key==='visa-receipt'),s);
 assert.deepEqual(moveStageRows('签证和居留许可获批').map(r=>r.key),['visa-approval','residence-approval']);
});

test('已递交和已出发仅作为用户背景，过去的申请、入境能力语气仍待回答',()=>{
 const r=read('已经递交签证申请，2027年签证能获批吗？','2027年签证获批');assert.deepEqual(r.knownEvents.map(e=>e.eventId),['move']);assert.deepEqual(ids(r),['move']);assert.deepEqual(row(r).questionStages,['签证获批']);assert.match(r.backgroundBoundary,/不计作命盘推断结果/);
 for(const q of ['2025年会入境','2025年能提交签证申请','2025年会搬迁','2025年会定居']){const r=read(q);assert.equal(r.knownEvents.length,0,q);assert.deepEqual(ids(r),['move']);}
 const hypothetical=read('如果已经递交签证申请，2027年能获批吗？');assert.equal(hypothetical.knownEvents.length,0);
});

test('迁移阶段不符暂停期限入口，修正后恢复软件逐日阅读，不改变事件未决',async()=>{
 const c=candidate(),q='2027年3月1日至2027年3月3日能实际出发吗？',bad=read(q,'2027年3月1日至2027年3月3日签证获批');assert.equal(reviewZiweiQuestionContext({result:bad,topicId:'move',date:'2027-03-02'}).blocked,true);assert.equal(ziweiQuestionPeriodTargets(c,bad,'move','2027-03-02')[0].status,'held');
 const i=read(q,'2027年3月1日至2027年3月3日实际出发'),before=JSON.stringify([c,i]),period=await buildZiweiQuestionPeriodReading(c,i,'move','move',2027,0,'2027-03-02',{yieldControl:()=>Promise.resolve()});assert.equal(period.requestedDays,3);assert.equal(period.availableDays,3);assert.equal(period.score,undefined);assert.equal(period.probability,undefined);assert.equal(JSON.stringify([c,i]),before);
 const p=professionalPeriods(c,'2027-03-02'),s=synthesizeZiweiTopic(buildTopicReading(c,'move',p,{date:'2027-03-02',timeIndex:0}),analyzeZiweiLayers(c,'move',p,{date:'2027-03-02',timeIndex:0})),e=reviewZiweiEventEvidence({interpretation:i,synthesis:s,topicId:'move',date:'2027-03-02'}).events[0];assert.equal(e.outcomeStatus,'unresolved');assert.equal(e.argument.outcomeStatus,'unresolved');assert.ok(e.alternatives.includes('签证实际领取'));assert.match(e.argument.conclusion,/保留未决/);
});
