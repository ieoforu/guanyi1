import test,{before,after} from 'node:test';import assert from 'node:assert/strict';import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';import {createSSRApp} from 'vue';import {renderToString} from '@vue/server-renderer';import {load} from 'cheerio';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
let server,Component;before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true,hmr:false},appType:'custom'});Component=(await server.ssrLoadModule('/src/components/ZiweiQuestionAnswer.vue')).default;});after(async()=>{await server?.close();});
const props={question:'2026年已收到正式录用通知，2027年3月能实际入住新房吗？',criterion:'2027年3月实际入住新房',referenceDate:'2026-12-11',task:'event',date:'2027-01-15',birthDate:'1990-06-15'};
async function render(topicId,topicName){const p={...props,topicId,topicName};return load(await renderToString(createSSRApp(Component,{...p,interpretation:interpretZiweiQuestion(p)})));}
test('实际问题模板保留录用背景，但不提供由背景触发的事业按钮或旧日期',async()=>{
 const $=await render('home','房产与居住');assert.match($('[aria-label="用户说明的背景"]').text(),/已发生（用户说明） · 录用通知/);
 assert.equal($('button').filter((_,e)=>$(e).text()==='查看求职与事业').length,0);assert.ok(!$('[aria-label="问题与当前盘面核对"]').text().includes('识别到的录用通知'));
 assert.ok($('button').toArray().some(e=>$(e).text()==='核对2027-03月盘面'));assert.ok(!$('button').toArray().some(e=>$(e).text().includes('2026年')));
});
test('当前主题不符时只引导本次入住问题的主题，原标准与背景仍保留',async()=>{
 const $=await render('money','收入与财务');assert.equal($('button').filter((_,e)=>$(e).text()==='查看房产与居住').length,1);assert.equal($('button').filter((_,e)=>$(e).text()==='查看求职与事业').length,0);
 assert.match($('.zq-definition').text(),/2027年3月实际入住新房/);assert.match($('[aria-label="用户说明的背景"]').text(),/2026年已收到正式录用通知/);
});
