import test,{before,after} from 'node:test';import assert from 'node:assert/strict';import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';import {createSSRApp} from 'vue';import {renderToString} from '@vue/server-renderer';import {load} from 'cheerio';
let server,Component;before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true,hmr:false},appType:'custom'});Component=(await server.ssrLoadModule('/src/components/ZiweiSynthesisComparisonResults.vue')).default;});after(async()=>{await server?.close();});
const row=(id,methodId,status,hasDifferences)=>({id,title:id,methodId,methodName:methodId,status,hasDifferences,knownDifferences:[],sourceDifferences:[],values:[]});
const result={rows:[row('已列一致','shared','same',false),row('待核且已有差异','wang-reference','held',true),row('其余待核','zhang-reference','held',false)],argumentSteps:[{id:'theme',title:'本题主题条件',status:'held',hasDifferences:true,rowIds:['已列一致','待核且已有差异'],summary:'整步仍待核，已知事实有差异',boundary:'完整步骤的范围'}],boundary:'完整比较范围'};
test('实际筛选模板只显示相应行，完整步骤状态不被局部一致改写',async()=>{
 const $=load(await renderToString(createSSRApp(Component,{result,method:'shared',state:'same'})));
 assert.match($('.zss-results>p[role="status"]').text(),/1 \/ 3/);assert.match($('details[aria-label="本题主题条件的候选敏感性"]>summary').text(),/部分待核，已核依据有差异/);assert.equal($('.zsr').length,1);assert.match($('.zsr>summary').text(),/已列一致/);
 assert.equal($('select[aria-label="综合比较资料视图"]').length,1);assert.equal($('select[aria-label="综合比较条目状态"]').length,1);assert.match($('.zss-results>p[role="status"]').text(),/仍按完整比较保留/);
});
test('空筛选保留整步说明和恢复全部入口，不误报整组无差异',async()=>{
 const $=load(await renderToString(createSSRApp(Component,{result,method:'wang-reference',state:'same'})));assert.equal($('.zsr').length,0);assert.match($('.zss-results').text(),/当前筛选没有条目/);assert.match($('.zss-results').text(),/当前筛选没有本步条目/);assert.match($('button').text(),/显示全部比较条目/);assert.match($('.zss-results').text(),/完整比较范围/);
});
