import {scenario,renderMarkup,loadView} from './solid-harness.mjs';
import test,{before} from 'node:test';import assert from 'node:assert/strict';import {load} from 'cheerio';
import * as compatibility from '../src/ziweiProfessional.js';import * as chart from '../src/ziweiProfessionalChart.js';import {buildTopicReading} from '../src/ziweiTopicReading.js';import {PROFESSIONAL_TOPICS} from '../src/ziweiTopicCatalog.js';
let Main;before(async()=>{Main=(await loadView('/src/components/ZiweiProfessional.tsx')).default;});
test('原公共API仍指向相同计算实现与主题目录，未复制出另一套排盘或解释算法',()=>{for(const name of ['buildProfessionalChart','buildProfessionalChartAsync','chartOptions','professionalPeriods','palaceFlights','periodTransformations','normalizeProfessionalChart'])assert.equal(compatibility[name],chart[name]);assert.equal(compatibility.buildTopicReading,buildTopicReading);assert.equal(compatibility.PROFESSIONAL_TOPICS,PROFESSIONAL_TOPICS);});
test('Solid 渲染等待真实主题模块，当前主题、问题和报告继续完整衔接',async()=>{
 for(const topic of ['career','family','business']){let state;const Wrapped={...Main,setup(props,ctx){state=Main.setup(props,ctx);state.topic.value=topic;state.tab.value='topic';state.question.value='下个月能正式录用吗？';state.task.value='event';state.criterion.value='收到正式录用书面通知';state.questionReferenceDate.value='2027-01-01';state.periodDate.value='2027-06-15';state.calculatePeriod();return state;}};
  const $=load(await renderMarkup(scenario(Wrapped))),descriptor=PROFESSIONAL_TOPICS.find(t=>t.id===topic);assert.equal($('.zlazy').length,0);assert.equal($('.zp-question textarea').first().text(),'下个月能正式录用吗？');assert.deepEqual($('.zp-topic-facts strong').map((_,e)=>$(e).text()).get(),descriptor.palaces);assert.equal($('.zp-layers article').length,3);assert.ok($('.zp-detail').text().includes(descriptor.alternatives));assert.ok($('.zp-detail').text().includes('本次解释的条件与依据'));assert.equal(state.questionReferenceDate.value,'2027-01-01');
  if(topic==='family')assert.match($('.zp-detail').text(),/不由家道推断亲子沟通、照护责任或生育健康/);
 }
});
