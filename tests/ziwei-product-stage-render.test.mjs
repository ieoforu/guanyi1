import {scenario,renderMarkup,loadView} from './solid-harness.mjs';
import test,{before} from 'node:test';import assert from 'node:assert/strict';import {load} from 'cheerio';import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';import {productStageCases as cases,phaseText} from './fixtures/ziwei-product-stage-cases.mjs';
let Answer,Evidence,Main;before(async()=>{Answer=(await loadView('/src/components/ZiweiQuestionAnswer.tsx')).default;Evidence=(await loadView('/src/components/ZiweiEventEvidenceReview.tsx')).default;Main=(await loadView('/src/components/ZiweiProfessional.tsx')).default;});
const props=(spec,extra={})=>({question:phaseText(spec.q),criterion:phaseText(spec.c),task:'event',referenceDate:'2026-12-19',date:'2027-03-15',topicId:spec.topic,topicName:spec.subject,...extra});
test('九类真实问题模板分别展示两阶段的期限、原句和日期入口，证据标题与父事件对应',async()=>{
 for(const spec of cases){const p=props(spec),$=load(await renderMarkup(scenario(Answer,p))),region=$(`[aria-label="${spec.subject}各阶段的独立期限"]`);assert.equal(region.length,1,spec.id);assert.equal(region.find('article').length,2,spec.id);assert.ok(region.find('article').eq(0).text().includes('2027年3月'));assert.ok(!region.find('article').eq(0).text().includes('2027年5月'));assert.match(region.find('article').eq(1).text(),/不在所写的具体时间范围/);assert.equal(region.find('article').eq(1).find('button:not([disabled])').filter((_,e)=>$(e).text().includes('2027-03')).length,0);assert.equal($('[aria-label="学业各阶段的独立期限"],[aria-label="迁移各阶段的独立期限"],[aria-label="房产各阶段的独立期限"]').length,0);
  const e=load(await renderMarkup(scenario(Evidence,{interpretation:interpretZiweiQuestion(p),synthesis:{status:'ready',findings:[],evidence:[]},topicId:spec.topic,date:p.date})));assert.ok(e('summary').toArray().some(s=>e(s).text()===`各${spec.subject}阶段分别核对日期与标准`));assert.equal(e('[aria-label$="的依据期限"]').length,2);assert.match(e('[aria-label$="的依据期限"]').eq(1).text(),/不在本阶段的期限内/);assert.match(e('[aria-label$="的依据期限"]').eq(0).text(),/结果保留未决/);
 }
});
test('缺少一阶段标准时只停用该项按钮；交换月份不继续输出可用的原日期入口',async()=>{
 for(const spec of [cases[0],cases[1],cases[6]]){const missing=props(spec,{criterion:'2027年3月'+spec.c[0]}),$=load(await renderMarkup(scenario(Answer,missing))),articles=$(`[aria-label="${spec.subject}各阶段的独立期限"] article`);assert.ok(articles.eq(0).find('button:not([disabled])').length);assert.equal(articles.eq(1).find('button:not([disabled])').length,0);assert.match(articles.eq(1).text(),/正向发生标准/);
  const swapped=load(await renderMarkup(scenario(Answer,props(spec,{criterion:phaseText(spec.c,[5,3])}))));assert.match(swapped('.zq-answer-text').text(),/各阶段/);assert.equal(swapped(`[aria-label="${spec.subject}各阶段的独立期限"] button:not([disabled])`).length,0);}
});
test('同题多父事件的阶段视图互不重复，换成单一问题后没有旧阶段组',async()=>{
 const s=cases[0],p=props(s,{question:phaseText(s.q)+'，'+phaseText(cases[1].q),criterion:phaseText(s.c)+'，'+phaseText(cases[1].c)}),$=load(await renderMarkup(scenario(Answer,p)));assert.equal($('[aria-label="婚姻各阶段的独立期限"] article').length,2);assert.equal($('[aria-label="薪酬各阶段的独立期限"] article').length,2);assert.equal($('.zq-event-times article').length,6); // two parent events plus four own phases
 const next=load(await renderMarkup(scenario(Answer,props(s,{question:'2027年5月能婚姻登记吗？',criterion:'2027年5月完成婚姻登记'}))));assert.equal(next('[aria-label="婚姻各阶段的独立期限"],[aria-label="薪酬各阶段的独立期限"]').length,0);
});
test('实际专业页面的婚姻示例对应阶段；已订婚仅列用户背景，未来登记保留为问题',async()=>{
 const Wrapped={...Main,setup(p,ctx){const s=Main.setup(p,ctx);s.tab.value='topic';s.topic.value='marriage';s.task.value='event';s.question.value='2026年已经订婚，2027年5月能婚姻登记吗？';return s;}};
 const $=load(await renderMarkup(scenario(Wrapped)));assert.match($('.zp-question textarea').eq(1).attr('placeholder'),/正式订婚.*婚姻登记/);assert.match($('[aria-label="用户说明的背景"]').text(),/已发生（用户说明）.*订婚/);assert.equal($('[aria-label="婚姻各阶段的独立期限"]').length,0);assert.match($('.zq-answer').text(),/2027年5月能婚姻登记/);
});
