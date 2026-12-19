import test from 'node:test';import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessionalChart.js';
import {resolveZiweiMigrationOriginNavigation} from '../src/ziweiMigrationNavigation.js';
import {buildZiweiMigrationOriginContext as context} from '../src/ziweiTopicPalaceNavigation.js';
import {professionalLifecycle,setProfessionalInput} from './ziwei-professional-lifecycle-fixture.mjs';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},query={date:'2027-06-15',timeIndex:0};
function request(candidate,star='天府',extra={}){const p=candidate.chart.palaces.find(p=>[...p.majorStars,...p.supportStars].some(s=>s.name===star));return {navigationKind:'migration-origin',candidate,topicId:'move',...query,frame:'yearly',sourceScope:'origin',kind:'科',table:'reference',star,branchIndex:p.branchIndex,palaceName:p.name,ganzhi:p.ganzhi,...extra};}
function fixture(star,extra){const c=buildProfessionalChart(input).candidates[0],p=professionalPeriods(c,query.date),target=resolveZiweiMigrationOriginNavigation(c,'move',request(c,star,extra),p,query);assert.equal(target.status,'ready');return {c,p,target};}
test('原位上下文保留参照科的层次、文件身份和当前本命未列标记，拒绝入口传来的伪出处',()=>{
 const {c,p}=fixture(),target=resolveZiweiMigrationOriginNavigation(c,'move',request(c,'天府',{transformationSource:{title:'伪出处',url:'https://invalid.example'},transformationGanzhi:'甲子'}),p,query),before=JSON.stringify(c),v=context(c,'move',target,query);
 assert.equal(v.star,'天府');assert.equal(v.category,'主星');assert.equal(v.palaceName,'命宫');assert.equal(v.natalStatus,'unlisted');assert.equal(v.natalMutagen,null);assert.equal(v.sourceScopeLabel,'本命生年');assert.equal(v.transformationGanzhi,'庚午');assert.equal(v.tableLabel,'本篇同干表参照');assert.match(v.transformationSource.locator,/第49页/);assert.match(v.transformationSource.title,/安星法/);assert.ok(Object.isFrozen(target.request.transformationSource));assert.ok(Object.isFrozen(target.request.transformationSource.pages));assert.equal(JSON.stringify(c),before);
});
test('本命已采用四化、流年四化与辅星身份分别显示，不把入口四化改写成本命标记',()=>{
 const natal=fixture('太阴',{table:'adopted'}),a=context(natal.c,'move',natal.target,query);assert.equal(a.natalStatus,'listed');assert.equal(a.natalMutagen,'科');assert.equal(a.tableLabel,'当前采用表');
 const yearly=fixture('天机',{sourceScope:'yearly',table:'adopted'}),b=context(yearly.c,'move',yearly.target,query);assert.equal(b.sourceScopeLabel,'流年');assert.equal(b.transformationGanzhi,'丁未');assert.equal(b.kind,'科');assert.equal(b.natalStatus,'unlisted');
 const aux=fixture('文曲',{sourceScope:'decadal',kind:'忌',table:'adopted'}),d=context(aux.c,'move',aux.target,query);assert.equal(d.category,'辅星');assert.equal(d.natalStatus,'unlisted');assert.equal(d.transformationGanzhi,'己卯');
});
test('只有当前已校验入口显示上下文，日期候选和物理原位变化后不沿用旧说明',()=>{
 const {c,target}=fixture();for(const [candidate,topic,source,q] of [[c,'move',null,query],[c,'career',target,query],[{...c},'move',target,query],[c,'move',target,{...query,date:'2028-06-15'}],[c,'move',{...target,request:{...target.request}},query],[c,'move',{...target,navigationKind:'other'},query]])assert.equal(context(candidate,topic,source,q),null);
 const p=c.chart.palaces.find(p=>p.name==='命宫'),s=p.majorStars.find(s=>s.name==='天府');s.mutagen='未知';assert.equal(context(c,'move',target,query).natalStatus,'held');s.palace='父母';assert.equal(context(c,'move',target,query),null);
});
async function board(star='天府',extra={}){const h=professionalLifecycle(),s=h.state;await setProfessionalInput(s,input);s.tab.value='topic';s.topic.value='move';s.periodDate.value=query.date;s.periodTime.value=0;s.calculatePeriod();s.scope.value='yearly';s.question.value='2027年6月能出发吗？';await s.openMigrationPalace(request(s.candidate.value,star,extra));assert.equal(s.tab.value,'reading');return h;}
test('同宫主星只定位入口原星，展开其逐星依据并能回到上下文，不改命盘与查询',async()=>{
 const h=await board(),s=h.state;try{assert.equal(s.migrationOriginContext.value.star,'天府');const before=[s.selectedBranch.value,s.scope.value,s.periodDate.value,s.question.value],hits=[],basis={open:false},target={isConnected:true,parentElement:null,querySelector:()=>basis,getAttribute:()=> '天府',focus(){hits.push('star-focus');},scrollIntoView(){hits.push('star-scroll');}},other={isConnected:true,getAttribute:()=> '武曲',focus(){throw new Error('Wrong star');}};
  const region={isConnected:true,parentElement:null,focus(){hits.push('context-focus');},scrollIntoView(){hits.push('context-scroll');}};s.palaceReadingContentElement.value={querySelectorAll:()=>[other,target],querySelector:selector=>{assert.equal(selector,'[data-origin-context]');return region;}};
  s.locateMigrationOriginBasis();assert.equal(basis.open,true);assert.deepEqual(hits,['star-focus','star-scroll']);s.returnToMigrationOriginContext();assert.deepEqual(hits,['star-focus','star-scroll','context-focus','context-scroll']);assert.deepEqual([s.selectedBranch.value,s.scope.value,s.periodDate.value,s.question.value],before);
 }finally{h.unmount();}
});
test('辅星入口定位先展开同宫辅星及逐星依据，重复或断开的目标不冒选',async()=>{
 const h=await board('文曲',{sourceScope:'decadal',kind:'忌',table:'adopted'}),s=h.state;try{assert.equal(s.migrationOriginContext.value.category,'辅星');const parent={tagName:'DETAILS',open:false},basis={open:false};let hits=0;const node={isConnected:true,parentElement:parent,querySelector:()=>basis,getAttribute:()=> '文曲',focus(){hits++;},scrollIntoView(){}};s.palaceReadingContentElement.value={querySelectorAll:()=>[node]};s.locateMigrationOriginBasis();assert.equal(parent.open,true);assert.equal(basis.open,true);assert.equal(hits,1);
  s.palaceReadingContentElement.value={querySelectorAll:()=>[node,node]};s.locateMigrationOriginBasis();assert.equal(hits,1);node.isConnected=false;s.locateMigrationOriginBasis();assert.equal(hits,1);
 }finally{h.unmount();}
});
test('改日期、切宫位、改问题或卸载清除原星说明和定位，不保留失效上下文',async()=>{
 for(const change of [s=>s.periodDate.value='2028-06-15',s=>s.selectedBranch.value=(s.selectedBranch.value+1)%12,s=>s.question.value='新问题',s=>s.scope.value='monthly',s=>s.tab.value='flight',s=>s.demo(),s=>s.clear()]){const h=await board(),s=h.state;try{let hits=0;s.palaceReadingContentElement.value={querySelectorAll:()=>{hits++;return [];},querySelector:()=>{hits++;return null;}};change(s);assert.equal(s.migrationOriginContext.value,null);s.locateMigrationOriginBasis();s.returnToMigrationOriginContext();assert.equal(hits,0);}finally{h.unmount();}}
 const h=await board(),s=h.state;let hits=0;s.palaceReadingContentElement.value={querySelectorAll:()=>{hits++;return [];}};h.unmount();s.locateMigrationOriginBasis();assert.equal(hits,0);
});
