import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parse,compileScript} from '@vue/compiler-sfc';
import * as Vue from 'vue';
import * as comparison from '../src/ziweiDecisionComparison.js';
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';
import {renderToString} from '@vue/server-renderer';import {load} from 'cheerio';
let server;
before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true},appType:'custom'});});
after(async()=>{await server?.close();});

// Real component setup and Vue watchers; no browser or stored user data.
function mount(){
 const script=compileScript(parse(readFileSync(new URL('../src/components/ZiweiDecisionComparison.vue',import.meta.url),'utf8')).descriptor,{id:'decision-recheck-test',genDefaultAs:'Component'}).content;
 const code=script.replace(/^import\s+\{([^}]+)\}\s+from ['"]vue['"];?\r?$/gm,'const {$1}=Vue;').replace(/^import\s+\{([^}]+)\}\s+from ['"]\.\.\/ziweiDecisionComparison\.js['"];?\r?$/gm,'const {$1}=comparison;');
 const Component=new Function('Vue','comparison',code+'\nreturn Component;')(Vue,comparison),props=Vue.shallowReactive({question:'选择A公司还是B公司？',realContext:''}),emitted=[];let state;
 const renderer=Vue.createRenderer({insert(){},remove(){},createElement:()=>({}),createText:()=>({}),createComment:()=>({}),setText(){},setElementText(){},parentNode:()=>null,nextSibling:()=>null,patchProp(){}});
 const app=renderer.createApp({setup(){state=Component.setup(props,{expose(){},emit:(name,value)=>emitted.push({name,value})});return ()=>null;}});app.mount({});
 return {state,props,emitted,unmount:()=>app.unmount()};
}
function fill(state){
 state.draft.value.constraints[0].text='无需搬迁';state.addCondition();state.draft.value.constraints[1].text='七月开始';
 for(const [i,o] of state.draft.value.options.entries()){
  o.name=['A公司','B公司'][i];o.benefits='已有书面条件';
  state.setAssessment(o,'condition-1','basis','书面说明在本地');state.setAssessment(o,'condition-1','status',i?'unmet':'met');
  state.setAssessment(o,'condition-2','basis','说明中列明日期');state.setAssessment(o,'condition-2','status','met');
 }
}

test('改写必要条件时双方旧标注立即待核，另一条件和原依据保留',()=>{
 const f=mount();try{
  fill(f.state);assert.equal(f.state.review.value.options[0].status,'conditions-reported-met');assert.equal(f.state.review.value.options[1].status,'condition-unmet');
  f.state.draft.value.constraints[0].text='年收入达到约定数额';
  assert.ok(f.state.review.value.options.every(o=>o.status==='conditions-unconfirmed'));
  for(const o of f.state.draft.value.options){assert.equal(o.assessments['condition-1'].status,'unknown');assert.equal(o.assessments['condition-1'].basis,'书面说明在本地');assert.equal(o.assessments['condition-2'].status,'met');}
 }finally{f.unmount();}
});

test('连续改字、删除再填回及撤回原文字，都不自动恢复旧符合或不符合',()=>{
 const f=mount();try{
  fill(f.state);const c=f.state.draft.value.constraints[0];
  for(const text of ['年收入达到约定数额','年收入达到新数额','','无需搬迁']){
   c.text=text;
   for(const o of f.state.draft.value.options){assert.equal(o.assessments[c.id].status,'unknown');assert.equal(o.assessments[c.id].recheck.condition,'无需搬迁');}
   if(text)assert.ok(f.state.review.value.options.every(o=>o.checks[0].status==='unknown'));
  }
 }finally{f.unmount();}
});

test('只改首尾空白不撤回标注；新增、移动、删除另一条件不影响已核行',()=>{
 const f=mount();try{
  fill(f.state);const d=f.state.draft.value;
  d.constraints[0].text=' 无需搬迁  ';f.state.addCondition();d.constraints.reverse();f.state.removeCondition('condition-2');
  assert.equal(d.options[0].assessments['condition-1'].status,'met');assert.equal(d.options[1].assessments['condition-1'].status,'unmet');
  assert.equal(d.options[0].assessments['condition-1'].recheck,undefined);assert.equal(d.options[0].assessments['condition-2'],undefined);
 }finally{f.unmount();}
});

test('改写依据不等于重新确认；只对主动重新标注的选项解除待核',()=>{
 const f=mount();try{
  fill(f.state);const d=f.state.draft.value;d.constraints[0].text='无需出差';
  f.state.setAssessment(d.options[0],'condition-1','basis','新文件明确免出差');
  assert.equal(f.state.review.value.options[0].checks[0].status,'unknown');assert.equal(f.state.review.value.options[0].checks[0].recheck.condition,'无需搬迁');
  f.state.setAssessment(d.options[0],'condition-1','status','unknown');assert.ok(f.state.review.value.options[0].checks[0].recheck);
  f.state.setAssessment(d.options[0],'condition-1','status','met');
  assert.equal(f.state.review.value.options[0].status,'conditions-reported-met');assert.equal(f.state.review.value.options[0].checks[0].recheck,null);
  assert.equal(f.state.review.value.options[1].status,'conditions-unconfirmed');
  f.state.setAssessment(d.options[1],'condition-1','status','unmet');assert.equal(f.state.review.value.options[1].status,'condition-unmet');
  d.constraints[0].text='出差不超过每月两日';assert.equal(f.state.review.value.options[0].checks[0].recheck.condition,'无需出差');
 }finally{f.unmount();}
});

test('条件复核标记使旧标注保持待核，模型只读且不生成排名或盘面判断',()=>{
 const d=comparison.createZiweiDecisionDraft();d.constraints[0].text='新条件';d.options[0].assessments['condition-1']={status:'met',basis:'原填写依据',recheck:{condition:'旧条件'}};
 const before=JSON.stringify(d),r=comparison.reviewZiweiDecisionComparison(d);
 assert.equal(r.options[0].checks[0].status,'unknown');assert.deepEqual(r.options[0].checks[0].recheck,{condition:'旧条件'});assert.equal(r.options[0].checks[0].basis,'原填写依据');
 assert.equal(JSON.stringify(d),before);for(const key of ['score','ranking','winner','outcomeStatus'])assert.equal(r[key],undefined);
});

test('更换问题或离开组件后，旧现实选项与复核标记不进入下一次比较',async()=>{
 const f=mount();try{
  fill(f.state);f.state.draft.value.constraints[0].text='改写条件';await Vue.nextTick();
  f.props.question='要不要租新住所？';await Vue.nextTick();
  assert.deepEqual(JSON.parse(JSON.stringify(f.state.draft.value)),comparison.createZiweiDecisionDraft());
  assert.deepEqual(f.emitted.at(-1),{name:'context-ready',value:false});
 }finally{f.unmount();}
 assert.deepEqual(f.emitted.at(-1),{name:'context-ready',value:false});
 const other=mount();try{assert.deepEqual(JSON.parse(JSON.stringify(other.state.draft.value)),comparison.createZiweiDecisionDraft());}finally{other.unmount();}
});

async function renderChanged(confirm=false){
 const live=mount();let snapshot;
 try{fill(live.state);live.state.draft.value.constraints[0].text='无需出差';if(confirm)live.state.setAssessment(live.state.draft.value.options[0],'condition-1','status','met');snapshot=JSON.parse(JSON.stringify(live.state.draft.value));}finally{live.unmount();}
 const Component=(await server.ssrLoadModule('/src/components/ZiweiDecisionComparison.vue')).default;
 // Render the separately mounted lifecycle's final state. Establish the
 // conditions before filling options, so seeding does not imitate a new edit.
 const Wrapped={...Component,setup(props,context){const state=Component.setup(props,context);state.draft.value.constraints=snapshot.constraints;state.draft.value.options=snapshot.options;return state;}};
 return load(await renderToString(Vue.createSSRApp(Wrapped,{question:'选择A公司还是B公司？'})));
}

test('实际模板把原依据与新条件分开说明，结果不再沿用旧符合或不符合',async()=>{
 const $=await renderChanged(),warnings=$('.zdc-check>p');
 assert.equal(warnings.length,2);warnings.each((_,e)=>{assert.match($(e).text(),/必要条件已更改，请重新核对并标注/);assert.match($(e).text(),/原条件：无需搬迁/);});
 assert.equal($('.zdc-check label').filter((_,e)=>$(e).text().includes('原填写依据（供复核）')).length,2);
 assert.equal($('.zdc-review>article').filter((_,e)=>$(e).text().includes('必要条件尚待核对')).length,2);
 assert.match($('.zdc-review').text(),/原依据（供复核）：书面说明在本地/);
 assert.doesNotMatch($('.zdc-review').text(),/所列必要条件均已标注符合|有必要条件标注不符合/);
});

test('实际模板只移除已重新标注一方的提醒，另一方仍展示旧条件依据',async()=>{
 const $=await renderChanged(true);assert.equal($('.zdc-check>p').length,1);
 const rows=$('.zdc-review>article');assert.match(rows.eq(0).text(),/所列必要条件均已标注符合/);assert.doesNotMatch(rows.eq(0).text(),/必要条件已更改/);assert.match(rows.eq(1).text(),/必要条件尚待核对/);assert.match(rows.eq(1).text(),/原条件为“无需搬迁”/);
});
