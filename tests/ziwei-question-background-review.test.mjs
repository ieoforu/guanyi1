import test from 'node:test';
import assert from 'node:assert/strict';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {reviewZiweiQuestionContext} from '../src/ziweiQuestionContext.js';
import {professionalLifecycle} from './ziwei-professional-lifecycle-fixture.mjs';
const read=(question,backgroundOverrides=[])=>interpretZiweiQuestion({question,backgroundOverrides,task:'event',referenceDate:'2026-12-11'});
const annotation=(r,index,role)=>({question:r.text,id:r.backgroundParts[index].id,text:r.backgroundParts[index].text,role});

test('逐句展示自动识别来由，保留完整原问题、完成背景与待回答部分',()=>{
 const q='2024年已收到录用通知，2027年能实际入职吗？',r=read(q);
 assert.equal(r.text,q);assert.deepEqual(r.backgroundParts.map(p=>[p.automaticRole,p.role,p.manual]),[['occurred','occurred',false],['question','question',false]]);
 assert.match(r.backgroundParts[0].reason,/用户说明/);assert.match(r.backgroundParts[1].text,/2027年/);assert.equal(r.knownEvents[0].annotation,undefined);
 assert.deepEqual(r.requestedEvents.map(e=>e.id),['onboard']);assert.deepEqual(r.years,[2027]);
 const history=read('2024年入职');assert.match(history.backgroundParts[0].reason,/过去时间.*核对是否已经完成/);
});
test('将自动背景改为待回答后，年份与主题入口按新用途重算',()=>{
 const q='2025年入职，2027年领证吗？',initial=read(q),r=read(q,[annotation(initial,0,'question')]);
 assert.equal(r.text,q);assert.equal(r.knownEvents.length,0);assert.equal(r.backgroundParts[0].automaticRole,'occurred');assert.equal(r.backgroundParts[0].role,'question');assert.equal(r.backgroundParts[0].manual,true);
 assert.deepEqual(r.requestedEvents.map(e=>e.id).sort(),['onboard','marry'].sort());assert.deepEqual(r.years,[2025,2027]);
 const c=reviewZiweiQuestionContext({result:r,topicId:'marriage',date:'2026-01-15'});assert.ok(c.unmatched.some(e=>e.id==='onboard'));assert.ok(c.targets.some(t=>t.date.startsWith('2025')));
});
test('本人标注完成或安排始终带未核身份，安排不混为完成，疑问原文仍提示核对',()=>{
 const q='2027年能入职吗？',initial=read(q);
 for(const [role,status] of [['occurred','reported-occurred'],['planned','reported-planned']]){
  const r=read(q,[annotation(initial,0,role)]);assert.equal(r.text,q);assert.equal(r.knownEvents[0].status,status);assert.equal(r.knownEvents[0].annotation,'user-selected');assert.equal(r.requestedEvents.length,0);assert.deepEqual(r.years,[]);
  assert.match(r.backgroundParts[0].reason,/本人标注.*未.*核实/);assert.match(r.backgroundParts[0].warning,/疑问或未确认/);assert.match(r.backgroundBoundary,/不计作命盘推断结果/);
 }
});
test('标注同时绑定整段问题、分句位置与原句，旧标注或重复标注不改变新问题',()=>{
 const q='2025年入职，2027年领证吗？',r=read(q),a=annotation(r,0,'question');
 for(const changed of ['2025年入职，2028年领证吗？','2027年领证吗，2025年入职','2025年正式入职，2027年领证吗？'])assert.ok(read(changed,[a]).backgroundParts.every(p=>!p.manual),changed);
 for(const overrides of [[{...a,id:'clause:9'}],[{...a,text:'入职'}],[{...a,role:'verified'}],[a,a],null,{...a}])assert.ok(read(q,overrides).backgroundParts.every(p=>!p.manual));
 const generic=read('最近心情如何？');assert.equal(generic.backgroundParts[0].eventIds.length,0);assert.equal(read(generic.text,[annotation(generic,0,'occurred')]).inquiryText,generic.inquiryText);
});
test('同类事件的背景与待问阶段可独立标注，恢复自动后不残留手动身份',()=>{
 const q='已经通过初试，2027年复试能通过吗？',base=read(q),a=annotation(base,0,'question'),r=read(q,[a]);
 assert.equal(r.knownEvents.length,0);assert.equal(r.requestedEvents.filter(e=>e.id==='exam').length,1);assert.match(r.inquiryText,/初试/);assert.match(r.inquiryText,/复试/);
 const restored=read(q,[]);assert.deepEqual(restored,base);assert.equal(restored.knownEvents[0].eventId,'exam');assert.equal(restored.requestedEvents[0].id,'exam');
});
test('真实主界面处理标注与恢复自动，浏览日期和主题不抹除本题标注，改题或改任务清除',()=>{
 const {state:s,unmount}=professionalLifecycle();
 try{
  s.question.value='2025年入职，2027年领证吗？';const payload=annotation(s.questionIntent.value,0,'question');s.setBackgroundRole(payload);
  assert.equal(s.backgroundOverrides.value.length,1);assert.equal(s.questionIntent.value.knownEvents.length,0);assert.equal(s.question.value,payload.question);
  s.periodDate.value='2027-03-01';s.topic.value='marriage';s.criterion.value='2027年领证';assert.equal(s.questionIntent.value.backgroundParts[0].manual,true);
  s.setBackgroundRole({...payload,role:'auto'});assert.equal(s.backgroundOverrides.value.length,0);assert.equal(s.questionIntent.value.knownEvents[0].eventId,'onboard');
  s.setBackgroundRole(payload);s.question.value='2025年入职，2028年领证吗？';assert.equal(s.backgroundOverrides.value.length,0);s.setBackgroundRole(payload);assert.equal(s.backgroundOverrides.value.length,0);
  const next=annotation(s.questionIntent.value,0,'question');s.setBackgroundRole(next);s.task.value='decision';assert.equal(s.backgroundOverrides.value.length,0);
  s.setBackgroundRole(annotation(s.questionIntent.value,0,'question'));s.clear();assert.equal(s.question.value,'');assert.equal(s.backgroundOverrides.value.length,0);assert.deepEqual(s.questionIntent.value.backgroundParts,[]);
 }finally{unmount();}
});
test('真实主界面拒绝非法用途、错句、缺少整题身份和未识别事件的标注',()=>{
 const {state:s,unmount}=professionalLifecycle();try{
  s.question.value='2025年入职，心情如何？';const p=annotation(s.questionIntent.value,0,'question');
  for(const value of [null,{...p,question:undefined},{...p,text:'入职'},{...p,role:'verified'},annotation(s.questionIntent.value,1,'occurred')])s.setBackgroundRole(value);
  assert.equal(s.backgroundOverrides.value.length,0);assert.equal(s.questionIntent.value.backgroundParts[0].manual,false);
 }finally{unmount();}
});
