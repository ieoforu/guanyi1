import test,{before,after} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';import * as Vue from 'vue';import {renderToString} from '@vue/server-renderer';import {parse,compileScript} from '@vue/compiler-sfc';import {load} from 'cheerio';
import {buildProfessionalChart,professionalPeriods,buildTopicReading} from '../src/ziweiProfessional.js';import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';import * as navigation from '../src/ziweiReadingNavigation.js';
let server;
before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true},appType:'custom'});});after(async()=>{await server?.close();});
function argument(topic='money'){
 const date='2027-06-15',c=buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'}).candidates[0],p=professionalPeriods(c,date),synthesis=synthesizeZiweiTopic(buildTopicReading(c,topic,p,{date,timeIndex:0}),analyzeZiweiLayers(c,topic,p,{date,timeIndex:0}));
 const interpretation=interpretZiweiQuestion({question:topic==='health'?'2027年能开始承担照护责任吗':'2027年欠款能收回吗',criterion:topic==='health'?'2027年实际承担照护责任':'2027年约定全额欠款实际到账',task:'event',referenceDate:'2026-12-09'});
 return reviewZiweiEventEvidence({interpretation,synthesis,topicId:topic,date}).events[0].argument;
}
async function render(a){const Component=(await server.ssrLoadModule('/src/components/ZiweiEventArgument.vue')).default;return load(await renderToString(Vue.createSSRApp(Component,{argument:a})));}

test('实际组件渲染待核分类、原前提及可定位入口，默认不把所有缺口展开',async()=>{
 const a=argument(),$=await render(a),overview=$('details[aria-label="本次论证的待核与接入缺口"]'),entry=a.steps.flatMap(s=>s.entries).find(e=>e.id==='source:money:temperament');assert.equal(overview.length,1);assert.equal(overview.attr('open'),undefined);const required=overview.find('details[aria-label="本条仍待核的适用前提"]');for(const p of entry.pending)assert.ok(required.text().includes(p.text));assert.ok(required.find('button').length);assert.ok(required.find('button').toArray().every(e=>$(e).text()==='查看对应条目'));assert.equal($('.zca details[tabindex="-1"]').length,a.steps.flatMap(s=>s.entries).length);assert.ok(overview.find('details[aria-label="具体结果仍缺区分依据"]').length);assert.match($('.zca').text(),/结果仍保留未决/);
});

test('通用照护阅读显示产品未接入范围的限界，清单不变成诊断或作者完整规则',async()=>{
 const $=await render(argument('health')),coverage=$('details[aria-label="各资料当前未接入的范围"]');assert.ok(coverage.length);assert.match(coverage.text(),/尚未接入专属主题条件/);assert.match(coverage.text(),/不断言原文没有/);assert.match(coverage.text(),/不要求不同作者采用同一观察顺序/);
});

test('定位按钮只展开当前论证的原条目，旧主题节点与卸载后的引用不再触发定位',()=>{
 const script=compileScript(parse(readFileSync(new URL('../src/components/ZiweiEventArgument.vue',import.meta.url),'utf8')).descriptor,{id:'argument-gap-setup-test',genDefaultAs:'Component'}).content;
 const code=script.replace(/^import\s+\{([^}]+)\}\s+from ['"]vue['"];?\r?$/gm,'const {$1}=Vue;').replace(/^import\s+(\w+)\s+from ['"][^'"]+\.vue['"];?\r?$/gm,'const $1={};').replace(/^import\s+\{([^}]+)\}\s+from ['"]\.\.\/ziweiReadingNavigation\.js['"];?\r?$/gm,'const {$1}=navigation;');
 const Component=new Function('Vue','navigation',code+'\nreturn Component;')(Vue,navigation),props=Vue.shallowReactive({argument:{steps:[{entries:[{id:'known'}]}]}});let state;
 const renderer=Vue.createRenderer({insert(){},remove(){},createElement:()=>({}),createText:()=>({}),createComment:()=>({}),setText(){},setElementText(){},parentNode:()=>null,nextSibling:()=>null,patchProp(){}}),app=renderer.createApp({setup(){state=Component.setup(props,{expose(){}});return ()=>null;}});app.mount({});let mounted=true;
 let focused=0;const ancestor={tagName:'DETAILS',open:false,parentElement:null},node={tagName:'DETAILS',open:false,parentElement:ancestor,isConnected:true,querySelector:()=>null,focus:()=>focused++,scrollIntoView(){}};
 try{state.setEntryNode('known',node);assert.equal(state.locateEntry('known'),true);assert.equal(focused,1);assert.ok(node.open&&ancestor.open);props.argument={steps:[{entries:[{id:'other'}]}]};assert.equal(state.locateEntry('known'),false);assert.equal(focused,1);props.argument={status:'not-applicable'};assert.equal(state.locateEntry('known'),false);props.argument={steps:[{entries:[{id:'known'}]}]};app.unmount();mounted=false;assert.equal(state.locateEntry('known'),false);assert.equal(focused,1);}finally{if(mounted)app.unmount();}
});
