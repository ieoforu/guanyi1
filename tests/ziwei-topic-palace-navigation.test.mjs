import test from 'node:test';import assert from 'node:assert/strict';
import {buildProfessionalChart} from '../src/ziweiProfessionalChart.js';import {PROFESSIONAL_TOPICS} from '../src/ziweiTopicCatalog.js';import {resolveZiweiTopicPalaceNavigation as resolve} from '../src/ziweiTopicPalaceNavigation.js';
import {professionalLifecycle} from './ziwei-professional-lifecycle-fixture.mjs';
const request=(s,name)=>({candidate:s.candidate.value,topicId:s.topic.value,branchIndex:s.chart.value.palaces.find(p=>p.name===name).branchIndex});
function heading(s){const calls=[];s.palaceReadingElement.value={isConnected:true,focus:o=>calls.push(['focus',o]),scrollIntoView:o=>calls.push(['scroll',o])};return calls;}
const focusCalls=[['focus',{preventScroll:true}],['scroll',{block:'start',behavior:'auto'}]];

test('十四主题只进入本主题当前候选的本命宫位，不把同名他盘或非主题宫位混入',()=>{
 const c=buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'}).candidates[0],before=JSON.stringify(c);
 for(const topic of PROFESSIONAL_TOPICS)for(const p of c.chart.palaces){
  const r=resolve(c,topic.id,{candidate:c,topicId:topic.id,branchIndex:p.branchIndex});
  assert.equal(r.status,topic.palaces.includes(p.name)?'ready':'held');if(r.status==='ready'){assert.equal(r.palaceName,p.name);assert.equal(r.topicName,topic.name);assert.equal(r.candidate,c);}
 }
 for(const req of [{candidate:{...c},topicId:'career',branchIndex:0},{candidate:c,topicId:'study',branchIndex:0},{candidate:c,topicId:'career',branchIndex:'0'},{candidate:c,topicId:'career',branchIndex:12},null])assert.equal(resolve(c,'career',req).status,'held');
 assert.equal(resolve(c,'unknown',{candidate:c,topicId:'unknown',branchIndex:0}).status,'held');assert.equal(JSON.stringify(c),before);
});

test('实际主盘进入细读后定位标题，保留问题与查询，再等待新主题内容载入后回到原入口',async()=>{
 const h=professionalLifecycle(),s=h.state;try{
  s.tab.value='topic';s.topic.value='career';s.question.value='明年能正式晋升吗？';s.criterion.value='收到正式职级书面通知';s.periodDate.value='2027-06-15';s.periodTime.value=4;s.scope.value='yearly';
  const q=s.questionIntent.value,p=s.packet.value,c=s.candidate.value,hits=heading(s),r=request(s,'官禄');await s.openTopicPalace(r);
  assert.equal(s.tab.value,'reading');assert.equal(s.selectedBranch.value,r.branchIndex);assert.equal(s.candidate.value,c);assert.equal(s.packet.value,p);assert.equal(s.questionIntent.value,q);assert.equal(s.scope.value,'yearly');assert.equal(s.periodDate.value,'2027-06-15');assert.equal(s.periodTime.value,4);assert.deepEqual(hits,focusCalls);assert.equal(s.topicPalaceReturn.value.palaceName,'官禄');
  const back=[];s.returnToTopicPalace();assert.equal(s.tab.value,'topic');assert.equal(s.topicReturnPending.value,true);assert.equal(back.length,0);
  s.topicContentElement.value={querySelector:selector=>{assert.equal(selector,'[data-topic-branch="'+r.branchIndex+'"]');return {isConnected:true,focus:o=>back.push(['focus',o]),scrollIntoView:o=>back.push(['scroll',o])};}};
  s.topicPanelReady({kind:'compare'});assert.equal(back.length,0);s.topicPanelReady({kind:'topic'});assert.deepEqual(back,focusCalls);assert.equal(s.topicPalaceReturn.value,null);assert.equal(s.topicReturnPending.value,false);s.topicPanelReady({kind:'topic'});assert.equal(back.length,2);
 }finally{h.unmount();}
});

