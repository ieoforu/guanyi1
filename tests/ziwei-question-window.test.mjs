import test from 'node:test';
import assert from 'node:assert/strict';
import {readZiweiQuestionWindow,compareZiweiQuestionWindow} from '../src/ziweiQuestionWindow.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {reviewZiweiQuestionContext} from '../src/ziweiQuestionContext.js';
import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';
const read=(q,c='')=>interpretZiweiQuestion({question:q,criterion:c,referenceDate:'2026-11-30'}),context=(q,c,date)=>reviewZiweiQuestionContext({result:read(q,c),topicId:'career',date});

test('年、月、日之后的开放期限不缩成原年原月或单日，明确从某时起保留开放终点',()=>{
 for(const q of ['明年以后','2027年后','2027年3月以后','2027年3月1日以后']){const w=readZiweiQuestionWindow(q,2026);assert.equal(w.unresolved,true);assert.ok(w.issues.length);}
 for(const [q,from]of [['2027年起','2027-01-01'],['2027年3月起','2027-03-01'],['2027年3月1日起','2027-03-01']]){const w=readZiweiQuestionWindow(q);assert.equal(w.unresolved,false);assert.deepEqual(w.windows.map(w=>[w.from,w.to]),[[from,null]]);}
 const c=context('2027年起能正式晋升吗？','2027年3月1日至2028年2月29日正式职级提高','2027-06-15');assert.equal(c.window.status,'inside');assert.deepEqual(c.window.intersections,[{from:'2027-03-01',to:'2028-02-29'}]);
});
test('同年三月问题不能用十一月盘面代替，完整年月提供月初入口',()=>{
 const c=context('2027年三月能晋升吗？','2027年3月收到正式晋升通知','2027-11-30');assert.equal(c.yearMatches,true);assert.equal(c.window.status,'outside');assert.match(c.caption,/不在所写/);assert.ok(c.targets.some(t=>t.date==='2027-03-01'&&t.kind==='month'));assert.equal(context('2027年三月能晋升吗？','','2027-03-31').window.status,'inside');
});
test('跨年月份范围保留实际起止，不把两个月乘到所有年份',()=>{
 const w=readZiweiQuestionWindow('2027年12月至2028年2月能晋升吗？');assert.deepEqual(w.windows.map(w=>[w.from,w.to]),[['2027-12-01','2028-02-29']]);assert.equal(w.unresolved,false);const c=context('2027年12月至2028年2月能晋升吗？','','2028-01-15');assert.equal(c.window.status,'inside');assert.ok(c.targets.some(t=>t.kind==='month'&&t.date==='2028-02-01'));
});
test('两份文字同年但月份冲突暂停跳转，年度和月度标准相交时保留窄范围',()=>{
 const bad=read('2027年3月能晋升吗？','2027年4月收到正式晋升通知');assert.ok(bad.time.issues.some(s=>s.includes('没有交集')));assert.ok(reviewZiweiQuestionContext({result:bad,date:'2027-03-01'}).targets.every(t=>t.disabled));assert.equal(context('2027年能晋升吗？','2027年3月收到正式晋升通知','2027-04-01').window.status,'outside');
});
test('完整日期范围及闰日验证，倒置与坏日期不借年份退化成可读',()=>{
 const w=readZiweiQuestionWindow('2028-02-28至2028-03-01');assert.deepEqual(w.windows.map(x=>[x.from,x.to]),[['2028-02-28','2028-03-01']]);assert.equal(w.unresolved,false);for(const s of ['2027-02-29至2027-03-01','2028年3月至2月','2028年13月'])assert.equal(readZiweiQuestionWindow(s).unresolved,true);
});
test('明确截至与日前边界分开，未给起点不虚造当年元旦',()=>{
 const w=readZiweiQuestionWindow('截至2027年3月1日能晋升吗？');assert.equal(w.windows[0].from,null);assert.equal(context('截至2027年3月1日能晋升吗？','','2027-03-01').window.status,'inside');assert.equal(context('2027年3月1日前能晋升吗？','','2027-03-01').window.status,'boundary');assert.equal(context('2027年3月1日前能晋升吗？','','2027-03-02').window.status,'outside');assert.equal(context('截至2027年3月能晋升吗？','','2027-03-31').window.status,'inside');
});
test('相对年固定参考日，散列多年月不组成不存在的月份配对',()=>{
 const w=readZiweiQuestionWindow('明年三月',2026);assert.equal(w.windows[0].from,'2027-03-01');const separate=readZiweiQuestionWindow('2027年3月或者2028年4月');assert.deepEqual(separate.windows.map(w=>w.from),['2027-03-01','2028-04-01']);assert.equal(context('2027年3月或2028年4月能晋升吗？','','2027-04-01').window.status,'outside');
});
test('缺年份月份、未核农历和模糊月段不冒充已对应具体期限',()=>{
 for(const q of ['2027年3月或5月能晋升吗？','农历2027年3月能晋升吗？','2027年3月底能晋升吗？','2027年下半年能晋升吗？']){const r=read(q);assert.ok(r.time.issues.length);assert.equal(reviewZiweiQuestionContext({result:r,date:'2027-03-01'}).blocked,true);}assert.equal(read('三月能晋升吗？').time.state,'missing');
});
test('来源按各自区间并集、两份来源交集核对，不改动原始解释',()=>{
 const r=read('2027年3月或2028年4月能晋升吗？','2028年收到正式晋升通知'),before=JSON.stringify(r);assert.equal(compareZiweiQuestionWindow(r.time.sources,'2027-03-10').status,'outside');assert.equal(compareZiweiQuestionWindow(r.time.sources,'2028-04-10').status,'inside');assert.equal(JSON.stringify(r),before);
});
test('事件依据保留同年错月及日前边界提示，期限对应也不升级成事件已决',()=>{
 const synthesis={status:'ready',findings:[],evidence:[]},run=(q,c,date)=>reviewZiweiEventEvidence({interpretation:read(q,c),synthesis,topicId:'career',date}).events[0];
 const outside=run('2027年3月能正式晋升吗？','2027年3月收到正式晋升通知','2027-11-30');assert.ok(outside.blockers.some(s=>s.includes('不在所写的具体时间范围')));
 const boundary=run('2027年3月1日前能正式晋升吗？','收到正式晋升通知','2027-03-01');assert.ok(boundary.blockers.some(s=>s.includes('是否包含当日')));
 const inside=run('2027年3月能正式晋升吗？','2027年3月收到正式晋升通知','2027-03-01');assert.ok(!inside.blockers.some(s=>s.includes('不在所写的具体时间范围')));assert.equal(inside.outcomeStatus,'unresolved');
});
