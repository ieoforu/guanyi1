import test from 'node:test';import assert from 'node:assert/strict';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';import {reviewZiweiQuestionContext} from '../src/ziweiQuestionContext.js';import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';import {professionalLifecycle} from './ziwei-professional-lifecycle-fixture.mjs';
const read=(question,criterion='',extra={})=>interpretZiweiQuestion({question,criterion,task:'structure',referenceDate:'2026-12-15',...extra});
const annotation=(r,index,role)=>({question:r.text,id:r.backgroundParts[index].id,text:r.backgroundParts[index].text,role});

test('明确不问的事件与期限不再进入本次标准、主题或依据范围，原句单独保留',()=>{
 const q='不问2028年晋升，只问2027年能否实际入职？',r=read(q,'2027年实际入职');
 assert.equal(r.text,q);assert.deepEqual(r.requestedEvents.map(e=>e.id),['onboard']);assert.deepEqual(r.years,[2027]);assert.deepEqual(r.knownEvents,[]);assert.equal(r.excludedParts.length,1);assert.equal(r.excludedParts[0].text,'不问2028年晋升');assert.equal(r.excludedParts[0].role,'excluded');assert.equal(r.excludedParts[0].manual,false);assert.equal(r.definitionReview.status,'corresponding');assert.doesNotMatch(r.answer,/待回答的是正式晋升|标准尚未对应/);
 const c=reviewZiweiQuestionContext({result:r,topicId:'home',date:'2027-06-15'});assert.deepEqual(c.unmatched.map(e=>e.id),['onboard']);assert.ok(c.targets.every(t=>!t.date.startsWith('2028')));
 const e=reviewZiweiEventEvidence({interpretation:r,synthesis:{status:'ready',findings:[],evidence:[]},topicId:'career',date:'2027-06-15'});assert.deepEqual(e.events.map(e=>e.id),['onboard']);assert.equal(e.events[0].outcomeStatus,'unresolved');
});

test('不是问订婚而是问领证时，同一类别只核对真正所问阶段',()=>{
 for(const q of ['不是问订婚，而是问2027年能否领证？','不是问订婚而是问2027年能否领证？','我这次不是想问订婚而是想问2027年领证']){
  const r=read(q,'2027年完成婚姻登记');assert.deepEqual(r.requestedEvents.map(e=>e.id),['marry']);assert.equal(r.definitionReview.status,'corresponding');assert.deepEqual(r.definitionReview.rows[0].questionStages,['婚姻登记']);assert.equal(r.excludedParts.length,1,q);assert.doesNotMatch(r.inquiryText,/订婚/);
 }
});

test('保护不想问等原文，保留对过去年份的明确询问，不升级成已发生背景',()=>{
 const structure=read('我这次不想问能不能升职，只想了解收入与储备的传统结构');assert.equal(structure.excludedParts[0].text,'我这次不想问能不能升职');assert.equal(structure.taskLabel,'结构解释');assert.equal(structure.needsEventDefinition,false);assert.deepEqual(structure.requestedEvents,[]);
 for(const q of ['我已经决定不问晋升只问2025年入职','不是想问晋升而是想问2025年入职','不问晋升只看2025年入职','我想问2025年入职','请问2025年领证']){
  const r=read(q);assert.equal(r.knownEvents.length,0,q);assert.ok(r.requestedEvents.length,q);assert.deepEqual(r.years,[2025],q);
 }
});

test('否定结果、假设、双重否定与不只问不被误当明确排除',()=>{
 for(const q of ['2027年会不会不晋升？','2025年会不会不晋升？','如果2027年不晋升怎么办？','不是不问2025年晋升','我不只问晋升，还想知道2027年加薪','我不是不想问晋升，2027年能升职吗？']){
  const r=read(q);assert.equal(r.excludedParts.length,0,q);assert.ok(r.requestedEvents.some(e=>e.id==='promotion'),q);assert.equal(r.knownEvents.length,0,q);
 }
 assert.ok(read('我不想离职，2027年会被裁员吗？').requestedEvents.some(e=>e.id==='resign'));
});

