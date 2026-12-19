import test,{before,after} from 'node:test';import assert from 'node:assert/strict';
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';import {createSSRApp,markRaw} from 'vue';import {renderToString} from '@vue/server-renderer';import {load} from 'cheerio';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';
let server,Component;before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true,hmr:false},appType:'custom'});Component=(await server.ssrLoadModule('/src/components/ZiweiProfessional.vue')).default;});after(async()=>{await server?.close();});
async function render(scope,{date='2026-12-13',birth='1990-06-15',ageDivide='normal',tab='reading'}={}){
 let state;const Wrapped={...Component,setup(props,context){state=Component.setup(props,context);state.packet.value=markRaw(buildProfessionalChart({date:birth,time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight',ageDivide}));state.selectedId.value=state.packet.value.candidates[0].id;state.periodDate.value=date;if(date===birth)state.periodTime.value=state.candidate.value.options.timeIndex;state.calculatePeriod();state.scope.value=scope;state.tab.value=tab;return state;}};
 return {$:load(await renderToString(createSSRApp(Wrapped))),state};
}
test('实际模板同时报当前层宫名与本命原位，细读和三方四正不冒充本层解释',async()=>{
 for(const scope of ['yearly','daily']){const {$,state:s}=await render(scope),label=s.scopeLabels.value[scope];
  assert.equal($('.zp-palace').length,12);$('.zp-palace').each((_,e)=>{const p=s.palaces.value.find(p=>p.branchIndex===Number($(e).attr('data-branch-index'))),name=s.periods.value[scope].palaceNames[p.index].replace('仆役','交友');assert.equal($(e).find('.zp-palace-bottom strong').text(),name);assert.ok($(e).attr('aria-label').startsWith(label+name+'／本命'+p.name));assert.equal($(e).attr('aria-describedby'),'zp-board-layer');});
  assert.match($('#zp-board-layer').text(),/主星、辅星与基础象意沿本命原位/);assert.match($('.zp-detail>.zp-note').first().text(),/按本命.*展开/);assert.ok($('.zp-detail header .zp-eyebrow').text().includes(label));assert.equal($('.zp-related button').length,3);assert.ok($('.zp-related button').toArray().every(e=>$(e).text().includes('／本命')));assert.equal($('.zp-palace.is-period').length,1);
 }
});
test('实际模板的未进入大小限只保留本命原位，不把占位星曜和四化当作叠盘',async()=>{
 for(const scope of ['decadal','age']){const {$,state:s}=await render(scope,{date:'2020-06-01',birth:'2020-06-01',ageDivide:'birthday'});assert.equal(s.boardLayer.value.status,'not-started');assert.match($('#zp-board-layer').text(),/尚未进入/);assert.equal($('.zp-palace.is-period,.zp-flow-stars,.zp-transforms,.legend-period').length,0);
  $('.zp-palace').each((_,e)=>{const p=s.palaces.value.find(p=>p.branchIndex===Number($(e).attr('data-branch-index')));assert.equal($(e).find('.zp-palace-bottom strong').text(),p.name);assert.ok($(e).attr('aria-label').startsWith('本命'+p.name+'，'));assert.equal($(e).find('.zp-major em,.zp-minor em').length,0);});
 }
});
test('本命视图无运限宫名叠加，飞化页明确使用所选本命宫干',async()=>{
 const {$}=await render('origin');assert.equal($('#zp-board-layer').length,0);assert.equal($('.zp-palace.is-period').length,0);assert.equal($('.zp-palace[aria-describedby]').length,0);assert.ok($('.zp-detail header .zp-eyebrow').text().includes('本命'));
 const flight=await render('yearly',{tab:'flight'});assert.match(flight.$('.zp-detail header .zp-eyebrow').text(),/^本命.*干$/);assert.match(flight.$('.zp-detail>p').first().text(),/该本命宫天干/);
});
