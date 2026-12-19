import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import vue from '@vitejs/plugin-vue';
import {createSSRApp} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {load} from 'cheerio';
import {buildProfessionalChart,buildProfessionalChartAsync} from '../src/ziweiProfessionalChart.js';
const base={date:'1991-04-14',time:'02:30',gender:'女',recordBasis:'legal-clock',calculationBasis:'standard-beijing',dayBoundary:'compare'};
const spring=()=>buildProfessionalChart({...base,rangeEnd:'1991-04-14T03:15'});
let server,Component;
before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true,hmr:false},appType:'custom'});Component=(await server.ssrLoadModule('/src/components/ZiweiRangeCoverage.vue')).default;});
after(async()=>{await server?.close();});
const render=async packet=>load(await renderToString(createSSRApp(Component,{packet})));

test('跳时范围分清未排盘点与后续有效点，全段无效仍保留核对明细',()=>{
 const p=spring(),r=p.rangeCoverage;
 assert.equal(r.samples,46);assert.equal(r.invalidSamples,30);
 assert.deepEqual(r.clockSegments,[
  {start:'1991-04-14T02:30:00',end:'1991-04-14T02:59:00',samples:30,kind:'gap',recordOffsets:[]},
  {start:'1991-04-14T03:00:00',end:'1991-04-14T03:15:00',samples:16,kind:'single',recordOffsets:['+09:00']}
 ]);
 const held=buildProfessionalChart({...base,rangeEnd:'1991-04-14T02:59'});
 assert.equal(held.status,'held');assert.equal(held.candidates.length,0);assert.equal(held.rangeCoverage.clockSegments[0].samples,30);
});
test('回拨重复点只计一次，两个记录偏移独立保留',()=>{
 const p=buildProfessionalChart({...base,date:'1991-09-15',time:'00:59',rangeEnd:'1991-09-15T02:01'}),r=p.rangeCoverage;
 assert.equal(r.samples,63);assert.equal(r.invalidSamples,0);
 assert.deepEqual(r.clockSegments.map(s=>[s.kind,s.samples,s.recordOffsets]),[['single',1,['+09:00']],['multiple',60,['+09:00','+08:00']],['single',2,['+08:00']]]);
 assert.equal(r.clockSegments[1].start,'1991-09-15T01:00:00');assert.equal(r.clockSegments[1].end,'1991-09-15T01:59:00');
});
test('秒级末端额外采样与换日候选数量不混淆',()=>{
 const p=buildProfessionalChart({...base,date:'2000-01-01',time:'22:59:30',rangeEnd:'2000-01-01T23:00:40',recordBasis:'standard-beijing'});
 assert.equal(p.rangeCoverage.samples,3);assert.equal(p.rangeCoverage.clockSegments.length,1);
 assert.equal(p.rangeCoverage.clockSegments[0].end,'2000-01-01T23:00:40');assert.equal(p.candidates.length,3);
});
test('钟表口径未明与无范围输入不会伪造覆盖结果',()=>{
 assert.equal(buildProfessionalChart({...base,recordBasis:'unknown',rangeEnd:'1991-04-14T03:15'}).rangeCoverage,undefined);
 assert.equal(buildProfessionalChart({...base,date:'2000-01-01',time:'12:00'}).rangeCoverage,undefined);
});
test('协作排盘保留相同覆盖，取消不发布部分覆盖',async()=>{
 const input={...base,rangeEnd:'1991-04-14T03:15'},snapshot=structuredClone(input);
 const result=await buildProfessionalChartAsync(input,{yieldControl:async()=>{}});
 assert.deepEqual(result.packet.rangeCoverage,spring().rangeCoverage);assert.deepEqual(input,snapshot);
 let cancel=false;const aborted=await buildProfessionalChartAsync(input,{shouldCancel:()=>cancel,yieldControl:async()=>{cancel=true;}});
 assert.equal(aborted.status,'cancelled');assert.equal(aborted.packet,null);
});
test('范围明细默认折叠，给出实际端点和采样限制',async()=>{
 const $=await render(spring());assert.equal($('details').length,1);assert.equal($('details[open]').length,0);assert.equal($('li').length,2);
 assert.match($('summary').text(),/46个采样点/);assert.match($('li').eq(0).text(),/02:30:00 至 1991-04-14 02:59:00/);
 assert.match($('li').eq(1).text(),/UTC\+09:00/);assert.match($('details').text(),/不表示逐秒覆盖/);assert.match($('details').text(),/不是出生概率/);
});
test('缺明细或数量矛盾须显式待核，不显示完整分段',async()=>{
 for(const packet of [{rangeCoverage:{samples:46,invalidSamples:30}},(()=>{const p=spring();p.rangeCoverage.samples++;return p;})()]){
  const $=await render(packet);assert.equal($('li').length,0);assert.match($('[role=status]').text(),/明细未齐备/);
 }
 assert.equal((await render(null))('details').length,0);
});
