import {scenario,renderMarkup,loadView,fixture,lifecycle,shallowReactive} from './solid-harness.mjs';
import test,{before} from 'node:test';import assert from 'node:assert/strict';import {load} from 'cheerio';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';import * as comparison from '../src/ziweiMethodComparison.js';import * as periodComparison from '../src/ziweiMethodPeriodComparison.js';
const candidate=(date='1989-06-15')=>buildProfessionalChart({date,time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'}).candidates[0];
let Component,Main;before(async()=>{Component=(await loadView('/src/components/ZiweiMethodPeriodComparison.tsx')).default;Main=(await loadView('/src/components/ZiweiProfessional.tsx')).default;});
async function render({c=candidate(),axis='mutagens',date='2028-02-03',hour=12,run=true}={}){const App={...Component,setup(props,ctx){const s=Component.setup(props,ctx);s.axis.value=axis;if(run)s.compare();return s;}};return load(await renderMarkup(scenario(App,{candidate:c,date,timeIndex:hour})));}

test('主盘实际口径页同时保留本命与运限两个独立入口，运限初始不计算',async()=>{
 const $=await render({run:false});assert.equal($('.zpmethod-layer').length,0);assert.equal($('.zpmethod select option').length,7);const App={...Main,setup(props,ctx){const s=Main.setup(props,ctx);s.tab.value='compare';return s;}},main=load(await renderMarkup(scenario(App)));assert.equal(main('[aria-label="单项排盘口径本命对照"]').length,1);assert.equal(main('[aria-label="单项排盘口径运限对照"]').length,1);assert.equal(main('.zpmethod-layer').length,0);
});
test('真实模板显示同一查询、两侧采用日与六层独立事实，以及本命与本层双宫名',async()=>{
 const $=await render();assert.match($('.zpmethod-query').text(),/2028-02-03.*晚子时.*只切换|2028-02-03.*晚子时.*仅切换/);assert.equal($('.zpmethod-layer').length,6);assert.match($('.zpmethod').text(),/虚岁核对/);assert.match($('[aria-label="流年的单项口径运限对照"]').text(),/右弼化科.*太阳化科/s);assert.match($('.zpmethod').text(),/本层.*本命/s);assert.equal($('.zpmethod button').length,1);
 const held=await render({c:candidate('2020-06-01'),axis:'ageDivide',date:'2020-06-01',hour:6});assert.match(held('[aria-label="大限的单项口径运限对照"]').text(),/童限.*尚未进入/s);assert.match(held('[aria-label="大限的单项口径运限对照"]').text(),/不展示占位四化/);
});
test('新候选、日期、时辰或比较轴立即清除旧结果，下一次仅计算当前查询',()=>{
 const App=fixture('ZiweiMethodPeriodComparison',Object.assign({},comparison,periodComparison)),props=shallowReactive({candidate:candidate(),date:'2028-02-03',timeIndex:12});let s;const renderer=lifecycle(),app=renderer.createApp({setup(){s=App.setup(props,{expose(){}});return ()=>null;}});app.mount({});try{
  for(const edit of [()=>props.date='2028-02-04',()=>props.timeIndex=0,()=>props.candidate=candidate('1988-06-15'),()=>s.axis.value='horoscopeDivide']){s.compare();assert.ok(s.result.value);edit();assert.equal(s.result.value,null);}s.compare();assert.equal(s.result.value.date,'2028-02-04');assert.equal(s.result.value.timeIndex,0);assert.equal(s.result.value.axis,'horoscopeDivide');
 }finally{app.unmount();}
});
