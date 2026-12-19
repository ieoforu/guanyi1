import test,{before,after} from 'node:test';import assert from 'node:assert/strict';import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';import {createSSRApp} from 'vue';import {renderToString} from '@vue/server-renderer';import {load} from 'cheerio';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';
let server,Component;before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true,hmr:false},appType:'custom'});Component=(await server.ssrLoadModule('/src/components/ZiweiLeapMonthBasis.vue')).default;});after(async()=>{await server?.close();});
const c=extra=>buildProfessionalChart({date:'2023-04-06',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight',...extra}).candidates[0];
test('实际模板分列本命月序和流月公式出生月数，提示差异并保留软件与文献范围',async()=>{
 const candidate=c({leapRule:'same-month'}),before=JSON.stringify(candidate),$=load(await renderToString(createSSRApp(Component,{candidate})));assert.equal($('details[aria-label="农历日期与软件用月核对"]').length,1);assert.equal($('details[open]').length,0);assert.match($('dl').first().text(),/第2月序/);assert.match($('dl').last().text(),/3（公式中间量）/);assert.match($('.zlb-difference').text(),/本命月序与流月公式.*不同/);assert.match($('.zlb').text(),/不等同于已核定王氏或其他作者/);assert.equal($('li').length,5);assert.match($('li').text(),/SHA-256/);assert.equal(JSON.stringify(candidate),before);
});
test('待核模板不展示猜定月序，晚子模板明确已进日且不改历法日期',async()=>{
 const stale=c();stale.options.fixLeap=false;let $=load(await renderToString(createSSRApp(Component,{candidate:stale})));assert.match($('.zlb>p').first().text(),/待核/);assert.equal($('dl').length,0);
 $=load(await renderToString(createSSRApp(Component,{candidate:c({date:'2023-04-05',time:'23:30',dayBoundary:'zi-start'})})));assert.match($('.zlb').text(),/2023-04-06/);assert.match($('.zlb').text(),/晚子时已推进一日/);assert.match($('.zlb').text(),/闰二月十六/);assert.match($('.zlb').text(),/第3月序/);
});
