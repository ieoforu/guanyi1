import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,buildTopicReading,professionalPeriods,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {reviewWangMoneyLayers,buildWangMoneyLayersSynthesis,WANG_MONEY_LAYERS_SOURCE} from '../src/ziweiWangMoneyLayers.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
import {compareZiweiSynthesis,compareSynthesizedReadings} from '../src/ziweiSynthesisSensitivity.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';
const input={date:'1990-06-01',time:'10:30',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},date='2027-06-15',q={date,timeIndex:0},id='source:wang:money:layer-interaction';
const candidate=(extra={})=>buildProfessionalChart({...input,...extra}).candidates[0],row=(r,key)=>r.rows.find(r=>r.key===key);
const synthesis=(c,date)=>{const p=professionalPeriods(c,date),q={date,timeIndex:0};return synthesizeZiweiTopic(buildTopicReading(c,'money',p,q),analyzeZiweiLayers(c,'money',p,q));};

test('天梁本有财帛入口下，分别核两层财帛宫、忌原位及文献与软件流曲，不迁移原例结局',()=>{
 const c=candidate(),p=professionalPeriods(c,date),before=JSON.stringify({c,p}),r=reviewWangMoneyLayers(c,p,q);assert.equal(r.applies,true);assert.equal(r.complete,true);assert.deepEqual(r.rows.map(r=>r.key),['natal-entry','decadal','yearly','contacts']);
 for(const key of ['decadal','yearly']){const data=row(r,key).data;assert.equal(p[key].palaceNames[data.landing.index],'财帛');assert.equal(data.ji.scope,key);assert.equal(data.ji.star,p[key].mutagen[3]);assert.equal(data.ji.origin.branchIndex,c.chart.palaces.find(p=>[...p.majorStars,...p.supportStars].some(s=>s.name===data.ji.star)).branchIndex);assert.equal(data.referenceCurve.scope,key);assert.equal(data.softwareCurve.scope,key);assert.equal(data.agrees,true);}
 assert.equal(row(r,'contacts').data.contacts.directJiRelation,'同宫');assert.match(row(r,'contacts').text,/不能自动命名为双忌/);assert.match(r.boundary,/动荡星范围及四／六煞/);assert.equal(r.sourceRuleComplete,false);assert.equal(r.eventResult,undefined);assert.equal(r.probability,undefined);assert.equal(JSON.stringify({c,p}),before);assert.deepEqual(WANG_MONEY_LAYERS_SOURCE.pages,[81,82,145,146]);
});

test('壬年流曲参考仍按指定表在子，软件位置另列，不把原位文曲的四化附给流曲',()=>{
 const c=candidate(),d='2032-06-15',p=professionalPeriods(c,d),r=reviewWangMoneyLayers(c,p,{date:d,timeIndex:0}),y=row(r,'yearly').data,s=buildWangMoneyLayersSynthesis(c,p,{date:d,timeIndex:0});
 assert.equal(y.referenceCurve.stem,'壬');assert.equal(y.referenceCurve.origin.branch,'子');const f=s.evidence.find(e=>e.id==='wang:money-layer:reference-curve:yearly');assert.equal(f.fact.scope,'wang-money-flow-curve-reference');assert.equal(f.fact.periodScope,'yearly');assert.equal(f.fact.kind,undefined);assert.equal(f.fact.mutagen,undefined);assert.ok(f.source.pages.includes(81));
 const software=s.evidence.find(e=>e.id==='wang:money-layer:software-curve:yearly');assert.equal(software.fact.scope,'selected-software-period-star');assert.ok(software.source.url.includes('docs.iztro.com'));assert.match(row(r,'yearly').text,/不同身份/);
});

test('软件曲星挪动、重复、错层或缺失只暂停对照，文献查表、两层忌和已知位置关系继续保留',()=>{
 const c=candidate(),original=professionalPeriods(c,date),mutations=[
  p=>{const i=p.yearly.stars.findIndex(ss=>ss.some(s=>s.name==='流曲')),s=p.yearly.stars[i].find(s=>s.name==='流曲');p.yearly.stars[i]=p.yearly.stars[i].filter(s=>s.name!=='流曲');p.yearly.stars[(i+1)%12].push(s);},
  p=>{const s=p.yearly.stars.flat().find(s=>s.name==='流曲');p.yearly.stars[0].push({...s});},
  p=>p.yearly.stars.flat().find(s=>s.name==='流曲').scope='decadal',
  p=>p.yearly.stars=null,
 ];
 for(const mutate of mutations){const p=structuredClone(original);mutate(p);const r=reviewWangMoneyLayers(c,p,q),y=row(r,'yearly');assert.equal(y.status,'held');assert.equal(y.data.softwareStatus,'held');assert.equal(y.data.softwareCurve,null);assert.ok(y.data.referenceCurve);assert.ok(y.data.ji);assert.equal(row(r,'decadal').status,'ready');assert.equal(row(r,'contacts').status,'ready');assert.equal(r.complete,false);}
});

test('错四化表及同宫重复承星不能补成完整忌，仍保留有效层干下的流曲参考',()=>{
 for(const duplicate of [false,true]){const c=candidate(),p=professionalPeriods(c,date);if(duplicate){const name=p.yearly.mutagen[3],native=c.chart.palaces.find(p=>p.supportStars.some(s=>s.name===name)||p.majorStars.some(s=>s.name===name));native.supportStars.push({name});}else p.yearly.mutagen.reverse();const r=reviewWangMoneyLayers(c,p,q);assert.equal(row(r,'yearly').status,'held');assert.equal(row(r,'yearly').data.ji,null);assert.ok(row(r,'yearly').data.referenceCurve);assert.equal(row(r,'contacts').status,'held');}
});

