import test from 'node:test';import assert from 'node:assert/strict';
import {buildZiweiArgumentGaps} from '../src/ziweiArgumentGaps.js';
import {buildProfessionalChart,professionalPeriods,buildTopicReading} from '../src/ziweiProfessional.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';
const date='2027-06-15',input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'};
const synth=(topic,extra={},query=date)=>{const c=buildProfessionalChart({...input,...extra}).candidates[0],p=professionalPeriods(c,query);return synthesizeZiweiTopic(buildTopicReading(c,topic,p,{date:query,timeIndex:0}),analyzeZiweiLayers(c,topic,p,{date:query,timeIndex:0}));};
const review=(topic,q,criterion,s=synth(topic),query=date)=>reviewZiweiEventEvidence({interpretation:interpretZiweiQuestion({question:q,criterion,task:'event',referenceDate:'2026-12-09'}),synthesis:s,topicId:topic,date:query});
const rows=(g,id)=>g.groups.find(x=>x.id===id)?.rows||[];

test('真实财务与合伙的已登记必要前提集中可查，原文、资料归属与现有判断保持原样',()=>{
 for(const [topic,q,c,extra,id]of [['money','2027年欠款能收回吗','2027年约定全额欠款实际到账',{},'source:money:temperament'],['business','2027年能建立合伙吗','2027年签署合伙协议并完成实缴出资',{date:'1981-06-15',time:'22:30'},'source:business:child-power-life']]){
  const s=synth(topic,extra),before=JSON.stringify(s),a=review(topic,q,c,s).events[0].argument,entry=a.steps.flatMap(s=>s.entries).find(e=>e.id===id),row=rows(a.gapReview,'prerequisites').find(r=>r.findingId===id);assert.ok(row);assert.deepEqual(row.issues.map(i=>i.text),entry.pending.map(p=>p.text));assert.equal(row.methodId,entry.methodId);assert.equal(row.methodTitle,entry.methodTitle);assert.equal(a.outcomeStatus,'unresolved');assert.equal(JSON.stringify(s),before);
 }
});

test('引用缺口与条文必要前提分别列出，不因一个空出处撤回其他已知原位',()=>{
 const s=synth('money'),f=s.findings.find(f=>f.id==='source:money:temperament'),id=f.refs[0];f.referenceSources={...f.referenceSources,[id]:null};const a=review('money','2027年欠款能收回吗','2027年约定全额欠款实际到账',s).events[0].argument,row=rows(a.gapReview,'references').find(r=>r.findingId===f.id);assert.ok(row.issues.some(i=>i.kind==='source-reference'));assert.ok(row.issues.some(i=>i.kind==='missing-reference'&&i.referenceIds.includes(id)));assert.ok(rows(a.gapReview,'prerequisites').some(r=>r.findingId===f.id));assert.ok(a.steps.flatMap(s=>s.entries).find(e=>e.id===f.id).facts.length);
});

test('尚未进入的运限作为独立状态，不归为缺引用或整条前提通过',()=>{
 const query='1991-06-15',s=synth('career',{},query),a=review('career','1991年能正式晋升吗','1991年收到正式晋升通知',s,query).events[0].argument,rs=rows(a.gapReview,'not-started');assert.ok(rs.length);for(const r of rs){assert.ok(a.steps.flatMap(s=>s.entries).some(e=>e.id===r.findingId&&e.referenceStatus==='not-started'));assert.ok(!rows(a.gapReview,'references').some(x=>x.findingId===r.findingId));}
});

test('通用身心与纠纷条件明确为当前未接入专属范围，不添医疗法律事件规则',()=>{
 for(const [topic,q,c]of [['health','2027年能开始承担照护责任吗','2027年实际承担照护责任'],['dispute','2027年欠款能收回吗','2027年约定全额欠款实际到账']]){const a=review(topic,q,c).events[0].argument,g=a.gapReview;assert.equal(a.sourceCoverage,'shared-only');assert.ok(rows(g,'coverage').some(r=>r.issues.some(i=>i.kind==='shared-only')));assert.match(g.groups.find(g=>g.id==='coverage').boundary,/不断言原文没有/);assert.equal(g.outcomeStatus,'unresolved');assert.equal(g.score,undefined);assert.equal(g.probability,undefined);}
});

test('学业阶段保留自身标准和日期缺口，不被另一阶段已核期限或共用盘面补齐',()=>{
 const r=review('study','2027年3月初试能过线，2027年6月能正式录取吗','2027年3月初试过线'),event=r.events[0],g=event.argument.gapReview,held=event.studyStageContexts.find(s=>s.blockers.length);assert.ok(held);const row=rows(g,'context').find(r=>r.stageId===held.id);assert.ok(row);assert.equal(row.title,held.label);assert.deepEqual(row.issues.map(i=>i.text),[...new Set(held.blockers)]);assert.equal(event.argument.outcomeStatus,'unresolved');
});

test('有限条件全可核对也仍保留事件区分缺口，不凭清单空缺推成结果成立',()=>{
 const entry={id:'source:career:example',status:'limited',referenceStatus:'ready',pending:[],missingRefs:[],sourceChecks:[],unresolvedFacts:false},steps=[{id:'theme',title:'主题',entries:[entry]}],methods=[{id:'a',title:'资料甲',sourceCoverage:'limited-conditions',steps:[{id:'theme',title:'主题',status:'limited'}]}],before=JSON.stringify([steps,methods]);const g=buildZiweiArgumentGaps({event:{label:'晋升',blockers:[]},steps,methodArguments:methods});assert.deepEqual(g.groups.map(g=>g.id),['event-rule']);assert.equal(g.outcomeStatus,'unresolved');assert.equal(JSON.stringify([steps,methods]),before);
});

test('已知前提、尚未进入与其他引用问题可并存，不作一个标签互相抵消',()=>{
 const e={id:'f',title:'原条目',methodId:'m',methodTitle:'资料甲',status:'held',referenceStatus:'not-started',pending:[{id:'premise',text:'原文必要前提未核'}],missingRefs:[],sourceChecks:[{title:'本条实际出处',issues:['内容标识待核','内容标识待核']}],unresolvedFacts:true};const g=buildZiweiArgumentGaps({event:{blockers:[]},steps:[{id:'time',title:'时间',entries:[e]}]});assert.equal(rows(g,'prerequisites')[0].issues[0].text,'原文必要前提未核');assert.equal(rows(g,'references')[0].issues.filter(i=>i.kind==='source-reference').length,1);assert.equal(rows(g,'references')[0].issues[0].title,'本条实际出处');assert.equal(rows(g,'not-started').length,1);assert.equal(rows(g,'reading-status').length,0);
});

test('没有具体待核诊断时只返回原条目状态，不猜缺哪颗星或哪套规则',()=>{
 const e={id:'f',title:'有限条目',status:'held',referenceStatus:'held',pending:[],missingRefs:[],sourceChecks:[]},g=buildZiweiArgumentGaps({event:{blockers:[]},steps:[{id:'theme',title:'主题',entries:[e]}]});assert.equal(rows(g,'reading-status').length,1);assert.match(rows(g,'reading-status')[0].issues[0].text,/展开原条目/);assert.equal(rows(g,'prerequisites').length,0);assert.equal(rows(g,'references').length,0);
});
