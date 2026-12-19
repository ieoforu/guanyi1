import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';
import {createSSRApp} from 'vue';import {renderToString} from '@vue/server-renderer';import {load} from 'cheerio';
import {selectZiweiPeriodComparisonTarget as select,ziweiQuestionPeriodComparisonTargets} from '../src/ziweiQuestionPeriodComparisonTargets.js';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {buildZiweiQuestionPeriodComparison} from '../src/ziweiQuestionPeriodComparison.js';
let server;
before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true},appType:'custom'});});
after(async()=>{await server?.close();});
const packet=()=>buildProfessionalChart({date:'1999-12-31',time:'23:50',rangeEnd:'2000-01-01T00:10',gender:'女',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'});
const interpretation=(question='1999年12月31日能正式晋升吗',criterion='1999年12月31日收到正式晋升通知')=>interpretZiweiQuestion({question,criterion,referenceDate:'1999-12-01',task:'event'});
const props=()=>{const p=packet();return {packet:p,candidate:p.candidates.at(-1),interpretation:interpretation(),topicId:'career',date:'2000-01-02',timeIndex:0};};
async function render(name,p){const Component=(await server.ssrLoadModule('/src/components/'+name+'.vue')).default;return load(await renderToString(createSSRApp(Component,p)));}
const comparisonButtons=$=>$('button').filter((_,e)=>/比较本项期限内的候选联系|比较期限内三种流月定位的候选差异/.test($(e).text()));

test('普通主题页选中盘没有本项日期时，全部候选的比较入口仍开放，单份阅读保持待核',async()=>{
 const p=props(),before=JSON.stringify(p),$=await render('ZiweiQuestionPeriodReading',p);
 assert.equal(p.candidate.options.dateStr,'2000-01-01');assert.equal($('button').filter((_,e)=>$(e).text()==='核对本项所选年的年月联系').length,0);
 const buttons=comparisonButtons($);assert.equal(buttons.length,2);buttons.each((_,e)=>assert.equal($(e).attr('disabled'),undefined));
 assert.match($('details[aria-label="出生候选的事件期限比较"]').text(),/当前选中盘的缺项不隐藏/);
 assert.match($('details[aria-label="出生候选的事件期限比较"]').text(),/候选2：待核/);
 assert.deepEqual($('label').filter((_,e)=>$(e).text().includes('候选比较：共同核对的范围')).find('option').map((_,e)=>$(e).text()).get(),['1999年']);
 assert.equal(JSON.stringify(p),before);
});

test('切换当前候选不改变全部候选的比较入口，也不生成重复比较按钮',async()=>{
 const p=props();for(const c of p.packet.candidates){const $=await render('ZiweiQuestionPeriodReading',{...p,candidate:c});assert.equal(comparisonButtons($).length,2);assert.equal(comparisonButtons($).filter('[disabled]').length,0);}
});

test('跨年选择提供各候选年份并集；不同时间基准入口复用同一控制并保留独立身份说明',async()=>{
 const p=props();p.interpretation=interpretation('1999年12月31日至2000年1月2日能正式晋升吗','1999年12月31日至2000年1月2日收到正式晋升通知');
 const $=await render('ZiweiTimeBasisPeriodComparison',p),section=$('details[aria-label="不同时间基准的事件期限比较"]');assert.equal(section.length,1);assert.match(section.text(),/每种基准独立还原/);assert.match(section.text(),/不用于选择一种时间基准/);
 assert.deepEqual(section.find('label').filter((_,e)=>$(e).text().includes('共同核对的范围')).find('option').map((_,e)=>$(e).attr('value')).get(),['all','1999','2000']);assert.equal(comparisonButtons($).filter('[disabled]').length,0);
});

test('期限或标准未明确时全部比较按钮保持禁用；单候选不显示多候选控制',async()=>{
 const p=props();p.interpretation=interpretation('1999年12月31日前能正式晋升吗','收到正式晋升通知');let $=await render('ZiweiQuestionPeriodReading',p);assert.equal(comparisonButtons($).length,2);assert.equal(comparisonButtons($).filter('[disabled]').length,2);
 p.packet={...p.packet,candidates:[p.candidate]};$=await render('ZiweiQuestionPeriodReading',p);assert.equal(comparisonButtons($).length,0);assert.equal($('details[aria-label="出生候选的事件期限比较"]').length,0);
});

test('可用范围内已选事件与单年不因重算目标而跳回第一项或整个期限',()=>{
 const targets=[{id:'a',status:'ready',years:[2027,2028]},{id:'b',status:'ready',years:[2028,2029]}],before=JSON.stringify(targets);
 assert.deepEqual(select(targets,'b',2029),{id:'b',year:2029});assert.deepEqual(select(structuredClone(targets),'b','2028'),{id:'b',year:2028});assert.deepEqual(select(targets,'b','all'),{id:'b',year:'all'});
 assert.deepEqual(select(targets,'a',2030),{id:'a',year:'all'});assert.deepEqual(select([{id:'b',status:'ready',years:[2029]}],'b','all'),{id:'b',year:2029});assert.equal(JSON.stringify(targets),before);
});

test('目标消失时改用实际可用目标，待核目标不凭旧年份补入口，空目标清空',()=>{
 const targets=[{id:'held',status:'held',years:[]},{id:'ready',status:'ready',years:[2028]}];
 assert.deepEqual(select(targets,'gone',2027),{id:'ready',year:2028});assert.deepEqual(select(targets,'held',2028),{id:'held',year:null});assert.deepEqual(select([], 'ready',2028),{id:'',year:null});assert.deepEqual(select(targets.slice(0,1),'',2028),{id:'held',year:null});
});

test('重新开放的入口真正形成部分待核比较，不把另一候选出生前的日期补为完整一致',async()=>{
 const p=props(),t=ziweiQuestionPeriodComparisonTargets(p.packet,p.interpretation,p.topicId,p.date)[0],r=await buildZiweiQuestionPeriodComparison(p.packet,p.interpretation,p.topicId,t.id,1999,12,p.date,{yieldControl:()=>Promise.resolve()});
 assert.equal(t.status,'ready');assert.equal(r.status,'ready');assert.equal(r.segments.length,1);assert.equal(r.segments[0].status,'held');assert.equal(r.segments[0].start,'1999-12-31');assert.ok(r.segments[0].facets[0].values.some(v=>v.status==='ready'));assert.ok(r.segments[0].facets[0].values.some(v=>v.status==='held'));assert.equal(r.score,undefined);assert.equal(r.probability,undefined);
});
