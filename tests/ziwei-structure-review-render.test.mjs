import test,{before,after} from 'node:test';import assert from 'node:assert/strict';
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';import {createSSRApp} from 'vue';import {renderToString} from '@vue/server-renderer';import {load} from 'cheerio';
import {buildProfessionalChart,professionalPeriods,buildTopicReading} from '../src/ziweiProfessional.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
let server;
before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true},appType:'custom'});});after(async()=>{await server?.close();});
function props(){const packet=buildProfessionalChart({date:'1981-06-15',time:'22:30',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'}),candidate=packet.candidates[0],date='2027-06-15',periods=professionalPeriods(candidate,date);return {packet,candidate,date,periods,timeIndex:0,candidateCount:1,report:buildTopicReading(candidate,'business',periods,{date,timeIndex:0}),interpretation:interpretZiweiQuestion({question:'合伙的传统结构有哪些联系',task:'structure',referenceDate:'2026-12-09'})};}
async function render(p){const Component=(await server.ssrLoadModule('/src/components/ZiweiTopicSynthesis.vue')).default;return load(await renderToString(createSSRApp(Component,p)));}

test('真实结构阅读同时显示引用可核对和必要前提待核，原位及原阅读保留',async()=>{
 const p=props(),f=p.report.sourceReview.findings.find(f=>f.id==='source:business:child-power-life'),before=JSON.stringify(p),$=await render(p),article=$('.zsy article').filter((_,e)=>$(e).attr('aria-label')===f.title);assert.equal(f.status,'ready');assert.equal(article.length,1);assert.match(article.find('header').text(),/已列引用可核对/);assert.match(article.find('header').text(),/必要前提仍待核/);assert.ok(article.text().includes(f.text));assert.ok(article.find('li').length);assert.equal(JSON.stringify(p),before);
});

test('来源不足时结构阅读明确列出问题，只移除无法对应的引用，不丢掉本条其他独立依据',async()=>{
 const p=props(),f=p.report.sourceReview.findings.find(f=>f.id==='source:business:child-power-life'),id=f.refs[0],known=p.report.sourceReview.evidence.find(e=>e.id===f.refs[1]);f.referenceSources={...f.referenceSources,[id]:null};const $=await render(p),article=$('.zsy article').filter((_,e)=>$(e).attr('aria-label')===f.title);assert.match(article.find('header').text(),/部分引用或事实待核/);assert.match(article.find('header').text(),/必要前提仍待核/);assert.ok(article.find('details[aria-label="本条引用的来源身份待核"]').length);assert.ok(article.text().includes(f.text));assert.ok(article.text().includes(known.text));assert.match(article.text(),/部分引用尚未完整对应/);
});
