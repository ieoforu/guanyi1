import test,{before,after} from 'node:test';import assert from 'node:assert/strict';import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';import {createSSRApp} from 'vue';import {renderToString} from '@vue/server-renderer';import {load} from 'cheerio';import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
let server,C,Main;before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true,hmr:false,ws:false},appType:'custom'});C=(await server.ssrLoadModule('/src/components/ZiweiQuestionAnswer.vue')).default;Main=(await server.ssrLoadModule('/src/components/ZiweiProfessional.vue')).default;});after(async()=>{await server?.close();});
async function render(question,criterion){const p={question,criterion,task:'event',referenceDate:'2026-12-17',topicId:'move',topicName:'迁移与海外',date:'2027-03-15'};return load(await renderToString(createSSRApp(C,{...p,interpretation:interpretZiweiQuestion(p)})));}

test('真实模板分别显示签证获批与实际出发，标准修正后恢复对应而非判断出发结果',async()=>{
 const $=await render('2027年3月能实际出发吗？','2027年3月签证获批');assert.equal($('.zq-events h5').text(),'迁移安排');assert.match($('[aria-label="问题与发生标准核对"]').text(),/阶段不对应/);assert.match($('[aria-label="问题与发生标准核对"]').text(),/所问阶段：实际出发或离境；标准阶段：签证获批/);assert.ok($('.zq-navigation button').toArray().every(e=>e.attribs.disabled!==undefined));
 const yes=await render('2027年3月能实际出发吗？','2027年3月实际出发');assert.match(yes('[aria-label="问题与发生标准核对"]').text(),/文字内容对应/);assert.match(yes('.zq-answer-text').text(),/尚不足以单独确认事件会发生/);
});

test('真实模板分列纯学业与签证月份，不把留学录取当作迁移已获准',async()=>{
 const $=await render('2027年3月出国签证能获批，2027年4月出国留学能正式录取吗？','2027年3月签证获批，2027年4月正式录取');assert.deepEqual($('.zq-events h5').map((_,e)=>$(e).text()).get(),['考试与入学阶段','迁移安排']);assert.match($('[aria-label="问题与发生标准核对"]').text(),/签证获批/);
 const study=await render('2027年出国留学能正式录取吗？','2027年正式录取');assert.equal(study('.zq-events h5').text(),'考试与入学阶段');
});

test('真实专业迁移主题使用对应的示例标准及独立依据，仍不生成许可或出行预测',async()=>{
 const Wrapped={...Main,setup(p,ctx){const s=Main.setup(p,ctx);s.tab.value='topic';s.topic.value='move';s.question.value='2027年3月签证能获批吗？';return s;}},$=load(await renderToString(createSSRApp(Wrapped)));assert.match($('.zp-question textarea').eq(1).attr('placeholder'),/实际出发.*签证获批/);assert.match($('.zee').text(),/迁移安排：目前保留未决/);assert.match($('.zq-events').text(),/不据本项判断签证资格或审批结果/);
});

test('真实模板分列迁移各阶段期限，日期交换与缺标准保留各项待核原因',async()=>{
 const q='2027年3月签证能获批，2027年4月能实际出发吗？',$=await render(q,'2027年3月签证获批，2027年4月实际出发');assert.equal($('[aria-label="迁移各阶段的独立期限"] article').length,2);assert.match($('[aria-label="签证获批的期限"]').text(),/2027年3月/);assert.match($('[aria-label="实际出发或离境的期限"]').text(),/2027年4月/);assert.equal($('[aria-label="学业各阶段的独立期限"]').length,0);
 const swap=await render(q,'2027年4月签证获批，2027年3月实际出发');assert.match(swap('.zq-answer-text').text(),/迁移各阶段/);assert.match(swap('[aria-label="迁移各阶段的独立期限"]').text(),/没有交集/);assert.ok(swap('[aria-label="迁移各阶段的独立期限"] button').toArray().every(e=>e.attribs.disabled!==undefined));
 const missing=await render(q,'2027年3月签证获批');assert.match(missing('[aria-label="实际出发或离境的期限"]').text(),/正向发生标准/);assert.ok(missing('[aria-label="签证获批的期限"] button').toArray().some(e=>e.attribs.disabled===undefined));
});

test('真实专业界面在依据与逐日阅读中使用迁移阶段身份，不显示学业阶段标题',async()=>{
 const Wrapped={...Main,setup(p,ctx){const s=Main.setup(p,ctx);s.tab.value='topic';s.topic.value='move';s.question.value='2027年3月签证能获批，2027年4月能实际出发吗？';s.criterion.value='2027年3月签证获批，2027年4月实际出发';return s;}},$=load(await renderToString(createSSRApp(Wrapped)));
 assert.equal($('[aria-label="迁移各阶段的独立期限"] article').length,2);assert.equal($('.zee [aria-label="签证获批的依据期限"]').length,1);assert.equal($('.zee [aria-label="实际出发或离境的依据期限"]').length,1);assert.match($('.zee').text(),/各迁移阶段分别核对日期与标准/);assert.doesNotMatch($('.zee').text(),/各学业阶段分别核对日期与标准/);assert.deepEqual($('.zqp>label').first().find('select option').map((_,e)=>$(e).attr('value')).get(),['move:visa-approval','move:departure']);
});
