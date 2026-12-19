import test,{before,after} from 'node:test';import assert from 'node:assert/strict';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';import {reviewZiweiQuestionContext} from '../src/ziweiQuestionContext.js';import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';
import {buildProfessionalChart} from '../src/ziweiProfessionalChart.js';import {ziweiQuestionPeriodTargets} from '../src/ziweiQuestionPeriodReading.js';import {ziweiQuestionPeriodComparisonTargets} from '../src/ziweiQuestionPeriodComparisonTargets.js';
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';import {createSSRApp} from 'vue';import {renderToString} from '@vue/server-renderer';import {load} from 'cheerio';
const question='2027年3月房贷能获批，2027年5月房贷能放款吗？',criterion='2027年3月房贷审批通过，2027年5月房贷实际放款',read=(q=question,c=criterion,extra={})=>interpretZiweiQuestion({question:q,criterion:c,task:'event',referenceDate:'2026-12-18',...extra}),context=(r,date='2027-03-15',topicId='home')=>reviewZiweiQuestionContext({result:r,topicId,date}),stage=(c,key)=>c.homeStageContexts.find(s=>s.key===key),synthesis={status:'ready',findings:[],evidence:[]};
let server,Answer,Evidence;
before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true,hmr:false,ws:false},appType:'custom'});Answer=(await server.ssrLoadModule('/src/components/ZiweiQuestionAnswer.vue')).default;Evidence=(await server.ssrLoadModule('/src/components/ZiweiEventEvidenceReview.vue')).default;});after(async()=>{await server?.close();});
test('审批与放款各自绑定期限和正向标准，当前三月不充作五月阶段依据且数据不回写',()=>{
 const r=read(),before=JSON.stringify(r),c=context(r),a=stage(c,'loan-approval'),b=stage(c,'loan-disbursement');assert.equal(r.homeStageTimes.length,2);assert.equal(a.status,'bound');assert.equal(b.status,'bound');assert.equal(a.context.window.status,'inside');assert.equal(b.context.window.status,'outside');assert.ok(a.context.targets.some(t=>t.date==='2027-03-01'&&!t.disabled));assert.ok(!a.context.targets.some(t=>t.date==='2027-05-01'));assert.ok(b.context.targets.some(t=>t.date==='2027-05-01'&&!t.disabled));assert.ok(b.context.targets.filter(t=>t.date<'2027-05-01').every(t=>t.disabled));assert.ok(c.targets.every(t=>t.disabled));assert.match(c.caption,/房产多阶段/);assert.equal(JSON.stringify(r),before);
});
test('总月份并集相同而阶段日期交换时各自冲突，不能用整体范围掩盖',()=>{
 const r=read(question,'2027年5月房贷审批通过，2027年3月房贷实际放款'),c=context(r);assert.match(r.answer,/房产各阶段/);assert.ok(c.homeStageContexts.every(s=>s.context.window.status==='conflict'));assert.ok(c.homeStageContexts.every(s=>s.context.targets.every(t=>t.disabled)));assert.equal(c.blocked,true);
});
test('一项缺期限或标准只暂停该项，不借用另一阶段；省略房产指代保持待核',()=>{
 const missing=read('2027年3月房贷能获批，房贷能放款吗？','2027年3月房贷审批通过，房贷实际放款'),c=context(missing);assert.equal(stage(c,'loan-approval').status,'bound');assert.equal(stage(c,'loan-disbursement').status,'held');assert.deepEqual(stage(c,'loan-disbursement').context.targets,[]);
 const noCriterion=context(read(question,'2027年3月房贷审批通过'));assert.equal(stage(noCriterion,'loan-approval').status,'bound');assert.match(stage(noCriterion,'loan-disbursement').definition.reason,/正向发生标准/);
 const bare=context(read('2027年3月房贷能获批，2027年5月能放款吗？'));assert.equal(stage(bare,'loan-disbursement').status,'held');assert.match(stage(bare,'loan-disbursement').reasons.join(''),/房产指代/);assert.ok(stage(bare,'loan-disbursement').context.targets.every(t=>t.disabled));
});
test('同句多阶段多日期对应不明保持待核，明确共同期限可分别使用',()=>{
 const explicit=context(read('2027年3月房贷能获批并2027年5月房贷能放款吗？'));assert.ok(explicit.homeStageContexts.every(s=>s.status==='bound'));
 const c=context(read('2027年3月和2027年5月房贷能获批和放款吗？','2027年3月房贷审批通过，2027年5月房贷实际放款'));assert.ok(c.homeStageContexts.every(s=>s.status==='held'));
 const shared=context(read('共同期限：2027年3月至5月，房贷能获批，房贷能放款吗？','共同期限：2027年3月至5月，房贷审批通过，房贷实际放款'));assert.ok(shared.homeStageContexts.every(s=>s.status==='bound'));assert.ok(shared.homeStageContexts.every(s=>s.context.window.status==='inside'));
});
test('实际专业页面在房产问题下给出房产阶段标准示例',async()=>{
 const Main=(await server.ssrLoadModule('/src/components/ZiweiProfessional.vue')).default,Wrapped={...Main,setup(p,ctx){const s=Main.setup(p,ctx);s.tab.value='topic';s.topic.value='home';s.question.value=question;s.task.value='event';return s;}};
 const $=load(await renderToString(createSSRApp(Wrapped))),placeholder=$('.zp-question textarea').eq(1).attr('placeholder');assert.match(placeholder,/房贷审批通过.*房贷实际放款/);assert.ok(!placeholder.includes('职级'));
});
test('七种已有房产阶段各自保留，不把登记、权证领取、交付与入住合并',()=>{
 const phases=['房屋签约','房贷审批通过','房贷实际放款','房屋产权登记','房产证领取','交房','入住新房'],keys=['contract','loan-approval','loan-disbursement','registration','certificate','handover','residence'];
 const q=phases.map((s,i)=>`2027年${i+1}月${s}能完成吗`).join('，'),c=phases.map((s,i)=>`2027年${i+1}月${s}完成`).join('，'),r=read(q,c);assert.deepEqual(r.homeStageTimes.map(s=>s.key),keys);assert.ok(r.homeStageTimes.every(s=>s.status==='bound'));assert.equal(r.homeStageTimes.find(s=>s.key==='certificate').questionClauses.length,1);
});
test('排除标准不产生放款的正向日期，明确不问与已完成背景不再生成阶段入口',()=>{
 const c=context(read(question,'2027年3月房贷审批通过，不包括2027年5月房贷放款'));assert.match(stage(c,'loan-disbursement').definition.reason,/正向发生标准/);
 for(const q of ['2026年房贷已获批，2027年5月房贷能放款吗？','这次不问2027年3月房贷能获批，只问2027年5月房贷能放款吗？']){const r=read(q,'2027年5月房贷实际放款');assert.deepEqual(r.homeStageTimes,[]);assert.ok(!r.inquiryText.includes('3月'));}
 for(const task of ['review','explanation-review','decision'])assert.deepEqual(read(question,criterion,{task}).homeStageTimes,[]);
});
test('与晋升并列时房产阶段不影响其他事件，跨主题依据提示房产入口，结果仍未决',()=>{
 const r=read(question+'，2027年8月能晋升吗？',criterion+'，2027年8月正式晋升'),c=context(r);assert.equal(c.eventContexts.length,2);assert.equal(c.eventContexts.find(e=>e.id==='promotion').context.stageContexts.length,0);assert.equal(c.eventContexts.find(e=>e.id==='home').context.homeStageContexts.length,2);
 const e=reviewZiweiEventEvidence({interpretation:r,synthesis,topicId:'career',date:'2027-03-15'}).events.find(e=>e.id==='home');assert.equal(e.homeStageContexts.length,2);assert.ok(e.stageContexts.every(s=>s.blockers.some(r=>r.includes('房产与居住'))));assert.ok(e.stageContexts.every(s=>s.outcomeStatus==='unresolved'));
 const own=reviewZiweiEventEvidence({interpretation:read(),synthesis,topicId:'home',date:'2027-03-15'}).events[0];assert.ok(!own.stageContexts[0].blockers.some(s=>s.includes('不在本阶段')));assert.ok(own.stageContexts[1].blockers.some(s=>s.includes('不在本阶段')));
});
test('期限读盘与候选范围选择使用各阶段闭合范围，不再只提供总事件月份并集',()=>{
 const packet=buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'}),r=read(),targets=ziweiQuestionPeriodTargets(packet.candidates[0],r,'home','2027-03-15');assert.deepEqual(targets.map(t=>t.id),['home:loan-approval','home:loan-disbursement']);assert.ok(targets.every(t=>t.status==='ready'));assert.deepEqual(targets[0].ranges.map(({from,to})=>({from,to})),[{from:'2027-03-01',to:'2027-03-31'}]);assert.deepEqual(targets[1].ranges.map(({from,to})=>({from,to})),[{from:'2027-05-01',to:'2027-05-31'}]);assert.deepEqual(ziweiQuestionPeriodComparisonTargets(packet,r,'home','2027-03-15').map(t=>t.id),targets.map(t=>t.id));
 const missing=ziweiQuestionPeriodTargets(packet.candidates[0],read(question,'2027年3月房贷审批通过'),'home','2027-03-15');assert.equal(missing[0].status,'ready');assert.equal(missing[1].status,'held');
});
test('真实问题模板显示房产两阶段、分属的原句和入口，切回单阶段或学业不残留房产阶段视图',async()=>{
 const render=async(q=question,c=criterion)=>load(await renderToString(createSSRApp(Answer,{question:q,criterion:c,task:'event',referenceDate:'2026-12-18',topicName:'房产与居住',topicId:'home',date:'2027-03-15'})));
 const $=await render();assert.equal($('[aria-label="房产各阶段的独立期限"] article').length,2);assert.equal($('[aria-label="迁移各阶段的独立期限"]').length,0);assert.match($('[aria-label="贷款审批的期限"]').text(),/2027年3月/);assert.ok(!$('[aria-label="贷款审批的期限"]').text().includes('5月'));assert.match($('[aria-label="实际放款的期限"]').text(),/2027年5月/);assert.match($('[aria-label="实际放款的期限"]').text(),/不在所写的具体时间范围/);assert.equal($('[aria-label="房产各阶段的独立期限"] button').filter((_,e)=>$(e).text().includes('实际放款')&&$(e).text().includes('2027-03')&&!$(e).is('[disabled]')).length,0);
 const single=await render('2027年5月房贷能放款吗？','2027年5月房贷实际放款');assert.equal(single('[aria-label="房产各阶段的独立期限"]').length,0);
 const study=await render('2027年3月能进入复试，2027年5月能正式录取吗？','2027年3月进入复试，2027年5月正式录取');assert.equal(study('[aria-label="房产各阶段的独立期限"]').length,0);
 const html=await renderToString(createSSRApp(Evidence,{interpretation:read(),synthesis,topicId:'home',date:'2027-03-15'}));assert.ok(html.includes('各房产阶段分别核对日期与标准'));assert.ok(!html.includes('各迁移阶段分别核对日期与标准'));
});
