import test from 'node:test';import assert from 'node:assert/strict';
import {professionalLifecycle,setProfessionalInput} from './ziwei-professional-lifecycle-fixture.mjs';

function targetNode(row,hits,{kind=row.kind,field=row.field,name=row.name}={}){
 const outer={tagName:'DETAILS',open:false},basis={open:false};
 return {isConnected:true,parentElement:outer,basis,outer,getAttribute:key=>({'data-reading-kind':kind,'data-reading-star':name,'data-cycle-field':field})[key],querySelector:()=>row.listType==='cycle'||kind==='adjective'?null:basis,focus(options){hits.push(['focus',options]);},scrollIntoView(options){hits.push(['scroll',options]);}};
}
function returnNode(hits){const outer={tagName:'DETAILS',open:false};return {isConnected:true,parentElement:outer,querySelector:()=>null,focus(){assert.equal(outer.open,true);hits.push('return-focus');},scrollIntoView(){hits.push('return-scroll');}};}

test('主辅星直达准确类别的逐星条目并展开依据，原查询、问题、运限与盘面对象保留',async()=>{
 const h=professionalLifecycle(),s=h.state;try{await setProfessionalInput(s);s.topic.value='money';s.question.value='合成问题';s.periodDate.value='2027-06-15';s.calculatePeriod();s.scope.value='monthly';const packet=s.packet.value,periods=s.periods.value;
  for(const kind of ['major','support']){const row=s.starLookup.value.rows.find(r=>r.kind===kind),hits=[],node=targetNode(row,hits),other=targetNode(row,hits,{kind:kind==='major'?'support':'major'}),back=returnNode(hits);s.view.value='simple';s.palaceReadingContentElement.value={querySelectorAll:selector=>{assert.equal(selector,'[data-reading-star]');return [other,node];}};await s.readLookupStar({row,returnElement:back});assert.equal(s.starReadingContext.value.row,row);assert.equal(s.selectedBranch.value,row.branchIndex);assert.equal(s.tab.value,'reading');assert.equal(node.basis.open,true);assert.equal(node.outer.open,true);assert.deepEqual(hits,[['focus',{preventScroll:true}],['scroll',{block:'start',behavior:'auto'}]]);assert.equal(s.isLookupStar(row.name,kind),true);assert.equal(s.isLookupStar(row.name,other.getAttribute('data-reading-kind')),false);if(kind==='support')assert.equal(s.view.value,'standard');s.returnToStarLookup();assert.deepEqual(hits.slice(-2),['return-focus','return-scroll']);assert.equal(s.starReadingContext.value,null);}
  assert.equal(s.packet.value,packet);assert.equal(s.periods.value,periods);assert.equal(s.periodDate.value,'2027-06-15');assert.equal(s.scope.value,'monthly');assert.equal(s.question.value,'合成问题');assert.equal(s.topic.value,'money');
 }finally{h.unmount();}
});

test('杂曜与四组十二神分别定位本栏条目，不冒选同名其他类别或把软件记录补成象意',async()=>{
 const h=professionalLifecycle(),s=h.state;try{await setProfessionalInput(s);for(const kind of ['adjective','changsheng','boshi','jiangqian','suiqian']){const row=s.starLookup.value.rows.find(r=>r.kind===kind),hits=[],node=targetNode(row,hits),wrong=targetNode(row,hits,{kind:'major',field:'other'});s.palaceReadingContentElement.value={querySelectorAll:selector=>{assert.equal(selector,row.listType==='cycle'?'[data-cycle-field]':'[data-reading-star]');return [wrong,node];}};await s.readLookupStar({row,returnElement:returnNode(hits)});assert.equal(s.starReadingContext.value.target.kind,kind);assert.equal(s.cycleDetailsOpen.value,true);assert.equal(hits.length,2);if(kind==='adjective')assert.equal(s.view.value,'all');else assert.equal(s.locatedCycle.value,row.field);s.returnToStarLookup();assert.equal(hits.length,4);}}
 finally{h.unmount();}
});

