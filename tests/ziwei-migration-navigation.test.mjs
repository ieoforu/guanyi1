import test from 'node:test';import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessionalChart.js';
import {resolveZiweiMigrationOriginNavigation as resolve} from '../src/ziweiMigrationNavigation.js';
import {resolveZiweiTopicPalaceNavigation,resolveZiweiMigrationOriginReturn,ziweiMigrationOriginKey} from '../src/ziweiTopicPalaceNavigation.js';
import {professionalLifecycle,setProfessionalInput} from './ziwei-professional-lifecycle-fixture.mjs';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},query={date:'2027-06-15',timeIndex:0};
function request(c,star='太阴',extra={}){const p=c.chart.palaces.find(p=>[...p.majorStars,...p.supportStars].some(s=>s.name===star));return {navigationKind:'migration-origin',candidate:c,topicId:'move',...query,frame:'yearly',sourceScope:'origin',kind:'科',table:'adopted',star,branchIndex:p.branchIndex,palaceName:p.name,ganzhi:p.ganzhi,...extra};}
function fixture(){const c=buildProfessionalChart(input).candidates[0];return {c,p:professionalPeriods(c,query.date,query.timeIndex)};}
test('专属依据入口可查看主题宫位之外的本命原位，通用入口仍严格限制主题主宫',()=>{
 const {c,p}=fixture(),r=request(c),before=JSON.stringify({c,p});assert.equal(r.palaceName,'父母');assert.equal(resolveZiweiTopicPalaceNavigation(c,'move',r).status,'held');
 const actual=resolve(c,'move',r,p,query);assert.equal(actual.status,'ready');assert.equal(actual.palaceName,'父母');assert.equal(actual.returnKey,'yearly:origin:科:adopted');assert.match(actual.returnLabel,/流年迁移／本命生年科／当前采用表/);assert.ok(Object.isFrozen(actual.request));assert.equal(JSON.stringify({c,p}),before);
 const reference=resolve(c,'move',request(c,'天府',{table:'reference'}),p,query);assert.equal(reference.status,'ready');assert.equal(reference.palaceName,'命宫');assert.match(reference.returnLabel,/本篇同干表参照/);
});
test('借星路径的入口仍打开承化星本命原位，不进入被参照的空宫',()=>{
 const {c,p}=fixture(),r=request(c,'天机',{sourceScope:'yearly'}),actual=resolve(c,'move',r,p,query);assert.equal(actual.status,'ready');assert.equal(actual.palaceName,'田宅');assert.notEqual(actual.palaceName,'子女');assert.match(actual.returnLabel,/流年科/);
});
test('同名原星不能代替当前查表身份，错层、错表、错干支与旧查询都不跳转',()=>{
 const {c,p}=fixture(),r=request(c);
 for(const change of [{table:'reference'},{kind:'权'},{sourceScope:'decadal'},{frame:'monthly'},{date:'2028-06-15'},{timeIndex:12},{ganzhi:'甲子'},{candidate:{...c}},{topicId:'career'},{branchIndex:String(r.branchIndex)},{navigationKind:'other'}])assert.equal(resolve(c,'move',{...r,...change},p,query).status,'held',JSON.stringify(Object.keys(change)));
 assert.equal(resolve(c,'career',r,p,query).status,'held');assert.equal(resolve(c,'move',null,p,query).status,'held');assert.equal(ziweiMigrationOriginKey({frame:'toString',sourceScope:'origin',kind:'科',table:'adopted'}),null);
});
test('缺采用四化只暂停该格原位入口，另表已知原位继续保留；童限不补来源',()=>{
 const {c,p}=fixture();p.decadal.mutagen=[];assert.equal(resolve(c,'move',request(c,'天梁',{sourceScope:'decadal'}),p,query).status,'held');assert.equal(resolve(c,'move',request(c,'天梁',{sourceScope:'decadal',table:'reference'}),p,query).status,'ready');
 const q={date:'1991-06-15',timeIndex:0},periods=professionalPeriods(c,q.date);assert.equal(resolve(c,'move',request(c,'天梁',{...q,sourceScope:'decadal',table:'reference'}),periods,q).status,'held');
});
test('陈旧流年、重复或错位星曜不成为原位入口，也不能保留旧返回目标',()=>{
 const {c,p}=fixture(),r=request(c,'天机',{sourceScope:'yearly'});assert.equal(resolve(c,'move',{...r,date:'2028-06-15'},p,{...query,date:'2028-06-15'}).status,'held');
 const natal=request(c),palace=c.chart.palaces.find(p=>p.name==='父母'),star=palace.majorStars.find(s=>s.name==='太阴');star.branch='寅';assert.equal(resolveZiweiMigrationOriginReturn(c,'move',natal,query),null);assert.equal(resolve(c,'move',natal,p,query).status,'held');
});
function heading(s){const hits=[];s.palaceReadingElement.value={isConnected:true,focus(){hits.push('focus');},scrollIntoView(){hits.push('scroll');}};return hits;}
async function board(options){const h=professionalLifecycle(options),s=h.state;await setProfessionalInput(s,input);s.tab.value='topic';s.topic.value='move';s.periodDate.value=query.date;s.periodTime.value=query.timeIndex;s.calculatePeriod();s.scope.value='yearly';s.question.value='2027年6月能实际出发吗？';s.criterion.value='2027年6月实际出发';return h;}
test('实际主盘按已核原位打开、保留表与运限，再展开原来的具体来源层并定位同一按钮',async()=>{
 const h=await board(),s=h.state;try{const c=s.candidate.value,r=request(c),packet=s.packet.value,q=s.questionIntent.value,hits=heading(s),optionsBefore=JSON.stringify(c.options);await s.openMigrationPalace(r);
  assert.equal(s.tab.value,'reading');assert.equal(s.selectedBranch.value,r.branchIndex);assert.deepEqual(hits,['focus','scroll']);assert.equal(s.candidate.value,c);assert.equal(s.packet.value,packet);assert.equal(s.scope.value,'yearly');assert.equal(s.periodDate.value,query.date);assert.equal(s.questionIntent.value,q);assert.equal(JSON.stringify(c.options),optionsBefore);
  const ancestors=[{tagName:'DETAILS',open:false,parentElement:null},{tagName:'DETAILS',open:false,parentElement:null}];ancestors[0].parentElement=ancestors[1];let selected='';const back=[];s.topicContentElement.value={querySelector:selector=>{selected=selector;return {isConnected:true,parentElement:ancestors[0],focus(){back.push('focus');},scrollIntoView(){back.push('scroll');}};}};
  s.returnToTopicPalace();s.topicPanelReady({kind:'topic'});assert.equal(selected,'[data-migration-origin="yearly:origin:科:adopted"]');assert.deepEqual(back,['focus','scroll']);assert.ok(ancestors.every(a=>a.open));assert.equal(s.topicPalaceReturn.value,null);assert.equal(s.topicReturnPending.value,false);
 }finally{h.unmount();}
});
test('载入原位校验时改问题、日期、候选或离开页签，晚到结果不改盘和抢焦点',async()=>{
 for(const change of [s=>s.periodDate.value='2028-06-15',s=>s.periodTime.value=12,s=>s.topic.value='family',s=>s.question.value='换一个问题',s=>s.criterion.value='新的标准',s=>s.tab.value='flight',s=>s.demo(),s=>s.clear()]){
  let release;const pendingModule=new Promise(resolve=>release=resolve),h=await board({migrationLoader:()=>pendingModule}),s=h.state;try{const hits=heading(s),pending=s.openMigrationPalace(request(s.candidate.value));change(s);const before=[s.tab.value,s.selectedBranch.value];release(await import('../src/ziweiMigrationNavigation.js'));await pending;assert.deepEqual([s.tab.value,s.selectedBranch.value],before);assert.equal(hits.length,0);assert.equal(s.topicPalaceReturn.value,null);}finally{h.unmount();}
 }
});
test('返回等待载入时改日期、范围或问题使旧来源目标失效，缺节点不冒选通用主题按钮',async()=>{
 for(const change of [s=>s.periodDate.value='2028-06-15',s=>s.scope.value='monthly',s=>s.question.value='换问题',s=>s.topic.value='career',()=>{}]){
  const h=await board(),s=h.state;try{heading(s);await s.openMigrationPalace(request(s.candidate.value));s.returnToTopicPalace();let selected=[];s.topicContentElement.value={querySelector:key=>{selected.push(key);return null;}};change(s);s.topicPanelReady({kind:'topic'});assert.equal(s.topicPalaceReturn.value,null);assert.equal(s.topicReturnPending.value,false);assert.ok(selected.every(key=>key.includes('data-migration-origin')));}finally{h.unmount();}
 }
});
test('无效校验和载入失败保留当前盘面，卸载后不显示旧结果',async()=>{
 const h=await board(),s=h.state;try{const before=[s.tab.value,s.selectedBranch.value];await s.openMigrationPalace(request(s.candidate.value,'太阴',{table:'reference'}));assert.deepEqual([s.tab.value,s.selectedBranch.value],before);assert.match(s.notice.value,/入口已变化/);}finally{h.unmount();}
 const h2=await board({migrationLoader:()=>Promise.reject(new Error('test failure'))});try{await h2.state.openMigrationPalace(request(h2.state.candidate.value));assert.equal(h2.state.tab.value,'topic');assert.match(h2.state.notice.value,/暂未载入/);}finally{h2.unmount();}
 let release;const h3=await board({migrationLoader:()=>new Promise(r=>release=r)}),hits=heading(h3.state),pending=h3.state.openMigrationPalace(request(h3.state.candidate.value));h3.unmount();release(await import('../src/ziweiMigrationNavigation.js'));await pending;assert.equal(hits.length,0);assert.equal(h3.state.topicPalaceReturn.value,null);
});

