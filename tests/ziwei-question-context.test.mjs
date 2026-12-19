import test from 'node:test';
import assert from 'node:assert/strict';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {reviewZiweiQuestionContext} from '../src/ziweiQuestionContext.js';
const result=(question,criterion='')=>interpretZiweiQuestion({question,criterion,referenceDate:'2026-11-28'});

test('明年使用独立提问参考日期，浏览目标年不继续漂移；主题不符提供具体事件入口',()=>{
 const r=result('明年能晋升吗？'),before=JSON.stringify(r);
 const first=reviewZiweiQuestionContext({result:r,topicId:'home',date:'2026-11-28'});
 assert.equal(first.yearMatches,false);assert.deepEqual(first.suggestedTopics.map(t=>t.id),['career']);
 assert.equal(first.targets[0].date,'2027-11-28');
 const next=reviewZiweiQuestionContext({result:r,topicId:'career',date:first.targets[0].date});
 assert.equal(next.yearMatches,true);assert.deepEqual(next.targets.map(t=>t.date),['2027-11-28']);assert.equal(next.unmatched.length,0);
 assert.equal(JSON.stringify(r),before);
});

test('复合事件分到各自主题，加薪可在事业或财务阅读，不因一项匹配隐藏另一项',()=>{
 const r=result('2027年会晋升、加薪并买房吗？');
 const c=reviewZiweiQuestionContext({result:r,topicId:'career',date:'2027-01-01'});
 assert.deepEqual(c.unmatched.map(e=>e.id),['home']);assert.deepEqual(c.suggestedTopics.map(t=>t.id),['home']);
 const money=reviewZiweiQuestionContext({result:result('明年会加薪吗？'),topicId:'money',date:'2026-01-01'});
 assert.equal(money.unmatched.length,0);
});

test('连续年份范围的中间年保留；发生标准位于范围内不误报冲突',()=>{
 const r=result('2027至2029年能晋升吗？','2028年收到书面通知');
 assert.equal(r.time.state,'identified');assert.deepEqual(r.years,[2027,2028,2029]);
 const c=reviewZiweiQuestionContext({result:r,topicId:'career',date:'2028-06-15'});
 assert.equal(c.yearMatches,true);assert.deepEqual(c.targets.map(t=>t.date),['2027-06-15','2028-06-15','2029-06-15']);
 const range=reviewZiweiQuestionContext({result:result('2027年到2029年能晋升吗？'),date:'2028-01-01'});
 assert.equal(range.yearMatches,true);assert.equal(range.targets.length,3);
 assert.equal(reviewZiweiQuestionContext({result:result('1950到2099年'),date:'2026-01-01'}).wideRange,true);
});

test('冲突、倒置年份、无效日期或农历未核时暂停快捷切换',()=>{
 for(const r of [result('2027年晋升？','2028年收到通知'),result('2029至2027年晋升？'),result('2027-02-29能晋升吗？'),result('农历2027年二月能晋升吗？','农历2027年2月30日')]){
  const c=reviewZiweiQuestionContext({result:r,date:'2026-11-28'});assert.equal(c.blocked,true);assert.ok(c.targets.every(t=>t.disabled));
 }
});

test('明确日期与年度入口保留各自身份；闰日换年只截到当年月底',()=>{
 const c=reviewZiweiQuestionContext({result:result('2027年3月1日前会录用吗？'),date:'2028-02-29'});
 assert.deepEqual(c.targets.map(t=>[t.date,t.kind]),[['2027-03-01','date'],['2027-02-28','year']]);
 assert.match(c.targets[0].label,/核对/);
 const out=reviewZiweiQuestionContext({result:result('2100年3月1日'),date:'2026-11-28'});assert.ok(out.targets.every(t=>t.disabled&&t.reason.includes('范围')));
 const born=reviewZiweiQuestionContext({result:result('1990年1月1日'),date:'2026-11-28',birthDate:'1990-06-15'});
 assert.equal(born.targets[0].disabled,true);assert.equal(born.targets[1].disabled,false);
});

test('只给月份不默认补年；当前查询日期无效时不伪造年度代表日',()=>{
 assert.deepEqual(reviewZiweiQuestionContext({result:result('十一月能晋升吗？'),date:'2026-11-28'}).targets,[]);
 const invalid=reviewZiweiQuestionContext({result:result('2027年能晋升吗？'),date:'2026-02-30'});
 assert.equal(invalid.currentDate,null);assert.deepEqual(invalid.targets,[]);
});
