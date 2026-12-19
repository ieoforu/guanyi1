import test,{before,after} from 'node:test';import assert from 'node:assert/strict';
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';import {createSSRApp} from 'vue';import {renderToString} from '@vue/server-renderer';import {load} from 'cheerio';
import {buildProfessionalChart} from '../src/ziweiProfessionalChart.js';import {readZiweiPalace} from '../src/ziweiPalaceReading.js';
let server,C,Main,Empty;before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true,hmr:false,ws:false},appType:'custom'});C=(await server.ssrLoadModule('/src/components/ZiweiStarNoteBasis.vue')).default;Main=(await server.ssrLoadModule('/src/components/ZiweiProfessional.vue')).default;Empty=(await server.ssrLoadModule('/src/components/ZiweiEmptyPalaceReading.vue')).default;});after(async()=>{await server?.close();});
const candidate=()=>buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'legal-clock',calculationBasis:'standard-beijing',dayBoundary:'midnight'}).candidates[0];
const render=async note=>load(await renderToString(createSSRApp(C,{note})));
test('逐星出处默认折叠，参考章节与本命状态分别显示，网页标示不冒充引擎版本',async()=>{
 const c=candidate(),p=c.chart.palaces.find(p=>p.majorStars.some(s=>s.mutagen)),n=readZiweiPalace(c.chart,p.branchIndex).starNotes.find(s=>s.mutagen),$=await render(n);
 assert.equal($('.zsnb[open]').length,0);assert.match($('.zsnb').attr('aria-label'),new RegExp(n.name));assert.match($('.zsnb').text(),new RegExp('本命原位：'+p.name));assert.match($('.zsnb').text(),new RegExp('生年化'+n.mutagen));assert.equal($('.zsnb a').attr('href'),n.source.url);assert.match($('.zsnb').text(),new RegExp(n.source.locator));assert.match($('.zsnb').text(),/观易概述/);assert.match($('.zsnb').text(),/不证明.*排盘引擎/);assert.match($('.zsnb').text(),/仍核对本命原位/);
});
test('未登记说明不显示默认来源，未知庙旺与四化保持未列',async()=>{
 const $=await render({name:'未登记星',basisStatus:'unregistered',origin:{name:'官禄',branch:'午'}});assert.equal($('a').length,0);assert.match($('[role=status]').text(),/尚无已登记/);assert.match($('.zsnb').text(),/庙旺状态未列/);assert.match($('.zsnb').text(),/本条未列生年四化/);
 const bad=await render({name:'文昌',basisStatus:'listed',origin:{name:'官禄',branch:'午'},source:{title:'待核出处',url:'javascript:alert(1)',locator:'条目'}});assert.equal(bad('a').length,0);assert.match(bad('.zsnb').text(),/链接待核/);
});
test('实际专业宫位细读接入主辅星的逐星出处',async()=>{
 const $=load(await renderToString(createSSRApp(Main)));
 const major=$('.zp-detail>.zp-star-readings>article');assert.equal(major.length,2);assert.ok(major.toArray().every(e=>$(e).find('.zsnb a').attr('href')==='https://docs.iztro.com/learn/major-star'));
 const aux=$('.zp-detail>details').filter((_,e)=>$(e).children('summary').text()==='同宫辅星与煞曜');assert.ok(aux.find('.zsnb').length);assert.ok(aux.find('.zsnb a').toArray().every(e=>$(e).attr('href')==='https://docs.iztro.com/learn/minor-star'));
});
test('实际空宫组件中借入星逐条显示原宫状态与基础参考，未移动原星',async()=>{
 const c=candidate(),p=c.chart.palaces.find(p=>!p.majorStars.length),$=load(await renderToString(createSSRApp(Empty,{chart:c.chart,branchIndex:p.branchIndex}))),opposite=c.chart.palaces.find(q=>q.branchIndex===(p.branchIndex+6)%12);
 const refs=$('.zsnb').filter((_,e)=>$(e).text().includes('本命原位：'+opposite.name));assert.ok(refs.length>=opposite.majorStars.length);assert.ok(refs.toArray().every(e=>$(e).find('a').length===1));assert.match($('.zep').text(),/星曜不移动/);
});
