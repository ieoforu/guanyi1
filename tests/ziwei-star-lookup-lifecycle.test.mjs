import test from 'node:test';import assert from 'node:assert/strict';import {professionalLifecycle,setProfessionalInput} from './ziwei-professional-lifecycle-fixture.mjs';
test('真实主界面定位原位并打开细读，确保所查辅星或杂曜在盘面可见，保留本次问题与运限',async()=>{
 const {state:s,unmount}=professionalLifecycle();try{
  await setProfessionalInput(s);s.question.value='2027年能入职吗？';s.topic.value='money';s.scope.value='monthly';s.tab.value='topic';s.view.value='simple';const packet=s.packet.value,periods=s.periods.value,date=s.periodDate.value,reference=s.questionReferenceDate.value,calls=[];s.chartElement.value={querySelector:selector=>({focus:options=>calls.push(['focus',selector,options]),scrollIntoView:options=>calls.push(['scroll',options])})};
  const support=s.starLookup.value.rows.find(r=>r.kind==='support');await s.selectStar(support);assert.equal(s.selectedBranch.value,support.branchIndex);assert.equal(s.tab.value,'reading');assert.equal(s.view.value,'standard');assert.equal(s.scope.value,'monthly');assert.equal(calls[0][1],`[data-branch-index="${support.branchIndex}"]`);assert.deepEqual(calls[0][2],{preventScroll:true});assert.equal(s.packet.value,packet);assert.equal(s.periods.value,periods);assert.equal(s.periodDate.value,date);assert.equal(s.questionReferenceDate.value,reference);assert.equal(s.question.value,'2027年能入职吗？');assert.equal(s.topic.value,'money');
  const adjective=s.starLookup.value.rows.find(r=>r.kind==='adjective');await s.selectStar(adjective);assert.equal(s.view.value,'all');assert.equal(s.selectedBranch.value,adjective.branchIndex);
 }finally{unmount();}
});
test('重新排盘即使候选id相同也拒绝旧结果，只允许新记录跳转',async()=>{
 const {state:s,unmount}=professionalLifecycle();try{
  await setProfessionalInput(s);const old=s.starLookup.value.rows.find(r=>r.kind==='major'),id=s.candidate.value.id;await setProfessionalInput(s,{algorithm:'default'});assert.equal(s.candidate.value.id,id);s.tab.value='topic';const before=s.selectedBranch.value;await s.selectStar(old);assert.equal(s.selectedBranch.value,before);assert.equal(s.tab.value,'topic');await s.selectStar(s.starLookup.value.rows.find(r=>r.name===old.name));assert.equal(s.tab.value,'reading');
 }finally{unmount();}
});
test('清空发生在定位渲染等待期间时不再聚焦旧盘，也不恢复旧结果',async()=>{
 const {state:s,unmount}=professionalLifecycle();try{let focused=0;await setProfessionalInput(s);s.chartElement.value={querySelector:()=>({focus:()=>focused++,scrollIntoView(){}})};const pending=s.selectStar(s.starLookup.value.rows[0]);s.clear();await pending;assert.equal(focused,0);assert.equal(s.packet.value,null);assert.equal(s.selectedBranch.value,null);assert.deepEqual(s.starLookup.value.rows,[]);}finally{unmount();}
});
test('原位在同一对象内被损坏或结果对象被伪造时，真实主界面不跳宫或换细读页',async()=>{
 const {state:s,unmount}=professionalLifecycle();try{await setProfessionalInput(s);const row=s.starLookup.value.rows.find(r=>r.name==='紫微');s.tab.value='topic';const branch=s.selectedBranch.value;await s.selectStar({...row});assert.equal(s.tab.value,'topic');s.candidate.value.chart.palaces.flatMap(p=>p.majorStars).find(s=>s.name===row.name).branchIndex=-1;await s.selectStar(row);assert.equal(s.selectedBranch.value,branch);assert.equal(s.tab.value,'topic');}finally{unmount();}
});
