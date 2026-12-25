import {fixture,nextTick,shallowReactive,mountDOM} from './solid-harness.mjs';
import test from 'node:test';import assert from 'node:assert/strict';

 function mount(){
 const calls=[],events=[],ready=[],loader={loadZiweiPanel:kind=>new Promise((resolve,reject)=>calls.push({kind,resolve,reject}))};
 const Component=fixture('ZiweiLazyPanel',loader);
 const root=document.createElement('div'),text=()=>root.textContent;
 const props=shallowReactive({kind:'topic',label:'主题解读',candidate:{id:'before'},date:'2027-01-01',onSelectDate:value=>events.push(value),onReady:payload=>ready.push({payload,text:text()})});
 let state,active=true;
 const app=mountDOM(()=>{state=Component.setup(props);return state.mountView()},root);
 const all=()=>Array.from(root.querySelectorAll('*'),el=>({type:el.localName,text:el.textContent,props:{onClick:()=>el.click()}}));
 return {state,props,calls,events,ready,all,text,async settle(){await state.pending;await nextTick();},unmount(){if(active){app.unmount();active=false;}}};
 }
 const panel=name=>p=>{const el=document.createElement('button');el.onclick=()=>p.onSelectDate({date:p.date,scope:'yearly'});el.textContent=name+':'+p.candidate.id+':'+p.date;return el;};
 test('就绪事件只在实际最新子面板已挂载后发送，失败重试不提前宣布可定位',async()=>{
 const f=mount();try{f.calls[0].reject(new Error('first failed'));await f.settle();assert.equal(f.ready.length,0);f.all().find(n=>n.type==='button').props.onClick();f.props.candidate={id:'current'};await nextTick();f.calls[1].resolve({default:panel('mounted')});await f.settle();assert.deepEqual(f.ready,[{payload:{kind:'topic'},text:'mounted:current:2027-01-01'}]);}finally{f.unmount();}
});

test('代码已返回但等待挂载时换面板或卸载，旧面板不发送晚到就绪事件',async()=>{
 for(const remove of [false,true]){const f=mount();try{const old=f.state.pending;f.calls[0].resolve({default:panel('old')});await Promise.resolve();if(remove)f.unmount();else f.props.kind='compare';await nextTick();await old;assert.equal(f.ready.length,0);if(!remove){assert.equal(f.calls.length,2);f.calls[1].resolve({default:panel('new')});await f.settle();assert.equal(f.ready.length,1);assert.equal(f.ready[0].payload.kind,'compare');assert.match(f.ready[0].text,/new:before/);}}finally{f.unmount();}}
});

test('实际延迟组件载入代码时只发送面板标识，完成后使用最新候选与查询并正常转发事件',async()=>{
 const f=mount();try{assert.equal(f.calls[0].kind,'topic');assert.equal(f.state.busy.value,true);assert.match(f.text(),/正在载入主题解读/);f.props.candidate={id:'after'};f.props.date='2028-02-03';await nextTick();assert.equal(f.calls.length,1);f.calls[0].resolve({default:panel('topic')});await f.settle();assert.match(f.text(),/topic:after:2028-02-03/);assert.equal(f.text().includes('before'),false);f.all().find(n=>n.type==='button').props.onClick();assert.deepEqual(f.events,[{date:'2028-02-03',scope:'yearly'}]);
 }finally{f.unmount();}
});

test('切换面板后旧成功或错误均不覆盖新面板，也不清除新请求忙碌状态',async()=>{
 for(const fail of [false,true]){const f=mount();try{const old=f.state.pending;f.props.kind='compare';f.props.label='口径复查';await nextTick();assert.equal(f.calls.length,2);assert.equal(f.calls[1].kind,'compare');if(fail)f.calls[0].reject(new Error('旧错误'));else f.calls[0].resolve({default:panel('old')});await old;await nextTick();assert.equal(f.state.busy.value,true);assert.equal(f.state.error.value,'');assert.equal(f.state.component.value,null);f.calls[1].resolve({default:panel('compare')});await f.settle();assert.match(f.text(),/compare:before:2027-01-01/);assert.equal(f.text().includes('old'),false);}finally{f.unmount();}}
});

test('真实失败界面提供重试，成功后替换失败状态且不显示内部错误信息',async()=>{
 const f=mount();try{f.calls[0].reject(new Error('internal-module-url'));await f.settle();assert.equal(f.state.busy.value,false);assert.match(f.text(),/内容暂未载入，请重试/);assert.equal(f.text().includes('internal-module-url'),false);f.all().find(n=>n.type==='button').props.onClick();assert.equal(f.calls.length,2);assert.equal(f.state.error.value,'');assert.equal(f.state.busy.value,true);f.calls[1].resolve({default:panel('retry')});await f.settle();assert.match(f.text(),/retry:before/);assert.equal(f.all().some(n=>n.props.role==='alert'),false);
 }finally{f.unmount();}
});

test('没有有效组件的模块保留失败状态，卸载后不发布旧结果或启动新载入',async()=>{
 const bad=mount();try{bad.calls[0].resolve({});await bad.settle();assert.ok(bad.state.error.value);assert.equal(bad.state.component.value,null);}finally{bad.unmount();}
 const f=mount();try{const pending=f.state.pending;f.unmount();f.calls[0].resolve({default:panel('gone')});await pending;assert.equal(f.state.component.value,null);assert.equal(f.state.busy.value,false);await f.state.load();assert.equal(f.calls.length,1);}finally{f.unmount();}
});
