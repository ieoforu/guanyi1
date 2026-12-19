import test from 'node:test';
import assert from 'node:assert/strict';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {reviewZiweiQuestionContext} from '../src/ziweiQuestionContext.js';
const read=(question,criterion='',extra={})=>interpretZiweiQuestion({question,criterion,referenceDate:'2026-11-30',...extra});
const row=(r,id)=>r.definitionReview.rows.find(x=>x.id===id);
const ids=r=>r.requestedEvents.map(x=>x.id);

test('注册、执照和实际开业分别核对，执照领证不变为婚姻登记',()=>{
 const a=read('2027年能实际开业吗？','2027年完成公司注册');
 assert.deepEqual(ids(a),['business-start']);assert.equal(row(a,'business-start').status,'stage-mismatch');
 assert.equal(row(read('2027年能完成公司注册并领营业执照吗？','2027年完成公司注册'),'business-start').status,'partial-stage');
 const b=read('2027年营业执照能领证吗？','2027年实际领取营业执照');
 assert.deepEqual(ids(b),['business-start']);assert.equal(row(b,'business-start').status,'corresponding');
 const c=read('2027年能领营业执照并结婚领证吗？','2027年拿到营业执照，完成结婚登记');
 assert.ok(ids(c).includes('business-start'));assert.ok(ids(c).includes('marry'));
});

test('经营收入、毛利润、净利润、盈亏平衡和分红不是同一结果',()=>{
 for(const [q,c] of [['2027年净利润能达到目标吗？','2027年营业收入达到目标'],['2027年毛利润会增加吗？','2027年净利润增加'],['2027年能实现盈亏平衡吗？','2027年完成分红'],['2027年能分红吗？','2027年取得净利润']]){
  const r=read(q,c);assert.equal(row(r,'business-performance').status,'stage-mismatch',q);
 }
 const r=read('2027年营业收入和净利润能达到约定目标吗？','2027年营业收入达到目标');
 assert.equal(row(r,'business-performance').status,'partial-stage');
 const yes=read('2027年营业收入和净利润能达到约定目标吗？','2027年营业收入及净利润分别达到目标');
 assert.equal(row(yes,'business-performance').status,'corresponding');assert.match(yes.answer,/尚不足以单独确认/);
});

test('具体净利润和实际出资问题不能用笼统盈利或出资安排填平',()=>{
 const p=read('2027年净利润能转正吗？','2027年盈利');
 assert.equal(row(p,'business-performance').status,'stage-unspecified');
 const c=read('2027年约定出资能实际到账吗？','2027年合伙出资安排顺利');
 assert.equal(row(c,'partnership').status,'stage-unspecified');
 const a=read('2027年合伙协议能签署吗？','2027年实际缴付出资');
 assert.equal(row(a,'partnership').status,'stage-mismatch');
 assert.equal(row(read('2027年能实际缴付出资吗？','2027年完成实缴出资'),'partnership').status,'corresponding');
});

test('单纯退出不被识别成建立合伙，协议、退出、结算及收款逐阶段核对',()=>{
 const r=read('2027年能退出合伙吗？','2027年签署退出协议');
 assert.deepEqual(ids(r),['business-exit']);assert.equal(row(r,'business-exit').status,'stage-mismatch');
 assert.equal(row(read('2027年退股款能实际到账吗？','2027年完成退股'),'business-exit').status,'stage-mismatch');
 assert.equal(row(read('2027年能签退股协议吗？','2027年完成退股协议签署'),'business-exit').status,'corresponding');
 const a=read('2027年退出合伙，另签署新合伙协议并实缴出资吗？','2027年完成退出合伙，并签署新合伙协议及实缴出资');
 assert.ok(ids(a).includes('business-exit'));assert.ok(ids(a).includes('partnership'));
});

test('出资、退出和分红到账不冒充回款，明说的客户应收仍单独保留',()=>{
 for(const q of ['2027年实缴出资款会到账吗？','2027年退股款何时到账？','2027年分红能到账吗？','2027年利润何时到账？'])assert.ok(!read(q).events.some(x=>x.id==='payment'),q);
 const r=read('2027年出资款到账且客户货款到账吗？','2027年约定出资实际到账，客户货款实际回款');
 assert.ok(ids(r).includes('partnership'));assert.ok(ids(r).includes('payment'));
 const a=read('2027年退股款能到账且客户项目款能回款吗？');
 assert.ok(ids(a).includes('business-exit'));assert.ok(ids(a).includes('payment'));
 assert.deepEqual(ids(read('2027年工程款何时到账？')),['payment']);
});

