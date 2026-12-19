import test,{before,after} from 'node:test';import assert from 'node:assert/strict';import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';import {createSSRApp} from 'vue';import {renderToString} from '@vue/server-renderer';import {load} from 'cheerio';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';import {buildZiweiStarLookup,filterZiweiStarLookup,resolveZiweiStarLookupSelection,ZIWEI_STAR_LOOKUP_CATEGORIES} from '../src/ziweiStarLookup.js';import {professionalLifecycle,setProfessionalInput} from './ziwei-professional-lifecycle-fixture.mjs';
const make=()=>buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'}).candidates[0],fields=['changsheng12','boshi12','jiangqian12','suiqian12'];
let server,Child,Main;before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true,hmr:false},appType:'custom'});Child=(await server.ssrLoadModule('/src/components/ZiweiStarLookup.vue')).default;Main=(await server.ssrLoadModule('/src/components/ZiweiProfessional.vue')).default;});after(async()=>{await server?.close();});
test('四类十二神逐宫保留软件实际字段，四十八条独立记录不附加星意或承化标记',()=>{
 const c=make(),before=JSON.stringify(c),m=buildZiweiStarLookup(c),rows=m.rows.filter(r=>r.listType==='cycle');assert.equal(rows.length,48);assert.equal(ZIWEI_STAR_LOOKUP_CATEGORIES.length,7);assert.equal(m.issues.length,0);
 for(const r of rows){const p=c.chart.palaces.find(p=>p.branchIndex===r.branchIndex);assert.ok(fields.includes(r.field));assert.equal(r.name,p[r.field]);assert.equal(r.status,'ready');assert.equal(r.brightness,'');assert.equal(r.mutagen,'');assert.equal(resolveZiweiStarLookupSelection(c,m,r).field,r.field);}assert.equal(JSON.stringify(c),before);
});
test('真实大耗的杂曜和博士清单分开定位，同宫跨清单同名也保留各自栏目',()=>{
 const c=make(),m=buildZiweiStarLookup(c),rows=filterZiweiStarLookup(m,'大耗');assert.equal(rows.length,2);assert.equal(rows.find(r=>r.kind==='adjective').palace,'父母');assert.equal(rows.find(r=>r.kind==='boshi').palace,'交友');assert.equal(filterZiweiStarLookup(m,'大耗','boshi').length,1);assert.equal(filterZiweiStarLookup(m,'大耗','adjective').length,1);
 c.chart.palaces[0].boshi12='同名样例';c.chart.palaces[0].suiqian12='同名样例';const next=buildZiweiStarLookup(c),same=filterZiweiStarLookup(next,'同名样例');assert.equal(same.length,2);assert.ok(same.every(r=>r.status==='ready'&&r.sameNameCount===2));assert.deepEqual(same.map(r=>resolveZiweiStarLookupSelection(c,next,r).field),['boshi12','suiqian12']);
});
test('缺少或非文字十二神字段单列待核，不从别宫、别清单或旧值补全',()=>{
 const c=make(),p=c.chart.palaces[0];delete p.boshi12;p.suiqian12=['博士'];p.jiangqian12={name:'将星'};const m=buildZiweiStarLookup(c);assert.ok(m.issues.some(s=>s.includes('博士十二神')));assert.ok(m.issues.some(s=>s.includes('岁前')));assert.ok(m.issues.some(s=>s.includes('将前')));assert.equal(m.rows.filter(r=>r.listType==='cycle').length,45);assert.ok(m.rows.some(r=>r.kind==='major'));
});
test('十二神原字段改变后旧记录失效，定位栏目只取即时核对的字段',()=>{
 const c=make(),m=buildZiweiStarLookup(c),row=m.rows.find(r=>r.kind==='boshi'),p=c.chart.palaces.find(p=>p.branchIndex===row.branchIndex);row.field='suiqian12';assert.equal(resolveZiweiStarLookupSelection(c,m,row).field,'boshi12');p.boshi12='另一个记录';assert.equal(resolveZiweiStarLookupSelection(c,m,row),null);
});
test('真实主盘定位十二神时打开对应栏目并聚焦，保留原有星曜显示、查询和问题',async()=>{
 const {state:s,unmount}=professionalLifecycle();try{
  await setProfessionalInput(s);s.view.value='simple';s.tab.value='topic';s.scope.value='monthly';s.question.value='2027年能入职吗？';const calls=[],packet=s.packet.value,date=s.periodDate.value,time=s.periodTime.value,periods=s.periods.value;
  s.chartElement.value={querySelector(){assert.fail('cycle target used star board');}};s.cycleDetailsElement.value={querySelector:selector=>({focus:options=>calls.push(['focus',selector,options]),scrollIntoView:options=>calls.push(['scroll',options])})};
  const row=s.starLookup.value.rows.find(r=>r.kind==='boshi');await s.selectStar(row);assert.equal(s.selectedBranch.value,row.branchIndex);assert.equal(s.cycleDetailsOpen.value,true);assert.equal(s.locatedCycle.value,'boshi12');assert.equal(s.tab.value,'reading');assert.equal(calls[0][1],'[data-cycle-field="boshi12"]');assert.equal(s.view.value,'simple');assert.equal(s.scope.value,'monthly');assert.equal(s.packet.value,packet);assert.equal(s.periods.value,periods);assert.equal(s.periodDate.value,date);assert.equal(s.periodTime.value,time);assert.equal(s.question.value,'2027年能入职吗？');
 }finally{unmount();}
});
test('手动切宫清除旧栏目定位，原生展开折叠只接受本组件当前元素的事件',async()=>{
 const {state:s,unmount}=professionalLifecycle();try{
  await setProfessionalInput(s);await s.selectStar(s.starLookup.value.rows.find(r=>r.kind==='boshi'));s.cycleDetailsElement.value={open:false};const old=s.cycleDetailsElement.value;s.toggleCycleDetails({target:old});assert.equal(s.cycleDetailsOpen.value,false);old.open=true;s.toggleCycleDetails({target:old});assert.equal(s.cycleDetailsOpen.value,true);
  s.selectedBranch.value=(s.selectedBranch.value+1)%12;assert.equal(s.cycleDetailsOpen.value,false);assert.equal(s.locatedCycle.value,'');s.cycleDetailsElement.value={open:false};s.toggleCycleDetails({target:old});assert.equal(s.cycleDetailsOpen.value,false);
 }finally{unmount();}
});
test('清空在十二神定位等待期间发生时，旧栏目不再打开或聚焦',async()=>{
 const {state:s,unmount}=professionalLifecycle();try{await setProfessionalInput(s);let focus=0;s.cycleDetailsElement.value={querySelector:()=>({focus:()=>focus++,scrollIntoView(){}})};const pending=s.selectStar(s.starLookup.value.rows.find(r=>r.kind==='boshi'));s.clear();await pending;assert.equal(focus,0);assert.equal(s.cycleDetailsOpen.value,false);assert.equal(s.locatedCycle.value,'');assert.equal(s.packet.value,null);}finally{unmount();}
});
test('真实查找模板同时显示同名大耗的两类与两宫，明确软件清单和作者条文的对应边界',async()=>{
 const App={...Child,setup(props,context){const s=Child.setup(props,context);s.query.value='大耗';return s;}},$=load(await renderToString(createSSRApp(App,{model:buildZiweiStarLookup(make())})));assert.equal($('.zsl li').length,2);const adjective=$('.zsl li').filter((_,e)=>$(e).text().includes('杂曜')),cycle=$('.zsl li').filter((_,e)=>$(e).text().includes('博士十二神（软件清单）'));assert.match(adjective.text(),/杂曜.*父母/);assert.match(cycle.text(),/博士十二神（软件清单）.*交友/);assert.match($('.zsl').text(),/名称与各家条文的对应另核/);assert.match(cycle.find('button').text(),/博士十二神栏目/);assert.equal($('.zsl select option').length,8);
});
test('真实主盘模板定位后实际展开并突出博士栏目，四栏独立显示且可接收程序焦点',async()=>{
 let state;const App={...Main,async setup(props,context){state=Main.setup(props,context);state.view.value='simple';await state.selectStar(state.starLookup.value.rows.find(r=>r.kind==='boshi'));return state;}},$=load(await renderToString(createSSRApp(App))),p=$('[data-cycle-field="boshi12"]');assert.equal(p.length,1);assert.notEqual(p.closest('details').attr('open'),undefined);assert.equal(p.hasClass('is-located'),true);assert.equal(p.attr('tabindex'),'-1');assert.match(p.text(),/博士十二神（软件清单）/);assert.equal($('[data-cycle-field]').length,4);assert.equal($('.zp-board').hasClass('zp-all'),false);
});
