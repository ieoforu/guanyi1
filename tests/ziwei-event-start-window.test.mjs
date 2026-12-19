import test from 'node:test';import assert from 'node:assert/strict';
import {readZiweiQuestionWindow,compareZiweiQuestionWindow} from '../src/ziweiQuestionWindow.js';import {readZiweiQuestionTime} from '../src/ziweiQuestionTime.js';import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';import {reviewZiweiQuestionContext} from '../src/ziweiQuestionContext.js';import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';import {buildProfessionalChart} from '../src/ziweiProfessionalChart.js';import {ziweiQuestionPeriodTargets} from '../src/ziweiQuestionPeriodReading.js';
const pairs=w=>w.windows.map(r=>[r.from,r.to]),read=(q,c)=>interpretZiweiQuestion({question:q,criterion:c,task:'event',referenceDate:'2026-12-19'});
test('年月日后开始接事件动作时按所写日期范围核对，不变成无限观察期',()=>{
 for(const action of ['营业','共同经营','实际家庭照护','实际入职','工作','学习','装修','实际搬家','正式照料父母']){const r=readZiweiQuestionWindow('2027年3月开始'+action);assert.deepEqual(pairs(r),[['2027-03-01','2027-03-31']],action);assert.equal(r.unresolved,false);assert.match(r.windows[0].dateWordingNote,/开始/);}
 assert.deepEqual(pairs(readZiweiQuestionWindow('2027年3月15日开始实际入职')),[['2027-03-15','2027-03-15']]);assert.deepEqual(pairs(readZiweiQuestionWindow('2027年开始共同经营')),[['2027-01-01','2027-12-31']]);assert.deepEqual(pairs(readZiweiQuestionWindow('从2027年3月开始营业')),[['2027-03-01','2027-03-31']]);
});
test('完整及缩写日期段、月段和年段后接事件开始动作均保留原闭合范围',()=>{
 for(const [text,expected]of [['2027年3月1日至2027年3月31日开始营业',['2027-03-01','2027-03-31']],['2027年3月1日至31日开始营业',['2027-03-01','2027-03-31']],['2027年3月至5月开始共同经营',['2027-03-01','2027-05-31']],['2027年至2028年开始实际家庭照护',['2027-01-01','2028-12-31']]]){const r=readZiweiQuestionWindow(text);assert.deepEqual(pairs(r),[expected],text);assert.equal(r.unresolved,false);assert.match(r.windows[0].dateWordingNote,/开始/);}
});
test('起、及以后、裸开始和观察范围仍开放，不被动作分支缩成年月日',()=>{
 for(const [prefix,from]of [['2027年','2027-01-01'],['2027年3月','2027-03-01'],['2027年3月15日','2027-03-15']])for(const tail of ['起开始营业','及以后','开始','开始观察','开始跟踪能否晋升']){const r=readZiweiQuestionWindow(prefix+tail);assert.deepEqual(pairs(r),[[from,null]],prefix+tail);assert.equal(r.unresolved,false);assert.equal(r.windows[0].dateWordingNote,undefined);}
});
test('开始前后和不明确句式保留待核，范围末端的开放操作在日月年段都不被忽略',()=>{
 for(const tail of ['开始之前','开始后','开始是否营业','开始营业以后']){const r=readZiweiQuestionWindow('2027年3月'+tail);assert.equal(r.unresolved,true,tail);assert.deepEqual(r.windows,[]);}
 for(const range of ['2027年3月1日至2027年3月31日','2027年3月至5月','2027年至2028年'])for(const tail of ['起观察','开始观察']){const r=readZiweiQuestionWindow(range+tail);assert.equal(r.unresolved,true,range+tail);assert.deepEqual(r.windows,[]);}
 assert.equal(readZiweiQuestionWindow('2027年3月1日至2027年3月31日前').windows[0].uncertainBoundary,'2027-03-31');
});
test('相对月在参考日换算后仍是事件开始月，日期非法及缺年不因动作文字补齐',()=>{
 const r=readZiweiQuestionTime('下个月开始营业','','2026-12-19');assert.deepEqual(pairs(r.sources[0].window),[['2027-01-01','2027-01-31']]);assert.equal(compareZiweiQuestionWindow(r.sources,'2027-02-01').status,'outside');
 for(const text of ['2027年2月29日开始入职','2027年13月开始营业','3月开始营业'])assert.equal(readZiweiQuestionWindow(text).unresolved,true,text);
});
test('动作词中的起不当作范围操作，水平空白不改变开始及前后边界；截止与起点冲突保留待核',()=>{
 for(const action of ['起诉','起草协议','起航','起飞'])assert.deepEqual(pairs(readZiweiQuestionWindow('2027年3月'+action)),[['2027-03-01','2027-03-31']]);
 assert.equal(readZiweiQuestionWindow('2027年3月起诉之后').unresolved,true);assert.deepEqual(pairs(readZiweiQuestionWindow('2027年3月 开始营业')),[['2027-03-01','2027-03-31']]);
 for(const text of ['2027年3月 前','2027年 后','截至2027年3月15日起观察','截止2027年3月起观察','不晚于2027年起观察'])assert.equal(readZiweiQuestionWindow(text).unresolved,true,text);
 for(const [text,to]of [['截至2027年3月15日开始营业','2027-03-15'],['截至2027年3月开始营业','2027-03-31'],['截至2027年开始营业','2027-12-31']]){const r=readZiweiQuestionWindow(text);assert.deepEqual(pairs(r),[[null,to]]);assert.equal(r.unresolved,false);}
 assert.deepEqual(pairs(readZiweiQuestionWindow('截至        2027年3月开始营业')),[[null,'2027-03-31']]);assert.deepEqual(pairs(readZiweiQuestionWindow('截止到 2027年3月15日开始营业')),[[null,'2027-03-15']]);
});
test('阶段标准的开始动作不能把本来冲突的月份放宽，明确相符后才恢复自身期限入口',()=>{
 const q='2027年3月能确认家庭照护分工，2027年5月能开始实际家庭照护吗？',c='2027年5月确认家庭照护分工，2027年3月开始实际家庭照护',r=read(q,c),ctx=reviewZiweiQuestionContext({result:r,topicId:'family',date:'2027-05-15'});assert.equal(ctx.productStageContexts.length,2);assert.ok(ctx.productStageContexts.every(s=>s.context.window.status==='conflict'));assert.ok(ctx.productStageContexts.every(s=>s.status==='held'));assert.ok(ctx.productStageContexts.every(s=>s.context.targets.every(t=>t.disabled)));
 const good=read(q,'2027年3月确认家庭照护分工，2027年5月开始实际家庭照护'),own=reviewZiweiQuestionContext({result:good,topicId:'family',date:'2027-05-15'});assert.ok(own.productStageContexts.every(s=>s.status==='bound'));assert.equal(own.productStageContexts[1].context.window.status,'inside');
 const packet=buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'}),targets=ziweiQuestionPeriodTargets(packet.candidates[0],good,'family','2027-05-15');assert.ok(targets.every(t=>t.status==='ready'));assert.deepEqual(targets[1].ranges.map(({from,to})=>[from,to]),[['2027-05-01','2027-05-31']]);
 const evidence=reviewZiweiEventEvidence({interpretation:good,synthesis:{status:'ready',findings:[],evidence:[]},topicId:'family',date:'2027-06-15'}).events[0];assert.ok(evidence.stageContexts[1].blockers.some(s=>s.includes('不在本阶段')));assert.equal(evidence.stageContexts[1].outcomeStatus,'unresolved');
});
