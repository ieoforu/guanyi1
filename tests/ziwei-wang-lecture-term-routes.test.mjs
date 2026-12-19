import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessional.js';
import {reviewWangLectureCareerTerms,buildWangLectureCareerTermsSynthesis} from '../src/ziweiWangLectureTerms.js';
import {WANG_LECTURE_BORROWING_SOURCE} from '../src/ziweiWangLectureBorrowing.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
import {compareSynthesizedReadings} from '../src/ziweiSynthesisSensitivity.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},q={date:'2027-06-15',timeIndex:0},candidate=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
const read=(c,query=q,p=professionalPeriods(c,query.date,query.timeIndex))=>reviewWangLectureCareerTerms(c,p,query),scope=(r,key)=>r.scopes.find(s=>s.key===key),row=(s,name)=>s.groups.flatMap(g=>g.members).find(m=>m.displayName===name),synth=c=>buildWangLectureCareerTermsSynthesis(c,professionalPeriods(c,q.date,q.timeIndex),q);

test('大限命宫的三合空宫参照使本命天魁进入，原位四正与借入路径分别保留',()=>{
 const c=candidate(),before=JSON.stringify(c),r=read(c),d=scope(r,'decadal'),m=row(d,'本命天魁');assert.equal(d.referenceStatus,'ready');assert.equal(m.origin.name,'父母');assert.equal(m.origin.branch,'丑');assert.ok(!m.views.some(v=>v.name==='命宫'));const path=m.readingRoutes.find(v=>v.name==='命宫');assert.equal(path.kind,'opposite-reference');assert.equal(path.relation,'三合');assert.equal(path.target.name,'疾厄');assert.equal(path.reference.name,'父母');assert.ok(m.readingRoutes.some(v=>v.name==='官禄'&&v.kind==='own'));assert.ok(m.readingRoutes.some(v=>v.name==='官禄'&&v.kind==='opposite-reference'));assert.ok(scope(r,'natal').groups.flatMap(g=>g.members).every(m=>m.readingRoutes.every(v=>v.kind==='own')));assert.equal(JSON.stringify(c),before);
});

test('已核流魁随本层所在宫参照而保持流年身份，不借本命同名星补流曜',()=>{
 const c=candidate(),query={date:'2033-06-15',timeIndex:0},r=read(c,query),y=scope(r,'yearly'),m=row(y,'流魁'),n=row(y,'本命天魁');assert.equal(m.status,'ready');assert.equal(m.sourceScope,'yearly');assert.notEqual(m.id,n.id);assert.ok(m.readingRoutes.some(v=>v.kind==='opposite-reference'));assert.ok(m.readingRoutes.some(v=>v.kind==='own'));for(const v of m.readingRoutes.filter(v=>v.kind==='opposite-reference'))assert.equal(v.reference.branchIndex,m.origin.branchIndex);assert.equal(y.flowStatus,'ready');assert.equal(y.referenceStatus,'ready');
 const p=professionalPeriods(c,query.date);for(const stars of p.yearly.stars)for(const s of stars)if(s.name==='流魁')s.scope='decadal';const bad=row(read(c,query,p).scopes.find(s=>s.key==='yearly'),'流魁');assert.equal(bad.status,'held');assert.equal(bad.origin,null);assert.deepEqual(bad.readingRoutes,[]);
});

test('流年巨门忌经福德空宫本宫参照进入，本层承化与生年忌仍是不同来源',()=>{
 const y=scope(read(candidate()),'yearly'),m=row(y,'流年巨门化忌'),born=row(y,'生年天同化忌');assert.equal(m.kind,'忌');assert.equal(m.stem,'丁');assert.equal(m.origin.name,'田宅');assert.notEqual(m.id,born.id);const routes=m.readingRoutes.filter(v=>v.name==='福德');assert.deepEqual(routes.map(v=>v.kind),['own','opposite-reference']);assert.equal(routes[1].relation,'本宫');assert.equal(routes[1].target.name,'子女');assert.equal(routes[1].reference.name,'田宅');assert.ok(!m.views.some(v=>v.name==='福德'&&v.relation==='本宫'));
});

test('三层三入口的参照依据独立列出，同一物理星跨分类及路径仍只登记一份',()=>{
 const s=synth(candidate()),refs=s.evidence.filter(e=>e.fact.scope==='wang-lecture-term-reference');assert.equal(refs.length,9);assert.ok(refs.every(e=>e.source===WANG_LECTURE_BORROWING_SOURCE));assert.equal(new Set(s.evidence.map(e=>e.id)).size,s.evidence.length);assert.equal(s.evidence.filter(e=>e.id==='wang:lecture-term:position:natal:天魁').length,1);
 const d=s.findings.find(f=>f.id==='source:wang:reading:decadal-career-terms'),es=evidenceForZiweiFinding(s,d),star=es.find(e=>e.id==='wang:lecture-term:position:natal:天魁');assert.equal(star.fact.origin.name,'父母');assert.ok(star.roles.every(r=>r.startsWith('大限')));assert.equal(d.condition.referenceStatus,'ready');assert.ok(d.checks.some(c=>c.text.includes('空宫')&&c.text.includes('原位不移动')));assert.ok(es.some(e=>e.fact.scope==='wang-lecture-term-group'&&e.fact.members.some(m=>m.name==='天魁'&&m.readingRoutes.some(v=>v.kind==='opposite-reference'))));
});

test('主星清单不足不能据未列星判为空宫，已知原位保留而不填造借入路线',()=>{
 const c=candidate(),p=c.chart.palaces.find(p=>p.majorStars.length);p.majorStars.pop();const r=read(c);for(const s of r.scopes){assert.equal(s.referenceStatus,'held');assert.ok(s.groups.every(g=>g.status==='held'));assert.ok(s.groups.flatMap(g=>g.members).every(m=>m.readingRoutes.every(v=>v.kind==='own')));}const m=row(scope(r,'decadal'),'本命天魁');assert.equal(m.status,'ready');assert.equal(m.origin.name,'父母');assert.ok(m.views.length);assert.equal(synth(c).findings[0].status,'held');
});

test('相同化忌待核仍能识别借星路径变化，不由同一原位或同样缺资料计为一致',()=>{
 const a=candidate(),b=candidate(),empty=b.chart.palaces.find(p=>p.name==='疾厄'),donor=b.chart.palaces.find(p=>p.name==='父母');empty.majorStars.push(donor.majorStars.pop());for(const c of [a,b])c.chart.rawDates.chineseDate.yearly=[];
 const r=compareSynthesizedReadings([{id:'a',result:synth(a)},{id:'b',result:synth(b)}]).find(r=>r.id==='source:wang:reading:decadal-career-terms');assert.equal(r.status,'held');assert.equal(r.hasDifferences,true);assert.ok(r.knownDifferences.some(d=>d.left.fact.scope==='wang-lecture-term-reference'));assert.ok(r.values.every(v=>!v.available));
});

test('旧查询和童限不沿用本层参照，当前本命的已核参照仍各自保留',()=>{
 const c=candidate(),p=professionalPeriods(c,q.date),r=read(c,{date:'2035-06-15',timeIndex:0},p);assert.equal(scope(r,'yearly').status,'held');assert.equal(scope(r,'yearly').references,undefined);assert.equal(scope(r,'natal').referenceStatus,'ready');
 const child=candidate({date:'2027-06-01'}),ch=read(child);assert.equal(scope(ch,'decadal').status,'not-started');assert.equal(scope(ch,'decadal').references,undefined);assert.equal(scope(ch,'yearly').referenceStatus,'ready');
});
