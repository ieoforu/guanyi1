import test,{before,after} from 'node:test';import assert from 'node:assert/strict';
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';import {createSSRApp} from 'vue';import {renderToString} from '@vue/server-renderer';import {load} from 'cheerio';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessional.js';
let server,Component;before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true,hmr:false},appType:'custom'});Component=(await server.ssrLoadModule('/src/components/ZiweiPeriodBasis.vue')).default;});after(async()=>{await server?.close();});
const candidate=()=>buildProfessionalChart({date:'2020-06-01',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'zi-start'}).candidates[0];
const render=async(c,date,h,periods)=>load(await renderToString(createSSRApp(Component,{candidate:c,date,timeIndex:h,periods})));
test('实际采用日待核时不继续展示核算对应或拼接的年月结果',async()=>{
 const c=candidate(),date='2025-07-01',old=professionalPeriods(c,date,0),$=await render(c,date,12,old);
 assert.match($('.zpb [role="status"]').text(),/农历日期.*采用日.*不对应/);assert.equal($('.zpb dl').length,0);assert.doesNotMatch($('.zpb').text(),/核算对应|乙巳流年/);
});
test('当前晚子结果仍展示正确采用日，真实虚岁差异保留差异说明',async()=>{
 const c=candidate(),date='2025-07-01',p=professionalPeriods(c,date,12);let $=await render(c,date,12,p);
 assert.match($('.zpb dl').text(),/运限采用公历日2025-07-02/);assert.match($('.zpb').text(),/核算对应/);assert.match($('.zpb').text(),/先推进一天/);
 p.age.nominalAge++;$=await render(c,date,12,p);assert.match($('.zpb').text(),/存在差异，保留待核/);assert.equal($('.zpb dl').length,1);assert.equal($('.zpb [role="status"]').length,0);
});
