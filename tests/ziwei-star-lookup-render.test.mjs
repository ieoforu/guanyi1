import {scenario,renderMarkup,loadView,fixture,lifecycle,shallowReactive} from './solid-harness.mjs';
import test,{before} from 'node:test';import assert from 'node:assert/strict';import {load} from 'cheerio';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';import {buildZiweiStarLookup,filterZiweiStarLookup,ZIWEI_STAR_LOOKUP_CATEGORIES} from '../src/ziweiStarLookup.js';
const make=()=>buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'}).candidates[0];
let Child,Main;before(async()=>{Child=(await loadView('/src/components/ZiweiStarLookup.tsx')).default;Main=(await loadView('/src/components/ZiweiProfessional.tsx')).default;});
test('真实查星setup在更换模型时清空文字与类别，重新查询只返回新记录',()=>{
 const C=fixture('ZiweiStarLookup',Object.assign({},{filterZiweiStarLookup,ZIWEI_STAR_LOOKUP_CATEGORIES})),props=shallowReactive({model:buildZiweiStarLookup(make())});let state;const events=[];
 const renderer=lifecycle(),app=renderer.createApp({setup(){state=C.setup(props,{expose(){},emit(...args){events.push(args);}});return ()=>null;}});app.mount({});try{
  state.query.value='天';state.kind.value='support';const old=state.matches.value;assert.ok(old.length);const button={isConnected:true};state.readStar(old[0],{currentTarget:button});assert.equal(events.at(-1)[0],'read-star');assert.equal(events.at(-1)[1].row,old[0]);assert.equal(events.at(-1)[1].returnElement,button);assert.equal(state.query.value,'天');assert.equal(state.kind.value,'support');state.kind.value='major';assert.equal(events.at(-1)[0],'clear-reading');const count=events.length;state.readStar(old[0],{currentTarget:button});assert.equal(events.length,count);props.model=buildZiweiStarLookup(make());assert.equal(state.query.value,'');assert.equal(state.kind.value,'all');assert.deepEqual(state.matches.value,[]);state.query.value='天';assert.ok(state.matches.value.every(r=>!old.includes(r)&&props.model.rows.includes(r)));
 }finally{app.unmount();}
});
test('真实查星模板保留全部同名位置、类别和待核说明，只有可核对的位置提供可用定位',async()=>{
 const c=make(),[a,b]=c.chart.palaces;a.adjectiveStars.push({name:'同名样例'},{name:'同名样例'});b.adjectiveStars.push({name:'同名样例'});const model=buildZiweiStarLookup(c),App={...Child,setup(props,context){const s=Child.setup(props,context);s.query.value='同名样例';return s;}},$=load(await renderMarkup(scenario(App,{model}))),panel=$('[aria-label="查星与本命原位定位"]');
 assert.equal(panel.find('li').length,3);assert.match(panel.find('[role="status"]').text(),/找到 3 条/);assert.equal(panel.find('li button[disabled]').length,4);assert.equal(panel.find('li button:not([disabled])').length,2);assert.equal(panel.find('li').last().find('button').length,2);assert.match(panel.find('li').last().find('button').last().text(),/查看同名样例的本命条目/);assert.match(panel.text(),/同宫同类有重复记录/);assert.match(panel.text(),/本次清单有 3 条同名记录/);assert.match(panel.find('li').last().text(),new RegExp(b.name));assert.equal(panel.find('input[type="search"]').closest('label').text().trim(),'输入星名');assert.equal(panel.find('select option').length,8);
});
test('真实主盘模板接入查星入口与本命类别，初始折叠，不把全清单塞入默认阅读',async()=>{
 const html=await renderMarkup(scenario(Main)),$=load(html),panel=$('[aria-label="查星与本命原位定位"]');assert.equal(panel.length,1);assert.equal(panel.attr('open'),undefined);assert.equal(panel.find('li').length,0);assert.equal(panel.find('input[type="search"]').length,1);assert.match(panel.text(),/当前候选.*本命星曜与十二神清单/);assert.match(panel.text(),/主星.*辅星.*杂曜/);assert.ok(html.indexOf('查星与本命原位定位')>html.indexOf('紫微十二宫命盘'));
});
