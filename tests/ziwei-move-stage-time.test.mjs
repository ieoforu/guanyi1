import test from 'node:test';import assert from 'node:assert/strict';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';import {reviewZiweiQuestionContext} from '../src/ziweiQuestionContext.js';import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';import {buildZiweiArgumentGaps} from '../src/ziweiArgumentGaps.js';
import {buildProfessionalChart} from '../src/ziweiProfessionalChart.js';import {ziweiQuestionPeriodTargets,buildZiweiQuestionPeriodReading} from '../src/ziweiQuestionPeriodReading.js';
import {buildZiweiQuestionPeriodComparison} from '../src/ziweiQuestionPeriodComparison.js';import {ziweiQuestionPeriodComparisonTargets} from '../src/ziweiQuestionPeriodComparisonTargets.js';
const question='2027年3月签证能获批，2027年4月能实际出发吗？',criterion='2027年3月签证获批，2027年4月实际出发',read=(q=question,c=criterion,extra={})=>interpretZiweiQuestion({question:q,criterion:c,task:'event',referenceDate:'2026-12-17',...extra}),context=(r,date='2027-03-15')=>reviewZiweiQuestionContext({result:r,topicId:'move',date}),stage=(c,key)=>c.moveStageContexts.find(s=>s.key===key),synthesis={status:'ready',findings:[],evidence:[]};
const candidate=()=>buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'}).candidates[0];

test('签证获批与实际出发各自绑定月份，只使用本阶段的盘面浏览入口',()=>{
 const r=read(),before=JSON.stringify(r),c=context(r),visa=stage(c,'visa-approval'),departure=stage(c,'departure');assert.equal(r.moveStageTimes.length,2);assert.deepEqual(r.studyStageTimes,[]);assert.equal(visa.context.window.status,'inside');assert.equal(departure.context.window.status,'outside');assert.equal(visa.parentEventId,'move');assert.ok(visa.context.targets.some(t=>t.date==='2027-03-01'&&!t.disabled));assert.ok(!visa.context.targets.some(t=>t.date==='2027-04-01'));assert.ok(departure.context.targets.some(t=>t.date==='2027-04-01'&&!t.disabled));assert.ok(departure.context.targets.filter(t=>t.date<'2027-04-01').every(t=>t.disabled));assert.ok(c.targets.every(t=>t.disabled));assert.match(c.caption,/迁移多阶段/);assert.equal(JSON.stringify(r),before);
});

test('月份并集相同但迁移阶段日期交换仍逐项冲突，不能继续按总范围阅读',()=>{
 const r=read(question,'2027年4月签证获批，2027年3月实际出发'),c=context(r);assert.deepEqual(r.time.issues,[]);assert.equal(r.definitionReview.status,'corresponding');assert.ok(c.moveStageContexts.every(s=>s.status==='held'&&s.context.window.status==='conflict'&&s.context.targets.every(t=>t.disabled)));assert.equal(c.blocked,true);assert.match(r.answer,/迁移各阶段/);assert.ok(r.missing.some(s=>s.includes('签证获批')&&s.includes('没有交集')));assert.ok(r.missing.some(s=>s.includes('实际出发')&&s.includes('没有交集')));
});

test('缺实际出发标准只暂停出发阶段，已明确签证获批保留自己的期限',()=>{
 const r=read(question,'2027年3月签证获批'),c=context(r);assert.equal(stage(c,'visa-approval').status,'bound');assert.equal(stage(c,'visa-approval').context.blocked,false);assert.equal(stage(c,'departure').status,'held');assert.match(stage(c,'departure').definition.reason,/正向发生标准/);assert.ok(stage(c,'departure').context.targets.every(t=>t.disabled));
 const targets=ziweiQuestionPeriodTargets(candidate(),r,'move','2027-03-15');assert.equal(targets.find(t=>t.id==='move:visa-approval').status,'ready');assert.equal(targets.find(t=>t.id==='move:departure').status,'held');assert.ok(!targets.some(t=>t.id==='move'));
});

