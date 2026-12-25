import {scenario,renderMarkup,loadView} from './solid-harness.mjs';
import test,{before} from 'node:test';import assert from 'node:assert/strict';import {load} from 'cheerio';import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessionalChart.js';import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';import {PROFESSIONAL_TOPICS} from '../src/ziweiTopicCatalog.js';
let Topic,Timing;before(async()=>{Topic=(await loadView('/src/components/ZiweiTopicContent.tsx')).default;Timing=(await loadView('/src/components/ZiweiTiming.tsx')).default;});
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},date='2027-06-15';
async function render(Component,stale=true,topic='move',oldDate=false){const packet=buildProfessionalChart(input),candidate=packet.candidates[0];if(stale)candidate.options.timeIndex=7;const periods=professionalPeriods(candidate,oldDate?'2026-06-15':date),interpretation=interpretZiweiQuestion({question:'2027年能出发吗？',task:'event',criterion:'2027年实际出发',referenceDate:date});return load(await renderMarkup(scenario(Component,{candidate,packet,periods,date,timeIndex:0,topic,topicId:topic,interpretation,question:'2027年能出发吗？',task:'event',referenceDate:date})));}
test('十四主题在本命盘与设置不对应时先显示重排提示，旧宫位、四化与事件阅读不继续展开',async()=>{
 for(const topic of PROFESSIONAL_TOPICS){const $=await render(Topic,true,topic.id);assert.equal($('.zp-topic-held[role=status]').length,1);assert.match($('.zp-topic-held').text(),/出生采用资料不对应.*重新生成命盘/);for(const selector of ['.zsy','.zp-topic-facts','.zp-layers','.zy-timing','.zt-analysis','.zee'])assert.equal($(selector).length,0,topic.id+selector);}
});
test('独立时间阅读不显示旧干支标签和未核四化位置；正常盘仍显示有效层次',async()=>{
 const held=await render(Timing,true);assert.match(held('.zy-summary').text(),/出生采用资料不对应/);assert.ok(held('.zy-layer-tabs button').toArray().every(e=>held(e).text().includes('待核')));assert.equal(held('.zy-transforms dt').length,0);assert.equal(held('.zy-note').filter((_,e)=>held(e).text().includes('宫名、干支及四化按当前候选')).length,0);
 const normal=await render(Topic,false);assert.equal(normal('.zp-topic-held').length,0);assert.equal(normal('.zp-layers article').length,3);assert.match(normal('.zp-layers').text(),/丁未年/);
});
test('旧日期层标签明确待核，不沿用旧丙午干支作为当前选项',async()=>{
 const $=await render(Timing,false,'move',true),tabs=$('.zy-layer-tabs');assert.match(tabs.text(),/待核/);assert.doesNotMatch(tabs.text(),/丙午|己卯/);assert.match($('.zy-summary').text(),/不对应/);
});
