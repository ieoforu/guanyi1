import test,{before,after} from 'node:test';import assert from 'node:assert/strict';import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';import {createSSRApp} from 'vue';import {renderToString} from '@vue/server-renderer';import {load} from 'cheerio';
import {professionalLifecycle,setProfessionalInput} from './ziwei-professional-lifecycle-fixture.mjs';
let server,Component;before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true,hmr:false},appType:'custom'});Component=(await server.ssrLoadModule('/src/components/ZiweiProfessional.vue')).default;});after(async()=>{await server?.close();});
const lunar={calendarType:'lunar',lunarYear:2023,lunarMonth:2,lunarDay:16,isLeapMonth:true,time:'01:30',gender:'男',recordBasis:'standard-beijing',calculationBasis:'mean-solar',longitude:90,dayBoundary:'compare'};
async function render(input,index=0){const Wrapped={...Component,async setup(props,ctx){const s=Component.setup(props,ctx);s.form.value={...s.form.value,...input};await s.create();s.selectedId.value=s.packet.value.candidates[index].id;return s;}};return load(await renderToString(createSSRApp(Wrapped)));}
test('实际校正明细并列原输入、折合公历及本盘采用农历，两种晚子候选不重写原输入',async()=>{
 for(const [index,day] of [[0,'十五'],[1,'十六']]){
  const $=await render(lunar,index),rows={};$('.zp-correction dl>div').each((_,e)=>{rows[$(e).find('dt').text()]=$(e).find('dd').text();});
  assert.equal($('.zp-birth-fields input[type=date]').length,0);
  assert.equal($('.zp-birth-fields .zp-time .zp-value').text(),lunar.time);
  assert.equal(rows['原输入农历日期与钟表时间'],'农历 2023年闰2月16日 · 01:30:00');assert.equal(rows['折合公历钟表记录'],'2023-04-06 01:30:00');assert.match(rows['本盘采用时间'],/2023-04-05 23:30:00/);assert.match(rows['软件采用的农历日期'],new RegExp('闰二月'+day));assert.match($('.zp-correction').text(),/闰月安星按本次所选口径另行处理/);
 }
});
test('公历盘继续显示自己的原始钟表记录，农历草稿不会冒入另一份命盘',async()=>{
 const $=await render({calendarType:'solar',date:'2023-04-06',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight',lunarYear:2023,lunarMonth:2,lunarDay:16,isLeapMonth:true});
 for(const type of ['date','time']){
  const picker=$('.zp-birth-fields .zp-'+type),input=picker.find('input[type='+type+']');
  assert.equal(input.length,1);
  assert.ok(input.is('[required]'));
  assert.equal(picker.find('.zp-value[aria-hidden=true]').text(),input.attr('value'));
 }
 assert.match($('.zp-correction').text(),/原始钟表记录/);assert.doesNotMatch($('.zp-correction').text(),/原输入农历|农历先折合/);
 const h=professionalLifecycle(),s=h.state;try{await setProfessionalInput(s,{...lunar,dayBoundary:'midnight'});assert.equal(s.birthCalendar.value.status,'ready');s.form.value.lunarDay=15;assert.equal(s.packet.value,null);assert.equal(s.birthCalendar.value,null);}finally{h.unmount();}
});
test('公历范围草稿切到农历后不参与计算，切回公历仍能使用且不暗中清除输入',async()=>{
 const h=professionalLifecycle(),s=h.state;
 try{
  await setProfessionalInput(s,{calendarType:'solar',date:'2023-04-06',time:'12:00',rangeEnd:'2023-04-06T13:00'});assert.ok(s.packet.value.candidates.length>1);
  s.form.value={...s.form.value,...lunar,time:'12:00',calculationBasis:'standard-beijing',dayBoundary:'midnight'};await s.create();assert.equal(s.error.value,'');assert.equal(s.packet.value.candidates.length,1);assert.equal(s.packet.value.input.rangeEnd,'');assert.equal(s.form.value.rangeEnd,'2023-04-06T13:00');assert.equal(s.birthCalendar.value.inputLabel,'农历 2023年闰2月16日 · 12:00:00');
  s.form.value.calendarType='solar';await s.create();assert.ok(s.packet.value.candidates.length>1);assert.equal(s.packet.value.rangeCoverage.end,'2023-04-06T13:00:00');assert.equal(s.form.value.rangeEnd,'2023-04-06T13:00');
 }finally{h.unmount();}
});