test('未写年份或期限的后阶段不借前阶段日期，只有明说的共同期限可共享',()=>{
 for(const q of ['2027年3月签证能获批，4月能实际出发吗？','2027年3月签证能获批，能实际出发吗？']){const c=context(read(q,'签证获批，实际出发'));assert.equal(stage(c,'visa-approval').status,'bound');assert.equal(stage(c,'departure').status,'held');assert.ok(stage(c,'departure').context.targets.every(t=>t.disabled));}
 for(const q of ['共同期限：2027年3月至2027年4月，签证获批和实际出发能完成吗？','2027年签证获批和实际出发能完成吗？'])assert.ok(read(q,'签证获批，实际出发').moveStageTimes.every(s=>s.status==='bound'));
 const unclear=read('2027年3月签证获批与2027年4月实际出发能完成吗？');assert.ok(unclear.moveStageTimes.every(s=>s.status==='held'&&s.reasons.some(r=>r.includes('一一对应'))));
});

test('已知递交背景、不问内容和标准排除日期不混进本次正向阶段期限',()=>{
 const r=read('2026年已经递交签证申请，不问2028年实际定居，'+question,criterion+'；2029年实际定居不算');assert.equal(r.knownEvents[0].eventId,'move');assert.deepEqual(r.moveStageTimes.map(s=>s.key),['visa-approval','departure']);assert.ok(r.moveStageTimes.every(s=>s.time.years.every(y=>y===2027)&&!s.questionClauses.some(c=>c.includes('2026')||c.includes('2028'))&&!s.criterionClauses.some(c=>c.includes('2029'))));assert.deepEqual(r.years,[2027]);
});

test('同题学业阶段、迁移阶段与工资分别保留父事件、主题、期限和待核状态',()=>{
 const q='2027年3月初试能通过，2027年6月能正式录取，2027年7月签证能获批，2027年8月能实际出发，2027年9月工资能足额到账吗？',c='2027年3月初试通过，2027年6月正式录取，2027年7月签证获批，2027年8月实际出发，2027年9月工资部分到账',r=read(q,c),ctx=context(r,'2027-07-15');
 assert.equal(r.studyStageTimes.length,2);assert.equal(r.moveStageTimes.length,2);assert.equal(ctx.stageContexts.length,4);assert.equal(ctx.eventContexts.find(e=>e.id==='exam').context.moveStageContexts.length,0);assert.equal(ctx.eventContexts.find(e=>e.id==='move').context.studyStageContexts.length,0);assert.equal(ctx.eventContexts.find(e=>e.id==='salary-payment').context.stageContexts.length,0);assert.ok(ctx.moveStageContexts.every(s=>s.status==='bound'&&!s.context.blocked&&!s.context.suggestedTopics.length));assert.equal(stage(ctx,'visa-approval').context.window.status,'inside');assert.equal(stage(ctx,'departure').context.window.status,'outside');assert.equal(ctx.eventContexts.find(e=>e.id==='salary-payment').context.blocked,true);
 assert.deepEqual(ziweiQuestionPeriodTargets(candidate(),r,'move','2027-07-15').map(t=>t.id),['move:visa-approval','move:departure']);
 const unclear=read('2027年正式录取与签证获批并实际出发能完成吗？','2027年正式录取和签证获批并实际出发');assert.ok(unclear.moveStageTimes.every(s=>s.status==='held'&&s.reasons.some(r=>r.includes('其他类别事件'))));
});

test('每阶段的事件依据与论证缺口按当前日分别说明，仍保留事件和来源未决',()=>{
 const r=read(),e=reviewZiweiEventEvidence({interpretation:r,synthesis,topicId:'move',date:'2027-03-15'}).events[0],visa=e.moveStageContexts.find(s=>s.id==='move:visa-approval'),departure=e.moveStageContexts.find(s=>s.id==='move:departure');assert.deepEqual(e.studyStageContexts,[]);assert.equal(e.stageContexts.length,2);assert.ok(!visa.blockers.some(s=>s.includes('不在本阶段')));assert.ok(departure.blockers.some(s=>s.includes('不在本阶段')));assert.ok(e.moveStageContexts.every(s=>s.outcomeStatus==='unresolved'));assert.equal(e.outcomeStatus,'unresolved');
 const gaps=buildZiweiArgumentGaps({event:e,steps:[]});assert.ok(gaps.groups.find(g=>g.id==='context').rows.some(r=>r.stageId==='move:departure'));
 const boundary=context(read('2027年3月31日前签证能获批，2027年4月1日能实际出发吗？','2027年3月31日前签证获批，2027年4月1日实际出发'),'2027-03-31');assert.equal(stage(boundary,'visa-approval').context.window.status,'boundary');assert.ok(stage(boundary,'visa-approval').context.targets.every(t=>t.disabled));
});

