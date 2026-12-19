import test,{before,after} from 'node:test';import assert from 'node:assert/strict';import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';import {createSSRApp} from 'vue';import {renderToString} from '@vue/server-renderer';import {load} from 'cheerio';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessionalChart.js';import {PROFESSIONAL_TOPICS} from '../src/ziweiTopicCatalog.js';import {buildTopicReading} from '../src/ziweiTopicReading.js';import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';import {reviewZiweiStructureReadings} from '../src/ziweiStructureReview.js';
let server,Overview,Main;before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true,hmr:false,ws:false},appType:'custom'});Overview=(await server.ssrLoadModule('/src/components/ZiweiMethodOverview.vue')).default;Main=(await server.ssrLoadModule('/src/components/ZiweiTopicSynthesis.vue')).default;});after(async()=>{await server?.close();});
function props(topic='career',birth='1990-06-15'){
 const packet=buildProfessionalChart({date:birth,time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'}),candidate=packet.candidates[0],date='2026-12-15',timeIndex=0,periods=professionalPeriods(candidate,date,timeIndex),report=buildTopicReading(candidate,topic,periods,{date,timeIndex});
 return {candidate,packet,date,timeIndex,periods,report};
}
const synthesis=p=>synthesizeZiweiTopic(p.report,analyzeZiweiLayers(p.candidate,p.report.topic.id,p.periods,{date:p.date,timeIndex:p.timeIndex}));
const render=async(methods,reviews)=>load(await renderToString(createSSRApp(Overview,{methods,reviews})));

test('十四主题按实际视图保留有限条件与通用覆盖，目录不提升成完整作者或事件结论',async()=>{
 for(const topic of PROFESSIONAL_TOPICS){
  const p=props(topic.id),r=synthesis(p),reviews=reviewZiweiStructureReadings(r),before=JSON.stringify(r),$=await render(r.methods,reviews);assert.equal($('.zmo>ul>li').length,2);assert.equal($('.zmo button').length,2);
  for(const [i,m] of r.methods.entries()){const item=$('.zmo>ul>li').eq(i);assert.equal(item.find('h5').text(),m.title);assert.equal(item.find('button').attr('aria-label'),'查看'+m.title+'的阅读与限制');assert.ok(item.text().includes(m.limitations[0]));if(m.onlyCommon)assert.match(item.text(),/仅通用位置关系.*专属组合取舍与事件规则待核/);else assert.match(item.text(),/已接入有限条目/);}
  if(['health','dispute','relationship','review'].includes(topic.id))assert.ok($('.zmo>ul>li').toArray().every(el=>/目前仅通用位置关系/.test($(el).text())));
  assert.match($('.zmo').text(),/不表示作者体系或事件规则已齐备/);assert.equal(JSON.stringify(r),before);
 }
});

test('一份资料的引用及必要前提问题只标在该视图，已列原位不被抹去或替另一份补齐',async()=>{
 const p=props('money'),r=synthesis(p),reviews=reviewZiweiStructureReadings(r),$=await render(r.methods,reviews),wang=$('.zmo>ul>li').eq(0),zhang=$('.zmo>ul>li').eq(1);
 assert.equal(wang.find('.zmo-flag').length,0);assert.match(zhang.find('.zmo-status').text(),/部分条件待核/);assert.match(zhang.find('.zmo-flag').text(),/部分引用或事实待核/);assert.match(zhang.find('.zmo-flag').text(),/必要前提仍待核/);assert.ok(r.findings.some(f=>f.id==='source:money:temperament'&&f.status==='held'));
});

test('未接入、仅产品衔接、未知状态及尚未进入层次分别呈现，不产生完成率',async()=>{
 const methods=[{id:'none',title:'未接入资料',status:'not-covered',findingIds:[]},{id:'product',title:'衔接视图',status:'shared-only',onlyCommon:true,sourceFindingIds:[],findingIds:['product']},{id:'unknown',title:'新状态待核',status:'new-status',findingIds:[]}],reviews=[{findingId:'product',readingStatus:'not-started',referenceState:'unreferenced',premiseState:'not-listed'}],$=await render(methods,reviews);
 assert.match($('.zmo>ul>li').eq(0).text(),/尚无本视图条目/);assert.match($('.zmo>ul>li').eq(1).text(),/仅观易衔接整理.*尚无本资料独立条目/);assert.match($('.zmo>ul>li').eq(1).text(),/尚未进入的层次另列/);assert.match($('.zmo>ul>li').eq(2).text(),/视图状态待核.*覆盖范围待核/s);assert.doesNotMatch($('.zmo>ul>li').eq(2).text(),/已接入有限条目|有限条件可核对/);assert.doesNotMatch($('.zmo').text(),/\d+%|评分|完成率/);
 const empty=await render([],[]);assert.equal(empty('.zmo').length,0);
});

test('实际主题综合模板在折叠外展示覆盖目录，目标视图可聚焦并展开当前限制',async()=>{
 const p=props('health'),$=load(await renderToString(createSSRApp(Main,p))),overview=$('.zmo');
 assert.equal(overview.length,1);assert.equal(overview.parents('details').length,0);assert.equal($('.zsy').attr('open'),undefined);assert.equal(overview.find('button').length,2);
 for(const m of synthesis(p).methods){const section=$('.zsy-method').filter((_,el)=>$(el).attr('aria-label')===m.title);assert.equal(section.length,1);assert.equal(section.attr('tabindex'),'-1');assert.match(section.text(),/本资料当前覆盖与待核范围/);}
});

test('实际定位操作只打开当前视图及祖先折叠，移除或过期节点不抢焦点',async()=>{
 const p=props(),calls=[];let state;const Wrapped={...Main,setup(props,ctx){state=Main.setup(props,ctx);return state;}};await renderToString(createSSRApp(Wrapped,p));
 const outer={tagName:'DETAILS',open:false,parentElement:null},coverage={open:false},target={isConnected:true,tagName:'SECTION',parentElement:outer,querySelector:()=>coverage,focus:o=>calls.push(['focus',o]),scrollIntoView:o=>calls.push(['scroll',o])};
 state.setMethodNode('wang-reference',target);state.locateMethod('wang-reference');assert.equal(outer.open,true);assert.equal(coverage.open,true);assert.deepEqual(calls,[['focus',{preventScroll:true}],['scroll',{block:'start',behavior:'auto'}]]);
 calls.length=0;state.setMethodNode('old-source',target);state.locateMethod('old-source');assert.equal(calls.length,0);state.setMethodNode('wang-reference',null);state.locateMethod('wang-reference');assert.equal(calls.length,0);target.isConnected=false;state.setMethodNode('wang-reference',target);state.locateMethod('wang-reference');assert.equal(calls.length,0);
});