test('本命财帛无天梁时不把对宫参照当坐守，也不生成本例曲星与双层忌联系',()=>{
 const c=candidate({date:'1990-06-08'}),p=professionalPeriods(c,date),r=reviewWangMoneyLayers(c,p,q);assert.equal(c.chart.palaces.find(p=>p.name==='财帛').majorStars.length,0);assert.equal(r.applies,false);assert.equal(r.complete,true);assert.equal(r.rows.length,1);assert.match(r.rows[0].text,/对宫参照不改称原位/);assert.ok(!buildWangMoneyLayersSynthesis(c,p,q).evidence.some(e=>e.id.includes('curve')));
});

test('陈旧查询或其他候选运限保持待核，童限明确尚未进入，不用占位大限生成两层关系',()=>{
 const c=candidate(),p=professionalPeriods(c,date);for(const query of [{},{date:'2028-06-15',timeIndex:0},{date,timeIndex:13}]){const r=reviewWangMoneyLayers(c,p,query);assert.ok(r.status==='held'||!r.complete);}
 assert.equal(reviewWangMoneyLayers(null,p,q).status,'held');assert.ok(!buildTopicReading(c,'money',p).sourceReview.findings.some(f=>f.id===id));
 const mixed=reviewWangMoneyLayers(c,professionalPeriods(candidate({gender:'女'}),date),q);assert.equal(row(mixed,'decadal').status,'held');assert.equal(row(mixed,'yearly').status,'ready');
 const d='1991-06-15',child=reviewWangMoneyLayers(c,professionalPeriods(c,d),{date:d,timeIndex:0});assert.equal(row(child,'decadal').status,'not-started');assert.equal(row(child,'contacts').status,'not-started');assert.equal(row(child,'yearly').status,'ready');assert.match(row(child,'contacts').text,/不以童限代替/);
});

test('切换所选四化表只改变相应承化条件，不把查表流曲或层宫名改称原位文曲',()=>{
 const d='2030-06-15',reads=['software','transcription'].map(transformationTable=>{const c=candidate({transformationTable}),p=professionalPeriods(c,d);return {p,r:reviewWangMoneyLayers(c,p,{date:d,timeIndex:0})};});
 for(const {p,r} of reads){assert.equal(row(r,'yearly').data.ji.star,p.yearly.mutagen[3]);assert.equal(row(r,'yearly').data.referenceCurve.origin.branch,'卯');}
 assert.deepEqual(row(reads[0].r,'yearly').data.referenceCurve,row(reads[1].r,'yearly').data.referenceCurve);
});

test('只在财务主题及明确查询接入；事件论证归时间步骤，已有本命条件和其他资料不被解除',()=>{
 const c=candidate(),p=professionalPeriods(c,date);for(const t of PROFESSIONAL_TOPICS){const f=buildTopicReading(c,t.id,p,q).sourceReview.findings.find(f=>f.id===id);assert.equal(Boolean(f),t.id==='money');}
 const s=synthesis(c,date),f=s.findings.find(f=>f.id===id),es=evidenceForZiweiFinding(s,f);assert.equal(f.status,'ready');assert.ok(es.every(e=>e?.roles.length));assert.equal(new Set(es.map(e=>e.id)).size,es.length);assert.ok(es.every(e=>e.roles.every(role=>role.includes('财务分层复查'))));
 assert.ok(es.filter(e=>['decadal','yearly'].includes(e.fact.scope)).every(e=>e.source.url.includes('docs.iztro.com')));assert.ok(es.filter(e=>e.fact.scope==='wang-money-flow-curve-reference').every(e=>e.source.pages.includes(81)&&e.source.pages.includes(82)));const method=s.methods.find(m=>m.id==='wang-reference');assert.ok(method.sources.some(s=>s.url.includes('docs.iztro.com')&&s.citations.some(c=>c.uses.some(u=>u.findingId===id&&u.via==='evidence'))));
 assert.equal(s.findings.find(f=>f.id==='source:wang:money:tian-liang').status,'held');assert.equal(s.findings.find(f=>f.id==='source:money:temperament').status,'held');
 const i=interpretZiweiQuestion({question:'2027年欠款能收回吗？',criterion:'2027年约定全额欠款实际到账',referenceDate:'2026-12-08'}),r=reviewZiweiEventEvidence({interpretation:i,synthesis:s,topicId:'money',date}),a=r.events[0].argument;
 assert.ok(a.steps.find(s=>s.id==='time').entries.some(e=>e.id===id));assert.ok(!a.steps.find(s=>s.id==='theme').entries.some(e=>e.id===id));assert.equal(a.outcomeStatus,'unresolved');assert.ok(a.methodArguments.find(m=>m.id==='wang-reference').steps.find(s=>s.id==='time').entries.some(e=>e.id===id));
});

test('真实时辰候选与部分待核的已知位置差异进入独立比较，不按多数选盘',async()=>{
 const packet=buildProfessionalChart({...input,time:'10:59',rangeEnd:'1990-06-01T11:01'}),options={yieldControl:()=>Promise.resolve()},r=await compareZiweiSynthesis(packet,'money',date,0,options),entry=r.rows.find(r=>r.id===id);assert.equal(entry.methodId,'wang-reference');assert.equal(entry.status,'different');assert.ok(r.argumentSteps.find(s=>s.id==='time').rowIds.includes(id));
 const records=packet.candidates.map((c,index)=>{const p=professionalPeriods(c,date);if(index===0)p.yearly.stars=null;return {id:c.id,result:buildWangMoneyLayersSynthesis(c,p,q)};}),partial=compareSynthesizedReadings(records).find(r=>r.id===id);assert.equal(partial.status,'held');assert.equal(partial.hasDifferences,true);assert.ok(partial.knownDifferences.some(d=>d.left.fact.scope==='wang-money-layer-position-group'));
});
