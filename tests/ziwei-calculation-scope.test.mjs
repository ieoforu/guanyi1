import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {astro} from 'iztro';
import {withZiweiCalculationScope as reading,calculateZiweiNatal as natal,calculateZiweiHoroscope as horoscope} from '../src/ziweiCalculationScope.js';
import {buildProfessionalChart,professionalPeriods,buildTopicReading} from '../src/ziweiProfessional.js';
import {reviewWangReading} from '../src/ziweiWangReading.js';
const engine=createRequire(import.meta.url)('iztro/lib/astro/astro.js');
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'};
const candidate=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
const date='2027-06-15',query={date,timeIndex:0};
function countCalls(run){const original=engine.withOptions;let calls=0;engine.withOptions=(...args)=>{calls++;return original(...args);};try{return {result:run(),calls:()=>calls};}finally{engine.withOptions=original;}}

test('同次阅读只复用相同出生设置与查询，结果为各读法独立副本且输入不变',()=>{
 const c=candidate(),before=JSON.stringify(c),expectedNatal=astro.withOptions(c.options).toJSON(),expectedFlow=professionalPeriods(c,date);
 const {calls}=countCalls(()=>reading(()=>{
  const a=natal(c.options),p=horoscope(c.options,date,0);assert.deepEqual(a,expectedNatal);assert.deepEqual(p,expectedFlow);
  a.palaces[0].name='读法甲标记';p.yearly.index=99;
  assert.deepEqual(natal(structuredClone(c.options)),expectedNatal);assert.deepEqual(horoscope(structuredClone(c.options),date,0),expectedFlow);
 }));assert.equal(calls(),2);assert.equal(JSON.stringify(c),before);
});

test('阅读结束与异常退出后均重新计算，单独调用不保留出生资料计算结果',()=>{
 const c=candidate();const {calls}=countCalls(()=>{
  reading(()=>natal(c.options));reading(()=>natal(c.options));
  assert.throws(()=>reading(()=>{natal(c.options);throw new Error('合成异常');}),/合成异常/);
  reading(()=>natal(c.options));natal(c.options);natal(c.options);
 });assert.equal(calls(),6);
});

test('嵌套阅读独立，内层退出后外层复用自己的结果，拒绝异步跨等待保存',()=>{
 const c=candidate();const {calls}=countCalls(()=>reading(()=>{
  natal(c.options);reading(()=>{natal(c.options);natal(c.options);});natal(c.options);
 }));assert.equal(calls(),2);
 assert.throws(()=>reading(()=>Promise.resolve('不得跨等待保存')),/同步阅读/);
 const standalone=countCalls(()=>{natal(c.options);natal(c.options);});assert.equal(standalone.calls(),2);
});

test('同一对象修改出生日期或时辰后立即按新值计算，不按对象身份复用',()=>{
 const c=candidate(),options=structuredClone(c.options);
 reading(()=>{const before=natal(options);options.timeIndex=options.timeIndex+1;assert.deepEqual(natal(options),astro.withOptions(options).toJSON());assert.notDeepEqual(natal(options).palaces,before.palaces);
  options.dateStr='1990-06-16';assert.deepEqual(natal(options),astro.withOptions(options).toJSON());
 });
});

test('不同查询日、早晚子及换日/算法/四化/年界/年龄设置分别保持软件原结果',()=>{
 const a=candidate(),b=candidate({gender:'女',time:'23:30',dayBoundary:'zi-start',algorithm:'default',transformationTable:'transcription',yearDivide:'exact',horoscopeDivide:'exact',ageDivide:'birthday'});
 reading(()=>{for(const c of [a,b])for(const d of ['1991-06-15','2027-06-15','2027-06-16'])for(const hour of [0,12])assert.deepEqual(horoscope(c.options,d,hour),astro.withOptions(c.options).horoscope(d,hour).toJSON());});
});

test('继承的引擎配置改变时不复用旧状态，不修改引擎原配置',()=>{
 const c=candidate(),saved=astro.getConfig();
 try{reading(()=>{const a=natal(c.options);astro.config({brightness:{太阳:Array(12).fill('庙')}});const b=natal(c.options);assert.deepEqual(b,astro.withOptions(c.options).toJSON());assert.notDeepEqual(b.palaces,a.palaces);});}finally{astro.resetConfig();astro.config(saved);}
 assert.deepEqual(astro.getConfig(),saved);
});

test('非普通选项数据不参与复用，继续由原引擎校验；错误不留下可复用成功结果',()=>{
 const c=candidate(),options=structuredClone(c.options);options.ignored=options;
 const cyclic=countCalls(()=>reading(()=>{assert.deepEqual(natal(options),natal(options));}));assert.equal(cyclic.calls(),2);
 const bad=structuredClone(c.options);bad.dateStr='invalid';
 reading(()=>{assert.throws(()=>natal(bad));bad.dateStr=c.options.dateStr;assert.deepEqual(natal(bad),astro.withOptions(c.options).toJSON());});
});

test('真实事业与财务阅读减少重复排盘；下一次输入变动仍识别旧盘，不能借复用解除待核',()=>{
 const c=candidate(),p=professionalPeriods(c,date),before=JSON.stringify(c);
 for(const topic of ['career','money']){const {result,calls}=countCalls(()=>buildTopicReading(c,topic,p,query));assert.equal(result.topic.id,topic);assert.ok(calls()<=3,`${topic} repeated engine calls: ${calls()}`);}
 assert.equal(JSON.stringify(c),before);
 const first=reviewWangReading(c,{name:'事业',palaces:['命宫','官禄']},p,query);assert.equal(first.status,'ready');
 c.options.timeIndex++;const stale=buildTopicReading(c,'career',p,query);assert.equal(stale.status,'held');assert.match(stale.reason,/旧候选|不对应|重新排盘/);assert.deepEqual(stale.sourceReview.evidence,[]);assert.deepEqual(stale.facts,[]);
 assert.equal(reviewWangReading(c,{name:'事业',palaces:['命宫','官禄']},p,query).status,'held');
});
