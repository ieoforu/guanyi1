import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {parse,compileScript,compileTemplate} from '@vue/compiler-sfc';import * as Vue from 'vue';

function mount(){
 const descriptor=parse(readFileSync(new URL('../src/components/ZiweiLazyPanel.vue',import.meta.url),'utf8')).descriptor,script=compileScript(descriptor,{id:'lazy-panel',genDefaultAs:'Component'});
 const replaceVue=code=>code.replace(/import\s*\{([^}]+)\}\s*from\s*['"]vue['"];?/g,(_,names)=>'const {'+names.split(',').map(n=>n.trim().replace(/\s+as\s+/,':')).join(',')+'}=Vue;');
 const source=replaceVue(script.content).replace(/import\s*\{([^}]+)\}\s*from\s*['"][^'"]+ziweiPanelLoaders\.js['"];?/,'const {$1}=loader;'),template=replaceVue(compileTemplate({source:descriptor.template.content,filename:'ZiweiLazyPanel.vue',id:'lazy-panel',compilerOptions:{bindingMetadata:script.bindings}}).code).replace('export function render','function render');
 const calls=[],events=[],ready=[],loader={loadZiweiPanel:kind=>new Promise((resolve,reject)=>calls.push({kind,resolve,reject}))},Component=new Function('Vue','loader',source+'\n'+template+'\nComponent.render=render;return Component;')(Vue,loader);
 const original=Component.setup;let state;Component.setup=(props,ctx)=>{state=original(props,ctx);return state;};
 const node=type=>({type,text:'',children:[],props:{},parent:null}),renderer=Vue.createRenderer({insert(n,p,anchor){if(n.parent){const old=n.parent.children.indexOf(n);if(old>=0)n.parent.children.splice(old,1);}n.parent=p;const at=p.children.indexOf(anchor);p.children.splice(at<0?p.children.length:at,0,n);},remove(n){if(n.parent){const at=n.parent.children.indexOf(n);if(at>=0)n.parent.children.splice(at,1);}n.parent=null;},createElement:node,createText:t=>({...node('text'),text:t}),createComment:()=>node('comment'),setText(n,t){n.text=t;},setElementText(n,t){n.text=t;n.children=[];},parentNode:n=>n.parent,nextSibling:n=>n.parent?.children[n.parent.children.indexOf(n)+1]||null,patchProp(n,key,old,value){n.props[key]=value;}});
 const props=Vue.shallowReactive({kind:'topic',label:'主题解读',candidate:{id:'before'},date:'2027-01-01'}),root=node('root'),app=renderer.createApp({setup:()=>()=>Vue.h(Component,{...props,onSelectDate:value=>events.push(value),onReady:payload=>ready.push({payload,text:text()})})});app.mount(root);let active=true;
 const all=(n=root)=>[n,...n.children.flatMap(c=>all(c))],text=()=>all().map(n=>n.text).join('');
 return {state,props,calls,events,ready,all,text,async settle(){await state.pending;await Vue.nextTick();},unmount(){if(active){app.unmount();active=false;}}};
}
const panel=name=>({props:['candidate','date'],emits:['select-date'],setup(p,{emit}){return ()=>Vue.h('button',{onClick:()=>emit('select-date',{date:p.date,scope:'yearly'})},name+':'+p.candidate.id+':'+p.date);}});

test('就绪事件只在实际最新子面板已挂载后发送，失败重试不提前宣布可定位',async()=>{
 const f=mount();try{f.calls[0].reject(new Error('first failed'));await f.settle();assert.equal(f.ready.length,0);f.all().find(n=>n.type==='button').props.onClick();f.props.candidate={id:'current'};await Vue.nextTick();f.calls[1].resolve({default:panel('mounted')});await f.settle();assert.deepEqual(f.ready,[{payload:{kind:'topic'},text:'mounted:current:2027-01-01'}]);}finally{f.unmount();}
});

test('代码已返回但等待挂载时换面板或卸载，旧面板不发送晚到就绪事件',async()=>{
 for(const remove of [false,true]){const f=mount();try{const old=f.state.pending;f.calls[0].resolve({default:panel('old')});await Promise.resolve();if(remove)f.unmount();else f.props.kind='compare';await Vue.nextTick();await old;assert.equal(f.ready.length,0);if(!remove){assert.equal(f.calls.length,2);f.calls[1].resolve({default:panel('new')});await f.settle();assert.equal(f.ready.length,1);assert.equal(f.ready[0].payload.kind,'compare');assert.match(f.ready[0].text,/new:before/);}}finally{f.unmount();}}
});

test('实际延迟组件载入代码时只发送面板标识，完成后使用最新候选与查询并正常转发事件',async()=>{
 const f=mount();try{assert.equal(f.calls[0].kind,'topic');assert.equal(f.state.busy.value,true);assert.match(f.text(),/正在载入主题解读/);f.props.candidate={id:'after'};f.props.date='2028-02-03';await Vue.nextTick();assert.equal(f.calls.length,1);f.calls[0].resolve({default:panel('topic')});await f.settle();assert.match(f.text(),/topic:after:2028-02-03/);assert.equal(f.text().includes('before'),false);f.all().find(n=>n.type==='button').props.onClick();assert.deepEqual(f.events,[{date:'2028-02-03',scope:'yearly'}]);
 }finally{f.unmount();}
});

test('切换面板后旧成功或错误均不覆盖新面板，也不清除新请求忙碌状态',async()=>{
 for(const fail of [false,true]){const f=mount();try{const old=f.state.pending;f.props.kind='compare';f.props.label='口径复查';await Vue.nextTick();assert.equal(f.calls.length,2);assert.equal(f.calls[1].kind,'compare');if(fail)f.calls[0].reject(new Error('旧错误'));else f.calls[0].resolve({default:panel('old')});await old;await Vue.nextTick();assert.equal(f.state.busy.value,true);assert.equal(f.state.error.value,'');assert.equal(f.state.component.value,null);f.calls[1].resolve({default:panel('compare')});await f.settle();assert.match(f.text(),/compare:before:2027-01-01/);assert.equal(f.text().includes('old'),false);}finally{f.unmount();}}
});

test('真实失败界面提供重试，成功后替换失败状态且不显示内部错误信息',async()=>{
 const f=mount();try{f.calls[0].reject(new Error('internal-module-url'));await f.settle();assert.equal(f.state.busy.value,false);assert.match(f.text(),/内容暂未载入，请重试/);assert.equal(f.text().includes('internal-module-url'),false);f.all().find(n=>n.type==='button').props.onClick();assert.equal(f.calls.length,2);assert.equal(f.state.error.value,'');assert.equal(f.state.busy.value,true);f.calls[1].resolve({default:panel('retry')});await f.settle();assert.match(f.text(),/retry:before/);assert.equal(f.all().some(n=>n.props.role==='alert'),false);
 }finally{f.unmount();}
});

test('没有有效组件的模块保留失败状态，卸载后不发布旧结果或启动新载入',async()=>{
 const bad=mount();try{bad.calls[0].resolve({});await bad.settle();assert.ok(bad.state.error.value);assert.equal(bad.state.component.value,null);}finally{bad.unmount();}
 const f=mount();try{const pending=f.state.pending;f.unmount();f.calls[0].resolve({default:panel('gone')});await pending;assert.equal(f.state.component.value,null);assert.equal(f.state.busy.value,false);await f.state.load();assert.equal(f.calls.length,1);}finally{f.unmount();}
});
