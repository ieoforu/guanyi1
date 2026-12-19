import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import vue from '@vitejs/plugin-vue';
import {createSSRApp} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {load} from 'cheerio';
import {reviewZiweiSourceDocumentObservations as review} from '../src/ziweiSourceDocumentObservations.js';
import {ZIWEI_MAJOR_SOURCE as wang} from '../src/data/ziweiMajor.js';
import {LU_WANG_GROUND_SOURCE as lu} from '../src/ziweiLuGround.js';
import {buildZiweiMethodSourceInventory} from '../src/ziweiMethodViews.js';
let server,Details,Inventory;
before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true,hmr:false,ws:false},appType:'custom'});Details=(await server.ssrLoadModule('/src/components/ZiweiSourceVersionDetails.vue')).default;Inventory=(await server.ssrLoadModule('/src/components/ZiweiMethodSources.vue')).default;});
after(async()=>{await server?.close();});
test('两份精确文件分别给出可复查标注，前言署时、印刷页与印本身份保持分开',()=>{
 const w=review(wang),l=review(lu);assert.equal(w.status,'matched-file');assert.equal(w.filePages,168);assert.equal(l.filePages,99);assert.equal(w.bibliographyVerified,false);assert.equal(l.editionStatus,'unverified');assert.ok(w.observations.some(r=>r.value==='复旦大学出版社'&&r.locator.includes('第2页')));assert.ok(l.observations.some(r=>r.value==='八六年夏'&&r.boundary.includes('不能作为')));assert.ok(l.observations.some(r=>r.value==='178、179'&&r.locator.includes('第98页')&&r.boundary.includes('不建立全书页码换算')));assert.ok(!l.observations.some(r=>r.value.includes('博益')));assert.match(lu.identity,/不能据此确定出版日期/);
});
test('缺失、格式错误及不同哈希不借用已检查文件标注，标题或相同哈希的其他链接不能冒认',()=>{
 for(const sha256 of [undefined,'bad','b'.repeat(64),null]){const result=review({...lu,sha256});assert.equal(result.status,'held');assert.deepEqual(result.observations,[]);assert.deepEqual(result.pending,[]);assert.equal(result.filePages,undefined);assert.equal(result.bibliographyVerified,false);}
 for(const source of [{...lu,url:'https://example.org/same.pdf'},{title:lu.title},{...lu,url:wang.url}])assert.ok(review(source)===null||review(source).status==='held');
 assert.equal(review(null),null);assert.equal(review({url:'https://www.scribd.com/document/761380840/王亭之-中州派紫微斗数初级讲义'}),null);
});
test('大小写规范化仅用于文件匹配，不确认外加版本、缺损版本或规则正确；数据不回写',()=>{
 const source={...lu,url:' '+lu.url+' ',sha256:lu.sha256.toUpperCase(),version:''},before=JSON.stringify(source),r=review(source);assert.equal(r.status,'matched-file');assert.equal(r.editionStatus,'unverified');assert.equal(r.version,undefined);assert.match(r.boundary,/不改变章节、排盘规则或事件判法/);assert.equal(JSON.stringify(source),before);assert.equal(review({...lu,version:'claimed-edition'}).bibliographyVerified,false);assert.ok(Object.isFrozen(r.observations));assert.ok(Object.isFrozen(r.observations[0]));assert.throws(()=>r.observations[0].value='改写');assert.equal(review(lu).observations[0].value,'《紫微斗數講義》①安星法');
});
test('实际资料清单保留两份文件各自用途、原章节定位与待核状态，未知资料不增补观察',async()=>{
 const findings=[{id:'a',title:'正文',status:'held',source:{...lu,locator:'本次原段定位',pages:[82,83]}},{id:'b',title:'旧文件',status:'ready',source:wang},{id:'c',title:'软件',status:'ready',source:{title:'软件文档',url:'https://docs.iztro.com'}}],inventory=buildZiweiMethodSourceInventory(findings),before=JSON.stringify(inventory),html=await renderToString(createSSRApp(Inventory,{method:{sources:inventory.sources,missingSources:inventory.missing,sourceInventoryNote:inventory.note}})),$=load(html);
 assert.equal($('.zdir').length,2);assert.equal($('.zdir[open]').length,0);assert.equal($('.zdir').eq(0).find('dt').length,4);assert.ok(html.includes('本次原段定位'));assert.ok(html.includes('查看阅读：正文'));assert.ok(html.includes('条件待核'));assert.equal(JSON.stringify(inventory),before);assert.ok(!$('.zdir').eq(0).text().includes('复旦大学出版社'));
 const next=load(await renderToString(createSSRApp(Inventory,{method:{sources:inventory.sources.filter(s=>s.url===wang.url)}})));assert.equal(next('.zdir').length,1);assert.ok(!next('.zdir').text().includes('八六年夏'));assert.ok(next('.zdir').text().includes('复旦大学出版社'));
});
test('逐条引用的版本折叠展示文件观察，缺哈希只解释待核，未知来源仍保持原显示范围',async()=>{
 let $=load(await renderToString(createSSRApp(Details,{source:lu})));assert.equal($('.zsv .zdir').length,1);assert.equal($('.zdir[open]').length,0);assert.ok($('.zsv').text().includes(lu.sha256));
 $=load(await renderToString(createSSRApp(Details,{source:{url:lu.url}})));assert.equal($('.zsv').length,0);assert.equal($('.zdir').length,1);assert.ok($('.zdir').text().includes('缺少有效'));assert.equal($('.zdir dt').length,0);
 $=load(await renderToString(createSSRApp(Details,{source:{title:'普通网页',url:'https://example.org'}})));assert.equal($('details').length,0);
});
