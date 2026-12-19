import test,{before,after} from 'node:test';import assert from 'node:assert/strict';
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';import {createSSRApp,onServerPrefetch} from 'vue';import {renderToString} from '@vue/server-renderer';import {load} from 'cheerio';
import {primary,primaryInput} from './ziwei-relationship-lifecycle-fixture.mjs';
let server,C;before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true,hmr:false,ws:false},appType:'custom'});C=(await server.ssrLoadModule('/src/components/ZiweiRelationship.vue')).default;});after(async()=>{await server?.close();});
async function render({second={},mutate=()=>{},date='2026-12-15'}={}){
 let state;const a=primary(),Wrapped={...C,setup(p,ctx){state=C.setup(p,ctx);state.form.value={...state.form.value,date:'1991-08-20',time:'12:00',gender:'女',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight',...second};onServerPrefetch(async()=>{await state.create();mutate(state.candidate.value);});return state;}};
 const $=load(await renderToString(createSSRApp(Wrapped,{primary:a,primaryInput:{...primaryInput},date,timeIndex:0})));return {$,state};
}
const side=($,person,palace)=>$('.zr-pair>section[aria-label="'+person+palace+'的本命阅读"]');

test('实际双人模板逐方逐宫标明词义入口，主辅星依据分别核对原位与网页条目',async()=>{
 const {$,state}=await render();let main=0,support=0;
 for(const row of state.comparison.value.rows)for(const [person,p] of [['甲方',row.a],['乙方',row.b]]){
  const section=side($,person,row.name);assert.equal(section.length,1);
  if(p.notes.length){assert.ok(section.children('.zr-star-notes').children('summary').text().includes('查看'+person+row.name+'的主星词义与依据'));
   for(const note of p.notes){const n=section.children('.zr-star-notes').children('article').filter((_,e)=>$(e).children('h6').text()===note.name),basis=n.children('.zsnb');assert.equal(basis.length,1);assert.equal(basis.attr('open'),undefined);assert.match(basis.text(),new RegExp('本命原位：'+p.name+'（'+p.ganzhi+'）'));assert.match(basis.text(),new RegExp(note.source.locator));assert.equal(basis.find('a').attr('href'),'https://docs.iztro.com/learn/major-star');assert.match(basis.text(),/网页条目核对日/);assert.match(basis.text(),/不证明正文版本已固定/);main++;}
  }
  if(!p.emptyReading)for(const note of p.supportNotes){const n=section.children('.zr-star-notes').children('article').filter((_,e)=>$(e).children('h6').text()===note.name),basis=n.children('.zsnb');assert.equal(basis.length,1);assert.equal(basis.find('a').attr('href'),'https://docs.iztro.com/learn/minor-star');assert.match(basis.text(),new RegExp('本命原位：'+p.name+'（'+p.ganzhi+'）'));support++;}
 }
 assert.ok(main&&support);const a=side($,'甲方','命宫'),b=side($,'乙方','夫妻');assert.match(a.text(),/武曲/);assert.match(b.text(),/武曲/);assert.match(a.find('.zsnb').first().text(),/命宫（戊子）/);assert.match(b.find('.zsnb').first().text(),/夫妻（庚子）/);
});

test('实际空宫入口只展开该方自己的对宫，逐星基础参考和借星文献分开显示',async()=>{
 const {$,state}=await render(),section=side($,'乙方','交友'),detail=section.children('.zr-empty-reading'),e=state.comparison.value.rows.find(r=>r.name==='交友').b.emptyReading;
 assert.equal(detail.length,1);assert.equal(detail.attr('open'),undefined);assert.match(detail.children('summary').text(),/查看乙方交友的空宫参照与依据/);assert.match(detail.text(),/来自乙方自己的本命盘/);assert.match(detail.text(),/不向另一人的盘借星/);assert.match(detail.text(),/星曜不移动/);
 assert.equal(section.children('.zr-star-notes').length,0);assert.equal(section.find('h5').first().find('span').text(),'无十四主星');
 for(const n of [...e.referenceStarNotes,...e.referenceSupportNotes]){const b=detail.find('.zsnb').filter((_,el)=>$(el).attr('aria-label')===n.name+'的基础象意依据与本命状态'&&$(el).text().includes('本命原位：'+e.reference.name));assert.equal(b.length,1);assert.match(b.text(),new RegExp(e.reference.ganzhi));assert.equal(b.find('a').attr('href'),n.source.url);}
 assert.ok(detail.find('a').toArray().some(el=>$(el).attr('href')===e.source.url));assert.match(detail.text(),/PDF 第116—118页/);assert.equal(side($,'甲方','交友').find('.zr-empty-reading').length,0);
});

test('一方空宫主星清单不全时，界面保留待核与已知原位，不显示补造星义',async()=>{
 const {$}=await render({mutate:c=>c.chart.palaces.find(p=>p.majorStars.length>1).majorStars.pop()}),e=side($,'乙方','交友').find('.zep');
 assert.match(e.find('[role=status]').text(),/缺失、重复或未知/);assert.match(e.text(),/已知原位/);assert.match(e.text(),/尚未采用完整借星阅读/);assert.equal(e.find('.zsnb').length,0);assert.equal(side($,'甲方','命宫').find('.zsnb').length,2);
});

test('另一人更换出生资料或查询日期后，甲方本命依据保持独立，乙方使用新盘',async()=>{
 const first=await render(),changed=await render({second:{date:'2000-01-01'},date:'1995-01-01'});
 for(const name of ['命宫','夫妻','福德','交友'])assert.equal(side(first.$,'甲方',name).html(),side(changed.$,'甲方',name).html());
 assert.notEqual(side(first.$,'乙方','命宫').html(),side(changed.$,'乙方','命宫').html());assert.match(changed.$('.zr-periods article').eq(1).text(),/出生/);
});
