import test from 'node:test';import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessionalChart.js';import {reviewZiweiNatalMetadata as review,ziweiNatalMetadataValue as value} from '../src/ziweiNatalMetadata.js';import {reviewZiweiCurrentNatalFrame} from '../src/ziweiCurrentNatalFrame.js';import {withZiweiCalculationScope} from '../src/ziweiCalculationScope.js';import {buildTopicReading} from '../src/ziweiTopicReading.js';import {reviewLuDecade} from '../src/ziweiLuDecade.js';import {reviewLuSmallLimit} from '../src/ziweiLuSmallLimit.js';import {reviewLuGround} from '../src/ziweiLuGround.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},q={date:'2027-06-15',timeIndex:0},make=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
test('十一项显示资料与标记沿当前配置分别核对，数组顺序与主辅星完整度不代作前提',()=>{
 const c=make(),before=JSON.stringify(c),r=withZiweiCalculationScope(()=>review(c));assert.equal(r.status,'ready');assert.equal(r.rows.length,11);assert.equal(value(r,'life'),'子');assert.equal(value(r,'body'),'子');assert.equal(value(r,'bodyStar'),'火星');assert.deepEqual(r.fields.bodyFlags.actual,['子']);assert.equal(JSON.stringify(c),before);
 c.chart.palaces.reverse();c.chart.palaces[0].majorStars=[];c.chart.palaces[1].supportStars=undefined;assert.equal(review(c).status,'ready');
});
test('命身文字与真实宫位矛盾时只暂停坏字段，原资料不被重算参照覆盖',()=>{
 const c=make(),p=professionalPeriods(c,q.date);c.chart.life='寅';c.chart.body='卯';const before=JSON.stringify(c),r=review(c);assert.equal(reviewZiweiCurrentNatalFrame(c).status,'ready');assert.equal(r.status,'partial');assert.deepEqual(r.pending,['命宫','身宫']);assert.equal(value(r,'life'),'待核');assert.equal(r.fields.life.actual,'寅');assert.equal(r.fields.life.expected,'子');assert.equal(r.fields.bodyFlags.status,'ready');assert.equal(value(r,'soul'),'破军');
 const topic=buildTopicReading(c,'move',p,q);assert.equal(topic.facts.length,4);const text=topic.reasoning.find(s=>s.name==='全盘起点').text;assert.match(text,/命宫资料待核，身宫资料待核，火六局/);assert.doesNotMatch(text,/命宫在寅|身宫在卯/);assert.equal(JSON.stringify(c),before);
});
test('每项文字缺失或不对应均独立待核，缺日期文字不篡改实际采用日期',()=>{
 for(const key of ['life','body','soul','bodyStar','fiveElementsClass','gender','lunarDate','chineseDate','time'])for(const actual of [null,'不同的旧值']){const c=make();c.chart[key]=actual;const r=review(c);assert.equal(r.fields[key].status,'held');assert.equal(value(r,key),'待核');assert.equal(r.rows.filter(row=>row.status==='held').length,1);assert.equal(c.options.dateStr,input.date);assert.equal(c.options.timeIndex,6);}
});
test('身宫与来因标记缺失、重复或错位不由文字别名补齐，别名本身仍可独立对应',()=>{
 for(const key of ['isBody','isOriginalPalace'])for(const mode of ['missing','none','duplicate','wrong']){const c=make(),actual=c.chart.palaces.find(p=>p[key]),other=c.chart.palaces.find(p=>!p[key]);if(mode==='missing')delete actual[key];if(mode==='none')actual[key]=false;if(mode==='duplicate')other[key]=true;if(mode==='wrong'){actual[key]=false;other[key]=true;}const r=review(c),field=key==='isBody'?'bodyFlags':'originalFlags';assert.equal(r.fields[field].status,'held');assert.equal(r.fields.body.status,'ready');assert.equal(r.fields.life.status,'ready');assert.equal(r.rows.filter(row=>row.status==='held').length,1);}
});
test('本命宫架不对应或采用设置缺失时不生成默认参照，修复资料后重新核对',()=>{
 const c=make();c.options.timeIndex=7;const r=review(c);assert.equal(r.status,'held');assert.ok(r.rows.every(row=>row.status==='held'&&row.expected===null));c.options.timeIndex=6;assert.equal(review(c).status,'ready');delete c.options;assert.equal(review(c).status,'held');assert.equal(review(null).status,'held');
});
test('同一对象或同次同步复用内更改显示字段后立即可见，不复用旧的显示结论',()=>{
 const c=make();withZiweiCalculationScope(()=>{assert.equal(review(c).fields.body.status,'ready');c.chart.body='卯';assert.equal(review(c).fields.body.status,'held');c.chart.body='子';assert.equal(review(c).fields.body.status,'ready');});assert.equal(review(c).status,'ready');
});
test('来源公式只暂停其所需的坏显示字段，不能把本盘资料错误说成来源差异',()=>{
 const c=make(),p=professionalPeriods(c,q.date);c.chart.life='寅';assert.equal(reviewLuDecade(c,q.date,0,p).status,'held');assert.equal(reviewLuSmallLimit(c,q.date,0,p).status,'ready');assert.equal(reviewLuGround(c).status,'ready');
 c.chart.life='子';c.chart.gender='女';assert.equal(reviewLuDecade(c,q.date,0,p).status,'held');assert.equal(reviewLuSmallLimit(c,q.date,0,p).status,'held');assert.equal(reviewLuGround(c).status,'ready');
 c.chart.gender='男';c.chart.body='卯';c.chart.palaces.forEach(p=>p.isBody=p.branch==='卯');assert.equal(reviewLuGround(c).status,'held');assert.equal(reviewLuDecade(c,q.date,0,p).status,'ready');
 const a=make();a.chart.fiveElementsClass='旧局';const ground=reviewLuGround(a);assert.equal(ground.status,'ready');assert.equal(ground.natalBureau,'待核');assert.equal(ground.rows.length,12);
});
test('不同合法出生口径各自保留对应值，未强制统一两个候选的命身或五行局',()=>{
 for(const extra of [{time:'23:30',dayBoundary:'compare'},{calculationBasis:'true-solar',longitude:116.4},{calendarType:'lunar',lunarYear:1990,lunarMonth:5,lunarDay:23},{transformationTable:'transcription'},{yearDivide:'exact',horoscopeDivide:'exact'},{date:'2023-04-01'}])for(const c of buildProfessionalChart({...input,...extra}).candidates)assert.equal(review(c).status,'ready');
});
