import test,{before,after} from 'node:test';import assert from 'node:assert/strict';import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';import {createSSRApp} from 'vue';import {renderToString} from '@vue/server-renderer';import {load} from 'cheerio';import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
let server,Component;before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true,hmr:false},appType:'custom'});Component=(await server.ssrLoadModule('/src/components/ZiweiQuestionAnswer.vue')).default;});after(async()=>{await server?.close();});
test('实际问题模板保留过去疑问和对应日期，只有明确完成分句进入背景',async()=>{
 const props={question:'2024年已收到正式录用通知，2025年能实际入职',criterion:'2025年完成实际入职',referenceDate:'2026-12-11',task:'event',topicName:'求职与事业',topicId:'career',date:'2026-12-11',birthDate:'1990-06-15'};
 const $=load(await renderToString(createSSRApp(Component,{...props,interpretation:interpretZiweiQuestion(props)}))),background=$('[aria-label="用户说明的背景"]');
 assert.match(background.text(),/已发生（用户说明） · 录用通知/);assert.ok(!background.children('p').first().text().includes('实际入职'));
 assert.match($('.zq-answer-text').text(),/这次待回答的是实际入职/);assert.ok($('button').toArray().some(e=>$(e).text()==='切到2025年'));assert.ok(!$('button').toArray().some(e=>$(e).text()==='切到2024年'));
});
