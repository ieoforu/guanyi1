import test from 'node:test';import assert from 'node:assert/strict';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';import {reviewZiweiQuestionContext} from '../src/ziweiQuestionContext.js';import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';import {buildZiweiArgumentGaps} from '../src/ziweiArgumentGaps.js';
import {buildProfessionalChart} from '../src/ziweiProfessionalChart.js';import {ziweiQuestionPeriodTargets} from '../src/ziweiQuestionPeriodReading.js';import {ziweiQuestionPeriodComparisonTargets} from '../src/ziweiQuestionPeriodComparisonTargets.js';
import {productStageCases as cases,phaseText} from './fixtures/ziwei-product-stage-cases.mjs';
const read=(s,q=phaseText(s.q),c=phaseText(s.c),extra={})=>interpretZiweiQuestion({question:q,criterion:c,task:'event',referenceDate:'2026-12-19',...extra}),context=(r,topicId,date='2027-03-15')=>reviewZiweiQuestionContext({result:r,topicId,date}),synthesis={status:'ready',findings:[],evidence:[]};
for(const spec of cases)test(spec.subject+'两阶段按原句、正向标准和月份分别核对，不以总月份并集代替',()=>{
 const r=read(spec),before=JSON.stringify(r),c=context(r,spec.topic),rows=c.productStageContexts.filter(s=>s.parentEventId===spec.id);assert.deepEqual(r.requestedEvents.map(e=>e.id),[spec.id]);assert.deepEqual(rows.map(s=>s.key),spec.keys);assert.ok(rows.every(s=>s.status==='bound'),JSON.stringify(rows.map(s=>s.reasons)));assert.equal(rows[0].context.window.status,'inside');assert.equal(rows[1].context.window.status,'outside');assert.ok(rows[0].context.targets.some(t=>t.date==='2027-03-01'&&!t.disabled));assert.ok(!rows[0].context.targets.some(t=>t.date==='2027-05-01'));assert.ok(rows[1].context.targets.some(t=>t.date==='2027-05-01'&&!t.disabled));assert.ok(rows[1].context.targets.filter(t=>t.date<'2027-05-01').every(t=>t.disabled));assert.ok(c.targets.every(t=>t.disabled));assert.equal(c.productStageGroups.length,1);assert.equal(c.productStageGroups[0].subject,spec.subject);assert.equal(JSON.stringify(r),before);
});
test('九类阶段的标准日期交换各自冲突，缺另一阶段标准只暂停缺项',()=>{
 for(const spec of cases){const swapped=context(read(spec,phaseText(spec.q),phaseText(spec.c,[5,3])),spec.topic);assert.ok(swapped.productStageContexts.every(s=>s.context.window.status==='conflict'),spec.id);assert.ok(swapped.productStageContexts.every(s=>s.context.targets.every(t=>t.disabled)),spec.id);
  const missing=context(read(spec,phaseText(spec.q),phaseText([spec.c[0]],[3])),spec.topic),own=missing.productStageContexts;assert.equal(own[0].status,'bound',spec.id);assert.equal(own[1].status,'held',spec.id);assert.equal(own[1].definition.status,'missing-definition',spec.id);assert.ok(own[0].context.targets.some(t=>!t.disabled));assert.ok(own[1].context.targets.every(t=>t.disabled));}
});
test('明确共同期限可分别引用，阶段无日期与被排除的标准都不借用其他阶段',()=>{
 for(const spec of cases){const q='共同期限：2027年3月至5月，'+spec.q.join('，'),c='共同期限：2027年3月至5月，'+spec.c.join('，'),shared=context(read(spec,q,c),spec.topic);assert.ok(shared.productStageContexts.every(s=>s.status==='bound'),spec.id);assert.ok(shared.productStageContexts.every(s=>s.context.window.status==='inside'));
  const missing=read(spec,'2027年3月'+spec.q[0]+'，'+spec.q[1],'2027年3月'+spec.c[0]+'，'+spec.c[1]);assert.equal(missing.productStageTimes[1].status,'held',spec.id);assert.equal(missing.productStageTimes[1].time.state,'missing');
  const excluded=read(spec,phaseText(spec.q),'2027年3月'+spec.c[0]+'，不包括2027年5月'+spec.c[1]);assert.equal(excluded.productStageTimes[1].definition.status,'missing-definition',spec.id);}
});
test('薪酬、家庭资助、合伙出资和退出款的足额与首笔仍逐阶段核对，承诺不替代实际到账',()=>{
 for(const spec of cases.filter(s=>['salary-payment','family-support','partnership','business-exit'].includes(s.id))){const partial=read(spec,phaseText(spec.q),phaseText([spec.c[0],spec.c[1].replace('全额','首笔')])),rows=partial.productStageTimes;assert.equal(rows[0].status,'bound',spec.id);assert.equal(rows[1].status,'held',spec.id);assert.equal(rows[1].definition.status,'result-mismatch',spec.id);assert.match(rows[1].definition.reason,/全部款项完成/);}
});
test('复合学业、房产、婚姻和薪酬严格按父事件隔离；叶子上下文不继承其他阶段',()=>{
 const q='2027年3月能进入复试，2027年5月能正式录取吗？2027年4月房贷能获批，2027年6月房贷能放款吗？2027年7月能订婚，2027年8月能婚姻登记吗？2027年9月能收到工资发放通知，2027年10月工资能全额实际到账吗？',c='2027年3月进入复试，2027年5月正式录取，2027年4月房贷审批通过，2027年6月房贷实际放款，2027年7月订婚，2027年8月婚姻登记，2027年9月收到工资发放通知，2027年10月工资全额实际到账',r=read(cases[0],q,c),before=JSON.stringify(r),ctx=context(r,'study');assert.equal(ctx.eventContexts.length,4);assert.equal(ctx.stageContexts.length,8);
 for(const event of ctx.eventContexts){assert.equal(event.context.stageContexts.length,2,event.id);assert.ok(event.context.stageContexts.every(s=>s.parentEventId===event.id),event.id);for(const phase of event.context.stageContexts){assert.equal(phase.context.stageContexts.length,0);assert.equal(phase.context.productStageGroups.length,0);}if(event.id==='exam')assert.ok(!event.context.caption.includes('房产'));if(event.id==='home')assert.ok(!event.context.caption.includes('学业'));}
 assert.equal(JSON.stringify(r),before);
 const legacy=structuredClone(r);for(const row of legacy.studyStageTimes)delete row.parentEventId;const legacyContext=context(legacy,'study');assert.ok(legacyContext.eventContexts.find(e=>e.id==='exam').context.stageContexts.every(s=>s.parentEventId==='exam'));
});
test('每类事件依据、缺口和期限选择保留独立阶段，跨主题只给对应入口且结果未决',()=>{
 const packet=buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'});
 for(const spec of cases){const r=read(spec),own=reviewZiweiEventEvidence({interpretation:r,synthesis,topicId:spec.topic,date:'2027-03-15'}).events.find(e=>e.id===spec.id);assert.equal(own.stageContexts.length,2);assert.equal(own.stageContexts[0].outcomeStatus,'unresolved');assert.ok(own.stageContexts[1].blockers.some(s=>s.includes('不在本阶段')));assert.ok(buildZiweiArgumentGaps({event:own}).groups.some(g=>g.rows.some(row=>row.stageId===spec.id+':'+spec.keys[1])));
  const wrong=reviewZiweiEventEvidence({interpretation:r,synthesis,topicId:'romance',date:'2027-03-15'}).events.find(e=>e.id===spec.id);assert.ok(wrong.stageContexts.every(s=>s.blockers.some(t=>t.includes('阶段，请先切到'))),spec.id);
  const targets=ziweiQuestionPeriodTargets(packet.candidates[0],r,spec.topic,'2027-03-15');assert.deepEqual(targets.map(t=>t.id),spec.keys.map(key=>spec.id+':'+key));assert.ok(targets.every(t=>t.status==='ready'));assert.deepEqual(targets.map(t=>t.ranges.map(({from,to})=>({from,to}))),[[{from:'2027-03-01',to:'2027-03-31'}],[{from:'2027-05-01',to:'2027-05-31'}]]);assert.deepEqual(ziweiQuestionPeriodComparisonTargets(packet,r,spec.topic,'2027-03-15').map(t=>t.id),targets.map(t=>t.id));}
});
test('单阶段、排盘或解释复查、现实选择不被接管；已完成和明确不问的婚姻阶段不回填',()=>{
 for(const spec of cases){assert.deepEqual(read(spec,'2027年5月'+spec.q[1],'2027年5月'+spec.c[1]).productStageTimes,[]);for(const task of ['review','explanation-review','decision'])assert.deepEqual(read(spec,phaseText(spec.q),phaseText(spec.c),{task}).productStageTimes,[]);}
 const marry=cases[0];for(const q of ['2026年已经订婚，2027年5月能婚姻登记吗？','这次不问2027年3月能订婚，只问2027年5月能婚姻登记吗？'])assert.deepEqual(read(marry,q,'2027年5月完成婚姻登记').productStageTimes,[]);
 const pastAbility=read(marry,'2025年能订婚，2027年5月能婚姻登记吗？','2025年订婚，2027年5月完成婚姻登记');assert.deepEqual(pastAbility.knownEvents,[]);assert.equal(pastAbility.productStageTimes.length,2);
});
