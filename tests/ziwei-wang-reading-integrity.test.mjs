import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {reviewWangReading} from '../src/ziweiWangReading.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},topic=PROFESSIONAL_TOPICS.find(t=>t.id==='career');
const candidate=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
const query={date:'2026-11-29',timeIndex:0};
test('当前查询与两张四化表分别可复核，日期年龄核对不修改输入',()=>{
 for(const transformationTable of ['software','transcription']){const c=candidate({transformationTable}),p=professionalPeriods(c,query.date),before=JSON.stringify({c,p}),r=reviewWangReading(c,topic,p,query);assert.equal(r.queryBasis.status,'ready');assert.ok(r.layers.every(l=>l.status==='ready'&&l.transformsComplete));assert.equal(JSON.stringify({c,p}),before);}
});
test('陈旧日期与年龄不符暂停运限，仍保留家庭、命福和主题本命事实',()=>{
 const c=candidate(),p=professionalPeriods(c,'2026-11-28');let r=reviewWangReading(c,topic,p,query);assert.ok(r.layers.every(l=>l.status==='held'&&l.targets.length===0));assert.equal(r.context.length,2);assert.equal(r.paired.length,2);assert.equal(r.focus.palaces.length,4);
 const q=professionalPeriods(c,query.date);q.age.nominalAge++;r=reviewWangReading(c,topic,q,query);assert.ok(r.layers.every(l=>l.status==='held'));assert.match(r.layers[0].reason,/虚岁/);
});
test('唯一宫名错置、命宫索引、层次名称及占位索引不能冒充有效定位',()=>{
 const c=candidate(),original=professionalPeriods(c,query.date);
 for(const change of [p=>{[p.yearly.palaceNames[0],p.yearly.palaceNames[1]]=[p.yearly.palaceNames[1],p.yearly.palaceNames[0]];},p=>{p.yearly.index=(p.yearly.index+1)%12;},p=>{p.yearly.name='小限';},p=>{p.yearly.index=-1;}]){const p=structuredClone(original);change(p);const r=reviewWangReading(c,topic,p,query);assert.equal(r.layers[1].status,'held');assert.equal(r.layers[1].targets.length,0);assert.equal(r.layers[0].status,'ready');}
 const bad={...c,chart:{...c.chart,palaces:c.chart.palaces.map(p=>({...p}))}};[bad.chart.palaces[0].index,bad.chart.palaces[1].index]=[bad.chart.palaces[1].index,bad.chart.palaces[0].index];assert.equal(reviewWangReading(bad,topic,original).status,'held');
});
test('缺项、多项、重复及错误表四化均暂停该层四化，不把空清单当无联系',()=>{
 const c=candidate(),original=professionalPeriods(c,query.date);
 for(const stars of [[],original.yearly.mutagen.slice(0,3),[...original.yearly.mutagen,'太阳'],original.yearly.mutagen.map(()=>original.yearly.mutagen[0]),original.yearly.mutagen.slice().reverse()]){const p=structuredClone(original);p.yearly.mutagen=stars;const r=reviewWangReading(c,topic,p,query).layers[1];assert.equal(r.status,'ready');assert.equal(r.transformsComplete,false);assert.match(r.transformsReason,/四化表不对应或不完整/);assert.ok(r.targets.every(t=>t.transforms.length===0));}
});
test('童限不套大限，非法时辰与缺失查询结果不补猜运限',()=>{
 const c=candidate(),p=professionalPeriods(c,'1991-06-15');let r=reviewWangReading(c,topic,p,{date:'1991-06-15',timeIndex:0});assert.equal(r.layers[0].status,'held');assert.match(r.layers[0].reason,/童限/);assert.equal(r.layers[1].status,'ready');
 r=reviewWangReading(c,topic,professionalPeriods(c,query.date),{...query,timeIndex:13});assert.ok(r.layers.every(l=>l.status==='held'));r=reviewWangReading(c,topic,null,query);assert.ok(r.layers.every(l=>l.status==='held'));assert.equal(r.status,'ready');
});
