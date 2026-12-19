import test,{before,after} from 'node:test';import assert from 'node:assert/strict';import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';import {createSSRApp,onServerPrefetch} from 'vue';import {renderToString} from '@vue/server-renderer';import {load} from 'cheerio';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessionalChart.js';import {PROFESSIONAL_TOPICS} from '../src/ziweiTopicCatalog.js';import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
let server,Topic,Main;before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true,hmr:false,ws:false},appType:'custom'});Topic=(await server.ssrLoadModule('/src/components/ZiweiTopicContent.vue')).default;Main=(await server.ssrLoadModule('/src/components/ZiweiProfessional.vue')).default;});after(async()=>{await server?.close();});
const packet=()=>buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'});

test('真实十四主题入口逐一标明本命宫名与实际地支，不使用运限改名后的宫位',async()=>{
 const p=packet(),c=p.candidates[0],date='2026-12-15',periods=professionalPeriods(c,date),before=JSON.stringify(p);
 for(const topic of PROFESSIONAL_TOPICS){
  const interpretation=interpretZiweiQuestion({question:'',task:'structure',topicName:topic.name,referenceDate:date}),$=load(await renderToString(createSSRApp(Topic,{candidate:c,packet:p,periods,date,timeIndex:0,topic:topic.id,interpretation,question:'',task:'structure',referenceDate:date}))),buttons=$('.zp-topic-facts>button');
  assert.equal(buttons.length,topic.palaces.length);for(let i=0;i<buttons.length;i++){const actual=c.chart.palaces.find(p=>p.name===topic.palaces[i]),button=buttons.eq(i);assert.equal(button.attr('data-topic-branch'),String(actual.branchIndex));assert.equal(button.attr('aria-label'),'查看本命'+actual.name+'的宫位细读');assert.equal(button.find('strong').text(),actual.name);assert.equal(button.find('small').text(),actual.ganzhi);}
 }
 assert.equal(JSON.stringify(p),before);
});

test('真实主盘细读显示返回原主题宫位按钮，标题可定位且沿用当前查询层次',async()=>{
 let state;const Wrapped={...Main,setup(p,ctx){state=Main.setup(p,ctx);state.tab.value='topic';state.topic.value='career';state.question.value='明年能正式晋升吗？';state.scope.value='yearly';onServerPrefetch(()=>state.openTopicPalace({candidate:state.candidate.value,topicId:'career',branchIndex:state.chart.value.palaces.find(p=>p.name==='官禄').branchIndex}));return state;}};
 const $=load(await renderToString(createSSRApp(Wrapped))),button=$('.zp-period-return').filter((_,el)=>$(el).text()==='返回求职与事业 · 官禄入口');
 assert.equal(button.length,1);assert.equal(button.attr('type'),'button');assert.equal($('.zp-reading-target').attr('tabindex'),'-1');assert.match($('.zp-reading-target').attr('aria-label'),/本命官禄.*本命细读/);assert.equal(state.topic.value,'career');assert.equal(state.scope.value,'yearly');assert.equal(state.question.value,'明年能正式晋升吗？');
});

test('真实主盘从迁移引用进入原位后显示具体观察层、来源与表的返回入口',async()=>{
 let state;const Wrapped={...Main,setup(p,ctx){state=Main.setup(p,ctx);state.tab.value='topic';state.topic.value='move';state.periodDate.value='2027-06-15';state.periodTime.value=0;state.calculatePeriod();state.scope.value='yearly';const c=state.candidate.value,origin=c.chart.palaces.find(p=>p.majorStars.some(s=>s.name==='天府'));onServerPrefetch(()=>state.openMigrationPalace({navigationKind:'migration-origin',candidate:c,topicId:'move',date:'2027-06-15',timeIndex:0,frame:'yearly',sourceScope:'origin',kind:'科',table:'reference',star:'天府',branchIndex:origin.branchIndex,palaceName:origin.name,ganzhi:origin.ganzhi}));return state;}};
 const $=load(await renderToString(createSSRApp(Wrapped))),button=$('.zp-period-return').filter((_,el)=>$(el).text()==='返回迁移对照 · 流年迁移／本命生年科／本篇同干表参照');assert.equal(button.length,1);assert.equal(button.attr('type'),'button');assert.equal(state.tab.value,'reading');assert.equal(state.scope.value,'yearly');assert.match($('.zp-reading-target').attr('aria-label'),/本命兄弟.*本命细读/);assert.equal(state.periodDate.value,'2027-06-15');
});
