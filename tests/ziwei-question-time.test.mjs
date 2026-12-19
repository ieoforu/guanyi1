import test from 'node:test';
import assert from 'node:assert/strict';
import {readZiweiQuestionTime} from '../src/ziweiQuestionTime.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';

test('结果定义不替代期限；期限可来自发生标准，但只有时间仍缺结果定义',()=>{
 const result=interpretZiweiQuestion({question:'我能晋升吗？',task:'event',criterion:'以正式职级调整书面通知为准'});
 assert.equal(result.time.state,'missing');assert.ok(result.missing.some(s=>s.includes('观察期限')));
 const defined=interpretZiweiQuestion({question:'我能晋升吗？',task:'event',criterion:'2027年内收到正式职级调整书面通知'});
 assert.deepEqual(defined.years,[2027]);assert.equal(defined.time.sources[1].label,'发生标准');assert.ok(!defined.missing.some(s=>s.includes('观察期限')));
 const timeOnly=interpretZiweiQuestion({question:'我能晋升吗？',task:'event',criterion:'2027年内'});assert.ok(timeOnly.missing.some(s=>s.includes('只有时间')));
});

test('问题和标准的年份分开保留，不同年份提示确认，不自动覆盖任何一方',()=>{
 const r=readZiweiQuestionTime('2027年会录用吗？','2028年3月收到正式通知','2026-11-28');
 assert.equal(r.state,'needs-confirmation');assert.deepEqual(r.years,[2027,2028]);assert.ok(r.issues.some(s=>s.includes('不同年份')));
 assert.deepEqual(r.sources.map(s=>s.years),[[2027],[2028]]);
});

test('相对年份明确参考日期；单独月份和无效参考日期不自动补年',()=>{
 const r=readZiweiQuestionTime('明年会入职吗？','收到正式入职通知','2026-11-28');assert.deepEqual(r.years,[2027]);assert.equal(r.referenceDate,'2026-11-28');
 const invalid=readZiweiQuestionTime('明年会入职吗？','','2026-02-30');assert.equal(invalid.state,'needs-confirmation');assert.equal(invalid.referenceDate,null);assert.deepEqual(invalid.years,[]);
 assert.equal(readZiweiQuestionTime('十二月会加薪吗？').state,'missing');
});

test('完整公历日期验证闰日，农历不冒充公历；全角数字可识别',()=>{
 const valid=readZiweiQuestionTime('２０２８年２月２９日之前会录用吗？');assert.equal(valid.state,'identified');assert.equal(valid.sources[0].dates[0].text,'2028-02-29');
 const invalid=readZiweiQuestionTime('2027-02-29前会录用吗？');assert.equal(invalid.state,'needs-confirmation');assert.ok(invalid.issues.some(s=>s.includes('不存在')));
 const lunar=readZiweiQuestionTime('农历2027年2月30日会出国吗？');assert.equal(lunar.state,'needs-confirmation');assert.equal(lunar.sources[0].dates[0].calendar,'lunar-unresolved');assert.ok(!lunar.issues.some(s=>s.includes('不存在')));
});

test('复合事件无期限仍提示；超出排盘范围的明确年份保留以供界面说明',()=>{
 const r=interpretZiweiQuestion({question:'会拿到offer并入职吗？',task:'event',criterion:'两个阶段分别确认'});
 assert.equal(r.events.length,2);assert.ok(r.missing.some(s=>s.includes('观察期限')));
 assert.deepEqual(readZiweiQuestionTime('2100年会晋升吗？').years,[2100]);
 assert.deepEqual(readZiweiQuestionTime('工资5000.00元会到账吗？').years,[]);
});

test('手动选择事件任务但尚未写问题时保留任务身份并提示补问题',()=>{
 const r=interpretZiweiQuestion({task:'event',criterion:'2027年内收到正式录用通知'});
 assert.equal(r.taskLabel,'具体事件');assert.ok(r.missing.some(s=>s.includes('尚未填写具体问题')));assert.equal(r.criterion,'2027年内收到正式录用通知');
});
