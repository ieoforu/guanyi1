import test from 'node:test';import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {astro} from 'iztro';
import {buildProfessionalChart,compareProfessionalMethods} from '../src/ziweiProfessional.js';
import {buildZiweiMethodComparison as compare,ZIWEI_METHOD_COMPARISON_AXES} from '../src/ziweiMethodComparison.js';
import {ZIWEI_REPRODUCTION_TRANSFORMATIONS,ZIWEI_SOFTWARE_TRANSFORMATIONS} from '../src/data/ziweiTransformations.js';
const input={date:'1988-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'};
const candidate=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
const engine=createRequire(import.meta.url)('iztro/lib/astro/astro.js');

test('五个单项每次只改变对应采用字段，其余出生与口径完整保持，双方各自重新复核',()=>{
 for(const extra of [{},{algorithm:'default',transformationTable:'transcription',leapRule:'same-month',dayBoundary:'zi-start',yearDivide:'exact',horoscopeDivide:'exact',ageDivide:'birthday'}])for(const {id}of ZIWEI_METHOD_COMPARISON_AXES){
  const c=candidate(extra),before=JSON.stringify(c),calls=[],saved=engine.withOptions;engine.withOptions=options=>{calls.push(structuredClone(options));return saved(options);};let r;try{r=compare(c,id);}finally{engine.withOptions=saved;}
  assert.equal(r.status,'ready',id);assert.equal(calls.length,2,id+' should calculate each setting once');assert.equal(JSON.stringify(c),before);assert.equal(r.review.rows.length,12);assert.equal(r.review.summary.length,5);assert.equal(r.review.sides[0].context.label,'当前采用');assert.equal(r.review.sides[1].context.label,'仅切换'+r.name);
  const expected=structuredClone(c.options);if(id==='fixLeap')expected.fixLeap=!expected.fixLeap;else if(id==='mutagens')expected.config.mutagens=structuredClone(extra.transformationTable==='transcription'?ZIWEI_SOFTWARE_TRANSFORMATIONS:ZIWEI_REPRODUCTION_TRANSFORMATIONS);else{const choices={algorithm:['zhongzhou','default'],dayDivide:['current','forward'],yearDivide:['normal','exact']};expected.config[id]=choices[id].find(v=>v!==expected.config[id]);}
  // Only the temporary natal engine ties both iztro boundary switches
  // to the natal year. The submitted period rule stays intact.
  expected.config.horoscopeDivide=expected.config.yearDivide;
  assert.deepEqual(calls[0],expected);assert.deepEqual(calls[1],c.options);assert.ok(r.review.rows.every(r=>r.facets.every(f=>f.values.every(v=>v.available))));assert.equal(r.candidate,undefined);assert.equal(r.packet,undefined);
 }
});

test('四化表已登记的三干差异保留来源，两侧生年标记不同但并未切换安星算法',()=>{
 const c=candidate(),r=compare(c,'mutagens');assert.ok(r.review.rows.some(r=>r.hasDifferences));assert.equal(r.review.sides[0].settings.find(s=>s.name==='安星算法').value,r.review.sides[1].settings.find(s=>s.name==='安星算法').value);
 assert.equal(r.sources.length,2);assert.equal(r.sources[0].kind,'software-reference');assert.ok(r.sources[1].sha256);assert.match(r.sources[1].title,/网络重排本/);const stars=r.review.rows.flatMap(r=>r.facets.flatMap(f=>f.starChanges?.rows||[]));assert.ok(stars.length);assert.ok(stars.every(s=>s.kind==='markers'&&s.changedFields.every(f=>f.key==='mutagen')));
 const same=compare(candidate({date:'1989-06-15'}),'mutagens');assert.equal(same.status,'ready');assert.ok(same.review.rows.every(r=>r.status==='same'));assert.notEqual(same.change.current,same.change.other);assert.match(same.boundary,/不包含宫干飞化/);
});

test('闰月分月、晚子换日及立春年界分别在对应出生条件下产生可核差异',()=>{
 for(const [extra,axis]of [[{date:'2023-04-06'},'fixLeap'],[{date:'2024-02-09',time:'23:30'},'dayDivide'],[{date:'2024-02-06'},'yearDivide']]){const c=candidate(extra),r=compare(c,axis);assert.equal(r.status,'ready');assert.ok(r.review.rows.some(r=>r.hasDifferences),axis);assert.equal(r.review.sides[0].context.calculationTime,r.review.sides[1].context.calculationTime);}
 const r=compare(candidate({date:'2023-04-05'}),'fixLeap');assert.equal(r.status,'ready');assert.ok(r.review.rows.every(r=>r.status==='same'));
});

test('缺一类星曜时该侧待核，不制造算法差异；其他已核项目与另一侧保留',()=>{
 const c=candidate(),branch=c.chart.palaces[0].branch;delete c.chart.palaces[0].adjectiveStars;const before=JSON.stringify(c),r=compare(c);assert.equal(r.status,'partial');const row=r.review.rows.find(r=>r.branch===branch),f=row.facets.find(f=>f.key==='adjectiveStars');assert.equal(f.status,'held');assert.equal(f.hasDifferences,false);assert.equal(f.values[0].available,false);assert.equal(f.values[1].available,true);assert.ok(row.facets.find(f=>f.key==='majorStars').values.every(v=>v.available));assert.equal(JSON.stringify(c),before);assert.throws(()=>compareProfessionalMethods(c),/待核/);
});

test('陈旧日期与不完整设置不借默认值；未知轴、四化表和越界替代盘明确暂缓',()=>{
 const c=candidate();for(const axis of ['unknown','',null,{}])assert.equal(compare(c,axis).status,'held');assert.equal(compare(null).status,'held');assert.equal(compare({id:'a'}).status,'held');
 for(const edit of [c=>c.options.timeIndex=0,c=>delete c.options.config.ageDivide,c=>c.chart.rawDates.lunarDate.lunarDay=1]){const c=candidate();edit(c);const r=compare(c);assert.notEqual(r.status,'ready');assert.ok(r.review.sides[0].reason);}
 const custom=candidate();custom.options.config.mutagens.甲[0]='天机';assert.equal(compare(custom,'mutagens').status,'held');const extra=candidate();extra.options.config.mutagens.unknown=[];assert.equal(compare(extra,'mutagens').status,'held');
 const upper=compare(candidate({date:'2099-12-31',time:'23:30'}),'dayDivide');assert.equal(upper.status,'held');assert.match(upper.reason,/2100/);
});

test('反向安星对照与重排星单不制造差异，调用也不改变全局配置',()=>{
 const a=candidate(),b=candidate({algorithm:'default'}),x=compare(a),y=compare(b);for(let i=0;i<12;i++){assert.equal(x.review.rows[i].status,y.review.rows[i].status);assert.deepEqual(x.review.rows[i].facets.map(f=>f.values.map(v=>v.text)),y.review.rows[i].facets.map(f=>f.values.map(v=>v.text).reverse()));}
 const copy=structuredClone({id:a.id,chart:a.chart,time:a.time,options:a.options,recordRangeStart:a.recordRangeStart,recordRangeEnd:a.recordRangeEnd});copy.chart.palaces.reverse();for(const p of copy.chart.palaces)for(const k of ['majorStars','supportStars','adjectiveStars'])p[k].reverse();assert.deepEqual(compare(copy),x);
 const old=astro.getConfig();try{astro.config({language:'zh-TW',algorithm:'default'});const global=JSON.stringify(astro.getConfig());assert.deepEqual(compare(a),x);assert.equal(JSON.stringify(astro.getConfig()),global);}finally{astro.config(old);}
});
