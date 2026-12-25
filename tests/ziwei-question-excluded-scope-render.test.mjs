import {scenario,renderMarkup,loadView} from './solid-harness.mjs';
import test,{before} from 'node:test';import assert from 'node:assert/strict';import {load} from 'cheerio';import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
let C,Main;before(async()=>{C=(await loadView('/src/components/ZiweiQuestionAnswer.tsx')).default;Main=(await loadView('/src/components/ZiweiProfessional.tsx')).default;});
const base={task:'structure',referenceDate:'2026-12-15',topicId:'career',topicName:'求职与事业',date:'2027-06-15'};
async function render(extra){const p={...base,...extra};return load(await renderMarkup(scenario(C,{...p,interpretation:interpretZiweiQuestion(p)})));}

test('真实问题模板列出原本不问内容，只为实际入职展示事件和标准核对',async()=>{
 const q='不问2028年晋升，只问2027年能否实际入职？',$=await render({question:q,criterion:'2027年实际入职'});
 assert.match($('[aria-label="本次不问的内容"]').text(),/不问2028年晋升/);assert.match($('.zq-answer-text').text(),/待回答的是实际入职/);assert.doesNotMatch($('.zq-answer-text').text(),/尚未对应|正式晋升/);assert.equal($('.zq-events article').length,1);assert.match($('.zq-events').text(),/实际入职/);assert.match($('.zqp article').first().find('h5').text(),/本次不问/);assert.equal($('.zqp select').first().val(),'auto');assert.ok($('.zqp select').first().find('option[value=excluded]').length);
});

test('婚姻阶段排除保留原句而不要求额外订婚标准，旧标准不生成全排除问题',async()=>{
 const $=await render({question:'不是问订婚，而是问2027年能否领证？',criterion:'2027年完成婚姻登记'}),definitions=$('[aria-label="问题与发生标准核对"]');assert.match(definitions.text(),/婚姻登记/);assert.doesNotMatch(definitions.text(),/订婚|尚未分别说明/);
 const empty=await render({question:'这次不问晋升',criterion:'2029年正式晋升',task:'event'});assert.match(empty('.zq-answer-text').text(),/尚无待回答/);assert.equal(empty('.zq-events article').length,0);assert.equal(empty('.zq-definition').length,0);assert.match(empty('.zq-answer').text(),/当前任务不使用这份事件标准/);
});

test('明确排除的非事件句可恢复待回答，已发生和已安排选项保持停用',async()=>{
 const $=await render({question:'我不想问他是否喜欢我，只问2027年实际入职吗？',criterion:'2027年实际入职'}),select=$('.zqp select').first();
 assert.equal(select.length,1);assert.notEqual(select.find('option[value=occurred]').attr('disabled'),undefined);assert.notEqual(select.find('option[value=planned]').attr('disabled'),undefined);assert.equal(select.find('option[value=question]').attr('disabled'),undefined);assert.equal(select.find('option[value=excluded]').attr('disabled'),undefined);assert.doesNotMatch($('.zq-answer-text').text(),/涉及他人的想法/);
});

test('实际专业主界面使用过滤后的问题解析，输入原文仍完整保留',async()=>{
 const q='我这次不想问能不能升职，只想了解收入与储备的传统结构',Wrapped={...Main,setup(p,ctx){const s=Main.setup(p,ctx);s.tab.value='topic';s.topic.value='money';s.question.value=q;return s;}},$=load(await renderMarkup(scenario(Wrapped)));
 assert.equal($('.zp-question textarea').first().text(),q);assert.match($('[aria-label="本次不问的内容"]').text(),/我这次不想问能不能升职/);assert.equal($('.zq-events article').length,0);assert.doesNotMatch($('.zq-answer-text').text(),/待回答的是正式晋升/);assert.equal($('.zmo').length,1);
});