test('软件逐日阅读只计算所选迁移阶段范围，修正月份后不借前后阶段补算',async()=>{
 const c=candidate(),q='2027年3月1日至2027年3月3日签证能获批，2027年4月1日至2027年4月2日能实际出发吗？',criterion='2027年3月1日至2027年3月3日签证获批，2027年4月1日至2027年4月2日实际出发',r=read(q,criterion),before=JSON.stringify([c,r]);
 const visa=await buildZiweiQuestionPeriodReading(c,r,'move','move:visa-approval',2027,0,'2027-03-02',{yieldControl:()=>Promise.resolve()}),departure=await buildZiweiQuestionPeriodReading(c,r,'move','move:departure',2027,0,'2027-03-02',{yieldControl:()=>Promise.resolve()});assert.equal(visa.requestedDays,3);assert.equal(departure.requestedDays,2);assert.equal(visa.segments[0].start,'2027-03-01');assert.equal(visa.segments.at(-1).end,'2027-03-03');assert.equal(departure.segments[0].start,'2027-04-01');assert.equal(departure.segments.at(-1).end,'2027-04-02');assert.equal(departure.score,undefined);assert.equal(departure.probability,undefined);assert.match(departure.boundary,/不作为事件结果/);assert.equal(JSON.stringify([c,r]),before);
 const swapped=read(question,'2027年4月签证获批，2027年3月实际出发');await assert.rejects(buildZiweiQuestionPeriodReading(c,swapped,'move','move:departure',2027,0,'2027-03-02'),/没有交集/);
});

test('单阶段与选择、动机、复查任务不被接管为迁移多阶段，不建立档案或分数',()=>{
 assert.deepEqual(read('2027年签证能获批吗？','2027年签证获批').moveStageTimes,[]);for(const task of ['decision','review','explanation-review'])assert.deepEqual(read(question,criterion,{task}).moveStageTimes,[]);const mind=read('对方故意拖延签证获批和实际出发吗？',criterion);assert.deepEqual(mind.moveStageTimes,[]);const r=read();assert.equal(r.score,undefined);assert.equal(r.archive,undefined);assert.equal(r.predictedDate,undefined);
});

test('晚子两候选的期限比较只比较所选迁移阶段，缺项阶段不能借另一阶段启动',async()=>{
 const p=buildProfessionalChart({date:'1990-06-15',time:'23:30',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'compare'}),q='2027年3月1日至2027年3月3日签证能获批，2027年4月1日至2027年4月2日能实际出发吗？',r=read(q,'2027年3月1日至2027年3月3日签证获批，2027年4月1日至2027年4月2日实际出发'),before=JSON.stringify([p,r]);assert.equal(p.candidates.length,2);
 const targets=ziweiQuestionPeriodComparisonTargets(p,r,'move','2027-03-02');assert.deepEqual(targets.map(t=>t.id),['move:visa-approval','move:departure']);assert.deepEqual(targets.find(t=>t.id==='move:departure').ranges,[{from:'2027-04-01',to:'2027-04-02'}]);
 const compared=await buildZiweiQuestionPeriodComparison(p,r,'move','move:departure',2027,0,'2027-03-02',{yieldControl:()=>Promise.resolve()});assert.equal(compared.status,'ready');assert.equal(compared.targetId,'move:departure');assert.equal(compared.candidates.length,2);assert.ok(compared.segments.every(s=>s.start>='2027-04-01'&&s.end<='2027-04-02'));assert.equal(compared.score,undefined);assert.equal(JSON.stringify([p,r]),before);
 const held=ziweiQuestionPeriodComparisonTargets(p,read(q,'2027年3月1日至2027年3月3日签证获批'),'move','2027-03-02');assert.equal(held.find(t=>t.id==='move:visa-approval').status,'ready');assert.equal(held.find(t=>t.id==='move:departure').status,'held');
});

test('缺失或非文字的阶段标识继续保留待核，说明文案不能使候选比较崩溃',async()=>{
 const p=buildProfessionalChart({date:'1990-06-15',time:'23:30',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'compare'}),r=read(),before=JSON.stringify([p,r]);
 for(const id of [undefined,null,3,'unknown-stage']){const result=await buildZiweiQuestionPeriodComparison(p,r,'move',id,2027,0,'2027-03-01',{yieldControl:()=>Promise.resolve()});assert.equal(result.status,'held');assert.deepEqual(result.segments,[]);assert.ok(result.candidates.every(c=>c.reason.includes('期限与标准已对应')));}
 assert.equal(JSON.stringify([p,r]),before);
});
