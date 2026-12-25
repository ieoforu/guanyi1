import {scenario,renderMarkup,loadView,markRaw} from './solid-harness.mjs';
import test,{before} from 'node:test';import assert from 'node:assert/strict';import {load} from 'cheerio';import {buildProfessionalChart} from '../src/ziweiProfessionalChart.js';
let Main;before(async()=>{Main=(await loadView('/src/components/ZiweiProfessional.tsx')).default;});
async function render(change=()=>{},pair=false){let state;const Wrapped={...Main,setup(p,ctx){state=Main.setup(p,ctx);if(pair){state.packet.value=markRaw(buildProfessionalChart({date:'1990-06-15',time:'23:30',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'compare'}));state.selectedId.value=state.packet.value.candidates[0].id;}change(state.candidate.value,state);return state;}};return {$:load(await renderMarkup(scenario(Wrapped))),state};}
test('中央命身显示暂停坏别名，实际十二宫与星曜保留，展开可分别核对原值和参照',async()=>{
 const {$,state}=await render(c=>{c.chart.life='寅';c.chart.body='卯';}),center=$('.zp-center');assert.equal(center.find('dl dd').eq(0).text(),'待核');assert.equal(center.find('dl dd').eq(1).text(),'待核');assert.equal(center.find('dl dd').eq(2).text(),state.candidate.value.chart.soul);assert.equal($('.zp-palace').length,12);assert.ok($('.zp-major strong').length>=14);
 const review=$('.znmr');assert.equal(review.attr('open'),undefined);assert.match(review.find('summary').text(),/部分待核/);assert.match(review.find('[data-metadata-field="life"]').text(),/当前清单：寅.*重算参照：丑/s);assert.match(review.find('[data-metadata-field="body"]').text(),/当前清单：卯.*重算参照：亥/s);assert.match(review.text(),/不改写当前清单/);assert.equal(state.candidate.value.chart.life,'寅');
});
test('错位身宫标记不贴在宫位与细读上，正常身宫文字及其余星系仍保留',async()=>{
 const {$}=await render((c,s)=>{const target=c.chart.palaces.find(p=>p.name==='命宫');c.chart.palaces.forEach(p=>p.isBody=p===target);s.selectedBranch.value=target.branchIndex;});assert.equal($('.zp-palace-top i').filter((_,e)=>$(e).text()==='身').length,0);assert.doesNotMatch($('.zp-reading-target').text(),/身宫/);assert.doesNotMatch($('.zp-lead').text(),/身宫也在/);assert.match($('.znmr [data-metadata-field="bodyFlags"]').text(),/待核/);assert.equal($('.zp-center dl dd').eq(1).text(),'亥');assert.ok($('.zp-major strong').length);
});
test('排盘性别、五行局与时间文字逐项显示待核，不把错误摘要当作当前采用值',async()=>{
 const {$}=await render(c=>{c.chart.gender='女';c.chart.fiveElementsClass='假局';c.chart.lunarDate='旧农历';c.chart.chineseDate='旧四柱';c.chart.time='旧时辰';});assert.match($('.zp-center').text(),/排盘性别待核.*五行局待核/);assert.doesNotMatch($('.zp-center').text(),/女命|假局|旧农历|旧四柱|旧时辰/);assert.match($('.znmr [data-metadata-field="fiveElementsClass"]').text(),/当前清单：假局/);assert.equal($('.zp-palace').length,12);
});
test('候选下拉与摘要各自使用已核显示字段，正常候选不被另一份待核字段拖入',async()=>{
 const {$}=await render(c=>{c.chart.life='旧命';c.chart.body='旧身';},true),options=$('.zp-candidates select option').slice(1);assert.match(options.eq(0).text(),/命宫待核/);assert.doesNotMatch(options.eq(0).text(),/旧命/);assert.doesNotMatch(options.eq(1).text(),/待核/);const spans=$('.zp-candidate-summary span');assert.match(spans.eq(0).text(),/命宫待核／身宫待核/);assert.doesNotMatch(spans.eq(1).text(),/待核/);
});
