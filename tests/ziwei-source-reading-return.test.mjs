import test,{before,after} from 'node:test';import assert from 'node:assert/strict';import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';import {createRenderer,shallowReactive,createSSRApp,onServerPrefetch,ssrContextKey} from 'vue';import {renderToString} from '@vue/server-renderer';import {load} from 'cheerio';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessionalChart.js';import {buildTopicReading} from '../src/ziweiTopicReading.js';
let server,C;before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true,hmr:false,ws:false},appType:'custom'});C=(await server.ssrLoadModule('/src/components/ZiweiTopicSynthesis.vue')).default;});after(async()=>{await server?.close();});
function props(){const packet=buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'}),candidate=packet.candidates[0],date='2026-12-15',timeIndex=0,periods=professionalPeriods(candidate,date,timeIndex);return {packet,candidate,date,timeIndex,periods,report:buildTopicReading(candidate,'money',periods,{date,timeIndex}),candidateCount:1};}
function mount(){
 const p=shallowReactive(props()),node=type=>({type,children:[],parent:null}),renderer=createRenderer({insert(n,t){n.parent=t;t.children.push(n);},remove(n){if(n.parent)n.parent.children.splice(n.parent.children.indexOf(n),1);},createElement:node,createText:()=>node('text'),createComment:()=>node('comment'),setText(){},setElementText(){},parentNode:n=>n.parent,nextSibling:()=>null,patchProp(){}});let state,stopped=false;
 const app=renderer.createApp({setup(){state=C.setup(p,{expose(){},emit(){}});return()=>null;}});app.provide(ssrContextKey,{modules:new Set()});app.mount(node('root'));return {state,props:p,unmount(){if(!stopped){app.unmount();stopped=true;}}};
}
function source(kind,id,parentElement=null){
 const calls=[],selector=kind==='method'?'.zmo button':'.zms-uses button',attribute=kind==='method'?'data-method-id':'data-finding-id';
 return {calls,element:{isConnected:true,tagName:'BUTTON',parentElement,matches:s=>s===selector,getAttribute:a=>a===attribute?id:null,querySelector:()=>null,focus:o=>calls.push(['focus',o]),scrollIntoView:o=>calls.push(['scroll',o])}};
}
function target(){const calls=[],outer={tagName:'DETAILS',open:false,parentElement:null},detail={open:false};return {calls,outer,detail,element:{isConnected:true,tagName:'SECTION',parentElement:outer,querySelector:()=>detail,focus:o=>calls.push(['focus',o]),scrollIntoView:o=>calls.push(['scroll',o])}};}
const focused=[['focus',{preventScroll:true}],['scroll',{block:'start',behavior:'auto'}]];
function enter(h){
 const s=h.state,m=s.result.value.methods.find(m=>m.id==='wang-reference'),f=m.findingIds[0],overview=source('method',m.id),view=target(),reading=target();s.setMethodNode(m.id,view.element);s.setFindingNode(f,reading.element);s.locateMethod({id:m.id,returnElement:overview.element});return {s,m,f,overview,view,reading};
}

test('资料视图可返回原目录按钮，完整保留当前报告和既有展开状态',()=>{
 const h=mount();try{const before=JSON.stringify(h.props),{s,overview,view}=enter(h);assert.deepEqual(view.calls,focused);assert.equal(view.outer.open,true);assert.equal(view.detail.open,true);assert.ok(s.methodReturn.value);
  s.returnToMethod();assert.deepEqual(overview.calls,focused);assert.equal(s.methodReturn.value,null);assert.equal(s.findingReturn.value,null);assert.equal(view.detail.open,true);assert.equal(JSON.stringify(h.props),before);
 }finally{h.unmount();}
});

test('同一阅读在多个出处位置出现时返回刚才的那个按钮，展开其原祖先但保留目录链',()=>{
 const h=mount();try{const {s,f,overview,reading}=enter(h),outer={tagName:'DETAILS',open:false,parentElement:null},inner={tagName:'DETAILS',open:false,parentElement:outer},first=source('finding',f,inner),second=source('finding',f,inner);
  s.locateFinding({findingId:f,returnElement:first.element});s.locateFinding({findingId:f,returnElement:second.element});assert.deepEqual(reading.calls,[...focused,...focused]);s.returnToFindingSource();assert.equal(first.calls.length,0);assert.deepEqual(second.calls,focused);assert.equal(outer.open,true);assert.equal(inner.open,true);assert.equal(s.findingReturn.value,null);assert.ok(s.methodReturn.value);s.returnToMethod();assert.deepEqual(overview.calls,focused);
 }finally{h.unmount();}
});

test('阅读处可直接返回目录，进入另一资料的出处时不带入上一视图的目录位置',()=>{
 const direct=mount();try{const {s,f,overview}=enter(direct),citation=source('finding',f);s.locateFinding({findingId:f,returnElement:citation.element});s.returnToMethod();assert.deepEqual(overview.calls,focused);assert.equal(citation.calls.length,0);assert.equal(s.findingReturn.value,null);}finally{direct.unmount();}
 const h=mount();try{const {s,overview}=enter(h),f=s.result.value.methods.find(m=>m.id==='zhang-reference').findingIds[0],reading=target(),citation=source('finding',f);s.setFindingNode(f,reading.element);s.locateFinding({findingId:f,returnElement:citation.element});assert.equal(s.methodReturn.value,null);s.returnToFindingSource();assert.deepEqual(citation.calls,focused);s.returnToMethod();assert.equal(overview.calls.length,0);}finally{h.unmount();}
});

test('主题、候选、问题解析或查询变化同步清除两层位置，晚到返回不操作旧节点',()=>{
 for(const change of [p=>p.candidate={...p.candidate},p=>p.report={...p.report},p=>p.report={...p.report,topic:{...p.report.topic,id:'health'}},p=>p.packet={...p.packet},p=>p.periods={...p.periods},p=>p.date='2026-12-16',p=>p.timeIndex=12,p=>p.interpretation={text:'改问另一件事'},p=>p.candidateCount=2]){
  const h=mount();try{const {s,f,overview}=enter(h),citation=source('finding',f);s.locateFinding({findingId:f,returnElement:citation.element});change(h.props);assert.equal(s.methodReturn.value,null);assert.equal(s.findingReturn.value,null);s.returnToFindingSource();s.returnToMethod();assert.equal(overview.calls.length,0);assert.equal(citation.calls.length,0);}finally{h.unmount();}
 }
});

test('断开或改写的入口以及卸载不定位旧按钮，不为非法或未列条目生成返回位置',()=>{
 const h=mount();try{const {s,f,overview}=enter(h),citation=source('finding',f);s.locateFinding({findingId:f,returnElement:citation.element});citation.element.isConnected=false;s.returnToFindingSource();assert.equal(citation.calls.length,0);overview.element.getAttribute=()=> 'other';s.returnToMethod();assert.equal(overview.calls.length,0);assert.equal(s.methodReturn.value,null);
  s.locateMethod({id:'not-current',returnElement:overview.element});s.locateFinding({findingId:'not-current',returnElement:citation.element});assert.equal(s.findingReturn.value,null);
  const again=enter(h);s.locateFinding({findingId:again.f,returnElement:source('finding',again.f).element});h.unmount();assert.equal(s.methodNodes.size,0);assert.equal(s.findingNodes.size,0);s.setMethodNode(again.m.id,again.view.element);s.returnToMethod();s.returnToFindingSource();s.locateMethod({id:again.m.id,returnElement:again.overview.element});assert.equal(s.methodNodes.size,0);assert.equal(again.overview.calls.length,0);assert.equal(s.methodReturn.value,null);
 }finally{h.unmount();}
});

test('真实模板只在对应视图和刚定位阅读显示返回按钮，原出处按钮携带各自条目标识',async()=>{
 let state,selected;const p=props(),Wrapped={...C,setup(props,ctx){state=C.setup(props,ctx);onServerPrefetch(()=>{const m=state.result.value.methods.find(m=>m.id==='wang-reference'),id=m.findingIds[0];selected={m,id};state.setMethodNode(m.id,target().element);state.setFindingNode(id,target().element);state.locateMethod({id:m.id,returnElement:source('method',m.id).element});state.locateFinding({findingId:id,returnElement:source('finding',id).element});});return state;}};
 const $=load(await renderToString(createSSRApp(Wrapped,p))),section=$('.zsy-method').filter((_,e)=>$(e).attr('aria-label')===selected.m.title),article=section.find('article').filter((_,e)=>$(e).attr('aria-label')===state.result.value.findings.find(f=>f.id===selected.id).title);
 assert.equal(section.children('.zsy-return').text(),'返回本题资料覆盖');assert.equal(article.children('.zsy-return-actions').length,1);assert.equal($('.zsy-return-actions').length,1);assert.deepEqual(article.find('.zsy-return-actions>button').map((_,e)=>$(e).text()).get(),['返回出处定位','返回本题资料覆盖']);assert.equal($('.zmo button[data-method-id="wang-reference"]').length,1);assert.ok(section.find('.zms-uses button[data-finding-id]').length);assert.equal($('.zsy-method').filter((_,e)=>$(e).attr('aria-label')!==selected.m.title).children('.zsy-return').length,0);
});
