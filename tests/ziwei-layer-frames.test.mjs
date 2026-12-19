import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
const c=buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',dayBoundary:'midnight',calculationBasis:'standard-beijing'}).candidates[0];
const h=professionalPeriods(c,'2026-11-28');
const layer=(a,key)=>a.scopes.find(s=>s.key===key);

test('本命交友的天梁在流月为命宫，事业主题保留本层联系而不篡改本命宫名',()=>{
 const before=JSON.stringify([c,h]),a=analyzeZiweiLayers(c,'career',h,fixtureLayerQuery(h)),month=layer(a,'monthly'),t=month.rows.find(r=>r.star==='天梁');
 assert.equal(t.palace,'交友');assert.equal(t.layerPalace,'命宫');assert.equal(t.natalRelevant,false);assert.equal(t.layerRelevant,true);assert.equal(t.relevant,true);
 assert.ok(month.focus.includes(t));assert.ok(month.focusByFrame.layer.includes(t));assert.ok(!month.focusByFrame.natal.includes(t));assert.match(t.relevanceLabel,/流月/);
 assert.equal(JSON.stringify([c,h]),before);
});

test('同一四化星从本命与流年入口读取的主题不同，行保持唯一且保留双层定位',()=>{
 const career=layer(analyzeZiweiLayers(c,'career',h,fixtureLayerQuery(h)),'yearly'),romance=layer(analyzeZiweiLayers(c,'romance',h,fixtureLayerQuery(h)),'yearly');
 const a=career.rows.find(r=>r.star==='文昌'),b=romance.rows.find(r=>r.star==='文昌');
 assert.equal(a.palace,'官禄');assert.equal(a.layerPalace,'夫妻');assert.equal(a.natalRelevant,true);assert.equal(a.layerRelevant,false);
 assert.equal(b.natalRelevant,false);assert.equal(b.layerRelevant,true);assert.equal(career.rows.length,4);assert.equal(romance.rows.length,4);
 const money=layer(analyzeZiweiLayers(c,'money',h,fixtureLayerQuery(h)),'yearly').rows.find(r=>r.star==='廉贞');assert.equal(money.natalRelevant,true);assert.equal(money.layerRelevant,true);
});

test('跨层重复保留每层的主题入口，不能只因本命宫名不在主题内而漏掉',()=>{
 const a=analyzeZiweiLayers(c,'self',h,fixtureLayerQuery(h)),pair=a.interactions.find(r=>r.facts.every(f=>f.star==='天梁'));
 assert.ok(pair);assert.deepEqual(pair.facts.map(f=>f.palace),['交友','交友']);assert.deepEqual(pair.facts.map(f=>f.layerPalace),['福德','命宫']);
 assert.ok(pair.facts.every(f=>!f.natalRelevant&&f.layerRelevant));assert.deepEqual(pair.facts.map(f=>f.layerKey),['decadal','monthly']);
 assert.match(pair.text,/不等于.*加倍/);
});

test('每个主题的两种宫名视角均对应实际运限索引，不互借其他主题结果',()=>{
 for(const topic of PROFESSIONAL_TOPICS){
  const a=analyzeZiweiLayers(c,topic.id,h,fixtureLayerQuery(h));
  for(const s of a.scopes){assert.equal(s.status,'ready');assert.equal(s.rows.length,4);assert.equal(new Set(s.rows.map(r=>r.kind)).size,4);
   for(const r of s.rows){const p=c.chart.palaces.find(p=>p.branch===r.branch);assert.equal(r.natalRelevant,topic.palaces.includes(p.name));
    if(s.key==='origin')assert.equal(r.layerRelevant,false);
    else assert.equal(r.layerPalace,h[s.key].palaceNames[p.index].replace('仆役','交友'));
   }
  }
 }
});

test('缺失或重复本层宫名、承化星及未进入运限分别暂缓，不伪装成没有主题联系',()=>{
 const names=structuredClone(h);names.yearly.palaceNames[0]=names.yearly.palaceNames[1];
 const a=analyzeZiweiLayers(c,'career',names,fixtureLayerQuery(names));assert.equal(layer(a,'yearly').status,'held');assert.equal(layer(a,'yearly').rows.length,0);assert.deepEqual(a.incompleteLayers,['流年']);assert.match(a.summary,/资料不足/);
 const absent=structuredClone(h);absent.monthly.mutagen[0]='不存在的星';assert.equal(layer(analyzeZiweiLayers(c,'career',absent,fixtureLayerQuery(absent)),'monthly').status,'held');
 const duplicate={...c,chart:{...c.chart,palaces:c.chart.palaces.map(p=>({...p,supportStars:p.supportStars.map(s=>({...s}))}))}};const p=duplicate.chart.palaces.find(p=>p.supportStars.some(s=>s.name==='文昌'));p.supportStars.push({...p.supportStars.find(s=>s.name==='文昌')});
 assert.equal(layer(analyzeZiweiLayers(duplicate,'career',h,fixtureLayerQuery(h)),'yearly').status,'held');
 const notStarted=structuredClone(h);notStarted.decadal.index=-1;const d=layer(analyzeZiweiLayers(c,'career',notStarted,fixtureLayerQuery(notStarted)),'decadal');assert.equal(d.status,'held');assert.equal(d.rows.length,0);
});
