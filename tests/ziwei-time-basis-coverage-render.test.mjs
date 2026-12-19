import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';
import {createSSRApp,onServerPrefetch} from 'vue';import {renderToString} from '@vue/server-renderer';import {load} from 'cheerio';
import {compareZiweiTimeBases} from '../src/ziweiTimeBasisComparison.js';
let server,C,Range,Main;
before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true,hmr:false,ws:false},appType:'custom'});C=(await server.ssrLoadModule('/src/components/ZiweiTimeBasisCoverage.vue')).default;Range=(await server.ssrLoadModule('/src/components/ZiweiRangeCoverage.vue')).default;Main=(await server.ssrLoadModule('/src/components/ZiweiTimeBasisComparison.vue')).default;});
after(async()=>{await server?.close();});
const input={date:'1991-04-14',time:'02:30',rangeEnd:'1991-04-14T03:15',gender:'女',recordBasis:'legal-clock',calculationBasis:'standard-beijing',dayBoundary:'compare'};
const compare=input=>compareZiweiTimeBases(input,{yieldControl:async()=>{}});
const render=async(input,groups)=>load(await renderToString(createSSRApp(C,{input,groups})));
test('共同原记录只展示一份覆盖，各种太阳时缺项分别保留，不说成钟表空缺',async()=>{
 const result=await compare(input),$=await render(input,result.groups);
 assert.equal($('.zrc').length,1);assert.match($('.ztbc').text(),/已对应同一覆盖明细：北京时间、当地钟表时/);assert.match($('.ztbc').text(),/2 种基准的覆盖尚待核/);assert.match($('.ztbc').text(),/计算条件不足不代表钟表时刻不存在/);
 assert.equal($('.ztbc>ul>li').length,2);assert.ok($('.ztbc>ul>li').toArray().every(e=>/经度/.test($(e).text())));assert.match($('.zrc').text(),/无对应时刻 30 点/);
});
test('全段暂缓仍展示原记录空缺，各基准都完成时不虚报缺项',async()=>{
 const submitted={...input,rangeEnd:'1991-04-14T02:59'},result=await compare(submitted),$=await render(submitted,result.groups);
 assert.equal(result.packet.candidates.length,0);assert.equal($('.zrc').length,1);assert.match($('.zrc').text(),/无对应时刻 30 点/);assert.match($('.ztbc').text(),/北京时间、当地钟表时、地方平太阳时、真太阳时/);assert.equal($('.ztbc>ul').length,0);
});
test('实际对照页的四组暂缓与共同空缺说明同时呈现，明细不依赖候选存在',async()=>{
 const submitted={...input,rangeEnd:'1991-04-14T02:59'};
 const Wrapped={...Main,setup(props,ctx){const state=Main.setup(props,ctx);onServerPrefetch(()=>state.compare());return state;}};
 const $=load(await renderToString(createSSRApp(Wrapped,{packet:{input:submitted},date:'2026-12-15',timeIndex:0,topicId:'career'})));
 assert.equal($('.ztb-groups>article').length,4);assert.ok($('.ztb-groups>article').toArray().every(e=>/暂缓：/.test($(e).text())));assert.equal($('.ztbc .zrc').length,1);assert.match($('.ztbc .zrc').text(),/无对应时刻 30 点/);assert.doesNotMatch($('.ztb').text(),/分钟样本/);
});
test('冲突明细不冒充共同覆盖，逐份折叠保留原偏移供复查',async()=>{
 const result=await compare({...input,longitude:120});result.groups[3].rangeCoverage.clockSegments[1].recordOffsets=['+08:00'];const $=await render(input,result.groups);
 assert.match($('.ztbc>[role=status]').text(),/覆盖不一致/);assert.equal($('.ztbc>.zrc').length,0);assert.equal($('.ztbc>details .zrc').length,4);assert.equal($('.ztbc>details[open]').length,0);assert.doesNotMatch($('.ztbc').text(),/已对应同一覆盖明细/);
});
test('未知口径与无范围不产生覆盖列表，坏端点显示待核而不使组件出错',async()=>{
 const result=await compare(input),$=await render({...input,recordBasis:'unknown'},result.groups);assert.match($('[role=status]').text(),/口径尚未确认/);assert.equal($('.zrc').length,0);
 assert.equal((await render({...input,rangeEnd:''},result.groups))('.ztbc').length,0);
 const bad=load(await renderToString(createSSRApp(Range,{packet:{rangeCoverage:{start:14,end:[],samples:46}}})));assert.equal(bad('li').length,0);assert.match(bad('[role=status]').text(),/明细未齐备/);
});