test('已开业与已签合伙协议只是用户背景，不替代未来经营或缴款事件',()=>{
 const r=read('2026年已经开业，2027年净利润能转正吗？','2027年净利润转正');
 assert.deepEqual(r.knownEvents.map(x=>x.eventId),['business-start']);assert.deepEqual(ids(r),['business-performance']);
 assert.deepEqual(r.years,[2027]);assert.equal(row(r,'business-performance').status,'corresponding');
 const a=read('已经签订合伙协议，2027年实缴出资能完成吗？','2027年完成实缴出资');
 assert.deepEqual(a.knownEvents.map(x=>x.eventId),['partnership']);assert.deepEqual(ids(a),['partnership']);
 assert.equal(row(a,'partnership').status,'corresponding');
 const u=read('如果已经开业，2027年会盈利吗？');assert.deepEqual(u.knownEvents,[]);
});

test('已安排开业不同于已开业，计划和否定不升级为完成事实',()=>{
 const planned=read('已经安排2027年开业，后续如何？');
 assert.equal(planned.knownEvents[0].status,'reported-planned');
 assert.deepEqual(read('尚未开业，2027年能开业吗？').knownEvents,[]);
 assert.deepEqual(read('已经制定创业计划，2027年能开业吗？').knownEvents,[]);
 assert.deepEqual(read('可能已经盈利，明年还能分红吗？').knownEvents,[]);
});

test('经营主题路由与标准不符的日期暂停独立保留，改正不产生预测结论',()=>{
 const bad=read('2027年净利润能转正吗？','2027年营业收入达到目标');
 const c=reviewZiweiQuestionContext({result:bad,topicId:'career',date:'2026-11-30'});
 assert.equal(c.blocked,true);assert.ok(c.targets.length&&c.targets.every(x=>x.disabled));
 assert.deepEqual(c.suggestedTopics.map(x=>x.id),['business','money']);
 const good=read('2027年净利润能转正吗？','2027年净利润转正');
 const d=reviewZiweiQuestionContext({result:good,topicId:'business',date:'2026-11-30'});
 assert.equal(d.blocked,false);assert.ok(d.targets.every(x=>!x.disabled));
 assert.equal(good.needsEventDefinition,true);assert.match(good.answer,/尚不足以单独确认/);
});

test('排盘复查、现实选择及他人动机仍按任务分流，不沿用经营事件标准',()=>{
 const p={question:'2027年要不要合伙创业？',criterion:'2027年实际开业'};
 const decision=read(p.question,p.criterion);assert.equal(decision.realDecision,true);assert.equal(decision.criterionActive,false);
 const review=read('2027年开业的排盘为什么不同？',p.criterion,{task:'review'});assert.equal(review.criterionActive,false);assert.equal(review.taskLabel,'排盘复查');
 const mind=read('对方是不是故意拖延出资？',p.criterion);assert.equal(mind.isMind,true);assert.equal(mind.criterionActive,false);
});

test('实际资金、书面承诺及首笔全额的完成标准分别核对，分批到齐仍可定义全额',()=>{
 for(const [q,c,id] of [['2027年客户欠款能全额收回吗？','2027年收到部分回款','payment'],['2027年退股款能全额到账吗？','2027年首笔退股款到账','business-exit'],['2027年首笔出资款能到账吗？','2027年出资款全额到账','partnership'],['2027年客户回款能到账吗？','2027年拿到客户书面承诺回款','payment']]){
  const r=read(q,c);assert.equal(row(r,id).status,'result-mismatch');assert.match(r.answer,/尚未对应/);
  assert.ok(reviewZiweiQuestionContext({result:r,topicId:'business',date:'2026-11-30'}).targets.every(t=>t.disabled));
 }
 const yes=read('2027年退股款能全额到账吗？','2027年分批回收退股款，期内全额实际到账');
 assert.equal(row(yes,'business-exit').status,'corresponding');
 const excluded=read('2027年客户回款能全额到账吗？','2027年客户款项全额实际到账；仅有承诺回款不算');
 assert.equal(row(excluded,'payment').status,'corresponding');
 const mixed=read('2027年客户欠款能全额回款，退股款能先首笔到账吗？','2027年客户欠款全额实际到账，退股款首笔实际到账');
 assert.equal(row(mixed,'payment').status,'corresponding');assert.equal(row(mixed,'business-exit').status,'corresponding');
});
