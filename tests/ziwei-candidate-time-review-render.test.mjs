import {scenario,renderMarkup,beforeRender,loadView} from "./solid-harness.mjs";
import test,{before} from 'node:test';import assert from 'node:assert/strict';import {load} from 'cheerio';
import {buildProfessionalChart} from '../src/ziweiProfessionalChart.js';import {primary,primaryInput} from './ziwei-relationship-lifecycle-fixture.mjs';
let C,Main;before(async()=>{C=(await loadView('/src/components/ZiweiCandidateTimeReview.tsx')).default;Main=(await loadView('/src/components/ZiweiRelationship.tsx')).default;});
const input={date:'1991-09-15',time:'01:30',gender:'女',recordBasis:'legal-clock',calculationBasis:'local-clock',dayBoundary:'compare'};
const render=async(candidate,input,label='乙方')=>load(await renderMarkup(scenario(C,{candidate,input,label})));
test('原记录偏移和采用时间在折叠外可见，UTC时刻明确属于起始采样',async()=>{
 const p=buildProfessionalChart(input),$=await render(p.candidates[0],p.input);assert.equal($('.zctr details[open]').length,0);assert.match($('.zctr-key').text(),/UTC\+09:00/);assert.match($('.zctr-key').text(),/1991-09-15 01:30:00/);assert.match($('.zctr-key').text(),/当地钟表时/);assert.match($('.zctr details').text(),/起始采样对应的绝对时刻1991-09-14 16:30:00 UTC/);assert.match($('.zctr details').text(),/起始采样还原的北京时间1991-09-15 00:30:00/);assert.match($('.zctr details').text(),/不表示逐秒核查/);assert.match($('.zctr details').text(),/不以零分钟代替/);
});
test('太阳时跨日及农历原输入显示各自标签，不把软件农历当作原记录',async()=>{
 const p=buildProfessionalChart({...input,date:'2000-01-01',time:'00:20',recordBasis:'standard-beijing',calculationBasis:'true-solar',longitude:104.065735}),$=await render(p.candidates[1],p.input);assert.match($('.zctr-key').text(),/2000-01-01 00:20:00/);assert.match($('.zctr-key').text(),/1999-12-31 23:/);assert.match($('.zctr-key').text(),/23点换日/);assert.match($('.zctr details').text(),/软件清单所列农历日期/);assert.match($('.zctr details').text(),/经度校正/);assert.equal($('.zctr a').attr('href'),'https://gml.noaa.gov/grad/solcalc/calcdetails.html');
 const lunar=buildProfessionalChart({...input,calendarType:'lunar',lunarYear:2023,lunarMonth:2,lunarDay:16,isLeapMonth:true,time:'12:00',recordBasis:'standard-beijing',calculationBasis:'standard-beijing'}),l=await render(lunar.candidates[0],lunar.input);assert.match(l('.zctr details').text(),/原输入农历与钟表时间农历 2023年闰2月16日/);assert.match(l('.zctr details').text(),/折合公历的提交记录2023-04-06 12:00:00/);
});
test('时间元数据不对应时不发表校正行，也不补造零校正量',async()=>{
 const p=buildProfessionalChart(input);p.candidates[0].time.standardTime='1991-09-16T07:00:00';const $=await render(p.candidates[0],p.input);assert.match($('[role=status]').text(),/乙方时间明细待核/);assert.equal($('.zctr dl').length,0);assert.equal($('.zctr a').length,0);
});
test('实际双人模板分别绑定双方提交输入，换乙方回拨候选会更新外露偏移',async()=>{
 for(const selected of [0,1]){const Wrapped={...Main,setup(props,ctx){const state=Main.setup(props,ctx);state.form.value={...state.form.value,...input};beforeRender(async()=>{await state.create();state.selectedId.value=state.packet.value.candidates[selected].id;});return state;}};const $=load(await renderMarkup(scenario(Wrapped,{primary:primary(),primaryInput:{...primaryInput},date:'2026-12-15',timeIndex:0}))),a=$('.zctr[aria-label="甲方出生时间明细"]'),b=$('.zctr[aria-label="乙方出生时间明细"]');assert.equal($('.zctr').length,2);assert.equal($('.zr-row').length,4);assert.match(a.find('.zctr-key').text(),/1990-06-15 12:00:00/);assert.match(a.find('.zctr-key').text(),/UTC\+08:00/);assert.match(b.find('.zctr-key').text(),selected?/UTC\+08:00/:/UTC\+09:00/);assert.match(b.find('details').text(),selected?/1991-09-14 17:30:00 UTC/:/1991-09-14 16:30:00 UTC/);assert.doesNotMatch(b.text(),/1990-06-15/);}
});
