import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods,buildTopicReading,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {reviewWangPairedContrast,buildWangPairedContrastSynthesis} from '../src/ziweiWangPairedContrast.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
import {compareZiweiSynthesis} from '../src/ziweiSynthesisSensitivity.js';
const input={date:'1990-06-15',time:'14:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},c=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
const illustrated=()=>c({date:'1957-05-15',time:'18:00',gender:'女'});

test('按PDF111图一已给四化位置作结构复核，不声称还原原例完整生辰或结果',()=>{
 const a=illustrated(),before=JSON.stringify(a),r=reviewWangPairedContrast(a);assert.equal(r.status,'ready');assert.equal(r.state,'met');assert.deepEqual(r.rows.map(x=>[x.star,x.natal.branch]),[['太阴','申'],['天同','辰'],['天机','申'],['巨门','戌']]);assert.equal(r.groups.find(g=>g.name==='命宫').luQuanKeComplete,true);assert.equal(r.groups.find(g=>g.name==='福德').jiPresent,true);assert.match(r.source.identity,/观易整理/);assert.match(r.source.identity,/不是原书命名格局/);assert.match(r.explanation,/不能从前一组直接概括整体顺利/);assert.equal(r.score,undefined);assert.equal(JSON.stringify(a),before);
});

test('命福共用财帛天同权只列一个原位，保留两组阅读角色不叠加或抵消',()=>{
 const r=reviewWangPairedContrast(illustrated()),shared=r.rows.filter(x=>r.sharedIds.includes(x.id));assert.equal(r.rows.length,4);assert.equal(new Set(r.rows.map(x=>x.id)).size,4);assert.equal(shared.length,1);assert.equal(shared[0].star,'天同');assert.equal(shared[0].kind,'权');assert.deepEqual(shared[0].memberships,['命宫','福德']);assert.ok(r.groups.every(g=>g.palaces.length===4));assert.ok(r.groups.every(g=>g.rowIds.includes(shared[0].id)));assert.match(r.boundary,/只保留一个原位/);
});

test('完整位置未形成此项对照不反推整体好坏，四化仍完整列出两组内外位置',()=>{
 const r=reviewWangPairedContrast(c());assert.equal(r.status,'ready');assert.equal(r.state,'not-met');assert.equal(r.rows.length,4);assert.match(r.explanation,/不反推整体评价/);for(const row of r.rows)for(const group of r.groups)assert.equal(row.memberships.includes(group.name),group.palaces.some(p=>p.branchIndex===row.natal.branchIndex));
});

test('所选四化表改变时按当前表核对，不把原文丁年例题当成所有候选的固定四化',()=>{
 const a=reviewWangPairedContrast(c()),b=reviewWangPairedContrast(c({transformationTable:'transcription'}));assert.equal(a.status,'ready');assert.equal(b.status,'ready');assert.equal(a.yearStem,'庚');assert.equal(b.yearStem,'庚');assert.notDeepEqual(a.selectedStars,b.selectedStars);assert.notDeepEqual(a.rows,b.rows);assert.ok(a.rows.some(r=>r.star==='太阴'&&r.kind==='科'));assert.ok(b.rows.some(r=>r.star==='天府'&&r.kind==='科'));
});

test('四化缺失或错表、重复承星、未知主星、错框架不伪装为条件未形成',()=>{
 const mutate=[a=>delete a.chart.palaces.flatMap(p=>[...p.majorStars,...p.supportStars]).find(s=>s.mutagen==='忌').mutagen,a=>a.chart.palaces.flatMap(p=>p.majorStars).find(s=>s.mutagen==='科').mutagen='禄',a=>a.options.config.mutagens={...a.options.config.mutagens,庚:['假星','武曲','太阴','天同']},a=>a.chart.palaces.flatMap(p=>p.majorStars).find(s=>!s.mutagen).name='假星',a=>a.chart.palaces[0].index=99,a=>a.chart.palaces[0].heavenlyStem='坏',a=>a.chart.palaces[0].name=a.chart.palaces[1].name,a=>a.chart.palaces.flatMap(p=>p.majorStars).find(s=>s.mutagen==='禄').branchIndex=99,a=>a.chart.rawDates.chineseDate.yearly=[]];
 for(const change of mutate){const a=c();change(a);const r=reviewWangPairedContrast(a);assert.equal(r.status,'held');assert.equal(r.state,'held');assert.deepEqual(r.rows,[]);}assert.equal(reviewWangPairedContrast(null).status,'held');
});

test('十四主题综合新增整理提示，文献原则与所选软件位置分别引用并保留事实身份',()=>{
 const a=illustrated(),date='2026-11-29',h=professionalPeriods(a,date);for(const topic of PROFESSIONAL_TOPICS){const r=synthesizeZiweiTopic(buildTopicReading(a,topic.id,h,{date,timeIndex:0}),analyzeZiweiLayers(a,topic.id,h,fixtureLayerQuery(h))),f=r.findings.find(f=>f.id==='source:wang:reading:paired-contrast');assert.equal(f.status,'ready');assert.match(f.text,/观易对照提示/);assert.ok(f.text.includes(topic.alternatives));assert.ok(r.methods.find(m=>m.id==='wang-reference').findingIds.includes(f.id));const own=evidenceForZiweiFinding(r,f);assert.equal(own.length,2);assert.ok(own.every(e=>e.fact&&e.roles.length));assert.ok(own.some(e=>e.fact.scope==='selected-natal-mutagens-for-paired-reading'&&e.source.url.includes('docs.iztro.com')));assert.ok(own.some(e=>e.fact.nature==='guanyi-review-condition'&&e.source.pages.includes(110)));assert.equal(new Set(r.evidence.map(e=>e.id)).size,r.evidence.length);}
});

test('本命整理不随浏览年份或软件运限错误改变，不以通用对照解除主题事件待核',()=>{
 const a=illustrated(),topic=PROFESSIONAL_TOPICS.find(t=>t.id==='career'),x=buildWangPairedContrastSynthesis(a,topic);for(const date of ['1983-07-01','2026-11-29']){const h=professionalPeriods(a,date),r=synthesizeZiweiTopic(buildTopicReading(a,topic.id,h,{date,timeIndex:0}),analyzeZiweiLayers(a,topic.id,h,fixtureLayerQuery(h))),f=r.findings.find(f=>f.id==='source:wang:reading:paired-contrast');assert.deepEqual(f.condition,x.findings[0].condition);assert.match(f.qualification,/事件/);}assert.ok(x.findings[0].text.includes('晋升、加薪、代理职责、平调、离职'));
});

test('真实时辰候选改变两组原位与四化角色，独立进入候选敏感性比较',async()=>{
 const p=buildProfessionalChart({...input,time:'08:59',rangeEnd:'1990-06-15T09:01'}),r=await compareZiweiSynthesis(p,'career','2026-11-29',0,{yieldControl:()=>Promise.resolve()}),row=r.rows.find(r=>r.id==='source:wang:reading:paired-contrast');assert.equal(row.status,'different');assert.equal(row.methodId,'wang-reference');
});

