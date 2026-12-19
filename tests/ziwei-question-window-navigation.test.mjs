import test from 'node:test';
import assert from 'node:assert/strict';
import {readZiweiQuestionWindow,compareZiweiQuestionWindow} from '../src/ziweiQuestionWindow.js';
import {buildZiweiQuestionWindowNavigation} from '../src/ziweiQuestionWindowNavigation.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {reviewZiweiQuestionContext} from '../src/ziweiQuestionContext.js';
const context=(texts,date)=>compareZiweiQuestionWindow(texts.map((text,i)=>({id:String(i),label:'文字'+i,window:readZiweiQuestionWindow(text)})),date);
const nav=(texts,date,birthDate='',blocked=false)=>buildZiweiQuestionWindowNavigation({window:context(texts,date),date,birthDate,blocked});
const action=(r,id)=>r.actions.find(a=>a.id===id);
test('逐日及同日跨月只按问题和标准交集浏览，不把整段当作已核',()=>{
 const texts=['2027年3月至2027年5月','2027年4月至2027年6月'],date='2027-04-30',window=context(texts,date),before=JSON.stringify(window),r=buildZiweiQuestionWindowNavigation({window,date});
 assert.equal(r.status,'ready');assert.deepEqual(r.ranges.map(({from,to})=>[from,to]),[['2027-04-01','2027-05-31']]);
 assert.equal(action(r,'previous-day').date,'2027-04-29');assert.equal(action(r,'next-day').date,'2027-05-01');assert.equal(action(r,'previous-month').disabled,true);assert.equal(action(r,'next-month').date,'2027-05-30');assert.equal(action(r,'next-month').disabled,false);assert.equal(JSON.stringify(window),before);assert.match(r.boundary,/没有记录已浏览日期/);
});
test('同日跨月按实际月末收束，闰年、跨年与范围端点各自限制',()=>{
 for(const [year,expected] of [[2028,'2028-02-29'],[2027,'2027-02-28']]){const r=nav([`${year}年`],`${year}-03-31`);assert.equal(action(r,'previous-month').date,expected);assert.equal(action(r,'previous-month').clamped,true);assert.equal(action(r,'next-month').date,`${year}-04-30`);assert.equal(action(r,'next-month').clamped,true);}
 const r=nav(['2027年至2028年'],'2027-12-31');assert.equal(action(r,'next-day').date,'2028-01-01');assert.equal(action(r,'next-month').date,'2028-01-31');
 const end=nav(['2027年3月'],'2027-03-31');assert.equal(action(end,'next-day').disabled,true);assert.equal(action(end,'end-0').disabled,true);assert.equal(action(end,'previous-day').disabled,false);
});
test('不连续的明确备选区间保留空档，方向入口只到相邻范围边缘',()=>{
 const r=nav(['2027年3月或2027年5月'],'2027-04-15');assert.equal(r.ranges.length,2);assert.equal(action(r,'previous-day').date,'2027-03-31');assert.equal(action(r,'next-day').date,'2027-05-01');assert.equal(action(r,'start-1').date,'2027-05-01');
 const adjacent=nav(['2027年3月或2027年4月'],'2027-03-31');assert.equal(adjacent.ranges.length,1);assert.equal(action(adjacent,'next-day').date,'2027-04-01');
});
test('未给期限起点只限可排盘入口，含不含边界待核时不擅自开放',()=>{
 const r=nav(['2027年6月30日前'],'2027-06-29','1990-06-15');assert.equal(r.ranges[0].from,'1990-06-15');assert.equal(r.ranges[0].limitedStart,true);assert.equal(action(r,'next-day').date,'2027-06-30');assert.equal(action(r,'next-day').disabled,true);assert.match(action(r,'next-day').reason,/边界日/);assert.equal(action(r,'end-0').disabled,true);
 const explicit=nav(['截至2027年6月30日'],'2027-06-29');assert.equal(action(explicit,'next-day').disabled,false);assert.equal(explicit.ranges[0].from,'1950-01-01');
 const young=nav(['2027年3月'],'2027-03-20','2027-03-15');assert.equal(action(young,'start-0').date,'2027-03-15');assert.equal(action(young,'start-0').limit,true);
 const ceiling=nav(['2099年至2100年'],'2099-12-31');assert.equal(ceiling.ranges[0].to,'2099-12-31');assert.equal(ceiling.ranges[0].limitedEnd,true);assert.equal(action(ceiling,'next-day').disabled,true);
});
test('期限冲突、发生标准不符、缺原文及非法日期不借缓存交集开放',()=>{
 for(const r of [nav(['2027年3月','2027年4月'],'2027-03-15'),nav(['2027年3月'],'2027-03-15','',true),nav(['2027年3月'],'2027-02-30'),nav(['2027年3月'],'2027-03-01','坏日期'),nav(['2027年3月'],'2027-03-01','2028-01-01'),nav(['2027年第一季度'],'2027-03-01')]){assert.equal(r.status,'held');assert.deepEqual(r.actions,[]);}
 const w=context(['2027年3月'],'2027-03-01');assert.equal(buildZiweiQuestionWindowNavigation({window:{...w,sources:[]},date:'2027-03-01'}).status,'held');
 const changed=buildZiweiQuestionWindowNavigation({window:{...w,intersections:[{from:'2027-04-01',to:'2027-04-30'}]},date:'2027-04-15'});assert.equal(changed.actions.every(a=>a.disabled),true);
});
test('复合问题逐项计算浏览交集，改另一事件标准不借其月份解锁本项',()=>{
 const question='2027年3月至2027年4月能晋升吗；2027年5月能买房签约吗',criterion='2027年3月至2027年4月收到正式晋升书面通知；2027年5月房屋签约完成';
 const build=criterion=>reviewZiweiQuestionContext({result:interpretZiweiQuestion({question,criterion,task:'event',referenceDate:'2026-11-30'}),topicId:'career',date:'2027-04-30',birthDate:'1990-06-15'}),r=build(criterion),promotion=r.eventContexts.find(x=>x.id==='promotion'),home=r.eventContexts.find(x=>x.id==='home');
 assert.equal(promotion.context.navigation.status,'ready');assert.equal(action(promotion.context.navigation,'next-day').disabled,true);assert.equal(home.context.navigation.status,'ready');assert.equal(action(home.context.navigation,'next-day').date,'2027-05-01');
 const conflict=build('2027年5月收到正式晋升书面通知；2027年5月房屋签约完成');assert.equal(conflict.eventContexts.find(x=>x.id==='promotion').context.navigation.status,'held');assert.equal(conflict.eventContexts.find(x=>x.id==='home').context.navigation.status,'ready');
});
test('房屋签约的明确文字接入期限绑定，其他合同不自动成为购房事件',()=>{
 const read=question=>interpretZiweiQuestion({question,task:'event',referenceDate:'2026-11-30'});
 for(const text of ['2027年房屋签约','2027年房产买卖签约','2027年不动产签约','2027年房屋买卖合同签订'])assert.ok(read(text).requestedEvents.some(e=>e.id==='home'));
 for(const text of ['2027年劳动合同签约','2027年客户项目合同签约','2027年知识产权合同签约'])assert.ok(!read(text).requestedEvents.some(e=>e.id==='home'));
 const r=reviewZiweiQuestionContext({result:interpretZiweiQuestion({question:'2028年能晋升吗',criterion:'2028年正式晋升通知',task:'event'}),date:'2028-03-31',birthDate:'1990-06-15'});assert.equal(r.eventContexts.length,0);assert.equal(action(r.navigation,'previous-month').date,'2028-02-29');
});
