import {nextTick} from "./solid-harness.mjs";
import test from 'node:test';import assert from 'node:assert/strict';
import {professionalLifecycle} from './ziwei-professional-lifecycle-fixture.mjs';
const source=()=>{const calls=[],summary={focus:o=>calls.push(['focus',o]),scrollIntoView:o=>calls.push(['scroll',o])},element={isConnected:true,open:false,querySelector:selector=>{assert.equal(selector,'summary');return summary;}};return {element,calls};};
const attachQuery=s=>s.periodDateElement.value={isConnected:true,focus(){},scrollIntoView(){}};
test('问题解析只跟随问题与参考日期等语义输入，不随日期、运限或出生候选浏览重建',async()=>{
 const h=professionalLifecycle(),s=h.state;
 try{
  s.topic.value='study';s.question.value='明年4月能收到正式录取通知书吗？';s.criterion.value='明年4月实际收到正式录取通知书';s.questionReferenceDate.value='2026-12-11';await nextTick();const original=s.questionIntent.value;
  await s.selectTiming({date:'2028-04-01',scope:'monthly'});assert.equal(s.questionIntent.value,original);s.scope.value='yearly';s.calculatePeriod();assert.equal(s.questionIntent.value,original);s.demo();assert.equal(s.questionIntent.value,original);
  s.questionReferenceDate.value='2027-01-01';assert.notEqual(s.questionIntent.value,original);assert.deepEqual(s.questionIntent.value.years,[2028]);const next=s.questionIntent.value;s.topic.value='career';assert.notEqual(s.questionIntent.value,next);
 }finally{h.unmount();}
});
test('段首打开盘面后可返回原期限阅读，并只在本页面保留导航位置',async()=>{
 const h=professionalLifecycle(),s=h.state,{element,calls}=source();attachQuery(s);
 try{
  s.tab.value='topic';await s.selectTiming({date:'2028-04-01',scope:'monthly',destination:'query',returnElement:element});assert.ok(s.periodReturnElement.value);s.returnToPeriodReading();assert.equal(element.open,true);assert.deepEqual(calls,[['focus',{preventScroll:true}],['scroll',{block:'start',behavior:'auto'}]]);
  calls.length=0;await s.selectTiming({date:'2028-04-02',scope:'daily'});s.returnToPeriodReading();assert.equal(calls.length,2);
  element.isConnected=false;calls.length=0;s.returnToPeriodReading();assert.equal(calls.length,0);assert.equal(s.periodReturnElement.value,null);
 }finally{h.unmount();}
});
test('真实条件改变、离开主题或卸载后移除旧返回位置，不跳到另一候选的旧节点',async()=>{
 for(const change of [s=>s.question.value='改问2029年能否晋升',s=>s.questionReferenceDate.value='2027-01-01',s=>s.periodTime.value=12,s=>s.topic.value='study',s=>s.tab.value='reading',s=>s.demo()]){
  const h=professionalLifecycle(),s=h.state,{element,calls}=source();attachQuery(s);
  try{s.tab.value='topic';await s.selectTiming({date:'2028-04-01',scope:'monthly',destination:'query',returnElement:element});change(s);assert.equal(s.periodReturnElement.value,null);s.returnToPeriodReading();assert.equal(calls.length,0);}finally{h.unmount();}
 }
 const h=professionalLifecycle(),s=h.state,{element,calls}=source();attachQuery(s);await s.selectTiming({date:'2028-04-01',scope:'monthly',destination:'query',returnElement:element});h.unmount();s.returnToPeriodReading();assert.equal(calls.length,0);assert.equal(s.periodReturnElement.value,null);
});
test('盘面跳转尚在等待渲染时改问题、标准或页面，不恢复旧返回入口或抢回焦点',async()=>{
 for(const change of [s=>s.question.value='2029年能否晋升',s=>s.criterion.value='2029年正式职级提高',s=>s.questionReferenceDate.value='2027-01-01',s=>s.topic.value='study',s=>s.tab.value='reading']){
  const h=professionalLifecycle(),s=h.state,{element,calls}=source(),focus=[];s.periodDateElement.value={isConnected:true,focus:()=>focus.push('focus'),scrollIntoView:()=>focus.push('scroll')};
  try{s.tab.value='topic';const pending=s.selectTiming({date:'2028-04-01',scope:'monthly',destination:'query',returnElement:element});change(s);await pending;assert.equal(s.periodReturnElement.value,null);assert.equal(focus.length,0);s.returnToPeriodReading();assert.equal(calls.length,0);}finally{h.unmount();}
 }
});
