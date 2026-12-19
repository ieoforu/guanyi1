import test from 'node:test';import assert from 'node:assert/strict';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';
import {createZiweiNatalPairNavigation as create,resolveZiweiNatalPairNavigation as resolve,canOpenZiweiNatalPairSide as canOpen} from '../src/ziweiNatalPairNavigation.js';
import {professionalLifecycle,setProfessionalInput} from './ziwei-professional-lifecycle-fixture.mjs';
const input={date:'2000-01-01',time:'10:59',rangeEnd:'2000-01-01T13:01',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'};
const packet=()=>buildProfessionalChart(input),request=p=>create(p,p.candidates[2].id,p.candidates[1].id);
test('导航按当前原始候选对象与同一物理地支定位，不把两侧不同宫名当同一宫',()=>{
 const p=packet(),r=request(p),row=r.review.rows[0],before=JSON.stringify(p);assert.equal(canOpen(r,0),true);assert.equal(canOpen(r,1),true);
 const a=resolve(p,r,row,0),b=resolve(p,r,row,1);assert.equal(a.status,'ready');assert.equal(b.status,'ready');assert.equal(a.candidate,p.candidates[2]);assert.equal(b.candidate,p.candidates[1]);assert.equal(a.branchIndex,row.branchIndex);assert.equal(b.branchIndex,row.branchIndex);assert.equal(JSON.stringify(p),before);
});
test('复制请求或条目、旧packet、同id新候选及时间基准外部候选均不能冒充当前入口',()=>{
 const p=packet(),r=request(p),row=r.review.rows[0];
 for(const [a,b,c,i] of [[p,{...r},row,0],[p,r,{...row},0],[packet(),r,row,0],[p,r,row,2]])assert.equal(resolve(a,b,c,i).status,'held');
 p.candidates[2]={...p.candidates[2]};assert.equal(resolve(p,r,row,0).status,'held');
 const external={...packet(),kind:'guanyi.ziwei.time-basis-comparison'},e=request(external);assert.equal(resolve(external,e,e.review.rows[0],0).status,'held');
});
test('运行中的原位或采用资料改变，以及对照结果本身被改写时不继续跳转',()=>{
 for(const edit of [p=>p.candidates[2].chart.palaces[0].majorStars=[],p=>p.candidates[2].time.recordOffset='+09:00',p=>p.candidates[1].chart.rawDates.lunarDate.lunarDay=1,p=>p.candidates[2].decades[0].ageRange=[99,108],p=>p.input.time='12:00']){const p=packet(),r=request(p),row=r.review.rows[0];edit(p);assert.equal(resolve(p,r,row,0).status,'held');}
 const p=packet(),r=request(p),row=r.review.rows[0];row.facets[0].values[0].text='被改写';assert.equal(resolve(p,r,row,0).status,'held');
});
test('一侧资料待核只停用该侧完整主盘入口，另一侧仍可打开；缺主盘大限结构则拒绝',()=>{
 const p=packet();delete p.candidates[2].chart.palaces[0].adjectiveStars;const r=request(p);assert.equal(canOpen(r,0),false);assert.equal(canOpen(r,1),true);assert.equal(resolve(p,r,r.review.rows[0],0).status,'held');assert.equal(resolve(p,r,r.review.rows[0],1).status,'ready');
 const q=packet(),s=request(q);delete q.candidates[2].decades;assert.equal(resolve(q,s,s.review.rows[0],0).status,'held');
 const h=packet();h.candidates[2].chart.chineseDate='陈旧四柱';const t=request(h);assert.equal(canOpen(t,0),false);assert.equal(canOpen(t,1),true);
});
function source(){const calls=[],heading={focus:o=>calls.push(['focus',o]),scrollIntoView:o=>calls.push(['scroll',o])};return {calls,element:{isConnected:true,open:false,matches:s=>s==='.znp-branch',querySelector:s=>s==='summary'?heading:null}};}
async function host(){const h=professionalLifecycle();await setProfessionalInput(h.state,input);return h;}
const payload=(p,element)=>{const r=request(p);return {request:r,row:r.review.rows[0],index:0,returnElement:element};};
test('真实主盘从未选择候选进入正确地支细读，保留问题与查询，再返回原对照条目',async()=>{
 const h=await host(),s=h.state,back=source(),focus=[];try{
  s.question.value='明年能收到正式录取通知书吗？';s.topic.value='study';s.periodDate.value='2027-06-15';s.periodTime.value=4;s.scope.value='yearly';s.tab.value='topic';const q=s.questionIntent.value,p=s.packet.value,date=s.periodDate.value;
  s.palaceReadingElement.value={isConnected:true,focus:o=>focus.push(['focus',o]),scrollIntoView:o=>focus.push(['scroll',o])};await s.openNatalPairPalace(payload(p,back.element));
  assert.equal(s.candidate.value,p.candidates[2]);assert.equal(s.selectedBranch.value,0);assert.equal(s.tab.value,'reading');assert.equal(s.scope.value,'yearly');assert.equal(s.periodDate.value,date);assert.equal(s.periodTime.value,4);assert.equal(s.questionIntent.value,q);assert.equal(s.topic.value,'study');assert.ok(s.periods.value);assert.deepEqual(focus,[['focus',{preventScroll:true}],['scroll',{block:'start',behavior:'auto'}]]);assert.ok(s.natalPairReturn.value);
  s.returnToNatalPair();assert.equal(back.element.open,true);assert.deepEqual(back.calls,[['focus',{preventScroll:true}],['scroll',{block:'start',behavior:'auto'}]]);
 }finally{h.unmount();}
});
test('坏入口保留主盘状态；候选、问题或对照在等待渲染时改变，不抢回焦点或复活返回入口',async()=>{
 for(const change of [s=>s.clear(),s=>s.demo(),s=>s.question.value='改问其他问题',s=>s.tab.value='topic',s=>s.clearNatalPairReturn()]){const h=await host(),s=h.state;let focused=0;try{
  s.palaceReadingElement.value={isConnected:true,focus:()=>focused++,scrollIntoView(){}};const back=source(),pending=s.openNatalPairPalace(payload(s.packet.value,back.element));change(s);await pending;assert.equal(focused,0);assert.equal(s.natalPairReturn.value,null);
 }finally{h.unmount();}}
 const h=await host(),s=h.state;try{const before=[s.selectedId.value,s.selectedBranch.value,s.tab.value,s.periodDate.value];await s.openNatalPairPalace({});assert.deepEqual([s.selectedId.value,s.selectedBranch.value,s.tab.value,s.periodDate.value],before);assert.match(s.notice.value,/对照资料或候选已变化/);}finally{h.unmount();}
});
test('对照筛选清除返回位置，断开的源节点、后续换查询及卸载都不再定位旧节点',async()=>{
 const h=await host(),s=h.state,back=source();let stopped=false;try{
  s.palaceReadingElement.value={isConnected:true,focus(){},scrollIntoView(){}};await s.openNatalPairPalace(payload(s.packet.value,back.element));s.clearNatalPairReturn();s.returnToNatalPair();assert.equal(back.calls.length,0);
  await s.openNatalPairPalace(payload(s.packet.value,back.element));back.element.isConnected=false;s.returnToNatalPair();assert.equal(s.natalPairReturn.value,null);assert.equal(back.calls.length,0);back.element.isConnected=true;
  await s.openNatalPairPalace(payload(s.packet.value,back.element));s.periodTime.value=3;assert.equal(s.natalPairReturn.value,null);
  await s.openNatalPairPalace(payload(s.packet.value,back.element));h.unmount();stopped=true;s.returnToNatalPair();assert.equal(s.natalPairReturn.value,null);assert.equal(back.calls.length,0);
 }finally{if(!stopped)h.unmount();}
});
test('跨日候选使旧查询早于新生日时保留查询记录，回到本命并说明原因，仍可阅读正确原位',async()=>{
 const h=professionalLifecycle(),s=h.state;try{
  await setProfessionalInput(s,{date:'2000-01-01',time:'23:59',rangeEnd:'2000-01-02T00:01',dayBoundary:'midnight'});const p=s.packet.value;assert.equal(p.candidates.length,2);
  s.selectedId.value=p.candidates[0].id;s.periodDate.value='2000-01-01';s.periodTime.value=12;s.calculatePeriod();assert.ok(s.periods.value);s.scope.value='yearly';let focused=0;s.palaceReadingElement.value={isConnected:true,focus:()=>focused++,scrollIntoView(){}};
  const request=create(p,p.candidates[0].id,p.candidates[1].id);await s.openNatalPairPalace({request,row:request.review.rows[0],index:1,returnElement:source().element});
  assert.equal(s.candidate.value,p.candidates[1]);assert.equal(s.periodDate.value,'2000-01-01');assert.equal(s.periods.value,null);assert.equal(s.scope.value,'origin');assert.match(s.periodError.value,/不能早于出生日期/);assert.equal(s.selectedBranch.value,0);assert.equal(focused,1);assert.ok(s.natalPairReturn.value);
 }finally{h.unmount();}
});
