import test,{before,after} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';import * as Vue from 'vue';import {renderToString} from '@vue/server-renderer';import {load} from 'cheerio';import {parse,compileScript} from '@vue/compiler-sfc';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';import * as comparison from '../src/ziweiMethodComparison.js';
let server,Component,Main;before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true,hmr:false},appType:'custom'});Component=(await server.ssrLoadModule('/src/components/ZiweiMethodComparison.vue')).default;Main=(await server.ssrLoadModule('/src/components/ZiweiProfessional.vue')).default;});after(async()=>{await server?.close();});
const candidate=(date='1988-06-15')=>buildProfessionalChart({date,time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'}).candidates[0];
async function render(c,{axis='algorithm',run=true,filter='all'}={}){const App={...Component,setup(props,ctx){const s=Component.setup(props,ctx);s.axis.value=axis;if(run)s.compare();s.filter.value=filter;return s;}};return load(await renderToString(Vue.createSSRApp(App,{candidate:c})));}

test('新入口默认不计算，主盘实际口径复查替换旧算法比较且保留其他独立复查',async()=>{
 const $=await render(candidate(),{run:false});assert.equal($('.zmethod-row').length,0);assert.deepEqual($('.zmethod>label option').map((_,e)=>$(e).attr('value')).get(),['algorithm','mutagens','fixLeap','dayDivide','yearDivide']);
 const App={...Main,setup(props,ctx){const s=Main.setup(props,ctx);s.tab.value='compare';return s;}},main=load(await renderToString(Vue.createSSRApp(App)));assert.equal(main('[aria-label="单项排盘口径本命对照"]').length,1);assert.equal(main('[aria-label="出生时间基准对照"]').length,1);assert.equal(main('button').filter((_,e)=>main(e).text()==='比较两套安星算法').length,0);
});

test('实际模板按单项显示两侧采用设置、同地支十二宫和逐星差异，没有替换主盘或出生候选入口',async()=>{
 const $=await render(candidate(),{axis:'mutagens'});assert.equal($('.zmethod-row').length,12);assert.match($('.zmethod-change').text(),/只切换四化表/);assert.deepEqual($('.zmethod-sides h5').map((_,e)=>$(e).text()).get(),['当前采用','仅切换四化表']);assert.equal($('.zmethod-sides li').length,20);assert.match($('.zmethod').text(),/网络重排本/);assert.match($('.zmethod').text(),/未核定/);assert.match($('.zmethod').text(),/查看逐星差异/);assert.match($('.zmethod-note').text(),/不确定出生时刻/);assert.equal($('.znp,.znp-actions').length,0);
 const same=await render(candidate('1989-06-15'),{axis:'mutagens',filter:'changed'});assert.equal(same('.zmethod-row').length,0);assert.match(same('.zmethod').text(),/设置值仍不同.*整套规则相同/s);assert.match(same('[role="status"]').text(),/全部地支/);
});

test('部分资料缺失在实际模板中保留待核原因，不能显示为全盘无差异',async()=>{
 const c=candidate();delete c.chart.palaces[0].adjectiveStars;const $=await render(c,{filter:'changed'});assert.match($('.zmethod').text(),/清单缺失/);assert.equal($('.zmethod').text().includes('本次所列本命项目未见差异'),false);assert.ok($('.zmethod-row').length);
});

test('选择新口径或新候选立即撤回旧结果与筛选，重新计算只采用当前设置',()=>{
 const script=compileScript(parse(readFileSync(new URL('../src/components/ZiweiMethodComparison.vue',import.meta.url),'utf8')).descriptor,{id:'method-comparison',genDefaultAs:'Component'}).content,code=script.replace(/^import\s+\{([^}]+)\}\s+from ['"]vue['"];?\r?$/gm,'const {$1}=Vue;').replace(/^import\s+\{([^}]+)\}\s+from ['"][^'"]+ziweiMethodComparison\.js['"];?\r?$/gm,'const {$1}=comparison;');
 const Component=new Function('Vue','comparison',code+'\nreturn Component;')(Vue,comparison),props=Vue.shallowReactive({candidate:candidate()});let s;const renderer=Vue.createRenderer({insert(){},remove(){},createElement:()=>({}),createText:()=>({}),createComment:()=>({}),setText(){},setElementText(){},parentNode:()=>null,nextSibling:()=>null,patchProp(){}}),app=renderer.createApp({setup(){s=Component.setup(props,{expose(){}});return ()=>null;}});app.mount({});try{
  assert.equal(s.result.value,null);s.compare();assert.equal(s.result.value.axis,'algorithm');s.filter.value='same';s.axis.value='mutagens';assert.equal(s.result.value,null);assert.equal(s.filter.value,'changed');s.compare();assert.equal(s.result.value.axis,'mutagens');s.filter.value='all';props.candidate=candidate('1989-06-15');assert.equal(s.result.value,null);assert.equal(s.filter.value,'changed');s.compare();assert.ok(s.result.value.review.rows.every(r=>r.status==='same'));
 }finally{app.unmount();}
});
