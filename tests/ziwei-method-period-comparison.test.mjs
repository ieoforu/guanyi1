import test from 'node:test';import assert from 'node:assert/strict';import {astro} from 'iztro';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';import {buildZiweiMethodComparison,ZIWEI_PERIOD_METHOD_COMPARISON_AXES} from '../src/ziweiMethodComparison.js';
import {buildZiweiMethodPeriodComparison as compare} from '../src/ziweiMethodPeriodComparison.js';
const input={date:'1989-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},candidate=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
const facet=(r,key,f)=>r.rows.find(r=>r.key===key).facets.find(r=>r.key===f);

test('本命四化标记相同的两表，在戊年仍保留不同运限承化星与各侧本命原位',()=>{
 const c=candidate(),natal=buildZiweiMethodComparison(c,'mutagens');assert.ok(natal.review.rows.every(r=>r.status==='same'));const r=compare(c,'mutagens','2028-02-03',12);assert.equal(r.status,'ready');assert.equal(r.rows.length,6);assert.equal(facet(r,'yearly','frame').status,'same');assert.equal(facet(r,'yearly','mutagens').status,'different');
 const values=facet(r,'yearly','mutagens').values;assert.ok(values[0].fact.value.rows.some(s=>s.kind==='科'&&s.star==='右弼'));assert.ok(values[1].fact.value.rows.some(s=>s.kind==='科'&&s.star==='太阳'));assert.ok(values.every(v=>v.fact.value.rows.length===4&&v.fact.value.rows.every(s=>s.palace&&s.branch&&s.layerPalace)));assert.equal(r.candidates,undefined);assert.equal(r.packet,undefined);
});

test('运限年月界只改变该设置，立春后春节前的年层差异与虚岁分界各自保留',()=>{
 const c=candidate(),r=compare(c,'horoscopeDivide','2024-02-06',0);assert.equal(r.status,'ready');assert.deepEqual(facet(r,'yearly','frame').values.map(v=>v.fact.value.ganzhi),['癸卯','甲辰']);assert.equal(r.summary.find(s=>s.key==='nominalAge').status,'same');
 const names=r.sides.map(s=>Object.fromEntries(s.settings.map(s=>[s.name,s.value])));assert.equal(names[0]['虚岁分界'],names[1]['虚岁分界']);assert.notEqual(names[0]['运限年月界'],names[1]['运限年月界']);assert.equal(r.sides[0].context.calculationTime,r.sides[1].context.calculationTime);assert.equal(buildZiweiMethodComparison(c,'horoscopeDivide').status,'held');
});

test('虚岁0的大小限占位不参加活跃层比较，童限保留自己的身份且不套作大限四化',()=>{
 const r=compare(candidate({date:'2020-06-01'}),'ageDivide','2020-06-01',6);assert.equal(r.status,'partial');assert.deepEqual(r.summary.find(s=>s.key==='nominalAge').values.map(v=>v.fact.value),[1,0]);
 const frame=facet(r,'decadal','frame'),transform=facet(r,'decadal','mutagens');assert.deepEqual(frame.values.map(v=>v.fact.value.state),['childhood','not-started']);assert.equal(frame.status,'different');assert.equal(transform.values[0].available,false);assert.equal(transform.values[1].available,true);assert.deepEqual(transform.values[1].fact.value,{state:'not-started'});assert.equal(transform.values[1].fact.value.rows,undefined);assert.match(transform.values[0].text,/童限与大限分别/);assert.equal(facet(r,'yearly','frame').status,'same');
});

test('晚子查询采用日分别前移一次，时辰未触发换日时不虚构日期差异',()=>{
 const c=candidate(),r=compare(c,'dayDivide','2030-12-31',12);assert.equal(r.status,'ready');assert.deepEqual(r.summary.find(s=>s.key==='effectiveDate').values.map(v=>v.fact.value),['2030-12-31','2031-01-01']);assert.equal(r.hour,'晚子时');assert.equal(r.sides[0].queryDate,r.sides[1].queryDate);const early=compare(c,'dayDivide','2030-12-31',0);assert.equal(early.summary.find(s=>s.key==='effectiveDate').status,'same');
});

test('一侧晚子越界独立待核，当前侧查询仍保留；无效查询与未知轴不生成比较',()=>{
 const c=candidate(),r=compare(c,'dayDivide','2099-12-31',12);assert.equal(r.status,'partial');assert.equal(r.sides[0].reason,'');assert.match(r.sides[1].reason,/2100/);assert.ok(r.rows.every(r=>r.facets.every(f=>f.values[0].available&&!f.values[1].available)));
 for(const [axis,date,hour]of [['mutagens','2027-04-31',0],['mutagens','2027-06-15',13],['unknown','2027-06-15',0]]){const r=compare(c,axis,date,hour);assert.equal(r.status,'held');assert.equal(r.rows.length,0);}
 const birth=compare(c,'mutagens','1988-01-01',0);assert.equal(birth.status,'partial');assert.ok(birth.sides.every(s=>/出生/.test(s.reason)));
});

test('缺主辅星仅使本侧四化原位待核，缺杂曜不影响已核运限，陈旧本命不借替代盘补齐',()=>{
 const c=candidate();delete c.chart.palaces[0].adjectiveStars;assert.equal(compare(c,'mutagens','2028-02-03',0).status,'ready');delete c.chart.palaces[0].majorStars;const r=compare(c,'mutagens','2028-02-03',0);assert.equal(r.status,'partial');assert.ok(r.rows.every(r=>r.facets[0].values.every(v=>v.available)&&!r.facets[1].values[0].available&&r.facets[1].values[1].available));
 for(const edit of [c=>c.chart.rawDates.lunarDate.lunarDay=1,c=>c.chart.gender='女']){const stale=candidate();edit(stale);const old=compare(stale,'mutagens','2028-02-03',0);assert.ok(old.rows.every(r=>r.facets.every(f=>!f.values[0].available&&f.values[1].available)));}
});

test('七个单项保持出生记录、全局配置与源盘不变，调换采用表时两侧事实互换',()=>{
 const c=candidate(),before=JSON.stringify(c),global=JSON.stringify(astro.getConfig());for(const {id}of ZIWEI_PERIOD_METHOD_COMPARISON_AXES){const r=compare(c,id,'2028-02-03',0);assert.equal(r.status,'ready',id);assert.ok(r.rows.every(r=>r.facets.length===2));assert.ok(r.sides.every(s=>s.candidate===undefined));}assert.equal(JSON.stringify(c),before);assert.equal(JSON.stringify(astro.getConfig()),global);
 const x=compare(c,'mutagens','2028-02-03',0),y=compare(candidate({transformationTable:'transcription'}),'mutagens','2028-02-03',0);for(let i=0;i<6;i++)assert.deepEqual(x.rows[i].facets.map(f=>f.values.map(v=>v.fact)),y.rows[i].facets.map(f=>f.values.map(v=>v.fact).reverse()));
});