test('旧结果、复制结果与已损坏原位不能直达，返回时已断开的查找按钮不再聚焦',async()=>{
 const h=professionalLifecycle(),s=h.state;try{await setProfessionalInput(s);const old=s.starLookup.value.rows.find(r=>r.kind==='major'),id=s.candidate.value.id;await setProfessionalInput(s,{algorithm:'default'});assert.equal(s.candidate.value.id,id);s.tab.value='topic';const branch=s.selectedBranch.value;await s.readLookupStar({row:old});await s.readLookupStar({row:{...s.starLookup.value.rows[0]}});assert.equal(s.tab.value,'topic');assert.equal(s.selectedBranch.value,branch);assert.equal(s.starReadingContext.value,null);
  const row=s.starLookup.value.rows.find(r=>r.kind==='major'),hits=[],back=returnNode(hits);s.palaceReadingContentElement.value={querySelectorAll:()=>[targetNode(row,hits)]};await s.readLookupStar({row,returnElement:back});back.isConnected=false;s.returnToStarLookup();assert.equal(hits.length,2);assert.equal(s.starReadingContext.value,null);
  s.tab.value='topic';s.candidate.value.chart.palaces.flatMap(p=>p.majorStars).find(star=>star.name===row.name).branchIndex=-1;await s.readLookupStar({row});assert.equal(s.tab.value,'topic');assert.equal(s.starReadingContext.value,null);
 }finally{h.unmount();}
});

test('切候选、切宫、换内容、清空或更改查找条件中断渲染等待，旧条目不再聚焦',async()=>{
 for(const change of [s=>s.demo(),s=>s.selectedBranch.value=(s.selectedBranch.value+1)%12,s=>s.tab.value='flight',s=>s.clear(),s=>s.clearStarReading()]){const h=professionalLifecycle(),s=h.state;try{await setProfessionalInput(s);const row=s.starLookup.value.rows.find(r=>r.kind==='support'),hits=[];s.palaceReadingContentElement.value={querySelectorAll:()=>[targetNode(row,hits)]};const pending=s.readLookupStar({row,returnElement:returnNode(hits)});change(s);await pending;assert.equal(hits.length,0);assert.equal(s.starReadingContext.value,null);}finally{h.unmount();}}
 const h=professionalLifecycle(),s=h.state;await setProfessionalInput(s);const hits=[],row=s.starLookup.value.rows[0];s.palaceReadingContentElement.value={querySelectorAll:()=>[targetNode(row,hits)]};const pending=s.readLookupStar({row,returnElement:returnNode(hits)});h.unmount();await pending;assert.equal(hits.length,0);assert.equal(s.starReadingContext.value,null);
});

test('定位期间后发条目取代先发请求，重复或已移除的细读目标不冒选',async()=>{
 const h=professionalLifecycle(),s=h.state;try{await setProfessionalInput(s);const rows=s.starLookup.value.rows.filter(r=>r.kind==='major'),hits=[],first=targetNode(rows[0],hits),second=targetNode(rows[1],hits);s.palaceReadingContentElement.value={querySelectorAll:()=>[first,second]};const a=s.readLookupStar({row:rows[0]}),b=s.readLookupStar({row:rows[1]});await Promise.all([a,b]);assert.equal(hits.length,2);assert.equal(s.starReadingContext.value.row,rows[1]);hits.length=0;s.palaceReadingContentElement.value={querySelectorAll:()=>[second,second]};await s.readLookupStar({row:rows[1]});assert.equal(hits.length,0);second.isConnected=false;s.palaceReadingContentElement.value={querySelectorAll:()=>[second]};await s.readLookupStar({row:rows[1]});assert.equal(hits.length,0);
 }finally{h.unmount();}
});

test('改用原有同宫定位按钮也清除逐星返回与旧定位，不因宫位未变而残留',async()=>{
 const h=professionalLifecycle(),s=h.state;try{await setProfessionalInput(s);const row=s.starLookup.value.rows.find(r=>r.kind==='major'),hits=[];s.palaceReadingContentElement.value={querySelectorAll:()=>[targetNode(row,hits)]};await s.readLookupStar({row,returnElement:returnNode(hits)});assert.ok(s.starReadingContext.value);const branch=s.selectedBranch.value;await s.selectStar(row);assert.equal(s.selectedBranch.value,branch);assert.equal(s.starReadingContext.value,null);assert.equal(s.starReading.value,null);
 }finally{h.unmount();}
});
