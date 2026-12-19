import test,{before,after} from 'node:test';import assert from 'node:assert/strict';import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';import {createSSRApp} from 'vue';import {renderToString} from '@vue/server-renderer';import {load} from 'cheerio';
let server,Answer,Main;before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true,hmr:false,ws:false},appType:'custom'});Answer=(await server.ssrLoadModule('/src/components/ZiweiQuestionAnswer.vue')).default;Main=(await server.ssrLoadModule('/src/components/ZiweiProfessional.vue')).default;});after(async()=>{await server?.close();});
const render=async(p={})=>load(await renderToString(createSSRApp(Answer,{question:'2027年3月能开业吗？',criterion:'2027年3月开始营业',task:'event',topicId:'business',topicName:'创业与合伙',referenceDate:'2026-12-19',date:'2027-05-15',...p})));
test('一般问题的真实范围折叠展示动作开始的文字口径，三月不因开始营业扩到五月',async()=>{
 const $=await render(),scope=$('[aria-label="问题与当前盘面核对"]');assert.match(scope.text(),/不在所写的具体时间范围/);assert.match(scope.text(),/2027-03-01 至 2027-03-31/);assert.ok(scope.find('.zq-window-wording').length);assert.match(scope.find('.zq-window-wording').text(),/开始时间.*不表示该动作已完成/);assert.ok(!scope.text().includes('终点未给出'));assert.equal(scope.find('.zq-window-wording').closest('details[open]').length,0);
});
test('家庭两阶段各自保留开始说明和闭合月份，交换标准日期时全部期限入口停用',async()=>{
 const question='2027年3月能确认家庭照护分工，2027年5月能开始实际家庭照护吗？',criterion='2027年3月确认家庭照护分工，2027年5月开始实际家庭照护',$=await render({question,criterion,topicId:'family',topicName:'家庭与亲子'}),phases=$('[aria-label="家庭照护各阶段的独立期限"] article');assert.equal(phases.length,2);assert.equal(phases.eq(0).find('.zq-window-wording').length,0);assert.equal(phases.eq(1).find('.zq-window-wording').length,1);assert.match(phases.eq(1).text(),/2027-05-01 至 2027-05-31/);assert.match(phases.eq(1).text(),/观察期起点/);
 const bad=await render({question,criterion:'2027年5月确认家庭照护分工，2027年3月开始实际家庭照护',topicId:'family',topicName:'家庭与亲子'});assert.match(bad('[aria-label="家庭照护各阶段的独立期限"]').text(),/没有交集/);assert.equal(bad('[aria-label="家庭照护各阶段的独立期限"] button:not([disabled])').length,0);
});
test('明确开放观察期仍显示未给终点，不附加动作开始说明；未知方向不产生可用期限入口',async()=>{
 const $=await render({question:'2027年3月开始观察能否开业？',criterion:'实际开业'});assert.match($('[aria-label="问题与当前盘面核对"]').text(),/终点未给出/);assert.equal($('.zq-window-wording').length,0);
 const bad=await render({criterion:'2027年3月开始营业以后'});assert.match(bad('.zq-answer').text(),/尚未明确/);assert.equal(bad('.zq-navigation button:not([disabled])').length,0);
});
test('实际专业页面采用闭合动作开始月份并保留原发生标准',async()=>{
 const q='2027年3月能开业吗？',c='2027年3月开始营业',Wrapped={...Main,setup(p,ctx){const s=Main.setup(p,ctx);s.tab.value='topic';s.topic.value='business';s.task.value='event';s.question.value=q;s.criterion.value=c;s.periodDate.value='2027-05-15';return s;}};
 const $=load(await renderToString(createSSRApp(Wrapped)));assert.equal($('.zp-question textarea').eq(0).text(),q);assert.equal($('.zp-question textarea').eq(1).text(),c);assert.match($('[aria-label="问题与当前盘面核对"]').text(),/2027-05-15不在所写的具体时间范围/);assert.ok($('.zq-window-wording').length);
});
