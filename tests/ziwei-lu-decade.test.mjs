import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateLuDecade,reviewLuDecade} from '../src/ziweiLuDecade.js';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessional.js';
const candidate=(extra={})=>buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',dayBoundary:'midnight',calculationBasis:'standard-beijing',...extra}).candidates[0];
test('原书癸丑五月十七巳时例：金四局，阴男第二限甲子14—23',()=>{
 const f=calculateLuDecade({lifeBranch:'丑',yearStem:'癸',gender:'男',age:14});assert.equal(f.bureau.label,'金四局');assert.equal(f.ganzhi,'甲子');assert.equal(f.direction,-1);assert.deepEqual(f.ageRange,[14,23]);
 const next=calculateLuDecade({lifeBranch:'丑',yearStem:'癸',gender:'男',age:24});assert.equal(next.branch,'亥');assert.deepEqual(next.ageRange,[24,33]);
 assert.equal(calculateLuDecade({lifeBranch:'丑',yearStem:'癸',gender:'女',age:14}).branch,'寅');
 assert.equal(calculateLuDecade({lifeBranch:'丑',yearStem:'甲',gender:'男',age:12}).branch,'寅');assert.equal(calculateLuDecade({lifeBranch:'丑',yearStem:'甲',gender:'女',age:12}).branch,'子');
});
test('起运前、末岁和换限首岁分别处理，十二限之后不循环',()=>{
 const base={lifeBranch:'丑',yearStem:'癸',gender:'男'};assert.equal(calculateLuDecade({...base,age:3}).status,'not-started');assert.equal(calculateLuDecade({...base,age:4}).branch,'丑');assert.equal(calculateLuDecade({...base,age:13}).branch,'丑');assert.equal(calculateLuDecade({...base,age:14}).branch,'子');assert.throws(()=>calculateLuDecade({...base,age:124}),/不循环/);
});
test('十干两种性别及两张四化表逐项对照，公式不依赖软件大限列表',()=>{
 for(let year=1984;year<1994;year++)for(const gender of ['男','女']){
  const c=candidate({date:year+'-06-15',gender,transformationTable:year%2?'transcription':'software'}),before=JSON.stringify(c),date='2026-11-28',r=reviewLuDecade(c,date,0,professionalPeriods(c,date));assert.equal(r.status,'ready');assert.ok(r.agrees,year+gender);assert.ok(r.rows.every(r=>r.agrees));assert.equal(JSON.stringify(c),before);
  c.decades=[];assert.equal(reviewLuDecade(c,date,0,professionalPeriods(c,date)).expected.branch,r.expected.branch);
 }
});
test('童限不冒充大限；缺承星、宫干与日期异常暂缓，软件缺原位保留空值',()=>{
 const c=candidate({date:'2024-02-10'}),date='2025-07-01';assert.equal(reviewLuDecade(c,date,0,professionalPeriods(c,date)).status,'not-applicable');
 const d=candidate(),q='2026-11-28',h=professionalPeriods(d,q);assert.equal(reviewLuDecade(d,'2026-11-29',0,h).status,'held');h.decadal.index=-1;assert.equal(reviewLuDecade(d,q,0,h).agrees,null);
 const r=reviewLuDecade(d,q,0,professionalPeriods(d,q)),p=d.chart.palaces.find(p=>p.branch===r.expected.branch);p.heavenlyStem='假';assert.equal(reviewLuDecade(d,q,0,professionalPeriods(d,q)).status,'held');
 const e=candidate();e.chart.palaces[0].supportStars=[];e.chart.palaces.forEach(p=>p.majorStars=[]);assert.equal(reviewLuDecade(e,q,0,professionalPeriods(e,q)).status,'held');
});
