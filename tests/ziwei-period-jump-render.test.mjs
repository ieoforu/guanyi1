import {fixture,nextTick,shallowReactive,mountDOM} from './solid-harness.mjs';
import test from 'node:test';import assert from 'node:assert/strict';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import * as engine from '../src/ziweiQuestionPeriodReading.js';
import * as selection from '../src/ziweiQuestionPeriodComparisonTargets.js';
const Reader=fixture('ZiweiQuestionPeriodReading');
test('实际期限段按钮发出更新日期、流月层及查询控件定位，取消结果后入口消失',async()=>{
 const events=[],segment={id:'one',start:'2028-04-01',end:'2028-04-24',status:'ready',age:39,scopes:[{key:'monthly',ganzhi:'丙辰',name:'流月',summary:'本段已核位置',focus:[]}],changedLayers:[],interactions:[]};let state;
 const Wrapped={...Reader,setup(props,ctx){state=Reader.setup(props,ctx);state.result.value={year:2028,requestedDays:30,availableDays:30,segments:[segment],boundary:'分段不作事件结果'};return state;}};
 // Supply the real compiled template with controlled existing result state;
 // this test exercises its click payload, not another copy of the template.
 const packet=buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'}),interpretation=interpretZiweiQuestion({question:'2028年4月能收到正式录取通知书吗？',criterion:'2028年4月实际收到正式录取通知书',referenceDate:'2026-12-11'});
 const props=shallowReactive({date:'2027-12-28',timeIndex:0,topicId:'study',interpretation,packet,candidate:packet.candidates[0]}),root=document.createElement('div');props.onSelectDate=v=>events.push(v); const app=mountDOM(()=>Wrapped.setup(props,{}).mountView(),root);const collect=(n,type)=>[...n.querySelectorAll(type)];try{
  assert.ok(state);
  const buttons=collect(root,'button');
  const jump=buttons.find(n=>n.textContent==='查看 2028-04-01 完整盘面与来源');
  assert.ok(jump);const origin=jump.closest('.zqp');assert.ok(origin);jump.click();assert.deepEqual(events,[{date:'2028-04-01',scope:'monthly',destination:'query',returnElement:origin}]);state.clear();await nextTick();assert.equal(collect(root,'button').some(n=>n.textContent==='查看 2028-04-01 完整盘面与来源'),false);
 }finally{app.unmount();}
});