test('非事件的明确不问内容不触发动机或上次解释复查，显式复查任务继续优先',()=>{
 for(const q of ['我不想问他是否喜欢我，只问2027年能否实际入职？','这次不问上次解释哪里错了，只问2027年能否实际入职？']){
  const r=read(q,'2027年实际入职');assert.equal(r.isMind,false);assert.equal(r.isExplanationReview,false);assert.equal(r.taskLabel,'具体事件');assert.equal(r.excludedParts.length,1);assert.equal(r.excludedParts[0].eventIds.length,0);
 }
 const review=read('这次不问晋升','',{task:'explanation-review'});assert.equal(review.isExplanationReview,true);assert.equal(review.taskLabel,'解释复查');
 assert.equal(read('这次不问晋升','',{task:'review'}).taskLabel,'排盘复查');
});

test('只剩不问的内容时请求澄清范围，不从旧标准产生事件或年份',()=>{
 for(const task of ['structure','event','decision']){
  const r=read('这次不问晋升','2029年收到正式晋升通知',{task});assert.equal(r.scopeUnspecified,true);assert.equal(r.taskLabel,'范围待明确');assert.deepEqual(r.requestedEvents,[]);assert.equal(r.needsEventDefinition,false);assert.equal(r.criterionActive,false);assert.deepEqual(r.years,[]);assert.deepEqual(r.definitionReview.rows,[]);assert.match(r.answer,/尚无待回答/);assert.match(r.missing.join(''),/补充这次要问什么/);assert.equal(r.criterion,'2029年收到正式晋升通知');
 }
});

test('逐句手动不问与恢复自动可纠正理解，标注仍绑定整题和原句',()=>{
 const q='2027年能实际入职吗？',base=read(q),a=annotation(base,0,'excluded'),before=JSON.stringify(a),r=read(q,'2029年实际入职',{backgroundOverrides:[a]});assert.equal(r.scopeUnspecified,true);assert.equal(r.excludedParts[0].manual,true);assert.equal(r.knownEvents.length,0);assert.equal(r.excludedParts[0].warning,'');assert.equal(JSON.stringify(a),before);assert.deepEqual(read(q,'',{backgroundOverrides:[]}),base);assert.equal(read('2028年能实际入职吗？','',{backgroundOverrides:[a]}).excludedParts.length,0);
 const explicit=read('不问晋升，只问2027年实际入职吗？'),restored=read(explicit.text,'',{backgroundOverrides:[annotation(explicit,0,'question')]});assert.ok(restored.requestedEvents.some(e=>e.id==='promotion'));assert.equal(restored.backgroundParts[0].automaticRole,'excluded');assert.equal(restored.excludedParts.length,0);
});

test('真实主界面接受本次不问及非事件排除的安全纠正，不允许把非事件标成已发生',()=>{
 const h=professionalLifecycle(),s=h.state;try{
  s.question.value='我不想问他是否喜欢我，只问2027年实际入职吗？';const r=s.questionIntent.value,p=annotation(r,0,'question');s.setBackgroundRole(p);assert.equal(s.questionIntent.value.isMind,true);assert.equal(s.questionIntent.value.excludedParts.length,0);s.setBackgroundRole({...p,role:'occurred'});assert.equal(s.questionIntent.value.knownEvents.length,0);s.setBackgroundRole({...p,role:'auto'});assert.equal(s.questionIntent.value.isMind,false);
  s.setBackgroundRole(annotation(s.questionIntent.value,1,'excluded'));assert.equal(s.questionIntent.value.scopeUnspecified,true);s.periodDate.value='2027-06-15';assert.equal(s.questionIntent.value.scopeUnspecified,true);s.question.value='2028年实际入职吗？';assert.equal(s.backgroundOverrides.value.length,0);assert.equal(s.questionIntent.value.scopeUnspecified,false);
 }finally{h.unmount();}
});
