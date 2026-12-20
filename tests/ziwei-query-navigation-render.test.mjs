import test,{before,after} from 'node:test';import assert from 'node:assert/strict';
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';
import {createSSRApp} from 'vue';import {renderToString} from '@vue/server-renderer';import {load} from 'cheerio';
let server,Component;
before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true},appType:'custom'});Component=(await server.ssrLoadModule('/src/components/ZiweiProfessional.vue')).default;});
after(async()=>{await server?.close();});
async function render(unit,fail=false,scope='origin'){
 const Wrapped={...Component,setup(props,context){const state=Component.setup(props,context);if(unit)state.queryStep.value=unit;state.periodDate.value=fail?'2099-12-31':'2027-02-05';state.periodTime.value=fail?12:11;state.calculatePeriod();state.scope.value=scope;if(fail)state.stepQuery(1);return state;}};
 return load(await renderToString(createSSRApp(Wrapped)));
}

test('主盘实际模板提供年、月、日、时段选择和随单位变化的前后按钮，早晚子不合并',async()=>{
 for(const [unit,label]of [[undefined,'一年'],['month','一个月'],['day','一日'],['hour','一时段']]){
  const $=await render(unit),query=$('.zp-query');
  assert.deepEqual(query.find('[aria-label="运限步进单位"] option').map((_,e)=>$(e).attr('value')).get(),['year','month','day','hour']);
  assert.equal(query.find('button[aria-label="前'+label+'"]').length,1);assert.equal(query.find('button[aria-label="后'+label+'"]').length,1);
  assert.equal(query.find('#zp-period-date').attr('value'),'2027-02-05');
  assert.equal(query.find('.zp-date .zp-value').text(),query.find('#zp-period-date').attr('value'));
  assert.equal(query.find('label[for=zp-period-date]').text(),'运限公历日期');
  const hours=query.find('label').last().find('option');assert.equal(hours.length,13);assert.equal(hours.first().text(),'早子时');assert.equal(hours.last().text(),'晚子时');
  if(unit==='hour')assert.match($('.zp-period-panel').text(),/晚子之后是次日早子，不按十三个等长时辰计算/);
  if(unit==='month')assert.match($('.zp-period-panel').text(),/流月仍按当前运限年月界计算，不把公历月初当作流月起点/);
 }
});

test('模板在拒绝跨入2100年后显示原因，同时保留原日期与晚子时',async()=>{
 const $=await render('hour',true);assert.equal($('.zp-query #zp-period-date').attr('value'),'2099-12-31');
 assert.match($('.zp-period-panel [role="alert"]').text(),/本次未切换日期或时辰.*1950—2099/);
 assert.equal($('.zp-query label').last().find('option[selected]').attr('value'),'12');
});

test('主盘选流月时就地提供实际月界入口，初始不预算、不铺开月段；其他层次不重复放置',async()=>{
 const $=await render('month',false,'monthly'),group=$('[role="group"][aria-label="主盘相邻流月切换"]');assert.equal(group.length,1);assert.equal(group.find('button').length,1);assert.equal(group.find('button').text(),'展开相邻流月切换');assert.match(group.text(),/切换到相邻段首日并保留查询时辰/);assert.match(group.text(),/浏览软件流月，日期段不表示事件窗口/);assert.equal(group.find('.zms-actions').length,0);
 const origin=await render('month');assert.equal(origin('[aria-label="主盘相邻流月切换"]').length,0);const daily=await render('day',false,'daily');assert.equal(daily('[aria-label="主盘相邻流月切换"]').length,0);
});
