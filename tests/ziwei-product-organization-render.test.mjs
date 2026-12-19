import test,{before,after} from 'node:test';import assert from 'node:assert/strict';
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';import {createSSRApp} from 'vue';import {renderToString} from '@vue/server-renderer';import {load} from 'cheerio';
import {buildProfessionalChart,professionalPeriods,buildTopicReading} from '../src/ziweiProfessional.js';import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';import {compareSynthesizedReadings} from '../src/ziweiSynthesisSensitivity.js';
let server;
before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true,hmr:false},appType:'custom'});});
after(async()=>{await server?.close();});
const date='2027-06-15',c=buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'}).candidates[0],periods=professionalPeriods(c,date),query={date,timeIndex:0};
async function render(name,props){const Component=(await server.ssrLoadModule('/src/components/'+name+'.vue')).default;return load(await renderToString(createSSRApp(Component,props)));}

test('结构阅读、事件逐条及独立作者步骤一致区分观易衔接，同时保留事实',async()=>{
 const interpretation=interpretZiweiQuestion({question:'2027年能正式晋升吗？',criterion:'2027年收到正式职级提升的书面通知',referenceDate:'2026-12-10',task:'event'});
 for(const [topic,title]of [['career','把星系、飞化与年月放回各自条件'],['romance','主星结构、两种起点与年月怎样衔接']]){
  const report=buildTopicReading(c,topic,periods,query),before=JSON.stringify(report),$=await render('ZiweiTopicSynthesis',{candidate:c,report,periods,packet:{candidates:[c]},date,timeIndex:0,interpretation:topic==='career'?interpretation:null});
  const article=$('.zsy article').filter((_,e)=>$(e).attr('aria-label')===title);assert.equal(article.length,1);assert.match(article.children('header').text(),/观易衔接整理 · 非作者规则/);assert.match(article.children('header').text(),/已列引用可核对/);assert.ok(article.find('li a').length);
  const uses=$('.zms-uses li').filter((_,e)=>$(e).children('button').text()==='查看阅读：'+title);assert.ok(uses.length);uses.each((_,e)=>assert.match($(e).children('small').text(),/观易衔接整理，非作者规则/));
  if(topic==='career'){
   const entry=$('.zca details[tabindex="-1"]').filter((_,e)=>$(e).children('summary').text().includes(title));assert.equal(entry.length,1);assert.match(entry.children('summary').text(),/衔接依据可核对/);assert.match(entry.text(),/非作者规则/);assert.ok(entry.find('li a').length);
   const own=$('details[aria-label="张世贤课件 · 飞星条件核对的独立论证范围"]');assert.equal(own.length,1);assert.ok(own.children('p').text().includes('观易衔接整理（不计作者规则）：'+title));assert.equal(own.find('section li').filter((_,e)=>$(e).text().includes(title)).length,0);
   const traced=$('.zee-finding').filter((_,e)=>$(e).children('summary').text().includes(title));assert.match(traced.children('summary').text(),/观易衔接整理 · 非作者规则/);assert.match(traced.children('p').first().text(),/本条衔接整理/);
  }
  assert.equal(JSON.stringify(report),before);
 }
});

test('候选比较实际模板单列产品身份，并继续展示双方的原位和出处',async()=>{
 const report=buildTopicReading(c,'career',periods,query),s=synthesizeZiweiTopic(report,analyzeZiweiLayers(c,'career',periods,query)),row=compareSynthesizedReadings([{id:'a',label:'合成候选A',result:s},{id:'b',label:'合成候选B',result:s}]).find(r=>r.id==='source:career:integration');
 const before=JSON.stringify(row),$=await render('ZiweiSynthesisComparisonRow',{row});assert.match($('.zsr>summary').text(),/含观易衔接整理/);assert.match($('.zsr>p').first().text(),/不计作者规则/);
 assert.equal($('.zsr>article>p').filter((_,e)=>$(e).text().includes('本候选条目：观易衔接整理 · 非作者规则')).length,2);assert.ok($('.zsr>article li a').length);assert.equal(JSON.stringify(row),before);
});
