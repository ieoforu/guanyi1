import test,{before,after} from 'node:test';import assert from 'node:assert/strict';
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';import {createSSRApp,onServerPrefetch} from 'vue';import {renderToString} from '@vue/server-renderer';import {load} from 'cheerio';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessionalChart.js';
import {reviewZiweiPeriodBasis} from '../src/ziweiPeriodBasis.js';
const input={date:'2020-06-01',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight',algorithm:'zhongzhou',leapRule:'split',transformationTable:'software',yearDivide:'normal',horoscopeDivide:'normal',ageDivide:'normal'};
let server,C,Basis;before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true,hmr:false,ws:false},appType:'custom'});C=(await server.ssrLoadModule('/src/components/ZiweiRelationship.vue')).default;Basis=(await server.ssrLoadModule('/src/components/ZiweiPeriodBasis.vue')).default;});after(async()=>{await server?.close();});
async function render({aExtra={},secondExtra={},date='2024-02-09',timeIndex=12,mutate=()=>{}}={}){
 const primaryInput={...input,...aExtra},primary=buildProfessionalChart(primaryInput).candidates[0];let state;
 const Wrapped={...C,setup(p,ctx){state=C.setup(p,ctx);state.form.value={...state.form.value,...input,gender:'女',dayBoundary:'zi-start',...secondExtra};onServerPrefetch(async()=>{await state.create();mutate(state.candidate.value);});return state;}};
 const $=load(await renderToString(createSSRApp(Wrapped,{primary,primaryInput,date,timeIndex})));return {$,state};
}
const side=($,person)=>$('.zr-periods article[aria-label="'+person+'的运限阅读"]');

test('实际双方模板在折叠外显示各自采用日，折叠内分别核对春节前后日期与虚岁',async()=>{
 const {$}=await render(),a=side($,'甲方'),b=side($,'乙方');assert.match($('.zr-periods>p').text(),/2024-02-09 · 晚子时/);assert.match(a.children('.zr-query-date').text(),/2024-02-09 · 晚子时/);assert.match(b.children('.zr-query-date').text(),/2024-02-10 · 晚子时/);
 for(const [name,p,date,age] of [['甲方',a,'2024-02-09',4],['乙方',b,'2024-02-10',5]]){const d=p.children('.zpb');assert.equal(d.length,1);assert.equal(d.attr('open'),undefined);assert.equal(d.attr('aria-label'),name+'运限日期与虚岁明细');assert.equal(d.children('summary').text(),'核对'+name+'查询采用日与虚岁算法');assert.match(d.find('dl').text(),new RegExp('运限采用公历日'+date));assert.match(d.find('dl').text(),new RegExp('当前软件结果'+age+' · 核算对应'));assert.match(p.children('p').text(),new RegExp('软件清单：.*虚岁'+age));}
 assert.match(a.find('.zpb').text(),/保留所选公历日/);assert.match(b.find('.zpb').text(),/先推进一天/);
});

test('一方复核缺少出生日期元数据时保留待核入口，不显示该方缩略判断',async()=>{
 const {$}=await render({mutate:c=>delete c.chart.rawDates.lunarDate.isLeap}),a=side($,'甲方'),b=side($,'乙方');
 assert.equal(a.find('.zr-query-date').length,1);assert.match(b.children('[role=status]').text(),/依据待核/);assert.match(b.find('.zpb [role=status]').text(),/资料不足/);assert.equal(b.find('dl').length,0);assert.equal(b.children('.zr-query-date').length,0);assert.doesNotMatch(b.text(),/软件清单：|本层四化|核算对应/);
});

test('真实模板保留一方虚岁核算差异，展开后显示软件值与独立公式',async()=>{
 const {$}=await render({mutate:c=>c.chart.rawDates.lunarDate.lunarYear--}),a=side($,'甲方'),b=side($,'乙方');
 assert.equal(a.children('[role=status]').length,0);assert.match(b.children('[role=status]').text(),/核算与软件清单存在差异/);assert.match(b.children('p').text(),/软件清单：.*虚岁5/);assert.match(b.find('dl').text(),/2024 − 2019 \+ 1 = 6/);assert.match(b.find('dl').text(),/当前软件结果5 · 存在差异，保留待核/);assert.doesNotMatch(b.text(),/核算对应/);
});

test('查询早于乙方出生只暂停乙方，日期或时辰变化后使用新复核结果',async()=>{
 const old=await render({aExtra:{date:'1990-06-15'},secondExtra:{date:'2000-01-01'},date:'1995-01-01',timeIndex:0}),a=side(old.$,'甲方'),b=side(old.$,'乙方');
 assert.equal(a.find('.zpb').length,1);assert.match(b.text(),/出生/);assert.equal(b.find('.zpb').length,0);
 const current=await render({timeIndex:0});assert.match(side(current.$,'乙方').find('.zr-query-date').text(),/2024-02-09 · 早子时/);assert.doesNotMatch(side(current.$,'乙方').find('dl').text(),/2024-02-10/);
});

test('共用日期依据组件兼容原有单人调用，预核结果模式保留按人命名及差异状态',async()=>{
 const c=buildProfessionalChart(input).candidates[0],date='2025-07-01',p=professionalPeriods(c,date,0);let $=load(await renderToString(createSSRApp(Basis,{candidate:c,date,timeIndex:0,periods:p})));
 assert.equal($('.zpb').attr('aria-label'),'运限日期与虚岁明细');assert.equal($('.zpb summary').text(),'核对查询采用日与虚岁算法');assert.match($('.zpb').text(),/核算对应/);
 p.age.nominalAge++;const reading=reviewZiweiPeriodBasis(c,date,0,p),before=JSON.stringify(reading);$=load(await renderToString(createSSRApp(Basis,{reading,label:'乙方'})));assert.match($('.zpb').text(),/存在差异，保留待核/);assert.equal($('.zpb').attr('aria-label'),'乙方运限日期与虚岁明细');assert.equal(JSON.stringify(reading),before);
});
