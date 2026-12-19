import test from 'node:test';import assert from 'node:assert/strict';import {readZiweiQuestionWindow} from '../src/ziweiQuestionWindow.js';import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';import {reviewZiweiQuestionContext} from '../src/ziweiQuestionContext.js';import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';import {buildProfessionalChart} from '../src/ziweiProfessionalChart.js';import {ziweiQuestionPeriodTargets} from '../src/ziweiQuestionPeriodReading.js';
const read=(question,criterion)=>interpretZiweiQuestion({question,criterion,task:'event',referenceDate:'2026-12-19'}),pairs=r=>r.windows.map(w=>[w.from,w.to]),context=(r,topicId='business')=>reviewZiweiQuestionContext({result:r,topicId,date:'2027-03-15'}),synthesis={status:'ready',findings:[],evidence:[]};
test('明确的动作开始日期不依赖事件动词白名单，思考活动本身也可有明确日期',()=>{
 for(const action of ['值班','担任项目经理','考虑是否营业','从事公益工作','自学编程','到岗','会计工作','筹划新项目','整理申请材料','在北京实习']){const r=readZiweiQuestionWindow('2027年3月开始'+action);assert.equal(r.unresolved,false,action);assert.deepEqual(pairs(r),[['2027-03-01','2027-03-31']],action);}
 for(const text of ['2027年3月起观察','2027年3月开始观察','2027年3月开始'])assert.deepEqual(pairs(readZiweiQuestionWindow(text)),[['2027-03-01',null]]);
});
test('明确开始到结束作为完整起止范围，邻接简写、跨年和原日期精度均保留',()=>{
 const cases=[['从2027年3月开始到2027年5月结束能开业吗？',['2027-03-01','2027-05-31']],['2027年3月开始至5月结束',['2027-03-01','2027-05-31']],['2027年3月起到5月',['2027-03-01','2027-05-31']],['2027年3月1日开始到2027年5月31日结束',['2027-03-01','2027-05-31']],['2027年3月1日开始至31日结束',['2027-03-01','2027-03-31']],['2027年12月开始到2028年2月结束',['2027-12-01','2028-02-29']],['2027年开始到2028年结束',['2027-01-01','2028-12-31']]];
 for(const [text,range]of cases){const r=readZiweiQuestionWindow(text);assert.equal(r.unresolved,false,text);assert.deepEqual(pairs(r),[range],text);assert.equal(r.windows[0].dateWordingNote,undefined);}
});
test('开始结束不补造缺失年份、倒置、非法日期及开放末端，矛盾截止前缀单列待核',()=>{
 for(const text of ['2027年12月开始到2月结束','2027年3月1日开始到2月28日结束','2027年2月29日开始至3月1日结束','2027年3月开始到13月结束','2027年3月开始到5月结束以后','2027年开始到2028年结束起观察','截止2027年3月开始到5月结束'])assert.equal(readZiweiQuestionWindow(text).unresolved,true,text);
 const independent=readZiweiQuestionWindow('2027年3月开始营业，5月结束');assert.equal(independent.unresolved,true);assert.ok(independent.issues.length);
});
test('考虑或计划中的阶段不能替代实际完成，日期明确时只暂停完成条件',()=>{
 const cases=[['2027年3月能开业吗？','2027年3月开始考虑是否开业','business-start','business'],['2027年3月能正式晋升吗？','2027年3月计划收到正式晋升通知','promotion','career'],['2027年3月能婚姻登记吗？','2027年3月准备婚姻登记','marry','marriage'],['2027年3月房贷能放款吗？','2027年3月计划房贷实际放款','home','home'],['2027年3月签证能获批吗？','2027年3月打算签证获批','move','move'],['2027年3月能正式录取吗？','2027年3月考虑正式录取','exam','study'],['2027年3月能开始实际家庭照护吗？','2027年3月准备开始家庭照护','family-care','family'],['2027年3月工资能实际到账吗？','2027年3月计划工资实际到账','salary-payment','money'],['2027年3月合伙出资能实缴吗？','2027年3月计划实缴合伙出资','partnership','business']];
 for(const [q,c,id,topic]of cases){const r=read(q,c),row=r.definitionReview.rows.find(e=>e.id===id);assert.equal(row?.status,id==='move'?'stage-mismatch':'result-mismatch',c);assert.equal(r.time.state,'identified');assert.deepEqual(r.time.issues,[],c);assert.match(row.reason,id==='move'?/不能互相替代/:/实际完成条件/);const ctx=context(r,topic);assert.equal(ctx.blocked,true);assert.ok(ctx.targets.every(t=>t.disabled));assert.equal(r.criterion,c);}
});
test('完成计划文件不当作开业；按计划实际行动、明确正向对照和准备后的行动仍可对应',()=>{
 for(const c of ['2027年3月制定开业计划','2027年3月确认开业方案','2027年3月计划实际开业','2027年3月计划开业，尚未实际营业'])assert.equal(read('2027年3月能开业吗？',c).definitionReview.rows[0].status,'result-mismatch',c);
 for(const c of ['2027年3月按计划实际开业','2027年3月不是计划开业而是实际开业','2027年3月计划开业并实际开业','2027年3月准备材料后开业','2027年3月准备材料后实际开业','2027年3月实际开业，不包括只考虑开业'])assert.equal(read('2027年3月能开业吗？',c).definitionReview.rows[0].status,'corresponding',c);
});
test('制定照护计划和实际收到计划通知仍是各自可观察阶段，机构词和准备金不误作意向',()=>{
 const cases=[['2027年3月能确认家庭照护计划吗？','2027年3月确认家庭照护计划','family-care'],['2027年3月能收到工资发放通知吗？','2027年3月收到工资发放计划通知','salary-payment'],['2027年3月能正式晋升吗？','2027年3月收到计划部的正式晋升通知','promotion'],['2027年3月准备金能到账吗？','2027年3月准备金实际到账','payment']];
 for(const [q,c,id]of cases)assert.equal(read(q,c).definitionReview.rows.find(e=>e.id===id)?.status,'corresponding',c);
});
test('实际另一事件不能解除本项计划前提，复合标准按当前事件及阶段分别判断',()=>{
 const r=read('2027年3月房屋能签约，2027年3月能签署合伙协议吗？','2027年3月计划房屋签约并实际签署合伙协议');assert.equal(r.definitionReview.rows.find(s=>s.id==='home').status,'result-mismatch');assert.equal(r.definitionReview.rows.find(s=>s.id==='partnership').status,'corresponding');
});
test('经营、学业、迁移、房产的某阶段只给计划时单独暂停，已完成标准的同题阶段保持自身范围',()=>{
 const cases=[['2027年3月能注册公司，2027年5月能开业吗？','2027年3月完成注册公司，2027年5月计划实际开业','business','productStageContexts'],['2027年3月能进入复试，2027年5月能正式录取吗？','2027年3月进入复试，2027年5月计划正式录取','study','studyStageContexts'],['2027年3月签证能获批，2027年5月能实际出发吗？','2027年3月签证获批，2027年5月计划实际出发','move','moveStageContexts'],['2027年3月房贷能获批，2027年5月房贷能放款吗？','2027年3月房贷审批通过，2027年5月计划房贷实际放款','home','homeStageContexts']];
 for(const [q,c,topic,field]of cases){const r=read(q,c),ctx=context(r,topic),rows=ctx[field];assert.equal(rows.length,2,c);assert.equal(rows[0].status,'bound',c);assert.equal(rows[1].status,'held',c);assert.equal(rows[1].timeBindingStatus,'bound',c);assert.equal(rows[1].definition.status,topic==='move'?'missing-definition':'result-mismatch',c);assert.ok(rows[0].context.targets.some(t=>!t.disabled));assert.ok(rows[1].context.targets.every(t=>t.disabled));}
 const missingTime=context(read('2027年3月能注册公司，能开业吗？','2027年3月完成注册公司，计划实际开业'));assert.equal(missingTime.productStageContexts[1].timeBindingStatus,'held');
});
test('房产名词与疑问词之间的签约仍归当前房产阶段，不借作合伙签约',()=>{
 for(const q of ['2027年3月房屋能签约吗？','2027年3月房产买卖能否签约？','2027年3月不动产是否完成签约？'])assert.deepEqual(read(q,'2027年3月完成房屋签约').requestedEvents.map(e=>e.id),['home']);
 assert.deepEqual(read('2027年3月合伙能签约吗？','2027年3月签署合伙协议').requestedEvents.map(e=>e.id),['partnership']);
});
test('明确起止可用于完整期限选择，考虑标准日期在期内也不生成完成或预测结果',()=>{
 const packet=buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'}),q='从2027年3月开始到2027年5月结束能开业吗？',c='2027年3月开始到5月结束实际开业',r=read(q,c),targets=ziweiQuestionPeriodTargets(packet.candidates[0],r,'business','2027-04-15');assert.equal(targets.length,1);assert.equal(targets[0].status,'ready');assert.deepEqual(targets[0].ranges.map(({from,to})=>[from,to]),[['2027-03-01','2027-05-31']]);
 const thought=read('2027年3月能开业吗？','2027年3月开始考虑是否开业'),before=JSON.stringify(thought),e=reviewZiweiEventEvidence({interpretation:thought,synthesis,topicId:'business',date:'2027-03-15'}).events[0];assert.equal(e.outcomeStatus,'unresolved');assert.ok(e.blockers.some(t=>t.includes('实际完成条件')));assert.equal(JSON.stringify(thought),before);
});
