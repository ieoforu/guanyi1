import test from 'node:test';
import assert from 'node:assert/strict';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
test('中文月份、跨年范围和单独月份不丢失',()=>{
 const r=interpretZiweiQuestion({question:'2027至2029年十一月能晋升吗？'});
 assert.deepEqual(r.years,[2027,2029]);assert.deepEqual(r.requestedMonths,[11]);
 const month=interpretZiweiQuestion({question:'十二月会加薪吗？'});
 assert.deepEqual(month.requestedMonths,[12]);assert.match(month.timeframe,/12月/);
 assert.equal(interpretZiweiQuestion({question:'2027年13月'}).requestedMonths.length,0);
});
test('同一问题的晋升与加薪分别处理，明年随明确参考日期解释',()=>{
 const r=interpretZiweiQuestion({question:'明年几月能晋升和加薪？',referenceDate:'2026-11-27',task:'event'});
 assert.deepEqual(r.events.map(e=>e.id),['promotion','raise']);assert.deepEqual(r.years,[2027]);assert.equal(r.asksExact,true);assert.ok(r.missing.length);assert.match(r.answer,/不能直接锁定/);
});
test('不同事件不因同属事业而合并，第三人事件不误认作读取动机',()=>{
 const r=interpretZiweiQuestion({question:'她会在2027年10月收到offer并入职吗？',task:'event'});
 assert.equal(r.isMind,false);assert.deepEqual(r.events.map(e=>e.id),['offer','onboard']);assert.deepEqual(r.requestedMonths,[10]);assert.deepEqual(r.years,[2027]);
});
test('他人动机与现实决定分流，用户填写的现实信息不转成盘面依据',()=>{
 assert.equal(interpretZiweiQuestion({question:'对方到底是不是认真喜欢我？'}).taskLabel,'他人动机');
 assert.equal(interpretZiweiQuestion({question:'主管是不是故意针对我？'}).isMind,true);
 const r=interpretZiweiQuestion({question:'要不要离职？',task:'decision',realContext:'A需要搬家，B可以远程'});
 assert.equal(r.taskLabel,'现实选择');assert.equal(r.realContext,'A需要搬家，B可以远程');assert.match(r.answer,/传统盘面分别查看/);
});
test('空问题与排盘复查有明确结果，不虚构未填写的事件标准',()=>{
 const empty=interpretZiweiQuestion({topicName:'事业'});assert.equal(empty.events.length,0);assert.equal(empty.criterion,'');assert.match(empty.answer,/当前查看/);
 const r=interpretZiweiQuestion({question:'为什么两个盘不一样？',task:'review'});assert.equal(r.taskLabel,'排盘复查');assert.match(r.answer,/原始钟表记录/);
});
