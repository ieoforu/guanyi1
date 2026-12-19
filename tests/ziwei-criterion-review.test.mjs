import test from 'node:test';
import assert from 'node:assert/strict';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {reviewZiweiQuestionContext} from '../src/ziweiQuestionContext.js';
const read=(question,criterion,extra={})=>interpretZiweiQuestion({question,criterion,referenceDate:'2026-11-29',...extra});

test('其他问题标准不得自动套用，内容不符阻止据此年份快捷跳转',()=>{
 const r=read('2027年会脱单吗？','2027年收到正式晋升通知');assert.equal(r.definitionReview.status,'needs-review');assert.equal(r.definitionReview.rows[0].status,'missing-definition');assert.match(r.answer,/尚未对应/);assert.equal(r.criterion,'2027年收到正式晋升通知');
 const context=reviewZiweiQuestionContext({result:r,topicId:'romance',date:'2026-11-29'});assert.equal(context.blocked,true);assert.ok(context.targets.every(t=>t.disabled&&t.reason.includes('发生标准')));
});
test('同类考试的初试、复试资格、复试结果及录取不相互替代',()=>{
 for(const [q,c] of [['2027年复试能通过吗？','2027年初试过国家线'],['2027年能进入复试吗？','2027年复试通过'],['2027年能被录取吗？','2027年取得复试资格']]){const r=read(q,c);assert.equal(r.definitionReview.rows[0].status,'stage-mismatch');assert.ok(r.missing.some(m=>m.includes('不能互相替代')));}
 const r=read('2027年复试能通过吗？','2027年通过复试并获得合格成绩');assert.equal(r.definitionReview.status,'corresponding');assert.equal(reviewZiweiQuestionContext({result:r,date:'2026-11-29'}).blocked,false);
});
test('登记婚姻与婚礼、房屋签约与入住分开，宽泛问题允许明确阶段',()=>{
 assert.equal(read('2027年能领证吗？','2027年举行婚礼').definitionReview.rows[0].status,'stage-mismatch');
 assert.equal(read('2027年能入住新房吗？','2027年签订购房合同').definitionReview.rows[0].status,'stage-mismatch');
 const broad=read('2027年能买房吗？','2027年完成房贷审批');assert.equal(broad.definitionReview.status,'corresponding');assert.deepEqual(broad.definitionReview.rows[0].criterionStages,['贷款审批']);
});
test('排除条款不反向当正向定义，“不算晋升”不自动排除晋升本身',()=>{
 const r=read('2027年能晋升吗？','2027年正式职级调整；仅加薪不算晋升');assert.equal(r.definitionReview.status,'corresponding');
 const compound=read('2027年能晋升和加薪吗？','2027年正式职级调整；仅加薪不算');assert.equal(compound.definitionReview.rows.find(r=>r.id==='raise').status,'excluded');assert.equal(compound.definitionReview.rows.find(r=>r.id==='promotion').status,'corresponding');
 const contrast=read('2027年能加薪吗？','不是加薪而是收到晋升通知');assert.equal(contrast.definitionReview.rows[0].status,'excluded');
});
test('多事件标准需分别对应，填写其中一个不代替全部',()=>{
 const r=read('2027年能收到offer并入职吗？','2027年收到正式录用通知');assert.equal(r.definitionReview.rows.find(r=>r.id==='offer').status,'corresponding');assert.equal(r.definitionReview.rows.find(r=>r.id==='onboard').status,'missing-definition');
 assert.equal(read('2027年能收到offer并入职吗？','2027年收到正式录用通知，并完成实际入职').definitionReview.status,'corresponding');
});

test('同一类中的多个明确阶段不能因命中其中一个就整体算作对应',()=>{
 for(const [question,criterion] of [['2027年初试和复试能通过吗？','2027年初试超过国家线'],['2027年能领证并举办婚礼吗？','2027年完成婚姻登记'],['2027年签约并入住新房吗？','2027年签订购房合同']]){
  const r=read(question,criterion);assert.equal(r.definitionReview.rows[0].status,'partial-stage');assert.equal(reviewZiweiQuestionContext({result:r,date:'2026-11-29'}).blocked,true);
 }
 assert.equal(read('2027年能领证并举办婚礼吗？','2027年完成婚姻登记并举行婚礼').definitionReview.status,'corresponding');
});
test('未识别表述不自动改写或声称标准无效，时间本身仍单独核对',()=>{
 const r=read('2027年能晋升吗？','2027年职等由P5变为P6');assert.equal(r.definitionReview.status,'unclassified');assert.deepEqual(r.definitionReview.issues,[]);assert.equal(r.criterion,'2027年职等由P5变为P6');assert.equal(reviewZiweiQuestionContext({result:r,date:'2026-11-29'}).blocked,false);
 const empty=read('2027年能晋升吗？','2027年内');assert.ok(empty.missing.some(m=>m.includes('只有时间')));assert.equal(empty.definitionReview.status,'unclassified');
});
test('选择、复查与他人动机不沿用事件标准中的日期或内容，原字段保留',()=>{
 for(const [question,task] of [['要不要入职？','decision'],['上次为什么没算中？','review'],['对方是不是喜欢我？','structure']]){const r=read(question,'2027年收到晋升通知',{task});assert.equal(r.criterionActive,false);assert.equal(r.definitionReview.status,'not-applicable');assert.deepEqual(r.years,[]);assert.equal(r.criterion,'2027年收到晋升通知');}
});
test('已知背景不当成待预测事件，后续标准可独立保存于当前页面结果',()=>{
 const r=read('已经通过初试，2027年复试能通过吗？','2027年通过复试');assert.equal(r.definitionReview.status,'corresponding');assert.match(r.knownEvents[0].text,/初试/);assert.match(r.inquiryText,/复试/);
 const follow=read('已安排出国，之后顺利吗？','2027年底完成课程');assert.equal(follow.definitionReview.status,'not-applicable');assert.deepEqual(follow.years,[2027]);assert.match(follow.answer,/按你填写的标准/);
});
