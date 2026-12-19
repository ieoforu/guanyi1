import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {parse,compileScript} from '@vue/compiler-sfc';import * as Vue from 'vue';import {PROFESSIONAL_TOPICS,BASIS_LABELS} from '../src/ziweiProfessional.js';
// Mount the real setup with controlled long-running requests. Production
// calculation/cancellation is exercised separately in the cooperative tests.
function mount(){
 const jobs=[],script=compileScript(parse(readFileSync(new URL('../src/components/ZiweiTimeBasisComparison.vue',import.meta.url),'utf8')).descriptor,{id:'basis-lifecycle',genDefaultAs:'Component'}).content;
 const code=script.replace(/^import\s+\{([^}]+)\}\s+from ['"]vue['"];?\r?$/gm,'const {$1}=Vue;').replace(/^import\s+(\w+)\s+from ['"][^'"]+\.vue['"];?\r?$/gm,'const $1={};').replace(/^import\s+\{([^}]+)\}\s+from ['"]\.\.\/([^'"]+)\.js['"];?\r?$/gm,(_,names,name)=>`const {${names}}=deps[${JSON.stringify(name)}];`);
 const deps={ziweiProfessionalChart:{BASIS_LABELS},ziweiTopicCatalog:{PROFESSIONAL_TOPICS},ziweiTimeBasisComparison:{compareZiweiTimeBases(input,options){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});jobs.push({input,options,resolve,reject});return promise;}}};
 const C=new Function('Vue','deps',code+'\nreturn Component;')(Vue,deps),node=type=>({type,children:[],parent:null}),props=Vue.reactive({packet:{input:{date:'2000-01-01'}}});let state;
 const renderer=Vue.createRenderer({insert(n,p){n.parent=p;p.children.push(n);},remove(){},createElement:node,createText:()=>node('text'),createComment:()=>node('comment'),setText(){},setElementText(){},parentNode:n=>n.parent,nextSibling:()=>null,patchProp(){}});
 const app=renderer.createApp({setup(){state=C.setup(props,{expose(){},emit(){}});return ()=>null;}});app.mount(node('root'));return {state,props,jobs,unmount:()=>app.unmount()};
}
test('真实时间基准界面显示样本和候选进度，取消后旧进度与结果均不写回',async()=>{
 const {state:s,jobs,unmount}=mount();try{
  const pending=s.compare();assert.equal(s.busy.value,true);const job=jobs[0];job.options.onDetail({label:'北京时间',phase:'samples',processed:32,total:1441});assert.equal(s.progress.value,'北京时间 · 时间样本 32/1441');
  job.options.onDetail({label:'北京时间',phase:'charts',processed:1,total:15});assert.equal(s.progress.value,'北京时间 · 候选盘 1/15');s.reset();assert.equal(job.options.shouldCancel(),true);job.options.onDetail({label:'旧任务',processed:10,total:10});job.options.onProgress({done:1,total:4});assert.equal(s.progress.value,'');
  job.resolve({status:'ready',groups:['old']});await pending;assert.equal(s.result.value,null);assert.equal(s.busy.value,false);assert.equal(s.error.value,'');
 }finally{unmount();}
});
test('改提交资料清除旧任务，新任务运行时旧任务的结束不会覆盖进度、结果或忙碌状态',async()=>{
 const {state:s,props,jobs,unmount}=mount();try{
  const old=s.compare();props.packet={input:{date:'2001-02-03'}};await Vue.nextTick();assert.equal(jobs[0].options.shouldCancel(),true);assert.equal(s.busy.value,false);
  const next=s.compare();assert.equal(jobs[1].input.date,'2001-02-03');jobs[1].options.onDetail({label:'真太阳时',phase:'samples',processed:32,total:60});const progress=s.progress.value;
  jobs[0].resolve({status:'ready',groups:['old']});await old;assert.equal(s.result.value,null);assert.equal(s.busy.value,true);assert.equal(s.progress.value,progress);
  jobs[1].resolve({status:'ready',groups:['new']});await next;assert.deepEqual(s.result.value.groups,['new']);assert.equal(s.progress.value,'');assert.equal(s.busy.value,false);
 }finally{unmount();}
});
test('离开真实组件后取消判定成立；旧任务失败不留下错误或可用结果',async()=>{
 const {state:s,jobs,unmount}=mount(),pending=s.compare();unmount();assert.equal(jobs[0].options.shouldCancel(),true);jobs[0].reject(new Error('old failure'));await pending;assert.equal(s.error.value,'');assert.equal(s.busy.value,false);assert.equal(s.result.value,null);
});
