import test,{before,after} from 'node:test';import assert from 'node:assert/strict';
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';import {createSSRApp} from 'vue';import {renderToString} from '@vue/server-renderer';import {load} from 'cheerio';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessional.js';
let server;
before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true},appType:'custom'});});after(async()=>{await server?.close();});
const make=()=>{const packet=buildProfessionalChart({date:'1990-12-31',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight',ageDivide:'birthday'}),candidate=packet.candidates[0];return {packet,candidate,date:'2027-07-01',timeIndex:0,topicId:'career',periods:professionalPeriods(candidate,'2027-07-01')};};
async function render(props){const Component=(await server.ssrLoadModule('/src/components/ZiweiTiming.vue')).default;return load(await renderToString(createSSRApp(Component,props)));}

test('年月组件实际渲染已核入口日期与部分年度范围说明，不再只显示参考年份',async()=>{
 const $=await render(make()),group=$('[aria-label="流年选择"]'),first=group.find('button').first();assert.equal(group.length,1);assert.match(first.text(),/2022年/);assert.equal(first.find('small').text(),'打开 2022-12-09');assert.equal(group.find('button').last().find('small').text(),'打开 2032-07-01');assert.match($('.zy-years').text(),/临界公历年可能只有部分日期/);assert.equal(group.find('button').filter((_,e)=>$(e).attr('aria-pressed')==='true').length,1);
});

test('当前大限来源不对应时不渲染可点击年份列表，仍显示待重新核对原因',async()=>{
 const p=make();p.periods.decadal.index=(p.periods.decadal.index+1)%12;const $=await render(p);assert.equal($('[aria-label="流年选择"]').length,0);assert.match($('.zy-years').text(),/不对应|重新/);
});

test('主盘实际渲染2099可用大限为可点击项，并显示核对后的入口日期',async()=>{
 const Component=(await server.ssrLoadModule('/src/components/ZiweiProfessional.vue')).default;
 const app={...Component,async setup(props,context){const s=Component.setup(props,context);s.form.value={...s.form.value,date:'1986-12-31',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight',ageDivide:'normal'};await s.create();s.periodDate.value='2098-07-01';s.calculatePeriod();s.chooseDecade(s.candidate.value.decades.find(d=>d.yearRange[0]===2099));return s;}};
 const $=load(await renderToString(createSSRApp(app))),button=$('[aria-label="大限选择"] button').filter((_,e)=>$(e).text().includes('114—123岁'));assert.equal(button.length,1);assert.equal(button.attr('disabled'),undefined);assert.equal(button.attr('aria-pressed'),'true');assert.equal($('#zp-period-date').attr('value'),'2099-07-01');assert.match($('.zp-period-panel [role="status"]').text(),/已打开 2099-07-01/);assert.match($('.zp-period-panel [role="status"]').text(),/此入口只核一日/);
});
