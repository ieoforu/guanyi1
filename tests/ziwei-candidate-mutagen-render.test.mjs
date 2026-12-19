import test,{before,after} from 'node:test';import assert from 'node:assert/strict';
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';import {createSSRApp} from 'vue';import {renderToString} from '@vue/server-renderer';import {load} from 'cheerio';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';import {compareZiweiCandidates} from '../src/ziweiDynamics.js';
let server,Component;
before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true,hmr:false},appType:'custom'});Component=(await server.ssrLoadModule('/src/components/ZiweiCandidateFacet.vue')).default;});after(async()=>{await server?.close();});
test('实际候选模板显示承化星缺失的待核原因，不展示伪造的未见或已核差异对',async()=>{
 const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},a=buildProfessionalChart(input).candidates[0],b=buildProfessionalChart(input).candidates[0];b.id='independent-copy';
 for(const p of b.chart.palaces)for(const k of ['majorStars','supportStars','minorStars'])p[k]=p[k].filter(s=>s.name!=='右弼');
 const row=compareZiweiCandidates({candidates:[a,b]},'career','2028-06-15').rows[0],facet=row.facets.find(f=>f.key==='yearly');
 const $=load(await renderToString(createSSRApp(Component,{facet,palaceName:row.name})));
 assert.match($('.zcf>summary').text(),/资料不足/);assert.match($('.zcf>p').last().text(),/候选2：本层四化：右弼的承化星原位缺失或重复/);assert.equal($('.zcf-pairs').length,0);
 assert.ok(!$('.zcf>p').last().text().includes('本层四化在此范围：未见'));
});
