import test,{before,after} from 'node:test';import assert from 'node:assert/strict';import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';import {createSSRApp} from 'vue';import {renderToString} from '@vue/server-renderer';import {load} from 'cheerio';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
let server,Component;before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true,hmr:false},appType:'custom'});Component=(await server.ssrLoadModule('/src/components/ZiweiQuestionAnswer.vue')).default;});after(async()=>{await server?.close();});
const props={question:'2025年入职，2027年能领证吗？',task:'event',referenceDate:'2026-12-11',topicId:'marriage',topicName:'婚姻',date:'2026-12-11'};
async function render(p,interpretation=interpretZiweiQuestion(p)){return load(await renderToString(createSSRApp(Component,{...p,interpretation})));}
test('实际模板逐句提供带标签的用途选择，保留原句与自动识别来由',async()=>{
 const $=await render(props),panel=$('[aria-label="核对背景与待回答内容"]');assert.equal(panel.length,1);assert.equal(panel.find('select').length,2);assert.match(panel.text(),/按所写的过去时间识别为背景/);assert.match(panel.text(),/2027年能领证吗/);
 for(const select of panel.find('select').toArray()){assert.ok($(select).closest('label').text().includes('句的用途'));assert.deepEqual($(select).find('option').map((_,e)=>$(e).attr('value')).get(),['auto','question','occurred','planned','excluded']);assert.equal($(select).attr('value'),'auto');}
 assert.match(panel.text(),/标注只在本页使用.*未经独立核实/);
});
test('实际模板标出本人背景、原疑问警示和手动选项，不再提供该事件预测入口',async()=>{
 const r=interpretZiweiQuestion(props),p=r.backgroundParts[1],manual=interpretZiweiQuestion({...props,backgroundOverrides:[{question:r.text,id:p.id,text:p.text,role:'planned'}]}),$=await render(props,manual);
 assert.match($('[aria-label="用户说明的背景"]').text(),/已安排（用户说明） · 本人标注，未核实 · 婚姻阶段/);assert.match($('.zqp').text(),/原句仍有疑问或未确认/);assert.equal($('.zqp select').eq(1).attr('value'),'planned');assert.equal($('.zq-events article').length,0);
});
test('没有独立事件的句子展示原文而无强制背景选择；解释复查不显示此入口',async()=>{
 const $=await render({...props,question:'心情如何？'});assert.equal($('.zqp article').length,1);assert.equal($('.zqp select').length,0);assert.match($('.zqp').text(),/未单独识别事件/);
 const review=await render({...props,task:'explanation-review'});assert.equal(review('[aria-label="核对背景与待回答内容"]').length,0);
});
