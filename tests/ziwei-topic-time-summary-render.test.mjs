import test,{before,after} from 'node:test';import assert from 'node:assert/strict';import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';import {createSSRApp} from 'vue';import {renderToString} from '@vue/server-renderer';import {load} from 'cheerio';import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessionalChart.js';import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
let server,Topic;before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true,hmr:false,ws:false},appType:'custom'});Topic=(await server.ssrLoadModule('/src/components/ZiweiTopicContent.vue')).default;});after(async()=>{await server?.close();});
const packet=()=>buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'}),date='2027-06-15';
async function render(mode,topic='move'){const p=packet(),c=p.candidates[0],periods=professionalPeriods(c,mode==='stale'?'2026-06-15':date);if(mode==='no-decade')delete periods.decadal;if(mode==='no-year')delete periods.yearly;if(mode==='bad-year')periods.yearly.mutagen=[];const interpretation=interpretZiweiQuestion({question:'',task:'structure',referenceDate:date});return load(await renderToString(createSSRApp(Topic,{candidate:c,packet:p,periods,date,timeIndex:0,topic,interpretation,question:'',task:'structure',referenceDate:date})));}
test('实际完整主题页面的下方摘要和论盘顺序不显示旧年限，独立来源仍保留待核',async()=>{
 const $=await render('stale');assert.match($('.zp-layers').text(),/大限资料待核.*流年资料待核/);assert.doesNotMatch($('.zp-layers').text(),/丙午|己卯|化权入/);assert.match($('.zt-reasoning').text(),/本层资料待核/);assert.match($('.zsy article[aria-label="流年迁移：分开原星、四化来源与参照路径"]').text(),/待核/);
});
test('完整页面缺层时不会由其他面板重新崩溃，已知另一层摘要保持可读',async()=>{
 for(const mode of ['no-decade','no-year']){const $=await render(mode);assert.equal($('.zp-layers article').length,3);assert.match($('.zp-layers').text(),mode==='no-decade'?/大限资料待核.*丁未年/:/己卯大限.*流年资料待核/);assert.doesNotMatch($('.zp-layers').text(),/undefined|NaN/);}
});
test('完整页面保留已核年份但不把坏四化写成主题未见，普通完整结果仍可读',async()=>{
 const bad=await render('bad-year');assert.match(bad('.zp-layers').text(),/丁未年，本层四化资料待核/);assert.doesNotMatch(bad('.zp-layers').text(),/本层四化未落入/);const good=await render('ready');assert.match(good('.zp-layers').text(),/己卯大限.*丁未年/);assert.doesNotMatch(good('.zp-layers').text(),/待核/);
});
