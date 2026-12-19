import test,{before,after} from 'node:test';import assert from 'node:assert/strict';import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';import {createSSRApp} from 'vue';import {renderToString} from '@vue/server-renderer';import {load} from 'cheerio';import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
let server,C,Main;before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true,hmr:false,ws:false},appType:'custom'});C=(await server.ssrLoadModule('/src/components/ZiweiQuestionAnswer.vue')).default;Main=(await server.ssrLoadModule('/src/components/ZiweiProfessional.vue')).default;});after(async()=>{await server?.close();});
const base={task:'event',referenceDate:'2026-12-15',topicId:'money',topicName:'收入与财务',date:'2027-03-15'};
async function render(question,criterion){const p={...base,question,criterion};return load(await renderToString(createSSRApp(C,{...p,interpretation:interpretZiweiQuestion(p)})));}

test('实际模板只列一个薪酬收付事项，不把同笔奖金重复列成回款或调薪',async()=>{
 const $=await render('2027年奖金能实际到账吗？','2027年奖金实际到账');assert.equal($('.zq-events article').length,1);assert.equal($('.zq-events h5').text(),'薪酬发放与领取');assert.match($('.zq-answer-text').text(),/待回答的是薪酬发放与领取/);assert.doesNotMatch($('.zq-answer-text').text(),/实际回款|薪酬变化/);assert.match($('[aria-label="问题与发生标准核对"]').text(),/薪酬实际到账或收到/);
});

test('实际复合问题模板分列各事项，通知与到账不符仍显示待核',async()=>{
 const $=await render('2027年3月工资提高，2027年4月奖金到账，2027年5月客户货款能回款吗？','2027年3月固定工资正式提高，2027年4月奖金实际到账，2027年5月客户货款实际到账');assert.deepEqual($('.zq-events h5').map((_,e)=>$(e).text()).get(),['薪酬变化','薪酬发放与领取','实际回款']);
 const held=await render('2027年工资能足额实际到账吗？','2027年收到单位发薪通知');assert.match(held('.zq-answer-text').text(),/标准尚未对应/);assert.match(held('[aria-label="问题与发生标准核对"]').text(),/完成条件不对应|承诺、意向或协议/);
});

test('足额程度未写明与备选完成条件在真实模板明确提示，原问题和标准保留',async()=>{
 for(const c of ['2027年工资实际到账','2027年工资部分或足额实际到账']){
  const $=await render('2027年工资能足额到账吗？',c);assert.match($('[aria-label="问题与发生标准核对"]').text(),/完成程度待明确/);assert.match($('.zq-answer-text').text(),/尚未对应/);assert.ok($('.zq-navigation button').toArray().every(e=>e.attribs.disabled!==undefined));assert.match($('.zq-definition').text(),new RegExp(c));
 }
 const yes=await render('2027年工资能足额到账吗？','2027年工资分批足额实际到账');assert.match(yes('[aria-label="问题与发生标准核对"]').text(),/文字内容对应/);
});

test('真实模板将承诺中的实际到账保留为承诺阶段，独立到账条件才对应',async()=>{
 const $=await render('2027年工资能实际到账吗？','2027年单位承诺工资足额实际到账');assert.match($('[aria-label="问题与发生标准核对"]').text(),/完成条件不对应/);assert.match($('[aria-label="问题与发生标准核对"]').text(),/标准阶段：发放通知或承诺。/);assert.doesNotMatch($('[aria-label="问题与发生标准核对"]').text(),/标准阶段：.*薪酬实际到账或收到/);
});

test('真实专业主题使用薪酬示例标准及独立事件论证，仍将结果保留未决',async()=>{
 const Wrapped={...Main,setup(p,ctx){const s=Main.setup(p,ctx);s.tab.value='topic';s.topic.value='money';s.question.value='2027年3月工资能实际到账吗？';return s;}},$=load(await renderToString(createSSRApp(Wrapped)));
 assert.match($('.zp-question textarea').eq(1).attr('placeholder'),/工资.*实际到账/);assert.equal($('.zq-events h5').text(),'薪酬发放与领取');assert.match($('.zee').text(),/薪酬发放与领取：目前保留未决/);assert.doesNotMatch($('.zee h4').text(),/实际回款/);
});
