import test,{before,after} from 'node:test';import assert from 'node:assert/strict';import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';import {createSSRApp} from 'vue';import {renderToString} from '@vue/server-renderer';import {load} from 'cheerio';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';import {buildZiweiComparisonContext} from '../src/ziweiComparisonContext.js';
let server,Component;before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true,hmr:false},appType:'custom'});Component=(await server.ssrLoadModule('/src/components/ZiweiComparisonContext.vue')).default;});after(async()=>{await server?.close();});
test('实际索引模板使用可展开清单，同时间两种换日保留，并说明查询与各候选采用日范围',async()=>{
 const p=buildProfessionalChart({date:'1990-06-15',time:'23:30',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'compare'}),context=buildZiweiComparisonContext(p,'2028-06-15',12),before=JSON.stringify(context);
 const $=load(await renderToString(createSSRApp(Component,{context})));assert.equal($('details[aria-label="本次比较的候选与查询点"]').length,1);assert.equal($('details[open]').length,0);assert.equal($('ol>li').length,2);assert.match($('ol>li').first().text(),/候选1.*北京时间.*晚子时.*0点换日/);assert.match($('ol>li').last().text(),/候选2.*23点换日/);
 assert.match($('details>p').first().text(),/2028-06-15 · 晚子时/);assert.match($('details>p').last().text(),/各候选再按自己的换日口径取得采用日/);assert.match($('details>p').last().text(),/不表示逐秒核查/);assert.equal($('button,input,textarea,select').length,0);assert.equal(JSON.stringify(context),before);
});
test('未提交比较时不显示过期索引',async()=>{const $=load(await renderToString(createSSRApp(Component)));assert.equal($('details').length,0);});
