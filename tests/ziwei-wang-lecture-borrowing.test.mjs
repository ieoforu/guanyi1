import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';
import {reviewWangLectureBorrowing,WANG_LECTURE_BORROWING_SOURCE} from '../src/ziweiWangLectureBorrowing.js';
import {reviewWangBorrowing,WANG_BORROWING_SOURCE} from '../src/ziweiWangBorrowing.js';
import {reviewWangCareerFireBell,buildWangCareerFireBellSynthesis} from '../src/ziweiWangCareerFireBell.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
import {compareSynthesizedReadings} from '../src/ziweiSynthesisSensitivity.js';
const input={date:'1983-09-15',time:'16:30',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},candidate=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
const move=(c,name,branch)=>{let item;for(const p of c.chart.palaces)for(const k of ['majorStars','supportStars','adjectiveStars']){const s=p[k].find(s=>s.name===name);if(s){item={s,k};p[k]=p[k].filter(s=>s!==item.s);}}c.chart.palaces.find(p=>p.branchIndex===branch)[item.k].push(item.s);};
const b=(r,key='fire')=>r.branches.find(b=>b.id===key),f=r=>r.findings.find(f=>f.id==='source:wang:career:fire-bell');

test('网页转录独立核到两条借星说明，位置计算复用不混淆重排本来源',()=>{
 const s=WANG_LECTURE_BORROWING_SOURCE;assert.match(s.url,/761380840/);assert.match(s.locator,/63—64/);assert.notEqual(s.url,WANG_BORROWING_SOURCE.url);assert.deepEqual(s.review,{transcription:true,sectionContext:true,facsimile:false,edition:false});
 const c=candidate(),anchor=c.chart.palaces.find(p=>p.name==='官禄').branchIndex,a=reviewWangLectureBorrowing(c.chart,anchor),old=reviewWangBorrowing(c.chart,anchor);assert.equal(a.source,s);assert.equal(old.source,WANG_BORROWING_SOURCE);assert.deepEqual(a.rows,old.rows);assert.match(a.boundary,/不改写原星位置/);
});

test('每一宫的四正逐宫参照主辅杂完整清单，原盘、原位及本有清单不改动',()=>{
 const c=candidate({date:'1990-06-15',time:'12:00'}),before=JSON.stringify(c);let empty=0;
 for(let index=0;index<12;index++){const r=reviewWangLectureBorrowing(c.chart,index);assert.equal(r.status,'ready');for(const row of r.rows){if(!row.empty)continue;empty++;const p=c.chart.palaces.find(p=>p.branchIndex===row.reference.branchIndex);assert.deepEqual(row.borrowed.map(s=>s.name),[...p.majorStars,...p.supportStars,...p.adjectiveStars].map(s=>s.name));assert.ok(row.borrowed.every(s=>s.sourceBranchIndex===p.branchIndex));}}
 assert.ok(empty);assert.equal(JSON.stringify(c),before);
});

test('缺主星、同名重复或未知主星不假认空宫；双空保持待核且不递归补借',()=>{
 for(const change of [c=>c.chart.palaces.find(p=>p.majorStars.length).majorStars.pop(),c=>c.chart.palaces[0].majorStars.push({...c.chart.palaces.flatMap(p=>p.majorStars)[0]}),c=>c.chart.palaces.flatMap(p=>p.majorStars)[0].name='假主星']){const c=candidate();change(c);assert.equal(reviewWangLectureBorrowing(c.chart,0).status,'held');}
 const c=candidate(),anchor=c.chart.palaces.find(p=>p.name==='官禄'),empty=c.chart.palaces.find(p=>p.branchIndex===(anchor.branchIndex+4)%12),opposite=c.chart.palaces.find(p=>p.branchIndex===(empty.branchIndex+6)%12),destination=c.chart.palaces.find(p=>p.branchIndex===(anchor.branchIndex+1)%12);for(const p of [empty,opposite]){destination.majorStars.push(...p.majorStars);p.majorStars=[];}const r=reviewWangLectureBorrowing(c.chart,anchor.branchIndex),row=r.rows.find(r=>r.target.branchIndex===empty.branchIndex);assert.equal(r.status,'ready');assert.equal(row.status,'held');assert.deepEqual(row.borrowed,[]);assert.equal(reviewWangLectureBorrowing(null,0).status,'held');
});