test('无效入口和已经离开主题后的旧点击均不改主盘状态',async()=>{
 const h=professionalLifecycle(),s=h.state;try{s.tab.value='topic';const before=[s.selectedId.value,s.selectedBranch.value,s.tab.value,s.periodDate.value];await s.openTopicPalace({});assert.deepEqual([s.selectedId.value,s.selectedBranch.value,s.tab.value,s.periodDate.value],before);assert.match(s.notice.value,/入口已变化/);
  const old=request(s,'官禄');s.demo();await s.openTopicPalace(old);assert.equal(s.topicPalaceReturn.value,null);s.tab.value='reading';const current=s.selectedBranch.value;await s.openTopicPalace(request(s,'官禄'));assert.equal(s.selectedBranch.value,current);assert.equal(s.topicPalaceReturn.value,null);
 }finally{h.unmount();}
});

test('进入细读等待渲染时改问题、候选、宫位或查询，不复活返回位置或抢回焦点',async()=>{
 for(const change of [s=>s.question.value='更换问题',s=>s.criterion.value='更换发生标准',s=>s.realContext.value='更换选项',s=>s.questionReferenceDate.value='2027-01-01',s=>s.topic.value='study',s=>s.periodDate.value='2027-01-01',s=>s.periodTime.value=12,s=>s.scope.value='yearly',s=>s.tab.value='topic',s=>s.selectedBranch.value=(s.selectedBranch.value+1)%12,s=>s.demo(),s=>s.clear()]){
  const h=professionalLifecycle(),s=h.state;try{s.tab.value='topic';const hits=heading(s),pending=s.openTopicPalace(request(s,'官禄'));change(s);await pending;assert.equal(hits.length,0);assert.equal(s.topicPalaceReturn.value,null);}finally{h.unmount();}
 }
});

test('返回载入过程中条件改变或页签离开时，晚到就绪事件不能定位旧主题',async()=>{
 for(const change of [s=>s.question.value='新问题',s=>s.topic.value='study',s=>s.periodTime.value=12,s=>s.tab.value='flight',s=>s.demo()]){
  const h=professionalLifecycle(),s=h.state;try{s.tab.value='topic';heading(s);await s.openTopicPalace(request(s,'官禄'));s.returnToTopicPalace();let hits=0;s.topicContentElement.value={querySelector:()=>({isConnected:true,focus:()=>hits++,scrollIntoView(){}})};change(s);s.topicPanelReady({kind:'topic'});assert.equal(hits,0);assert.equal(s.topicReturnPending.value,false);}finally{h.unmount();}
 }
});

test('现实比较草稿卸载的就绪状态重置不取消导航，但用户改问题和任务仍取消',async()=>{
 const h=professionalLifecycle(),s=h.state;try{
  s.topic.value='career';s.tab.value='topic';s.task.value='decision';s.question.value='留职还是换岗？';s.decisionContextReady.value=true;const hits=heading(s),pending=s.openTopicPalace(request(s,'官禄'));s.decisionContextReady.value=false;await pending;assert.deepEqual(hits,focusCalls);assert.ok(s.topicPalaceReturn.value);s.returnToTopicPalace();assert.equal(s.topicReturnPending.value,true);s.task.value='structure';assert.equal(s.topicReturnPending.value,false);
 }finally{h.unmount();}
});

test('缺失返回节点、手动换页签和卸载清除位置；重复打开只定位最新请求',async()=>{
 const h=professionalLifecycle(),s=h.state;let stopped=false;try{
  s.tab.value='topic';heading(s);await s.openTopicPalace(request(s,'官禄'));s.returnToTopicPalace();s.topicContentElement.value={querySelector:()=>null};s.topicPanelReady({kind:'topic'});assert.equal(s.topicPalaceReturn.value,null);
  const hits=heading(s),one=s.openTopicPalace(request(s,'官禄'));s.tab.value='topic';const two=s.openTopicPalace(request(s,'命宫'));await Promise.all([one,two]);assert.deepEqual(hits,focusCalls);assert.equal(s.topicPalaceReturn.value.palaceName,'命宫');
  s.returnToTopicPalace();let back=0;s.topicContentElement.value={querySelector:()=>({isConnected:true,focus:()=>back++,scrollIntoView(){}})};h.unmount();stopped=true;s.topicPanelReady({kind:'topic'});s.returnToTopicPalace();assert.equal(back,0);assert.equal(s.topicPalaceReturn.value,null);assert.equal(s.topicReturnPending.value,false);
 }finally{if(!stopped)h.unmount();}
});
