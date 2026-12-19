import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {parse,compileScript} from '@vue/compiler-sfc';import * as Vue from 'vue';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import * as engine from '../src/ziweiQuestionPeriodReading.js';import * as selection from '../src/ziweiQuestionPeriodComparisonTargets.js';
const packet=(extra={})=>buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight',...extra});
const intent=(question='2027年12月初试能通过，2028年12月28日至2029年1月8日能收到正式录取通知书吗？',criterion='2027年12月初试通过；2028年12月28日至2029年1月8日实际收到正式录取通知书')=>interpretZiweiQuestion({question,criterion,referenceDate:'2026-12-11'});
function mount(compute=engine.buildZiweiQuestionPeriodReading){
 const script=compileScript(parse(readFileSync(new URL('../src/components/ZiweiQuestionPeriodReading.vue',import.meta.url),'utf8')).descriptor,{id:'period-selection-test',genDefaultAs:'Component'}).content
  .replace(/^import\s+\{([^}]+)\}\s+from ['"]vue['"];?\r?$/gm,'const {$1}=Vue;')
  .replace(/^import\s+\{([^}]+)\}\s+from ['"]\.\.\/ziweiQuestionPeriodReading\.js['"];?\r?$/gm,'const {$1}=engine;')
  .replace(/^import\s+\{([^}]+)\}\s+from ['"]\.\.\/ziweiQuestionPeriodComparisonTargets\.js['"];?\r?$/gm,'const {$1}=selection;')
  .replace(/^import\s+(\w+)\s+from ['"][^'"]+\.vue['"];?\r?$/gm,'const $1={};');
 const Component=new Function('Vue','engine','selection',script+'\nreturn Component;')(Vue,{...engine,buildZiweiQuestionPeriodReading:compute},selection),p=packet(),props=Vue.shallowReactive({candidate:p.candidates[0],packet:p,interpretation:intent(),topicId:'study',date:'2029-01-03',timeIndex:0});let state;
 const node=()=>({children:[],parent:null}),renderer=Vue.createRenderer({insert(n,p){n.parent=p;p.children.push(n);},remove(){},createElement:node,createText:node,createComment:node,setText(){},setElementText(){},parentNode:n=>n.parent,nextSibling:()=>null,patchProp(){}});
 const app=renderer.createApp({setup(){state=Component.setup(props,{expose(){},emit(){}});return()=>null;}});app.mount(node());return {props,state,unmount:()=>app.unmount()};
}
test('单份默认当前可用年或首年，候选比较仍默认整个期限；待核目标不沿用旧年份',()=>{
 const ts=[{id:'a',status:'ready',years:[2028,2029]},{id:'held',status:'held',years:[2028,2029]}],before=JSON.stringify(ts),select=selection.selectZiweiPeriodComparisonTarget;
 assert.deepEqual(select(ts),{id:'a',year:'all'});assert.deepEqual(select(ts,'',null,{defaultYear:2029,preferAll:false}),{id:'a',year:2029});assert.deepEqual(select(ts,'',null,{defaultYear:2026,preferAll:false}),{id:'a',year:2028});assert.deepEqual(select(ts,'a','all',{defaultYear:2029,preferAll:false}),{id:'a',year:'all'});assert.deepEqual(select(ts,'held',2029),{id:'held',year:null});assert.equal(JSON.stringify(ts),before);
});
test('真实单份组件浏览另一日及等价解析重建后保持录取阶段、所选单年和全部期限',async()=>{
 const h=mount(),{state:s,props}=h;
 try{
  assert.equal(s.selected.value,'exam:prelim');assert.equal(s.year.value,2027);
  s.selected.value='exam:admission';await Vue.nextTick();assert.equal(s.year.value,2029);
  for(const year of [2028,'all',2029]){
   s.year.value=year;await Vue.nextTick();s.result.value={tag:'old'};
   props.date=props.date==='2029-01-03'?'2028-12-28':'2029-01-03';props.interpretation=intent();assert.equal(s.result.value,null);await Vue.nextTick();
   assert.equal(s.selected.value,'exam:admission');assert.equal(s.year.value,year);assert.equal(s.result.value,null);
  }
 }finally{h.unmount();}
});
test('真实计算仍使用选定阶段和单年，跨年全部期限不混入初试年月',async()=>{
 const h=mount((...args)=>engine.buildZiweiQuestionPeriodReading(...args.slice(0,-1),{...args.at(-1),yieldControl:()=>Promise.resolve()})),{state:s}=h;
 try{
  s.selected.value='exam:admission';await Vue.nextTick();s.year.value=2028;await Vue.nextTick();await s.load();assert.equal(s.result.value.targetId,'exam:admission');assert.equal(s.result.value.requestedDays,4);assert.equal(s.result.value.segments[0].start,'2028-12-28');assert.equal(s.result.value.segments.at(-1).end,'2028-12-31');
  s.year.value='all';await Vue.nextTick();await s.load();assert.equal(s.result.value.requestedDays,12);assert.equal(s.result.value.segments.at(-1).end,'2029-01-08');
 }finally{h.unmount();}
});
test('范围裁切或标准改变时保留目标身份并安全调整年份；目标消失才改选可用项',async()=>{
 const h=mount(),{state:s,props}=h;
 try{
  s.selected.value='exam:admission';await Vue.nextTick();s.year.value='all';await Vue.nextTick();
  props.interpretation=intent('2027年12月初试能通过，2028年4月能收到正式录取通知书吗？','2027年12月初试通过；2028年4月实际收到正式录取通知书');await Vue.nextTick();assert.equal(s.selected.value,'exam:admission');assert.equal(s.year.value,2028);
  props.interpretation=intent('2027年12月初试能通过，2028年4月能收到正式录取通知书吗？','2027年12月初试通过');await Vue.nextTick();assert.equal(s.selected.value,'exam:admission');assert.equal(s.target.value.status,'held');assert.equal(s.year.value,null);
  props.interpretation=intent('2027年12月初试能通过吗？','2027年12月初试通过');await Vue.nextTick();assert.equal(s.selected.value,'exam');assert.equal(s.year.value,2027);
  props.topicId='career';await Vue.nextTick();assert.equal(s.selected.value,'');assert.equal(s.year.value,null);assert.equal(s.result.value,null);
 }finally{h.unmount();}
});
test('候选出生边界删去年份后按本候选回退，不保留其他候选的已选范围',async()=>{
 const h=mount(),{state:s,props}=h;
 try{
  s.selected.value='exam:admission';await Vue.nextTick();s.year.value='all';await Vue.nextTick();
  props.candidate=packet({date:'2029-01-01',time:'00:00'}).candidates[0];await Vue.nextTick();assert.equal(s.selected.value,'exam:admission');assert.equal(s.year.value,2029);assert.equal(s.target.value.ranges[0].from,'2029-01-01');
  props.candidate=packet({date:'2029-02-01',time:'00:00'}).candidates[0];await Vue.nextTick();assert.equal(s.selected.value,'exam:admission');assert.equal(s.target.value.status,'held');assert.equal(s.year.value,null);
 }finally{h.unmount();}
});
test('标准、候选及查询时辰变化同步取消旧任务，新选择不被旧完成覆盖',async()=>{
 const pending=[],h=mount((...args)=>new Promise(resolve=>pending.push({args,resolve}))),{state:s,props}=h;
 try{
  s.selected.value='exam:admission';await Vue.nextTick();s.year.value=2028;await Vue.nextTick();
  for(const change of [()=>props.interpretation=intent(),()=>props.candidate=packet().candidates[0],()=>props.timeIndex=12]){
   const task=s.load();assert.equal(s.busy.value,true);const entry=pending.at(-1);change();assert.equal(s.busy.value,false);assert.equal(entry.args.at(-1).shouldCancel(),true);await Vue.nextTick();entry.resolve({status:'ready',tag:'old'});await task;assert.equal(s.result.value,null);assert.equal(s.selected.value,'exam:admission');assert.equal(s.year.value,2028);
  }
 }finally{h.unmount();}
});
test('只浏览另一有效日期保留期间任务和结果，无效日期改变可计算范围时立即取消',async()=>{
 const pending=[],h=mount((...args)=>new Promise(resolve=>pending.push({args,resolve}))),{state:s,props}=h;
 try{
  s.selected.value='exam:admission';await Vue.nextTick();s.year.value='all';await Vue.nextTick();
  const task=s.load(),entry=pending[0];
  for(const date of ['2026-12-11','2028-12-29','2029-01-03']){props.date=date;await Vue.nextTick();assert.equal(s.busy.value,true);assert.equal(entry.args.at(-1).shouldCancel(),false);assert.equal(s.selected.value,'exam:admission');assert.equal(s.year.value,'all');}
  entry.resolve({status:'ready',tag:'bounded'});await task;const result=s.result.value;
  props.date='2028-12-28';await Vue.nextTick();assert.equal(s.result.value,result);
  const invalidated=s.load(),old=pending[1];props.date='2028-02-30';assert.equal(old.args.at(-1).shouldCancel(),true);assert.equal(s.busy.value,false);await Vue.nextTick();old.resolve({status:'ready',tag:'invalidated'});await invalidated;assert.equal(s.result.value,null);
 }finally{h.unmount();}
});
test('期间完整结果只依赖本项闭合范围，三个有效浏览日期计算结果逐项相同',async()=>{
 const c=packet().candidates[0],i=intent();
 for(const includeSourceMonths of [false,true]){
  let baseline;
  for(const date of ['2026-12-11','2028-12-29','2029-01-03']){
   const r=await engine.buildZiweiQuestionPeriodReading(c,i,'study','exam:admission','all',0,date,{includeSourceMonths,yieldControl:()=>Promise.resolve()});if(!baseline)baseline=r;else assert.deepEqual(r,baseline);assert.equal(r.requestedDays,12);
  }
 }
});
