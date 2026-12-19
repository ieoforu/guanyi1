import test,{before,after} from 'node:test';import assert from 'node:assert/strict';import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';import {createSSRApp} from 'vue';import {renderToString} from '@vue/server-renderer';import {load} from 'cheerio';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessionalChart.js';import {buildTopicReading} from '../src/ziweiTopicReading.js';import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
const date='2027-06-15',input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'};let server,C;
before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true,hmr:false,ws:false},appType:'custom'});C=(await server.ssrLoadModule('/src/components/ZiweiTopicSynthesis.vue')).default;});after(async()=>{await server?.close();});
async function render(damage=false){const candidate=buildProfessionalChart(input).candidates[0],periods=professionalPeriods(candidate,date);if(damage)periods.decadal.mutagen=[];const report=buildTopicReading(candidate,'move',periods,{date,timeIndex:0}),interpretation=interpretZiweiQuestion({question:'2027年6月能实际出发吗？',criterion:'2027年6月实际出发',task:'event',referenceDate:'2026-12-17'});return load(await renderToString(createSSRApp(C,{candidate,periods,report,date,timeIndex:0,interpretation})));}

test('实际主题模板把原文观察范围与三组观易矩阵分开，表与原图出处可展开',async()=>{
 const $=await render(),scope=$('.zsy article[aria-label="迁移例题先分清本命、限年与借星身份"]');assert.equal(scope.length,1);assert.doesNotMatch(scope.find('header').text(),/观易衔接整理/);
 for(const title of ['本命迁移','大限迁移','流年迁移']){const f=$('.zsy article[aria-label="'+title+'：分开原星、四化来源与参照路径"]');assert.equal(f.length,1);assert.match(f.find('header').text(),/观易衔接整理.*非作者规则/);assert.match(f.text(),/本篇同干表参照/);assert.match(f.text(),/原星|原位/);assert.match(f.text(),/本篇第49页/);}
 assert.match($('.zsy').text(),/第152—153页/);assert.match($('.zsy').text(),/本命生年庚午/);assert.doesNotMatch($('.zsy').text(),/庚,午/);assert.match($('.zee').text(),/目前保留未决/);assert.match($('.zee').text(),/观易衔接整理.*非作者规则/);assert.doesNotMatch($('.zsy').text(),/丙干天府科成立|已核完整事件规则/);
});

test('实际模板缺一层四化仍保留已知原位与查表限制，不显示伪造未见或表一致',async()=>{
 const $=await render(true),f=$('.zsy article[aria-label="本命迁移：分开原星、四化来源与参照路径"]');assert.match(f.find('header').text(),/原条目待核/);assert.match(f.text(),/当前采用：文曲化忌原位待核|当前采用：.*资料待核|本项部分资料待核/);assert.match(f.text(),/本篇同干表参照/);assert.match(f.text(),/本命生年/);assert.match($('.zee').text(),/目前保留未决/);
});

test('迁移对照按来源层展开，双表卡片保留原位和参照路径，完整原始引用收在独立折叠内',async()=>{
 const $=await render(),article=$('.zsy article[aria-label="流年迁移：分开原星、四化来源与参照路径"]'),matrix=article.find('.zmm');
 assert.equal(matrix.length,1);assert.equal(matrix.find('details').length,3);assert.equal(matrix.find('details[open]').length,0);assert.equal(matrix.find('.zmm-row').length,12);assert.equal(matrix.find('.zmm-value').length,24);
 const natal=matrix.find('details[aria-label="本命生年四化来源的迁移对照"]');assert.match(natal.find('summary').text(),/庚午/);const ke=natal.find('.zmm-row').eq(2);assert.match(ke.find('h5').text(),/承化星不同/);assert.match(ke.find('.zmm-value').eq(0).text(),/当前采用表.*太阴化科.*原在本命父母/s);assert.match(ke.find('.zmm-value').eq(1).text(),/本篇同干表参照.*天府化科.*原在本命命宫/s);
 const annual=matrix.find('details[aria-label="流年四化来源的迁移对照"] .zmm-row').eq(2);assert.match(annual.text(),/天机化科.*原在本命田宅.*经本命子女（乙酉）空宫，参照对宫本命田宅（己卯）/s);
 const raw=article.find('details.zsy-raw-references');assert.equal(raw.length,1);assert.equal(raw.attr('open'),undefined);assert.match(raw.find('summary').text(),/逐项原始事实与引用/);assert.ok(raw.find('li').length>=50);assert.match(raw.text(),/本组当前软件框架/);assert.match(raw.text(),/本篇同干查表参照进入本组的路径/);
 assert.equal($('.zsy article[aria-label="迁移例题先分清本命、限年与借星身份"] .zmm').length,0);assert.match($('.zee').text(),/目前保留未决/);
});

test('缺一层采用表时卡片不会沿用另一份参照表补齐，其他原位仍可读',async()=>{
 const $=await render(true),matrix=$('.zsy article[aria-label="流年迁移：分开原星、四化来源与参照路径"] .zmm'),scope=matrix.find('details[aria-label="大限四化来源的迁移对照"]');
 assert.match(scope.find('summary').text(),/部分资料待核/);assert.match(scope.find('.zmm-row').eq(3).find('.zmm-value').eq(0).text(),/承化身份或唯一原位待核/);assert.match(scope.find('.zmm-row').eq(3).find('.zmm-value').eq(1).text(),/文曲化忌.*原在本命夫妻/s);assert.match(matrix.find('details[aria-label="本命生年四化来源的迁移对照"]').text(),/太阴化科/);
});

test('原位按钮按观察框架、四化来源、种类与表区分，不把参考科改成本命采用标记',async()=>{
 const $=await render(),buttons=$('.zmm button[data-migration-origin]');assert.equal(buttons.length,72);assert.equal(new Set(buttons.map((_,b)=>$(b).attr('data-migration-origin')).get()).size,72);
 const current=buttons.filter('[data-migration-origin="yearly:origin:科:adopted"]'),reference=buttons.filter('[data-migration-origin="yearly:origin:科:reference"]');assert.equal(current.attr('aria-label'),'查看太阴原位：本命父母（己丑）');assert.equal(reference.attr('aria-label'),'查看天府原位：本命命宫（戊子）');assert.match(reference.text(),/查看本命命宫原位/);assert.doesNotMatch(reference.attr('aria-label'),/天府化科/);assert.equal(reference.attr('type'),'button');assert.match($('.zmm').text(),/四化标记继续按当前采用表显示/);
 const damaged=await render(true);assert.equal(damaged('.zmm button[data-migration-origin="yearly:decadal:科:adopted"]').length,0);assert.equal(damaged('.zmm button[data-migration-origin="yearly:decadal:科:reference"]').length,1);
});
