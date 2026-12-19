import test,{before,after} from 'node:test';import assert from 'node:assert/strict';import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';import {createSSRApp} from 'vue';import {renderToString} from '@vue/server-renderer';import {load} from 'cheerio';
let server,Answer,Main;before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true,hmr:false,ws:false},appType:'custom'});Answer=(await server.ssrLoadModule('/src/components/ZiweiQuestionAnswer.vue')).default;Main=(await server.ssrLoadModule('/src/components/ZiweiProfessional.vue')).default;});after(async()=>{await server?.close();});
const render=async(extra={})=>load(await renderToString(createSSRApp(Answer,{question:'2027年3月能开业吗？',criterion:'2027年3月开始考虑是否开业',task:'event',topicId:'business',topicName:'创业与合伙',referenceDate:'2026-12-19',date:'2027-03-15',...extra})));
test('真实模板区分思考动作日期与开业完成标准，日期已识别但标准不对应时不开放事件入口',async()=>{
 const $=await render(),scope=$('[aria-label="问题与当前盘面核对"]');assert.match($('.zq-answer-text').text(),/问题与发生标准尚未对应/);assert.match(scope.text(),/2027-03-15符合已识别的时间条件/);assert.match(scope.text(),/2027-03-01 至 2027-03-31/);assert.equal(scope.text().includes('终点未给出'),false);assert.ok(scope.find('.zq-window-wording').length);assert.match($('.zq-answer').text(),/考虑、计划、准备/);assert.equal($('.zq-navigation button:not([disabled])').length,0);
});
test('多阶段分别显示日期可核对和完成标准待明确，改正后的实际标准恢复本项入口',async()=>{
 const question='2027年3月能注册公司，2027年5月能开业吗？',criterion='2027年3月完成注册公司，2027年5月计划实际开业',$=await render({question,criterion,date:'2027-05-15'}),rows=$('[aria-label="经营启动各阶段的独立期限"] article');assert.equal(rows.length,2);assert.match(rows.eq(1).text(),/本项条件仍待核/);assert.match(rows.eq(1).text(),/所列日期本身可核对，完成标准仍需明确/);assert.match(rows.eq(1).text(),/2027-05-15符合已识别的时间条件/);assert.equal(rows.eq(1).find('button:not([disabled])').length,0);assert.ok(rows.eq(0).find('button:not([disabled])').length);assert.equal(rows.eq(1).text().includes('时间对应仍待核'),false);
 const good=await render({question,criterion:'2027年3月完成注册公司，2027年5月实际开业',date:'2027-05-15'}),own=good('[aria-label="经营启动各阶段的独立期限"] article').eq(1);assert.ok(own.find('button:not([disabled])').length);assert.equal(own.text().includes('完成标准仍需明确'),false);
});
test('明确开始至结束呈现一个完整范围，保留前后方向待核与实际通知计划等不同阶段',async()=>{
 const $=await render({question:'从2027年3月开始到2027年5月结束能开业吗？',criterion:'2027年3月开始至5月结束实际开业',date:'2027-04-15'});assert.match($('[aria-label="问题与当前盘面核对"]').text(),/2027-03-01 至 2027-05-31/);assert.match($('[aria-label="问题与当前盘面核对"]').text(),/2027-04-15符合/);assert.equal($('.zq-answer-text').text().includes('尚未对应'),false);
 const notice=await render({question:'2027年3月能收到工资发放通知吗？',criterion:'2027年3月收到工资发放计划通知',topicId:'money',topicName:'收入与财务'});assert.equal(notice('.zq-answer-text').text().includes('尚未对应'),false);assert.equal(notice('.zq-answer').text().includes('不能替代所问阶段的实际完成条件'),false);
 const ambiguous=await render({criterion:'2027年3月开始营业以后'});assert.match(ambiguous('[aria-label="问题与当前盘面核对"]').text(),/时间范围仍待明确/);assert.equal(ambiguous('.zq-navigation button:not([disabled])').length,0);
});
test('实际专业页保留原题、完整起止及计划标准的不同结果',async()=>{
 const q='从2027年3月开始到2027年5月结束能开业吗？',c='2027年3月开始到5月结束实际开业',Wrapped={...Main,setup(p,ctx){const s=Main.setup(p,ctx);s.tab.value='topic';s.topic.value='business';s.task.value='event';s.question.value=q;s.criterion.value=c;s.periodDate.value='2027-04-15';return s;}};
 const $=load(await renderToString(createSSRApp(Wrapped)));assert.equal($('.zp-question textarea').eq(0).text(),q);assert.equal($('.zp-question textarea').eq(1).text(),c);assert.match($('[aria-label="问题与当前盘面核对"]').text(),/2027-03-01 至 2027-05-31/);assert.match($('[aria-label="问题与当前盘面核对"]').text(),/2027-04-15符合/);
});
