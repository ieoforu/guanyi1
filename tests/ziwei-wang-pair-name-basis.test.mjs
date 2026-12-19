import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';
import {reviewWangPairs,WANG_STAR_PAIRS,WANG_PAIR_NAME_BASIS} from '../src/ziweiWangPairs.js';
import {buildZiweiWangSynthesis} from '../src/ziweiWangSynthesis.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
const input={date:'1988-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},candidate=()=>buildProfessionalChart(input).candidates[0],row=r=>r.rows.find(r=>r.id==='天福-天寿');
const remove=(c,name)=>c.chart.palaces.forEach(p=>{for(const key of ['majorStars','supportStars','adjectiveStars'])p[key]=p[key].filter(s=>s.name!==name);});

test('1988教学盘中天才与天福不同位，原文对星不能被天才天寿同宫冒充',()=>{
 const c=candidate(),anchor=c.chart.palaces.find(p=>p.name==='官禄'),before=JSON.stringify(c),r=reviewWangPairs(c.chart,anchor.branchIndex),p=row(r);
 assert.deepEqual(p.members.map(s=>[s.name,s.palace,s.branch]),[['天福','田宅','卯'],['天寿','官禄','辰']]);assert.equal(p.status,'outside-scope');assert.equal(p.relation,null);assert.ok(!r.rows.some(r=>r.id==='天才-天寿'));assert.ok(!r.matches.some(r=>r.members.some(s=>s.name==='天才')));assert.equal(JSON.stringify(c),before);
});

test('原文名单明确采用第121页天福天寿，名称判断不改变其他16组',()=>{
 assert.equal(WANG_STAR_PAIRS.length,17);assert.deepEqual(WANG_STAR_PAIRS.find(p=>p.id==='天福-天寿').stars,['天福','天寿']);assert.deepEqual(WANG_PAIR_NAME_BASIS.notSubstituted,['天才','天寿']);assert.equal(WANG_PAIR_NAME_BASIS.page,121);
 const a=candidate(),b=candidate(),anchor=a.chart.palaces.find(p=>p.name==='官禄').branchIndex;remove(b,'天才');const normalize=r=>r.rows.filter(r=>r.id!=='天福-天寿');assert.deepEqual(normalize(reviewWangPairs(a.chart,anchor)),normalize(reviewWangPairs(b.chart,anchor)));assert.deepEqual(row(reviewWangPairs(a.chart,anchor)),row(reviewWangPairs(b.chart,anchor)));
});

test('缺天福不能以现存天才补齐，重复天福也保留待核',()=>{
 const a=candidate(),anchor=a.chart.palaces.find(p=>p.name==='官禄').branchIndex;remove(a,'天福');let r=row(reviewWangPairs(a.chart,anchor));assert.equal(r.status,'held');assert.deepEqual(r.members.map(s=>s.name),['天寿']);
 const b=candidate(),source=b.chart.palaces.find(p=>p.adjectiveStars.some(s=>s.name==='天福'));source.adjectiveStars.push({...source.adjectiveStars.find(s=>s.name==='天福')});r=row(reviewWangPairs(b.chart,anchor));assert.equal(r.status,'held');assert.match(r.reason,/重复/);
});

test('真实天福天寿同宫仍可识别，星曜身份与综合条目自身角色保持一致',()=>{
 const c=buildProfessionalChart({...input,date:'1990-06-15'}).candidates[0],anchor=c.chart.palaces.find(p=>p.name==='迁移'),r=buildZiweiWangSynthesis(c,anchor.branchIndex),f=r.findings.find(f=>f.id==='source:wang:pairs'),p=f.condition.rows.find(p=>p.id==='天福-天寿');assert.equal(p.status,'matched');assert.equal(p.relation,'same');assert.ok(f.checks.find(c=>c.id==='天福-天寿').text.includes('不以“天才”代替“天福”'));assert.equal(f.condition.nameBasis.page,121);
 const e=evidenceForZiweiFinding(r,f).filter(e=>['天福','天寿','天才'].includes(e.fact.name));assert.deepEqual(e.map(e=>e.fact.name).sort(),['天寿','天福']);assert.ok(e.every(e=>e.roles.some(role=>role.startsWith('天福、天寿'))));assert.equal(new Set(f.refs).size,f.refs.length);assert.equal(r.score,undefined);
});
