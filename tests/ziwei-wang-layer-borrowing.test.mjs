import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {buildWangReadingSynthesis} from '../src/ziweiWangReadingSynthesis.js';
import {reviewWangBorrowing} from '../src/ziweiWangBorrowing.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'legal-clock',calculationBasis:'true-solar',longitude:116.4074,dayBoundary:'midnight'},candidate=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
const read=(c,date='2031-12-01',periods=professionalPeriods(c,date))=>buildWangReadingSynthesis(c,PROFESSIONAL_TOPICS[1],periods,{date,timeIndex:0}),pairs=r=>r.findings.filter(f=>f.id.includes(':paired-'));
test('命福两组四正逐宫借星，主辅杂曜完整来自本命对宫而不移动原盘',()=>{
 const c=candidate(),before=JSON.stringify(c),r=read(c);let count=0;
 for(const f of pairs(r)){assert.equal(f.status,'ready');for(const g of f.condition.groups){const expected=reviewWangBorrowing(c.chart,g.landing.branchIndex).rows.filter(r=>r.empty);assert.equal(g.borrowings.length,expected.length);for(const [i,b] of g.borrowings.entries()){count++;assert.deepEqual(b.target,expected[i].target);assert.deepEqual(b.reference,expected[i].reference);assert.deepEqual(b.starIds,expected[i].borrowed.map(s=>`wang:star:${s.sourceBranchIndex}:${s.name}`));assert.ok(b.starIds.every(id=>f.refs.includes(id)));}}}
 assert.ok(count>0);assert.equal(JSON.stringify(c),before);
});
test('三合空宫参照可达原四正之外，本层四化仍保留真实承化宫而不填到空宫',()=>{
 const c=candidate(),r=read(c),f=pairs(r).find(f=>f.id.endsWith('yearly')),g=f.condition.groups.find(g=>g.name==='命宫'),b=g.borrowings.find(b=>!g.palaces.some(p=>p.branchIndex===b.reference.branchIndex));assert.ok(b);const x=g.borrowedTransforms.find(x=>x.via===b.target.branchIndex);assert.ok(x);assert.ok(!g.palaces.some(p=>p.branchIndex===x.branchIndex));assert.notEqual(x.branchIndex,x.via);const e=r.evidence.find(e=>e.id==='wang:layer:yearly:'+x.star);assert.equal(e.fact.branchIndex,b.reference.branchIndex);assert.ok(f.checks.some(c=>c.text.includes('不是参照')||c.text.includes('不改称四化直接落入空宫')));
});
test('同一星曜经本有与参照路径出现时仅有一份事实，自己的角色含参照身份',()=>{
 const r=read(candidate());assert.equal(new Set(r.evidence.map(e=>e.id)).size,r.evidence.length);for(const f of pairs(r)){assert.equal(new Set(f.refs).size,f.refs.length);const es=evidenceForZiweiFinding(r,f);for(const g of f.condition.groups)for(const b of g.borrowings)for(const id of b.starIds){const e=es.find(e=>e.id===id);assert.ok(e.roles.some(role=>role.includes('空宫对宫参照')));assert.equal(e.fact.branchIndex,b.reference.branchIndex);}assert.ok(f.source.pages.includes(117));}
});
test('缺杂曜、空条目、双空或不合法四化保留待核，不递归借星或抛出异常',()=>{
 const c=candidate();for(const change of [a=>a.chart.palaces[0].adjectiveStars=undefined,a=>a.chart.palaces[0].adjectiveStars.push(null)]){const bad=JSON.parse(JSON.stringify(c));change(bad);assert.ok(pairs(read(bad)).every(f=>f.status==='held'&&f.refs.length));}
 const bad=JSON.parse(JSON.stringify(c)),empty=bad.chart.palaces.find(p=>!p.majorStars.length);bad.chart.palaces.find(p=>p.branchIndex===(empty.branchIndex+6)%12).majorStars=[];const b=reviewWangBorrowing(bad.chart,empty.branchIndex).rows[0];assert.equal(b.status,'held');assert.deepEqual(b.borrowed,[]);
 const p=professionalPeriods(c,'2031-12-01');p.yearly.mutagen={};assert.equal(pairs(read(c,'2031-12-01',p)).find(f=>f.id.endsWith('yearly')).status,'held');
});
test('两种所选四化表各自核承化，参照不引入网页飞星表或改写层次',()=>{
 for(const transformationTable of ['software','transcription']){const c=candidate({transformationTable}),date='2031-12-01',p=professionalPeriods(c,date),r=read(c,date,p);let seen=0;for(const f of pairs(r))for(const g of f.condition.groups)for(const x of g.borrowedTransforms){seen++;assert.equal(x.star,p[f.condition.scope].mutagen[['禄','权','科','忌'].indexOf(x.kind)]);assert.ok(f.refs.includes(`wang:layer:${f.condition.scope}:${x.star}`));}assert.ok(seen>0);assert.ok(r.evidence.every(e=>!e.id.startsWith('feixing:')));}
});