test('真实火贪同曜忌经对宫空宫再进入仍只有一个原位，保留两条阅读路径',()=>{
 const c=candidate(),before=JSON.stringify(c),r=reviewWangCareerFireBell(c),ji=b(r).blockers.find(m=>m.kind==='忌');assert.equal(r.reference.status,'ready');assert.deepEqual(ji.routes.map(r=>r.kind),['own','opposite-reference']);assert.equal(ji.routes[1].target.name,'夫妻');assert.equal(ji.origin.name,'官禄');assert.equal(b(r).blockers.filter(m=>m.kind==='忌').length,1);assert.match(b(r).text,/空宫参照进入对宫/);assert.equal(JSON.stringify(c),before);
 const s=buildWangCareerFireBellSynthesis(c),es=evidenceForZiweiFinding(s,f(s)),ref=es.find(e=>e.fact.scope==='wang-career-fire-bell-borrowing');assert.equal(ref.source,WANG_LECTURE_BORROWING_SOURCE);assert.equal(ref.fact.status,'ready');assert.equal(es.filter(e=>e.fact.id==='wang:career-fire-bell:ji:natal').length,1);assert.equal(new Set(s.evidence.map(e=>e.id)).size,s.evidence.length);
});

test('结构样本中四正空宫参照才见羊曜，原位在四正之外也不漏掉进入路径',()=>{
 const c=candidate({date:'1980-08-15',time:'14:30'}),anchor=c.chart.palaces.find(p=>p.name==='官禄'),target=c.chart.palaces.find(p=>p.branchIndex===(anchor.branchIndex+4)%12),reference=c.chart.palaces.find(p=>p.branchIndex===(target.branchIndex+6)%12);reference.majorStars.push(...target.majorStars);target.majorStars=[];move(c,'擎羊',reference.branchIndex);const r=reviewWangCareerFireBell(c),yang=b(r,'bell').blockers.find(m=>m.name==='擎羊');assert.equal(yang.relation,'原位四正之外');assert.equal(yang.routes.length,1);assert.equal(yang.routes[0].kind,'opposite-reference');assert.equal(yang.routes[0].target.branchIndex,target.branchIndex);assert.equal(b(r,'bell').pairMatched,true);assert.equal(b(r,'bell').exclusion,'not-met');assert.match(b(r,'bell').text,/原位不移动/);
});

test('借星不能补成火铃与贪狼原位同度；本宫及四正均有正曜时不留下空宫待核',()=>{
 const c=candidate({date:'1980-03-01',time:'08:30'}),anchor=c.chart.palaces.find(p=>p.name==='官禄'),r=reviewWangCareerFireBell(c);assert.ok(r.reference.rows.every(r=>!r.empty));assert.equal(r.reference.status,'ready');assert.ok(!b(r,'bell').requirements.some(r=>r.id.includes('-reference:')));
 move(c,'火星',(anchor.branchIndex+6)%12);const after=reviewWangCareerFireBell(c);assert.equal(b(after,'fire').pairMatched,false);assert.equal(b(after,'fire').status,'not-applied');
});

test('结构样本的双空参照只暂停相应范围，已知原位制约仍可保留',()=>{
 const c=candidate({date:'1980-08-15',time:'14:30'}),anchor=c.chart.palaces.find(p=>p.name==='官禄'),a=c.chart.palaces.find(p=>p.branchIndex===(anchor.branchIndex+4)%12),op=c.chart.palaces.find(p=>p.branchIndex===(a.branchIndex+6)%12),dest=c.chart.palaces.find(p=>p.branchIndex===(anchor.branchIndex+1)%12);for(const p of [a,op]){dest.majorStars.push(...p.majorStars);p.majorStars=[];}const r=reviewWangCareerFireBell(c);assert.equal(r.reference.status,'held');assert.equal(b(r,'bell').exclusion,'not-met');assert.ok(b(r,'bell').blockers.some(m=>m.name==='擎羊'&&m.routes.some(r=>r.kind==='own')));
 move(c,'擎羊',dest.branchIndex);const noKnown=reviewWangCareerFireBell(c);assert.equal(b(noKnown,'bell').exclusion,'held');assert.ok(b(noKnown,'bell').requirements.some(r=>r.id.includes('-reference:')));
});

test('候选的同一原位多了一条借星路径时保留差异，不将物理星数作为强弱',()=>{
 const a=candidate(),c=candidate(),anchor=c.chart.palaces.find(p=>p.name==='官禄'),empty=c.chart.palaces.find(p=>p.branchIndex===(anchor.branchIndex+6)%12);move(c,'天府',empty.branchIndex);const r=compareSynthesizedReadings([{id:'a',result:buildWangCareerFireBellSynthesis(a)},{id:'b',result:buildWangCareerFireBellSynthesis(c)}]).find(r=>r.id==='source:wang:career:fire-bell');assert.equal(r.status,'different');assert.equal(r.hasDifferences,true);assert.equal(b(reviewWangCareerFireBell(a)).blockers.find(m=>m.kind==='忌').routes.length,2);assert.equal(b(reviewWangCareerFireBell(c)).blockers.find(m=>m.kind==='忌').routes.length,1);
});
