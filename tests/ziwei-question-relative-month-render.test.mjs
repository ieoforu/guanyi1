import test,{before,after} from 'node:test';import assert from 'node:assert/strict';
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';import {createSSRApp} from 'vue';import {renderToString} from '@vue/server-renderer';import {load} from 'cheerio';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
let server,Component;
before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true,hmr:false},appType:'custom'});Component=(await server.ssrLoadModule('/src/components/ZiweiQuestionAnswer.vue')).default;});after(async()=>{await server?.close();});
test('实际问题模板展示月份换算出处、原词、参考日和范围，当前浏览日不重写期限',async()=>{
 const question='下个月能收到录用通知吗',criterion='下个月实际收到正式录用通知',referenceDate='2026-12-10';
 const props={question,criterion,referenceDate,task:'event',topicName:'求职与事业',topicId:'career',date:'2028-05-10',birthDate:'1990-06-15'},interpretation=interpretZiweiQuestion(props);
 const $=load(await renderToString(createSSRApp(Component,{...props,interpretation})));
 assert.match($('.zq-time').text(),/相对年月按参考日期 2026-12-10/);
 assert.match($('.zq-time-sources').text(),/问题：“下个月”按参考日 2026-12-10 换算为2027年1月/);
 assert.match($('.zq-time-sources').text(),/公历月份：2027-01-01 至 2027-01-31/);
 assert.match($('.zq-time-sources').text(),/发生标准：“下个月”/);
 assert.match($('[aria-label="问题与当前盘面核对"]').text(),/不在所写的具体时间范围/);
 assert.ok($('button').toArray().some(el=>$(el).text()==='核对2027-01月盘面'));
 assert.ok(!$('.zq-time-sources').text().includes('2028年5月'));
});
