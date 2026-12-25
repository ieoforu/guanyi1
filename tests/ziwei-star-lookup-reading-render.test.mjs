import {scenario,renderMarkup,loadView} from './solid-harness.mjs';
import test,{before} from 'node:test';import assert from 'node:assert/strict';import {load} from 'cheerio';
let Main;before(async()=>{Main=(await loadView('/src/components/ZiweiProfessional.tsx')).default;});
async function render(kind){
 let row;
 const Wrapped={...Main,async setup(p,ctx){
   const s=Main.setup(p,ctx);
   row=s.starLookup.value.rows.find(r=>r.kind===kind);
   await s.readLookupStar({row});
   return s;
 }};
 return {$:load(await renderMarkup(scenario(Wrapped))),row};
}

test('主辅星模板为准确原星保留查星返回与高亮，逐星来源和本命状态仍各自列出',async()=>{
 for(const kind of ['major','support']){const {$,row}=await render(kind),target=$(`[data-reading-kind="${kind}"][data-reading-star="${row.name}"]`);assert.equal(target.length,1);assert.equal(target.hasClass('zp-lookup-star'),true);assert.equal($('.zp-lookup-star').length,1);assert.match(target.find('button').text(),new RegExp('返回查星结果 · '+row.name));assert.equal(target.find('.zsnb').length,1);assert.match(target.find('.zsnb').text(),/本命原位/);assert.equal(target.closest('.zp-detail').length,1);assert.equal($('.zp-palace').length,12);}
});

test('杂曜逐项原位可读且不添加未登记象意，十二神返回只在本次字段出现',async()=>{
 const adjective=await render('adjective'),target=adjective.$(`[data-reading-kind="adjective"][data-reading-star="${adjective.row.name}"]`);assert.equal(target.length,1);assert.equal(target.hasClass('zp-lookup-star'),true);assert.match(target.text(),/本命.*（.*）/);assert.match(target.closest('details').text(),/未登记各星专属象意/);assert.equal(target.find('.zsnb').length,0);assert.match(target.find('button').text(),/返回查星结果/);
 for(const kind of ['changsheng','boshi','jiangqian','suiqian']){const {$,row}=await render(kind),entry=$(`[data-cycle-field="${row.field}"]`);assert.match(entry.text(),new RegExp(row.name));assert.equal(entry.hasClass('is-located'),true);assert.equal($('[data-cycle-field] button').length,1);assert.match(entry.find('button').text(),new RegExp('返回查星结果 · '+row.name));assert.equal(entry.closest('details').is('[open]'),true);}
});
