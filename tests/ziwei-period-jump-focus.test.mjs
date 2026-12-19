import test from 'node:test';import assert from 'node:assert/strict';
import {professionalLifecycle} from './ziwei-professional-lifecycle-fixture.mjs';
const attach=s=>{const calls=[];s.periodDateElement.value={isConnected:true,focus:options=>calls.push(['focus',options]),scrollIntoView:options=>calls.push(['scroll',options])};return calls;};

test('完整盘面入口在成功更新后定位查询控件，普通日期浏览保留当前位置',async()=>{
 const h=professionalLifecycle(),s=h.state,calls=attach(s);
 try{
  s.question.value='2028年4月能收到正式录取通知书吗？';s.topic.value='study';s.periodTime.value=12;
  await s.selectTiming({date:'2028-04-01',scope:'monthly',destination:'query'});
  assert.equal(s.periodDate.value,'2028-04-01');assert.equal(s.scope.value,'monthly');assert.ok(s.periods.value.monthly);assert.equal(s.periodTime.value,12);
  assert.deepEqual(calls,[['focus',{preventScroll:true}],['scroll',{block:'center',behavior:'auto'}]]);
  assert.equal(s.topic.value,'study');assert.match(s.question.value,/正式录取/);
  calls.length=0;await s.selectTiming({date:'2028-04-02',scope:'daily'});assert.equal(s.periodDate.value,'2028-04-02');assert.equal(s.scope.value,'daily');assert.equal(calls.length,0);
 }finally{h.unmount();}
});

test('跳转目标无效时保留原查询和已算层次，不聚焦到错误日期',async()=>{
 const h=professionalLifecycle(),s=h.state,calls=attach(s);
 try{
  await s.selectTiming({date:'2028-04-01',scope:'monthly'});const before={date:s.periodDate.value,periods:s.periods.value,scope:s.scope.value,hour:s.periodTime.value};
  for(const payload of [{date:'2028-02-30',scope:'monthly'},{date:'1950-01-01',scope:'daily'},{date:'2100-01-01',scope:'yearly'},{date:'2028-04-02',scope:'toString'},null]){
   await s.selectTiming({...payload,destination:'query'});assert.equal(s.periodDate.value,before.date);assert.equal(s.periods.value,before.periods);assert.equal(s.scope.value,before.scope);assert.equal(s.periodTime.value,before.hour);assert.match(s.periodError.value,/本次未切换盘面/);
  }
  assert.equal(calls.length,0);
 }finally{h.unmount();}
});

test('更新后的渲染等待期间更换候选、日期、时辰、盘面或卸载不再夺回焦点',async()=>{
 for(const change of [s=>s.demo(),s=>s.periodDate.value='2028-04-03',s=>s.periodTime.value=12,s=>s.scope.value='origin',(_s,h)=>h.unmount(),s=>s.periodDateElement.value.isConnected=false]){
  const h=professionalLifecycle(),s=h.state,calls=attach(s);
  try{const pending=s.selectTiming({date:'2028-04-01',scope:'monthly',destination:'query'});change(s,h);await pending;assert.equal(calls.length,0);}finally{h.unmount();}
 }
 const h=professionalLifecycle(),s=h.state,calls=attach(s);
 try{const first=s.selectTiming({date:'2028-04-01',scope:'monthly',destination:'query'}),second=s.selectTiming({date:'2028-04-02',scope:'daily',destination:'query'});await Promise.all([first,second]);assert.equal(s.periodDate.value,'2028-04-02');assert.equal(s.scope.value,'daily');assert.equal(calls.length,2);}finally{h.unmount();}
});
