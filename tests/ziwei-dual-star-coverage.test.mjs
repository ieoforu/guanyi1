import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,buildTopicReading,professionalPeriods,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {ZIWEI_STRUCTURE_RULES,inspectZiweiStructures,reviewZiweiTopicStructures} from '../src/ziweiStructures.js';
import {readZiweiEmptyPalace} from '../src/ziweiEmptyPalaceReading.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
import {compareSynthesizedReadings} from '../src/ziweiSynthesisSensitivity.js';
const key=names=>[...names].sort().join('/'),rules=ZIWEI_STRUCTURE_RULES.filter(r=>r.relation==='same'),oldIds=new Set(['sun-moon','ji-ju','ji-liang','sun-ju','zi-xiang','wu-fu','wu-sha','lian-tan']);
const expected=[['紫微','天府'],['紫微','七杀'],['紫微','破军'],['紫微','贪狼'],['紫微','天相'],['天机','天梁'],['天机','巨门'],['天机','太阴'],['太阳','天梁'],['太阳','巨门'],['太阳','太阴'],['武曲','天府'],['武曲','天相'],['武曲','七杀'],['武曲','破军'],['武曲','贪狼'],['天同','太阴'],['天同','天梁'],['天同','巨门'],['廉贞','七杀'],['廉贞','破军'],['廉贞','贪狼'],['廉贞','天府'],['廉贞','天相']].map(key);
const samples=['zhongzhou','default'].flatMap(algorithm=>Array.from({length:31},(_,i)=>buildProfessionalChart({date:'2000-01-'+String(i+1).padStart(2,'0'),time:'12:00',gender:'女',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight',algorithm}).candidates[0]));
const examples=new Map();for(const c of samples)for(const p of c.chart.palaces)if(p.majorStars.length===2&&!examples.has(key(p.majorStars.map(s=>s.name))))examples.set(key(p.majorStars.map(s=>s.name)),{c,p});
const newExample=({empty=false}={})=>{
 for(const c of samples)for(const p of c.chart.palaces){const origin=empty?c.chart.palaces.find(t=>t.branchIndex===(p.branchIndex+6)%12):p,rule=rules.find(r=>key(r.stars)===key(origin.majorStars.map(s=>s.name))),topic=PROFESSIONAL_TOPICS.find(t=>t.palaces[0]===p.name);if(topic&&rule&&!oldIds.has(rule.id)&&(!empty||!p.majorStars.length))return {c,p,origin,rule,topic};}
 throw new Error('Missing representative native or empty-palace dual-star fixture');
};
const synth=({c,topic},date='2027-06-15')=>{const h=professionalPeriods(c,date),q={date,timeIndex:0};return synthesizeZiweiTopic(buildTopicReading(c,topic.id,h,q),analyzeZiweiLayers(c,topic.id,h,q));};

test('两种软件安星配置的实际双主星位置均落在24组登记内，不遗漏也不重复登记',()=>{
 assert.equal(rules.length,24);assert.equal(new Set(rules.map(r=>r.id)).size,24);assert.equal(new Set(rules.map(r=>key(r.stars))).size,24);assert.deepEqual(rules.map(r=>key(r.stars)).sort(),[...expected].sort());
 for(const algorithm of ['zhongzhou','default']){const seen=new Set();for(const c of samples.filter(c=>c.options.config.algorithm===algorithm))for(const p of c.chart.palaces){assert.ok(p.majorStars.length<=2);if(p.majorStars.length===2){const k=key(p.majorStars.map(s=>s.name));seen.add(k);assert.equal(rules.filter(r=>key(r.stars)===k).length,1);}}assert.deepEqual([...seen].sort(),[...expected].sort());}
});

test('24组逐一在真实本宫识别，证据和同度成员都来自原位，保留同范围制约',()=>{
 assert.equal(examples.size,24);
 for(const [k,{c,p}] of examples){const before=JSON.stringify(c),r=inspectZiweiStructures(c.chart,p.branchIndex),same=r.matches.filter(r=>r.relation==='same');assert.equal(r.status,'ready');assert.equal(same.length,1,k);const m=same[0];assert.equal(key(m.stars),k);assert.ok(m.conditions.every(c=>c.status==='met'));assert.ok(m.evidence.every(s=>s.branchIndex===p.branchIndex));assert.equal(m.coLocated.length,1);assert.equal(m.coLocated[0].branchIndex,p.branchIndex);assert.ok(m.memberRelations.every(s=>s.label==='本宫原位'));assert.ok(m.interpretation);assert.ok(m.constraints.every(s=>s.branch===p.branch));assert.equal(JSON.stringify(c),before);}
 for(const r of rules.filter(r=>!oldIds.has(r.id))){assert.ok(r.source.url.endsWith('/learn/major-star'));assert.ok(r.source.locator.includes(r.stars.join('')));assert.match(r.source.locator,/表述由观易组织/);}
});

test('新双星说明进入主题主宫综合，使用完整组合而非把两段单星文本相加',()=>{
 const x=newExample(),r=buildTopicReading(x.c,x.topic.id),p=r.structures.find(p=>p.name===x.p.name);assert.equal(p.combination.id,x.rule.id);assert.equal(p.combination.interpretation,x.rule.interpretation);
 const s=synth(x),f=s.findings.find(f=>f.id==='anchor'),es=evidenceForZiweiFinding(s,f);assert.equal(f.condition.combination,x.rule.id);assert.ok(f.text.includes(x.rule.interpretation));assert.ok(es.every(e=>e.fact.branchIndex===x.p.branchIndex));assert.match(f.qualification,/事件解释仍需完整条件/);assert.equal(s.score,undefined);
});

test('新对宫组合同时进入空宫细读及主题依据，保留来源宫且不改变本宫组合身份',()=>{
 const x=newExample({empty:true}),r=readZiweiEmptyPalace(x.c.chart,x.p.branchIndex);assert.equal(r.status,'ready');assert.equal(r.combinations.length,1);assert.equal(r.combinations[0].id,x.rule.id);assert.equal(r.combinations[0].origin.branchIndex,x.origin.branchIndex);
 const s=synth(x),f=s.findings.find(f=>f.id==='anchor'),e=evidenceForZiweiFinding(s,f).find(e=>e.fact.scope==='natal-reference-combination');assert.equal(f.status,'ready');assert.equal(f.condition.combination,null);assert.equal(e.fact.combinationId,x.rule.id);assert.equal(e.fact.origin.branchIndex,x.origin.branchIndex);assert.equal(e.fact.target.branchIndex,x.p.branchIndex);assert.equal(e.fact.relationship,'opposite-reference');assert.ok(e.fact.memberIds.every(id=>s.evidence.some(e=>e.id===id)));assert.match(f.text,new RegExp('不改称'+x.p.name+'原位同宫'));
});

test('双星拆到对宫后不再识别原位同宫，缺主星或辅星资料仍暂停组合判断',()=>{
 const x=newExample(),chart=structuredClone(x.c.chart),p=chart.palaces.find(p=>p.branchIndex===x.p.branchIndex),opposite=chart.palaces.find(p=>p.branchIndex===(x.p.branchIndex+6)%12),star=p.majorStars.pop();opposite.majorStars.push({...star,branchIndex:opposite.branchIndex,branch:opposite.branch,palace:opposite.name});
 assert.ok(!inspectZiweiStructures(chart,p.branchIndex).matches.some(r=>r.id===x.rule.id));
 for(const mutate of [c=>c.palaces.find(p=>p.majorStars.length).majorStars.pop(),c=>{for(const p of c.palaces)p.supportStars=p.supportStars.filter(s=>s.name!=='左辅');}]){const c=structuredClone(x.c.chart);mutate(c);assert.equal(inspectZiweiStructures(c,x.p.branchIndex).status,'held');assert.equal(reviewZiweiTopicStructures(c,[x.p.name]).status,'held');}
});

test('星曜顺序不改变组合身份，换查询年月不改变本命或空宫组合的候选对照',()=>{
 const x=newExample(),copy=structuredClone(x.c.chart);copy.palaces.reverse();for(const p of copy.palaces){p.majorStars.reverse();p.supportStars.reverse();}assert.deepEqual(inspectZiweiStructures(copy,x.p.branchIndex).matches.filter(r=>r.relation==='same').map(r=>r.id),[x.rule.id]);
 for(const f of [x,newExample({empty:true})]){const a=synth(f),b=synth(f,'2028-06-15'),row=compareSynthesizedReadings([{id:'a',result:a},{id:'b',result:b}]).find(r=>r.id==='anchor');assert.equal(row.status,'same');assert.equal(row.hasDifferences,false);assert.equal(row.score,undefined);}
});
